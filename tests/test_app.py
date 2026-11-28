import json
import random
import re
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app import notebook
from app.gemini import build_prompt, parse_reply
from app.main import app

ROOT = Path(__file__).resolve().parent.parent


@pytest.fixture(autouse=True)
def no_keys(monkeypatch):
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    monkeypatch.delenv("WISPR_API_KEY", raising=False)
    monkeypatch.delenv("SARVAM_API_KEY", raising=False)
    monkeypatch.delenv("ELEVENLABS_API_KEY", raising=False)


client = TestClient(app)


# ---------- the app starts without keys ----------
def test_main_screen_loads_without_keys():
    res = client.get("/")
    assert res.status_code == 200
    assert "Saathi" in res.text


def test_health_reports_no_keys():
    data = client.get("/api/health").json()
    assert data["ai_enabled"] is False and data["wispr_enabled"] is False


def test_static_files_served():
    for path in ["/app.js", "/engine.js", "/engine-data.js", "/recorder.js", "/style.css", "/favicon.svg", "/manifest.webmanifest"]:
        assert client.get(path).status_code == 200, path


def test_transcribe_without_key_says_key_not_set():
    res = client.post("/api/transcribe", json={"audio_b64": "UklGRiQAAABXQVZF", "lang": "hi"})
    assert res.status_code == 503
    assert "key not set" in res.json()["detail"]


# ---------- conversation turns ----------
def turn(**kw):
    body = {"stage": "reflect", "message": "", "lang": "hi"}
    body.update(kw)
    return client.post("/api/turn", json=body).json()


def test_reflect_without_key_uses_notebook_and_notice():
    data = turn(message="office ka bahut tension hai", lang="en")
    assert data["source"] == "scripted"
    assert "key not set" in data["notice"]
    assert data["feeling"] in ("stress", "burnout")
    assert data["text"].endswith("?")


def test_explore_and_summary():
    assert turn(stage="explore", message="neend nahi aati")["feeling"] == "sleep"
    s = turn(stage="summary", message="ghar wale shaadi ke liye taane maarte hain", lang="en")
    assert s["text"] == "pressure at home"


def test_topic_used_when_no_feeling_words():
    assert turn(message="hmm", topic="grief")["feeling"] == "grief"


@pytest.mark.parametrize("text", ["I want to die", "मैं आत्महत्या के बारे में सोच रहा हूँ", "sab khatam kar dungi", "I can't go on"])
def test_strong_crisis(text):
    data = turn(message=text)
    assert data["crisis"] == "strong"
    assert "14416" in data["text"]


@pytest.mark.parametrize("text", ["mujhe lagta hai main bojh hoon", "kisi ko farak nahi padega", "I feel hopeless"])
def test_soft_crisis_asks_safety_question(text):
    data = turn(message=text)
    assert data["crisis"] == "soft"


def test_validation():
    assert client.post("/api/turn", json={"stage": "nope"}).status_code == 422


# ---------- feelings ----------
@pytest.mark.parametrize("text,feeling", [
    ("bahut tension hai", "stress"),
    ("bechaini ho rahi hai", "anxiety"),
    ("baichaini", "anxiety"),
    ("aaj mood off hai", "sadness"),
    ("log kya kahenge", "family"),
    ("dil toot gaya", "breakup"),
    ("papa guzar gaye", "grief"),
    ("main kisi kaam ka nahi", "selfworth"),
    ("EMI aur karza", "money"),
    ("aaj achha lag raha hai", "good"),
    ("dimaag chalta rehta hai", "overthinking"),
    ("NEET ka result", "exams"),
    ("मुझे बहुत गुस्सा आ रहा है", "anger"),
])
def test_detect_feelings(text, feeling):
    assert notebook.detect_feelings(text)[0] == feeling


@pytest.mark.parametrize("text", ["I am not stressed anymore", "downloading crypto", "hello"])
def test_no_false_matches(text):
    assert notebook.detect_feelings(text) == []


# ---------- notebook quality ----------
def test_every_feeling_is_complete():
    nb = notebook.load()
    for fid, f in nb["feelings"].items():
        for key in ("reflections", "explore"):
            for lang in ("hi", "en"):
                assert len(f[key][lang]) >= 3, (fid, key, lang)
        assert len(f["tools"]) == 2 and all(t in nb["tools"] for t in f["tools"]), fid
        assert f["summary"]["hi"] and f["small_step"]["en"], fid
    assert len(nb["feelings"]) == 15


def test_every_token_is_defined():
    nb = notebook.load()
    known = set(nb["tokens"]["persona"]) | set(nb["tokens"]["user"]) | {"name", "summary", "echo"}
    found = set(re.findall(r"\{(\w+)\}", json.dumps(nb, ensure_ascii=False)))
    assert found <= known, found - known


def test_gender_tokens():
    text = "मैं समझ {gaya}। आप थक {gaye} हैं।"
    assert notebook.fill(text, "f", "woman") == "मैं समझ गई। आप थक गईं हैं।"
    assert notebook.fill(text, "m", "man") == "मैं समझ गया। आप थक गए हैं।"
    assert notebook.fill(text, "f", "neutral") == "मैं समझ गई। आप थक गए हैं।"


def test_reflections_do_not_repeat_until_used_up():
    used = []
    for _ in range(3):
        r = notebook.scripted_turn("reflect", "tension", "en", used=used, rng=random.Random(1))
        assert r["raw"] not in used
        used.append(r["raw"])


def test_personas_have_both_names():
    for p in notebook.load()["personas"].values():
        assert p["names"]["f"] and p["names"]["m"] and p["names_hi"]["f"]


def test_ai_prompt_includes_rules_and_persona():
    prompt = build_prompt("reflect", "hi", "arjun", "m", "woman")
    assert "Arjun" in prompt and "40 words" in prompt and "feminine verb forms" in prompt


def test_parse_reply():
    assert parse_reply('```json\n{"text": "नमस्ते", "feeling": "weird"}\n```') == {"text": "नमस्ते", "feeling": "general"}


def test_browser_copy_of_notebook_is_up_to_date():
    from tools.export_engine_data import OUT, build
    assert Path(OUT).read_text(encoding="utf-8") == build(), "Run: python tools/export_engine_data.py"


def test_tools_have_no_unfilled_tokens():
    nb = notebook.load()
    for tid in nb["tools"]:
        for pgx in ("f", "m"):
            for ugx in ("woman", "man", "neutral"):
                tool = notebook.tool(tid, "hi", pgx, ugx)
                text = " ".join([tool["title"], tool["why"], *tool["steps"], *tool.get("examples", []), *tool.get("options", [])])
                assert not re.search(r"\{\w+\}", text), (tid, pgx, ugx)


def test_speak_without_key_says_key_not_set():
    res = client.post("/api/speak", json={"text": "नमस्ते", "lang": "hi", "gender": "f"})
    assert res.status_code == 503
    assert client.get("/api/health").json()["voice"] is None


def test_voice_provider_prefers_sarvam(monkeypatch):
    from app import voice
    monkeypatch.setenv("ELEVENLABS_API_KEY", "x")
    assert voice.provider() == "elevenlabs"
    monkeypatch.setenv("SARVAM_API_KEY", "y")
    assert voice.provider() == "sarvam"


def test_speak_returns_audio_when_voice_works(monkeypatch):
    from app import voice

    async def fake(text, lang, gender):
        assert gender == "m" and lang == "hi"
        return b"RIFFfake", "audio/wav"

    monkeypatch.setenv("SARVAM_API_KEY", "y")
    monkeypatch.setattr(voice, "synthesize", fake)
    res = client.post("/api/speak", json={"text": "नमस्ते", "lang": "hi", "gender": "m"})
    assert res.status_code == 200
    assert res.headers["content-type"] == "audio/wav" and res.content == b"RIFFfake"


def test_later_turns_echo_words_and_never_repeat():
    used, texts = [], []
    msg = ["ghar wale shaadi ke liye pressure de rahe hain", "mummy roz poochti hai", "do saal se yahi chal raha hai", "mujhe abhi shaadi nahi karni"]
    current = None
    for i, m in enumerate(msg, 1):
        r = notebook.scripted_turn("reflect", m, "hi", topic="family", user_gender="woman", used=used, turn=i, current=current)
        current = r["feeling"]
        used.append(r["raw"])
        texts.append(r["text"])
    assert len(set(texts)) == len(texts)
    assert "mummy roz poochti hai" in texts[1]


def test_explore_runs_out_instead_of_repeating():
    used = []
    for _ in range(12):
        r = notebook.scripted_turn("explore", "hmm", "en", topic="sleep", used=used)
        assert not r.get("exhausted")
        used.append(r["raw"])
    assert notebook.scripted_turn("explore", "hmm", "en", topic="sleep", used=used)["exhausted"] is True


def test_tool_kinds_have_their_data():
    nb = notebook.load()
    for tid, t in nb["tools"].items():
        k = t["kind"]
        if k == "breathing":
            assert t["plan"] and t["cycles"], tid
        if k == "guided":
            assert len(t["seconds"]) == len(t["steps"]["hi"]) == len(t["steps"]["en"]), tid
        if k == "count":
            assert len(t["counts"]) == len(t["steps"]["hi"]), tid
        if k == "choose":
            assert len(t["options"]["hi"]) == len(t["options"]["en"]) >= 4, tid
    assert len(nb["tools"]) >= 19
