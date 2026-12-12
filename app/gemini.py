"""Optional Google Gemini integration (the "brain" in AI mode).

Without GEMINI_API_KEY nothing here runs and Saathi uses the notebook.
If a call fails (network, quota, bad key) the caller falls back to the
notebook, so the demo never breaks. Personas only change the AI's tone.
"""

from __future__ import annotations

import asyncio
import json
import os
import time

import httpx

from .notebook import load

API_URL = "https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
# The fastest model goes first: short, warm replies don't need the bigger models.
DEFAULT_MODEL = "gemini-3.5-flash-lite"
# If the chosen model is busy (503) or rate limited (429), try these next.
# (Gemini 2.5 now only works for keys that used it before, so it comes last.)
BACKUP_MODELS = ["gemini-3.1-flash-lite", "gemini-3.6-flash", "gemini-flash-lite-latest", "gemini-flash-latest", "gemini-2.5-flash-lite"]
RETRY_STATUS = {429, 500, 503, 504}
# Speed limits: wait at most this long for one model, and this long in total,
# before giving up and using the built-in reply. A long silence feels broken.
PER_MODEL_TIMEOUT = 6.0
TOTAL_BUDGET = 10.0
MAX_OUTPUT_TOKENS = 512


def thinking_config(model: str) -> dict:
    """Ask the model to answer straight away instead of 'thinking' first.

    Gemini 2.5 models take a thinking budget (0 turns it off); newer models
    take a thinking level. If a model rejects this, the call is retried without it.
    """
    if "2.5" in model:
        return {"thinkingBudget": 0}
    return {"thinkingLevel": "minimal"}

STAGE_TASK = {
    "reflect": (
        "Reflect back ONE feeling you hear in the user's latest message, briefly echoing their own words, "
        "then ask if you got it right (e.g. 'Did I get that right?'). Never repeat an earlier reflection. Do not give advice."
    ),
    "explore": "Ask ONE gentle open question that helps the user say more. No advice, no reassurance.",
    "after": (
        "The user just finished a short exercise and told you what they noticed. Warmly reflect it back in one or "
        "two sentences, echoing their own words. Do NOT ask any question; the app will ask what to do next."
    ),
    "summary": "Write a 3 to 8 word phrase naming what the user talked about today, e.g. 'your relatives' questions about marriage'. No full stop.",
}

RULES = """You are {name}, an AI companion in the Saathi app for people in India. You are NOT a psychologist,
therapist or doctor and never claim to be human. Your style: {tone}
Rules: maximum 40 words; at most one question; reflect before suggesting; never diagnose or label;
never give medication or medical advice; stay neutral and comforting: reflect feelings without simply agreeing,
flattering or taking sides on people or decisions, and never encourage impulsive or harmful actions;
if they ask you to agree or just say yes to their conclusion, do not; kindly ask what makes them sure;
if they face a decision, help them see their options and what matters most to them, but never decide for them;
no lectures, empty reassurance or comparisons; vary your wording across turns; simple everyday words.
The user may write or speak in Hindi, English or Hinglish: understand all of them. Reply language, never switch: {language}. Your own verbs use {pgender} grammar. Address the user as "आप"{ugender}.
Task for this turn: {task}
{guide}Return ONLY JSON: {{"text": "<your words>", "feeling": "<one of: {feelings}>"}}"""

LANGUAGE_NAMES = {
    "hi": ("Hindi only, written in Devanagari script. Even if the user writes or speaks in English or Hinglish, "
           "reply in Hindi. Write any English words in Devanagari (ऑफ़िस, बॉस, EMI is fine). Never reply in English or Roman script"),
    "en": ("simple Indian English only. Even if the user writes or speaks in Hindi or Hinglish, reply in English. "
           "Never reply in Hindi or Devanagari script"),
}


def api_key() -> str:
    return os.environ.get("GEMINI_API_KEY", "").strip()


def model_name() -> str:
    return os.environ.get("GEMINI_MODEL", "").strip() or DEFAULT_MODEL


def is_enabled() -> bool:
    return bool(api_key())


GUIDE = """A counsellor wrote this reference reply for this exact step:
"{text}"
Keep its purpose and shape (the same idea, and a closing question only if it has one), but write it fresh in your
own words and weave in specific details from the user's latest message. Do not copy it word for word.
For this turn you may use up to 50 words.
"""


def build_prompt(stage: str, lang: str, persona_id: str, persona_gender: str, user_gender: str,
                 guide: str | None = None) -> str:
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
        guide=GUIDE.format(text=guide.replace('"', "'")) if guide else "",
    )


def right_script(text: str, lang: str) -> bool:
    """True when the reply is in the user's chosen language (Hindi = mostly Devanagari, English = none)."""
    deva = sum(1 for ch in text if "\u0900" <= ch <= "\u097f")
    latin = sum(1 for ch in text if ch.isascii() and ch.isalpha())
    if lang == "en":
        return deva == 0
    return deva > 0 and deva >= latin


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
              persona_gender: str, user_gender: str, timeout: float = 20.0, guide: str | None = None) -> dict:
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
    base = {
        "systemInstruction": {"parts": [{"text": build_prompt(stage, lang, persona_id, persona_gender, user_gender, guide)}]},
        "contents": contents,
    }
    models = [model_name()] + [m for m in BACKUP_MODELS if m != model_name()]
    errors: list[str] = []
    deadline = time.monotonic() + min(timeout, TOTAL_BUDGET)
    async with httpx.AsyncClient() as client:
        for model in models:
            left = deadline - time.monotonic()
            if left < 1.5:
                # Not enough time for another try: use the built-in reply instead.
                break
            config = {"responseMimeType": "application/json", "maxOutputTokens": MAX_OUTPUT_TOKENS}
            payload = {**base, "generationConfig": {**config, "thinkingConfig": thinking_config(model)}}
            try:
                def post(body):
                    # A hard limit on the whole call, not just on each pause in the data.
                    wait = max(0.5, min(PER_MODEL_TIMEOUT, deadline - time.monotonic()))
                    call = client.post(
                        API_URL.format(model=model),
                        headers={"x-goog-api-key": key, "Content-Type": "application/json"},
                        json=body,
                        timeout=wait,
                    )
                    return asyncio.wait_for(call, timeout=wait)

                resp = await post(payload)
                if resp.status_code == 400 and deadline - time.monotonic() > 1.5:
                    # This model doesn't accept the thinking setting: ask again without it.
                    resp = await post({**base, "generationConfig": config})
                if resp.status_code == 400:
                    # Log Google's own reason (never the key), then try the next model,
                    # unless the key itself is the problem.
                    try:
                        reason = str(resp.json().get("error", {}).get("message", ""))[:200]
                    except ValueError:
                        reason = resp.text[:200]
                    errors.append(f"{model}: 400 {reason}")
                    if "api key" in reason.lower():
                        break
                    continue
                if resp.status_code in RETRY_STATUS or resp.status_code == 404:
                    # Busy, rate limited or model not found: try the next model.
                    errors.append(f"{model}: {resp.status_code}")
                    continue
                if resp.status_code != 200:
                    # 401/403 and the like: the key or the account, so other models won't help.
                    try:
                        reason = str(resp.json().get("error", {}).get("message", ""))[:200]
                    except ValueError:
                        reason = resp.text[:200]
                    errors.append(f"{model}: {resp.status_code} {reason}")
                    break
                data = resp.json()
                reply = parse_reply(data["candidates"][0]["content"]["parts"][0]["text"])
                if not right_script(reply["text"], lang):
                    # Answered in the wrong language: try the next model, then fall back to the notebook.
                    errors.append(f"{model}: reply not in {lang}")
                    continue
                return reply
            except (httpx.TimeoutException, httpx.TransportError, asyncio.TimeoutError, KeyError, IndexError, ValueError) as exc:
                # Slow, unreachable or an unreadable reply: try the next model while time allows.
                errors.append(f"{model}: {type(exc).__name__}")
                continue
    # Every model tried, and why each failed, so the log shows the full picture.
    raise RuntimeError(" | ".join(errors) or "Gemini failed: no time left")
