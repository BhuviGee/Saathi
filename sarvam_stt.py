"""Sarvam speech to text (the "ears" when no Wispr Flow key is set). Optional.

Docs: https://docs.sarvam.ai/api-reference-docs/speech-to-text/transcribe
Uses the same SARVAM_API_KEY as the Sarvam voice. Good with Hindi and
Hinglish. The REST endpoint is meant for notes under about 30 seconds;
longer or failed notes fall back to the browser's own recognition.
"""

from __future__ import annotations

import base64
import os

import httpx

API_URL = "https://api.sarvam.ai/speech-to-text"
LANG_CODES = {"hi": "hi-IN", "en": "en-IN"}


def api_key() -> str:
    return os.environ.get("SARVAM_API_KEY", "").strip()


def is_enabled() -> bool:
    return bool(api_key())


async def transcribe(audio_b64: str, lang: str, timeout: float = 12.0) -> dict:
    """Return {"text", "detected_language"}. Raises on any failure."""
    key = api_key()
    if not key:
        raise RuntimeError("SARVAM_API_KEY not set")
    audio = base64.b64decode(audio_b64)
    async with httpx.AsyncClient(timeout=timeout) as client:
        resp = await client.post(
            API_URL,
            headers={"api-subscription-key": key},
            files={"file": ("note.wav", audio, "audio/wav")},
            data={"language_code": LANG_CODES.get(lang, "hi-IN")},
        )
        resp.raise_for_status()
        data = resp.json()
    code = (data.get("language_code") or "").split("-")[0] or None
    return {"text": str(data.get("transcript", "")).strip(), "detected_language": code}
