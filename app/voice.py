"""Natural speaking voice (text to speech). Optional.

Saathi speaks its replies with the browser's built in voice by default.
With a key set, it uses a natural Indian voice instead:
  SARVAM_API_KEY      -> Sarvam Bulbul (https://docs.sarvam.ai), preferred
  ELEVENLABS_API_KEY  -> ElevenLabs (https://elevenlabs.io/docs)
If the call fails, the browser falls back to its built in voice.
Female or male voice follows the chosen companion.
"""

from __future__ import annotations

import base64
import os

import httpx

MAX_CHARS = 2500

SARVAM_URL = "https://api.sarvam.ai/text-to-speech"
ELEVEN_URL = "https://api.elevenlabs.io/v1/text-to-speech/{voice_id}"


def _env(name: str, default: str = "") -> str:
    return os.environ.get(name, "").strip() or default


def provider() -> str | None:
    if _env("SARVAM_API_KEY"):
        return "sarvam"
    if _env("ELEVENLABS_API_KEY"):
        return "elevenlabs"
    return None


def is_enabled() -> bool:
    return provider() is not None


async def synthesize(text: str, lang: str, gender: str, timeout: float = 25.0) -> tuple[bytes, str]:
    """Return (audio bytes, mime type). Raises on any failure."""
    text = (text or "").strip()[:MAX_CHARS]
    if not text:
        raise ValueError("empty text")
    which = provider()
    async with httpx.AsyncClient(timeout=timeout) as client:
        if which == "sarvam":
            speaker = _env("SARVAM_SPEAKER_F", "priya") if gender == "f" else _env("SARVAM_SPEAKER_M", "shubh")
            resp = await client.post(
                SARVAM_URL,
                headers={"api-subscription-key": _env("SARVAM_API_KEY"), "Content-Type": "application/json"},
                json={
                    "text": text,
                    "target_language_code": "en-IN" if lang == "en" else "hi-IN",
                    "speaker": speaker,
                    "model": _env("SARVAM_MODEL", "bulbul:v3"),
                },
            )
            resp.raise_for_status()
            audios = resp.json().get("audios") or []
            if not audios:
                raise ValueError("no audio returned")
            return base64.b64decode("".join(audios)), "audio/wav"

        if which == "elevenlabs":
            voice_id = _env("ELEVENLABS_VOICE_F", "21m00Tcm4TlvDq8ikWAM") if gender == "f" else _env("ELEVENLABS_VOICE_M", "JBFqnCBsd6RMkjVDRZzb")
            resp = await client.post(
                ELEVEN_URL.format(voice_id=voice_id),
                headers={"xi-api-key": _env("ELEVENLABS_API_KEY"), "Content-Type": "application/json", "Accept": "audio/mpeg"},
                json={"text": text, "model_id": _env("ELEVENLABS_MODEL", "eleven_multilingual_v2")},
            )
            resp.raise_for_status()
            return resp.content, "audio/mpeg"

    raise RuntimeError("No voice key set")
