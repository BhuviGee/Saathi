"""Wispr Flow speech to text (the "ears").

Docs: https://api-docs.wisprflow.ai/  (REST, API key auth)
The browser records the voice note, converts it to 16 kHz WAV and sends it
here as base64. Without WISPR_API_KEY the browser uses its own built in
speech recognition instead, so the app still works for judges with no keys.
"""

from __future__ import annotations

import os

import httpx

API_URL = "https://platform-api.wisprflow.ai/api/v1/dash/api"
MAX_B64_CHARS = 34_000_000  # about 25 MB of audio, the API limit


def api_key() -> str:
    return os.environ.get("WISPR_API_KEY", "").strip()


def is_enabled() -> bool:
    return bool(api_key())


async def transcribe(audio_b64: str, lang: str, timeout: float = 30.0) -> dict:
    """Return {"text", "detected_language"}. Raises on any failure."""
    key = api_key()
    if not key:
        raise RuntimeError("WISPR_API_KEY not set")
    if len(audio_b64) > MAX_B64_CHARS:
        raise ValueError("audio too large")
    payload = {
        "audio": audio_b64,
        # Hindi users mix English freely, so allow both.
        "language": ["hi", "en"] if lang == "hi" else ["en", "hi"],
        "context": {"app": {"type": "ai"}},
    }
    async with httpx.AsyncClient(timeout=timeout) as client:
        resp = await client.post(
            API_URL,
            headers={"Authorization": f"Bearer {key}", "Content-Type": "application/json"},
            json=payload,
        )
        resp.raise_for_status()
        data = resp.json()
    return {"text": str(data.get("text", "")).strip(), "detected_language": data.get("detected_language")}
