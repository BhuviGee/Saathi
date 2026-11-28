"""Saathi web server (FastAPI).

Routes
  GET  /                 the app (static files)
  GET  /api/health       server up? which keys are set?
  GET  /api/notebook     the notebook (built in replies) as JSON
  POST /api/transcribe   voice note -> text with Wispr Flow (needs WISPR_API_KEY)
  POST /api/turn         one conversation step: reflect, explore or summary
  POST /api/speak        text -> natural voice audio (needs SARVAM or ELEVENLABS key)
"""

from __future__ import annotations

import logging
from pathlib import Path
from typing import Literal

from fastapi import FastAPI, HTTPException, Response
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from . import gemini, notebook, voice, wispr

log = logging.getLogger("saathi")
STATIC_DIR = Path(__file__).resolve().parent.parent / "static"

KEY_NOT_SET = {
    "hi": "डेमो मोड: AI key सेट नहीं है, इसलिए Saathi अपने बने बनाए जवाब इस्तेमाल कर रही है।",
    "en": "Demo mode: AI key not set, so Saathi is using its built in replies.",
}
AI_FAILED = {
    "hi": "AI से जवाब नहीं मिला, इसलिए Saathi अपने बने बनाए जवाब इस्तेमाल कर रही है।",
    "en": "The AI did not respond, so Saathi is using its built in replies.",
}

app = FastAPI(title="Saathi", version="0.2.0")


class Turn(BaseModel):
    role: Literal["user", "assistant"]
    text: str = Field(max_length=2000)


class TurnRequest(BaseModel):
    stage: Literal["reflect", "explore", "summary"]
    message: str = Field(default="", max_length=4000)
    lang: Literal["hi", "en"] = "hi"
    topic: str | None = Field(default=None, max_length=40)
    persona: str = Field(default="zoya", max_length=20)
    persona_gender: Literal["f", "m"] = "f"
    user_gender: Literal["woman", "man", "other", "neutral"] = "neutral"
    used: list[str] = Field(default_factory=list, max_length=40)
    turn: int = Field(default=1, ge=1, le=50)
    current: str | None = Field(default=None, max_length=40)
    history: list[Turn] = Field(default_factory=list, max_length=20)


class SpeakRequest(BaseModel):
    text: str = Field(min_length=1, max_length=2500)
    lang: Literal["hi", "en"] = "hi"
    gender: Literal["f", "m"] = "f"


class TranscribeRequest(BaseModel):
    audio_b64: str = Field(min_length=10)
    lang: Literal["hi", "en"] = "hi"


@app.get("/api/health")
def health():
    return {
        "status": "ok",
        "ai_enabled": gemini.is_enabled(),
        "wispr_enabled": wispr.is_enabled(),
        "voice": voice.provider(),
        "model": gemini.model_name() if gemini.is_enabled() else None,
    }


@app.get("/api/notebook")
def get_notebook():
    return notebook.load()


@app.post("/api/transcribe")
async def transcribe(req: TranscribeRequest):
    if not wispr.is_enabled():
        # The browser falls back to its own speech recognition.
        raise HTTPException(status_code=503, detail="Wispr Flow key not set")
    try:
        return await wispr.transcribe(req.audio_b64, req.lang)
    except Exception as exc:
        log.warning("Wispr Flow failed: %s", exc)
        raise HTTPException(status_code=502, detail="Transcription failed") from exc


@app.post("/api/speak")
async def speak(req: SpeakRequest):
    if not voice.is_enabled():
        # The browser falls back to its own built in voice.
        raise HTTPException(status_code=503, detail="Voice key not set")
    try:
        audio, mime = await voice.synthesize(req.text, req.lang, req.gender)
        return Response(content=audio, media_type=mime)
    except Exception as exc:
        log.warning("Voice failed: %s", exc)
        raise HTTPException(status_code=502, detail="Voice failed") from exc


@app.post("/api/turn")
async def turn(req: TurnRequest):
    lang = notebook.normalise_lang(req.lang)
    user_gender = req.user_gender if req.user_gender in ("woman", "man") else "neutral"

    def scripted(notice):
        result = notebook.scripted_turn(
            req.stage, req.message, lang, req.topic, req.persona_gender, user_gender, req.used,
            turn=req.turn, current=req.current,
        )
        result["source"] = "safety" if result.get("crisis") else "scripted"
        result["notice"] = None if result.get("crisis") else notice
        return result

    # 1. Safety first, always, with or without AI.
    if notebook.crisis_level(req.message):
        return scripted(None)

    # 2. No key: the notebook.
    if not gemini.is_enabled():
        return scripted(KEY_NOT_SET[lang])

    # 3. AI, with the notebook as the safety net.
    try:
        history = [t.model_dump() for t in req.history]
        ai = await gemini.ask(req.stage, req.message, lang, history, req.persona, req.persona_gender, user_gender)
        return {"text": ai["text"], "feeling": ai["feeling"], "crisis": None, "source": "ai", "notice": None}
    except Exception as exc:
        log.warning("Gemini call failed, using notebook: %s", exc)
        return scripted(AI_FAILED[lang])


# Serve the frontend last so /api routes take priority.
app.mount("/", StaticFiles(directory=STATIC_DIR, html=True), name="static")
