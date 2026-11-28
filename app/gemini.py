"""Optional Google Gemini integration (the "brain" in AI mode).

Without GEMINI_API_KEY nothing here runs and Saathi uses the notebook.
If a call fails (network, quota, bad key) the caller falls back to the
notebook, so the demo never breaks. Personas only change the AI's tone.
"""

from __future__ import annotations

import json
import os

import httpx

from .notebook import load

API_URL = "https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
DEFAULT_MODEL = "gemini-flash-latest"

STAGE_TASK = {
    "reflect": (
        "Reflect back ONE feeling you hear in the user's latest message, briefly echoing their own words, "
        "then ask if you got it right (e.g. 'Did I get that right?'). Never repeat an earlier reflection. Do not give advice."
    ),
    "explore": "Ask ONE gentle open question that helps the user say more. No advice, no reassurance.",
    "summary": "Write a 3 to 8 word phrase naming what the user talked about today, e.g. 'your relatives' questions about marriage'. No full stop.",
}

RULES = """You are {name}, an AI companion in the Saathi app for people in India. You are NOT a psychologist,
therapist or doctor and never claim to be human. Your style: {tone}
Rules: maximum 40 words; at most one question; reflect before suggesting; never diagnose or label;
no lectures, empty reassurance or comparisons; vary your wording across turns; simple everyday words.
Reply language: {language}. Your own verbs use {pgender} grammar. Address the user as "आप"{ugender}.
Task for this turn: {task}
Return ONLY JSON: {{"text": "<your words>", "feeling": "<one of: {feelings}>"}}"""

LANGUAGE_NAMES = {
    "hi": "Hindi in Devanagari script (conversational, Hinglish words are fine)",
    "en": "simple Indian English",
}


def api_key() -> str:
    return os.environ.get("GEMINI_API_KEY", "").strip()


def model_name() -> str:
    return os.environ.get("GEMINI_MODEL", "").strip() or DEFAULT_MODEL


def is_enabled() -> bool:
    return bool(api_key())


def build_prompt(stage: str, lang: str, persona_id: str, persona_gender: str, user_gender: str) -> str:
    nb = load()
    persona = nb["personas"].get(persona_id, nb["personas"]["zoya"])
    ug = {"woman": " with feminine verb forms", "man": " with masculine verb forms"}.get(user_gender, " with neutral or plural forms")
    return RULES.format(
        name=persona["names"]["f" if persona_gender == "f" else "m"],
        tone=persona["tone"],
        language=LANGUAGE_NAMES.get(lang, LANGUAGE_NAMES["hi"]),
        pgender="feminine" if persona_gender == "f" else "masculine",
        ugender=ug,
        task=STAGE_TASK[stage],
        feelings=", ".join(list(nb["feelings"]) + ["general"]),
    )


def parse_reply(raw_text: str) -> dict:
    cleaned = raw_text.strip()
    if cleaned.startswith("```"):
        cleaned = cleaned.strip("`")
        cleaned = cleaned[cleaned.find("{"):]
    data = json.loads(cleaned)
    text = str(data.get("text", "")).strip()
    if not text:
        raise ValueError("empty reply")
    feeling = data.get("feeling", "general")
    if feeling not in load()["feelings"]:
        feeling = "general"
    return {"text": text, "feeling": feeling}


async def ask(stage: str, message: str, lang: str, history: list, persona_id: str,
              persona_gender: str, user_gender: str, timeout: float = 20.0) -> dict:
    key = api_key()
    if not key:
        raise RuntimeError("GEMINI_API_KEY not set")
    contents = []
    for turn in history[-8:]:
        role = "model" if turn.get("role") == "assistant" else "user"
        text = str(turn.get("text", ""))[:1000]
        if text:
            contents.append({"role": role, "parts": [{"text": text}]})
    contents.append({"role": "user", "parts": [{"text": message or "(no words)"}]})
    payload = {
        "systemInstruction": {"parts": [{"text": build_prompt(stage, lang, persona_id, persona_gender, user_gender)}]},
        "contents": contents,
        "generationConfig": {"responseMimeType": "application/json"},
    }
    async with httpx.AsyncClient(timeout=timeout) as client:
        resp = await client.post(
            API_URL.format(model=model_name()),
            headers={"x-goog-api-key": key, "Content-Type": "application/json"},
            json=payload,
        )
        resp.raise_for_status()
        data = resp.json()
    return parse_reply(data["candidates"][0]["content"]["parts"][0]["text"])
