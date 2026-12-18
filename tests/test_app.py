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
    known = set(nb["tokens"]["persona"]) | set(nb["tokens"]["user"]) | {"name", "summary", "echo", "start", "end"}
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
        if k == "tone":
            assert t["sounds"] and all(s["hz"] > 0 and s["label"]["hi"] and s["label"]["en"] for s in t["sounds"]), tid
    assert len(nb["tools"]) >= 19


def _scene_variant(key, text, scene="work"):
    sc = notebook.load()["scenes"][scene][key]
    lower = text.lower()
    for i, v in enumerate(sc.get("variants", [])):
        if any(notebook._matches(w.lower(), lower) for w in v["words"]):
            return i
    return None


def test_demo_scene_picks_the_specific_replies():
    # The demo script lines, as Wispr Flow might write them (Hinglish and Hindi).
    assert _scene_variant("reflect1", "Office mein bahut pressure hai, boss roz deadline badha deta hai, aur ab layoff ki baat chal rahi hai") == 0
    assert _scene_variant("reflect1", "ऑफ़िस में छँटनी की बातें चल रही हैं") == 0
    assert _scene_variant("reflect2", "Naukri jaane ka darr, ghar ki EMI hai, mummy papa mujh par depend hain") == 0
    assert _scene_variant("reflect2", "boss sabke saamne chilla deta hai") == 1
    assert _scene_variant("reflect2", "bas darr lagta hai aage kya hoga") == 2


def test_scene_lines_complete_in_both_languages():
    for name in ("work", "relationship"):
        sc = notebook.load()["scenes"][name]
        for key in ("reflect1", "reflect2"):
            for v in sc[key]["variants"] + [sc[key]["default"]]:
                assert v["hi"] and v["en"]
        for key in ("explore1", "offer", "after_tool", "after_tool_reflect", "summary", "small_step"):
            assert sc[key]["hi"] and sc[key]["en"], key
        assert all(t in notebook.load()["tools"] for t in sc["tools"])


def test_relationship_scene_matches_the_finale_demo_line():
    sc = notebook.load()["scenes"]["relationship"]
    demo = "Mera boyfriend kal se mere messages ka reply nahi kar raha. Mujhe lagta hai woh mujhse bore ho gaya hai."
    demo_hi = "मेरा बॉयफ्रेंड कल से मेरे मैसेज का रिप्लाई नहीं कर रहा। मुझे लगता है वो मुझसे बोर हो गया है।"
    for text in (demo, demo_hi):
        assert any(notebook._matches(w.lower(), text.lower()) for w in sc["trigger"])
        assert _scene_variant("reflect1", text, "relationship") == 0  # the "lost interest" line
    assert _scene_variant("reflect1", "my girlfriend hasn't replied since yesterday", "relationship") == 1
    assert _scene_variant("reflect1", "kal humara bahut jhagda hua", "relationship") == 2
    assert _scene_variant("reflect2", "pata nahi kya hua", "relationship") == 1
    assert _scene_variant("reflect2", "darr lagta hai main use kho dungi", "relationship") == 2
    # The work scene still wins for work messages.
    work = notebook.load()["scenes"]["work"]
    assert any(notebook._matches(w.lower(), "boss roz deadline badha deta hai") for w in work["trigger"])


# ---------- Sarvam speech to text and guided Gemini (29 Nov) ----------
def test_health_names_speech_engine(monkeypatch):
    assert client.get("/api/health").json()["stt"] is None
    monkeypatch.setenv("SARVAM_API_KEY", "test")
    assert client.get("/api/health").json()["stt"] == "sarvam"
    monkeypatch.setenv("WISPR_API_KEY", "test")
    assert client.get("/api/health").json()["stt"] == "wispr"


def test_transcribe_uses_sarvam_when_only_sarvam_key(monkeypatch):
    from app import sarvam_stt

    monkeypatch.setenv("SARVAM_API_KEY", "test")

    async def fake(audio_b64, lang):
        return {"text": "ऑफिस में बहुत प्रेशर है", "detected_language": "hi"}

    monkeypatch.setattr(sarvam_stt, "transcribe", fake)
    res = client.post("/api/transcribe", json={"audio_b64": "UklGRiQAAABXQVZF", "lang": "hi"})
    assert res.status_code == 200
    assert res.json()["engine"] == "sarvam_stt" and "प्रेशर" in res.json()["text"]


def test_transcribe_falls_back_from_wispr_to_sarvam(monkeypatch):
    from app import sarvam_stt, wispr

    monkeypatch.setenv("WISPR_API_KEY", "test")
    monkeypatch.setenv("SARVAM_API_KEY", "test")

    async def broken(audio_b64, lang):
        raise RuntimeError("down")

    async def fake(audio_b64, lang):
        return {"text": "hello", "detected_language": "en"}

    monkeypatch.setattr(wispr, "transcribe", broken)
    monkeypatch.setattr(sarvam_stt, "transcribe", fake)
    res = client.post("/api/transcribe", json={"audio_b64": "UklGRiQAAABXQVZF", "lang": "en"})
    assert res.status_code == 200 and res.json()["engine"] == "sarvam_stt"


def test_guide_line_returned_without_ai_key():
    data = turn(message="layoff ki baat", guide="Hand-written line.")
    assert data["text"] == "Hand-written line." and data["source"] == "scripted"


def test_guide_line_used_when_gemini_fails(monkeypatch):
    from app import gemini

    monkeypatch.setenv("GEMINI_API_KEY", "test")

    async def broken(*a, **k):
        raise RuntimeError("quota")

    monkeypatch.setattr(gemini, "ask", broken)
    data = turn(message="layoff ki baat", guide="Hand-written line.")
    assert data["text"] == "Hand-written line." and data["notice"]


def test_guide_passed_to_gemini_prompt():
    prompt = build_prompt("reflect", "hi", "zoya", "f", "woman", guide='Squeezed from "two" sides.')
    assert "Squeezed from 'two' sides." in prompt and "own words" in prompt
    assert "reference reply" not in build_prompt("reflect", "hi", "zoya", "f", "woman")


def test_crisis_beats_guide(monkeypatch):
    data = turn(message="main mar jaana chahti hoon", guide="Hand-written line.")
    assert data["text"] != "Hand-written line." and data["crisis"]


def test_gemini_tries_backup_model_when_busy(monkeypatch):
    import asyncio
    import httpx
    from app import gemini

    monkeypatch.setenv("GEMINI_API_KEY", "test")
    seen = []

    def handler(request):
        model = request.url.path.split("/")[-1].split(":")[0]
        seen.append(model)
        if model == "gemini-3.5-flash-lite":
            return httpx.Response(503, json={})
        return httpx.Response(200, json={"candidates": [{"content": {"parts": [{"text": '{"text": "ठीक है", "feeling": "burnout"}'}]}}]})

    monkeypatch.delenv("GEMINI_MODEL", raising=False)
    real = httpx.AsyncClient
    monkeypatch.setattr(gemini.httpx, "AsyncClient", lambda **kw: real(transport=httpx.MockTransport(handler), **kw))
    out = asyncio.run(gemini.ask("reflect", "office", "hi", [], "zoya", "f", "woman"))
    assert out["text"] == "ठीक है" and seen[:2] == ["gemini-3.5-flash-lite", "gemini-3.1-flash-lite"]


def test_gemini_asks_for_quick_replies_and_retries_without_thinking(monkeypatch):
    import asyncio
    import json as _json
    import httpx
    from app import gemini

    monkeypatch.setenv("GEMINI_API_KEY", "test")
    monkeypatch.delenv("GEMINI_MODEL", raising=False)
    bodies = []

    def handler(request):
        body = _json.loads(request.content)
        bodies.append(body)
        if "thinkingConfig" in body["generationConfig"]:
            return httpx.Response(400, json={})
        return httpx.Response(200, json={"candidates": [{"content": {"parts": [{"text": '{"text": "ठीक है", "feeling": "general"}'}]}}]})

    real = httpx.AsyncClient
    monkeypatch.setattr(gemini.httpx, "AsyncClient", lambda **kw: real(transport=httpx.MockTransport(handler), **kw))
    out = asyncio.run(gemini.ask("reflect", "office", "hi", [], "zoya", "f", "woman"))
    assert out["text"] == "ठीक है"
    assert bodies[0]["generationConfig"]["thinkingConfig"] == {"thinkingLevel": "minimal"}
    assert bodies[0]["generationConfig"]["maxOutputTokens"] == gemini.MAX_OUTPUT_TOKENS
    assert "thinkingConfig" not in bodies[1]["generationConfig"]
    assert gemini.thinking_config("gemini-2.5-flash") == {"thinkingBudget": 0}


def test_gemini_gives_up_within_time_budget(monkeypatch):
    import asyncio
    import time
    import httpx
    from app import gemini

    monkeypatch.setenv("GEMINI_API_KEY", "test")
    monkeypatch.setattr(gemini, "TOTAL_BUDGET", 2.0)
    monkeypatch.setattr(gemini, "PER_MODEL_TIMEOUT", 0.5)

    async def slow(request):
        await asyncio.sleep(5)
        return httpx.Response(200, json={})

    real = httpx.AsyncClient
    monkeypatch.setattr(gemini.httpx, "AsyncClient", lambda **kw: real(transport=httpx.MockTransport(slow), **kw))
    start = time.monotonic()
    try:
        asyncio.run(gemini.ask("reflect", "office", "hi", [], "zoya", "f", "woman"))
        raised = False
    except Exception:
        raised = True
    assert raised and time.monotonic() - start < 3.0


def test_after_stage_works_without_key_and_has_no_question_in_prompt():
    data = turn(stage="after", message="thoda halka laga")
    assert data["source"] == "scripted" and data["text"]
    assert "Do NOT ask any question" in build_prompt("after", "hi", "zoya", "f", "woman")


def test_prompt_forbids_medication_advice_and_sycophancy():
    prompt = build_prompt("reflect", "en", "zoya", "f", "woman")
    assert "never give medication or medical advice" in prompt
    assert "without simply agreeing" in prompt


def test_reply_language_never_switches():
    from app.gemini import right_script

    assert right_script("लगता है आप बहुत थकी हुई हैं। क्या मैंने सही समझा?", "hi")
    assert not right_script("It sounds like you are very tired. Did I get that right?", "hi")
    assert not right_script("Lagta hai aap bahut thaki hui hain", "hi")
    assert right_script("It sounds like work has been heavy. Is that right?", "en")
    assert not right_script("लगता है काम बहुत भारी है", "en")
    prompt = build_prompt("reflect", "hi", "zoya", "f", "woman")
    assert "never switch" in prompt and "Hinglish" in prompt


def test_wrong_language_reply_falls_back(monkeypatch):
    import asyncio
    import httpx
    from app import gemini

    monkeypatch.setenv("GEMINI_API_KEY", "test")

    def handler(request):
        return httpx.Response(200, json={"candidates": [{"content": {"parts": [{"text": '{"text": "That sounds hard.", "feeling": "stress"}'}]}}]})

    real = httpx.AsyncClient
    monkeypatch.setattr(gemini.httpx, "AsyncClient", lambda **kw: real(transport=httpx.MockTransport(handler), **kw))
    try:
        asyncio.run(gemini.ask("reflect", "office pressure", "hi", [], "zoya", "f", "woman"))
        raised = False
    except Exception:
        raised = True
    assert raised  # every model answered in English, so the app uses its Hindi notebook instead


# ---------- Decision helper (7 Dec) ----------
def test_decision_helper_exists_in_both_languages():
    nb = notebook.load()
    tool = nb["tools"]["think_through"]
    assert tool["kind"] == "write" and len(tool["steps"]["hi"]) == len(tool["steps"]["en"]) == 5
    assert nb["lines"]["offer_decide"]["hi"] and nb["lines"]["offer_decide"]["en"]


def test_decision_words_catch_hinglish_hindi_and_english():
    words = notebook.load()["decision_words"]

    def hit(text):
        return any(notebook._matches(w.lower(), text.lower()) for w in words)

    assert hit("Samajh nahi aa raha kya karun, job chhod du ya nahi")
    assert hit("मुझे समझ नहीं आ रहा कि क्या करूँ")
    assert hit("Should I move to Bangalore for this role?")
    assert not hit("Mera boyfriend kal se reply nahi kar raha")


def test_prompt_says_never_decide_for_them():
    from app import gemini

    assert "never decide for them" in gemini.RULES


# ---------- Voice speed, interrupting, exercise choice (8 Dec) ----------
def _app_js():
    from pathlib import Path

    return (Path(__file__).resolve().parent.parent / "static" / "app.js").read_text(encoding="utf-8")


def test_voice_speed_defaults_to_1_25_and_can_be_changed():
    js = _app_js()
    assert 'store.get("saathi.speed", 1.25)' in js
    assert "player.playbackRate = state.speed" in js and "u.rate = state.speed" in js
    assert "[0.75, 1, 1.25, 1.5]" in js


def test_new_message_stops_old_reply_and_answers_latest():
    js = _app_js()
    start = js.index("async function handleUser")
    body = js[start : start + 1500]
    assert "stopSpeaking();" in body and "conv.pending = { text, row }" in body
    assert "botRow(res.text, { silent: true })" in js


def test_exercises_follow_everything_said():
    js = _app_js()
    assert 'E.detectFeelings(conv.allUser.join(" "))' in js


def test_bad_request_tries_backup_model_and_logs_reason(monkeypatch):
    import asyncio
    import httpx
    from app import gemini

    calls = []

    def handler(request):
        model = request.url.path.split("/models/")[1].split(":")[0]
        calls.append(model)
        if len(calls) <= 2:
            return httpx.Response(400, json={"error": {"message": "Invalid value at 'generation_config'"}})
        body = {"candidates": [{"content": {"parts": [{"text": '{"text": "I hear you.", "feeling": "general"}'}]}}]}
        return httpx.Response(200, json=body)

    transport = httpx.MockTransport(handler)
    real = httpx.AsyncClient
    monkeypatch.setattr(gemini.httpx, "AsyncClient", lambda *a, **k: real(transport=transport))
    monkeypatch.setenv("GEMINI_API_KEY", "test")
    reply = asyncio.run(gemini.ask("reflect", "hello", "en", [], None, "f", "neutral"))
    assert reply["text"] == "I hear you." and len(set(calls)) == 2


def test_bad_key_stops_early_with_google_reason(monkeypatch):
    import asyncio
    import httpx
    import pytest
    from app import gemini

    def handler(request):
        return httpx.Response(400, json={"error": {"message": "API key not valid. Please pass a valid API key."}})

    transport = httpx.MockTransport(handler)
    real = httpx.AsyncClient
    monkeypatch.setattr(gemini.httpx, "AsyncClient", lambda *a, **k: real(transport=transport))
    monkeypatch.setenv("GEMINI_API_KEY", "test")
    with pytest.raises(RuntimeError, match="API key not valid"):
        asyncio.run(gemini.ask("reflect", "hello", "en", [], None, "f", "neutral"))


# ---------- Two companions per gender (9 Dec) ----------
def test_two_companions_each_with_a_female_and_male_name():
    nb = notebook.load()
    choices = nb["persona_choices"]
    assert len(choices) == 2
    for pid in choices:
        p = nb["personas"][pid]
        assert p["names"]["f"] and p["names"]["m"] and p["names_hi"]["f"] and p["names_hi"]["m"]
    # Between them, every topic on the topic screen has a suggested companion.
    topics = [t["id"] for t in nb["topics"]]
    covered = set(nb["personas"][choices[0]]["focus"]) | set(nb["personas"][choices[1]]["focus"])
    assert set(topics) <= covered


def test_companion_gender_matches_user_and_defaults_to_female():
    js = _app_js()
    assert 'draft.personaGender = draft.gender === "man" ? "m" : "f";' in js
    assert '["neutral", "Prefer not to say"]' in js and '"other"' not in js.split("genders:")[2][:120]



# ---------- Five simple topics (9 Dec) ----------
def test_five_topics_backed_by_survey():
    nb = notebook.load()
    assert [t["label"]["en"] for t in nb["topics"]] == ["Love", "Family", "Work/Money", "Studies", "Stress/Loneliness"]
    for t in nb["topics"]:
        assert t["label"]["hi"]
        assert t["feeling"] is None or t["feeling"] in nb["feelings"]


def test_tap_to_talk_with_pause():
    js = _app_js()
    # One tap starts, the next tap sends; no holding.
    assert "if (rec.active) return finishRecording();" in js
    assert 'mic.addEventListener("pointerup", releaseMic)' not in js
    assert "enterTapMode();" in js
    # Pause and resume, and paused time doesn't count towards the 30 seconds.
    assert '$("recPause").addEventListener("click", togglePause)' in js
    assert "function activeSeconds" in js and "if (rec.pausedAt) return;" in js
    rec_js = (ROOT / "static" / "recorder.js").read_text(encoding="utf-8")
    assert "pause() {" in rec_js and "resume() {" in rec_js and "if (this.paused) return;" in rec_js
    html = (ROOT / "static" / "index.html").read_text(encoding="utf-8")
    assert 'id="recPause"' in html
    assert 'id="recSend"' in html
    assert '$("recSend").addEventListener("click", () => finishRecording())' in js


# ---------- Tester feedback fixes (11 Dec) ----------
def test_voice_unlocks_on_first_tap_and_is_fetched_ahead():
    js = _app_js()
    assert "function unlockAudio" in js and 'addEventListener("pointerdown", unlockAudio' in js
    assert "function prefetchVoice" in js and "splitForSpeech(text).forEach" in js
    run_tool = js[js.index("function runTool"):]
    assert "prefetchVoice(" in run_tool[:1500]


def test_transcribing_shows_before_thinking_and_notes_cap_at_30_seconds():
    js = _app_js()
    assert 'typingRow("transcribe")' in js
    assert 'transcribing: "Transcribing your message"' in js
    assert "const MAX_SEC = 30;" in js


def test_columns_line_only_after_two_column_exercise():
    js = _app_js()
    assert 'toolId === "control_sort"' in js


def test_menu_shows_companions_in_both_voices():
    js = _app_js()
    assert "draft.showAll" in js and 'first === "f" ? "m" : "f"' in js
    assert "draft.personaGender = g;" in js


def test_check_in_tomorrow_offers_calendar_reminder():
    js = _app_js()
    assert "function remindTomorrow" in js and "calendar.google.com" in js and "BEGIN:VCALENDAR" in js


def test_exercises_always_reachable_and_faq_page_is_crawlable():
    from pathlib import Path
    import json, re

    root = Path(__file__).resolve().parent.parent / "static"
    html = (root / "index.html").read_text(encoding="utf-8")
    assert 'id="exercisesBtn"' in html and 'href="/faq.html"' in html
    faq = (root / "faq.html").read_text(encoding="utf-8")
    data = json.loads(re.search(r'application/ld\+json">(.*?)</script>', faq, re.S).group(1))
    assert data["@type"] == "FAQPage" and len(data["mainEntity"]) >= 20
    assert "14416" in faq
    assert (root / "robots.txt").exists() and (root / "sitemap.xml").exists()


def test_answer_by_voice_presses_buttons_and_opens_exercises():
    js = _app_js()
    assert "function choiceFromSpeech" in js and "lastChoice = box;" in js
    assert '"haan"' in js and '"thoda halka"' in js
    assert "function exerciseFromSpeech" in js and "function startExercise" in js
    hu = js[js.index("async function handleUser"):]
    # crisis words always skip the voice shortcuts
    assert "!E.crisisLevel(text)" in hu[:1500]


def test_returning_user_can_continue_or_start_afresh():
    js = _app_js()
    assert "function saveLastChat" in js and '"saathi.lastChat"' in js
    assert "function resumeLastChat" in js and "function freshStart" in js
    assert "startSession({ ask: true })" in js
    assert 'resumeAsk: "Welcome back. Shall we continue from our last conversation, or start afresh?"' in js


def test_music_sound_and_shrink_exercises():
    nb = notebook.load()
    assert nb["tools"]["music_breath"]["music"] is True and nb["tools"]["music_breath"]["kind"] == "breathing"
    assert nb["tools"]["calm_sound"]["kind"] == "tone"
    assert nb["tools"]["shrink_worry"]["kind"] == "shrink"
    js = _app_js()
    assert 'tool.kind === "tone"' in js and 'tool.kind === "shrink"' in js
    assert "calm.breathStart()" in js and "calm.stop();" in js
    for tid in ("music_breath", "calm_sound", "shrink_worry"):
        assert tid + ":" in js  # can be asked for by voice


def test_start_afresh_does_not_bring_up_last_chat():
    js = _app_js()
    assert '[t("resumeNo"), () => freshStart({ fresh: true }), "chip ghost"]' in js
    assert "startSession({ fresh: true });" in js
    assert 'if (opts.fresh) {' in js and 'E.line("fresh_start"' in js
    nb = notebook.load()
    assert "{summary}" not in nb["lines"]["fresh_start"]["en"] and "{summary}" not in nb["lines"]["fresh_start"]["hi"]


def test_after_exercise_asks_one_question():
    js = _app_js()
    # "Well done" and the question go out as one message, not two.
    assert 'botRow(`${E.line("tool_done", state.lang, pg(), ug())} ${ask}`, { mark: "calm" });' in js
    nb = notebook.load()
    assert "?" not in nb["lines"]["tool_done"]["en"] and "Pause" not in nb["lines"]["tool_done"]["en"]


def test_keep_talking_stays_for_eight_rounds():
    js = _app_js()
    assert "const KEEP_TALKING_ROUNDS = 8;" in js
    assert "if (conv.sinceOffer >= KEEP_TALKING_ROUNDS) return offer();" in js
    # Every "Keep talking" button switches this on.
    assert js.count("keepTalkingMode();") >= 3
