"""The notebook: Saathi's built in replies, loaded from data/notebook.json.

Used whenever no AI key is set (this is what the judges see) and as the
safety net if the AI fails. The same JSON file is also shipped to the
browser (static/engine-data.js) so the app keeps working offline.

Gender tokens
  Hindi verbs change with gender. Lines in the notebook contain tokens:
  {raha}, {sakta}, {chahta}, {gaya}, {paya}...  follow the COMPANION's gender
  {rahe}, {sakte}, {te}, {gaye}, {aaye}...      follow the USER's gender
  (woman / man / neutral when not stated).
"""

from __future__ import annotations

import json
import random
import re
from functools import lru_cache
from pathlib import Path

NOTEBOOK_PATH = Path(__file__).resolve().parent.parent / "data" / "notebook.json"

STAGES = ("reflect", "explore", "summary")
_NEGATION = re.compile(r"\b(not|no longer|never|isn't|aren't|wasn't|don't|didn't)\s+(\w+\s+)?$", re.I)


@lru_cache(maxsize=1)
def load() -> dict:
    return json.loads(NOTEBOOK_PATH.read_text(encoding="utf-8"))


def normalise_lang(lang: str | None) -> str:
    return "en" if lang == "en" else "hi"


# ---------------------------------------------------------------- tokens
def fill(text: str, persona_gender: str = "f", user_gender: str = "neutral", **values) -> str:
    """Replace gender tokens and {name}/{summary} style placeholders."""
    nb = load()
    p_idx = 1 if persona_gender == "f" else 0
    u_idx = {"man": 0, "woman": 1}.get(user_gender, 2)

    def sub(match: re.Match) -> str:
        key = match.group(1)
        if key in nb["tokens"]["persona"]:
            return nb["tokens"]["persona"][key][p_idx]
        if key in nb["tokens"]["user"]:
            return nb["tokens"]["user"][key][u_idx]
        if key in values:
            return str(values[key])
        return match.group(0)

    return re.sub(r"\{(\w+)\}", sub, text)


# ---------------------------------------------------------------- safety
@lru_cache(maxsize=1)
def _crisis_res() -> tuple[re.Pattern, re.Pattern]:
    c = load()["crisis"]
    return re.compile("|".join(c["strong"]), re.I), re.compile("|".join(c["soft"]), re.I)


def crisis_level(text: str) -> str | None:
    """'strong' = clear risk (show helplines now), 'soft' = ask the safety question."""
    strong, soft = _crisis_res()
    text = text or ""
    if strong.search(text):
        return "strong"
    if soft.search(text):
        return "soft"
    return None


# ---------------------------------------------------------------- feelings
def _matches(word: str, text: str) -> bool:
    if re.search(r"[a-z]", word):
        m = re.search(r"\b" + re.escape(word) + r"\b", text)
        if not m:
            return False
        # Skip English negations such as "not stressed" or "no longer anxious".
        return not _NEGATION.search(text[: m.start()])
    return word in text


def detect_feelings(text: str) -> list[str]:
    """Feelings found in the text, strongest first (may be empty)."""
    lower = (text or "").lower()
    scores = {}
    for fid, f in load()["feelings"].items():
        # Phrases ("guzar gaye") are more specific than single words ("papa"), so weigh them more.
        score = sum(1 + w.count(" ") for w in f["words"] if _matches(w.lower(), lower))
        if score:
            scores[fid] = score
    return sorted(scores, key=lambda k: -scores[k])


def feeling_block(feeling: str | None) -> dict:
    nb = load()
    return nb["feelings"].get(feeling or "", nb["general"])


def tool(tool_id: str, lang: str, persona_gender: str = "f", user_gender: str = "neutral") -> dict:
    t = load()["tools"][tool_id]
    lang = normalise_lang(lang)
    f = lambda x: fill(x, persona_gender, user_gender)  # noqa: E731
    out = {
        "id": tool_id,
        "kind": t["kind"],
        "minutes": t["minutes"],
        "title": f(t["title"][lang]),
        "why": f(t["why"][lang]),
        "steps": [f(s) for s in t["steps"][lang]],
    }
    if "plan" in t:  # breathing: [label, seconds, phase] per step, repeated `cycles` times
        out["plan"] = [[step[0 if lang == "hi" else 1], step[2], step[3]] for step in t["plan"]]
        out["cycles"] = t["cycles"]
    for key in ("seconds", "counts", "say_steps"):
        if key in t:
            out[key] = t[key]
    for key in ("examples", "options"):
        if key in t:
            out[key] = [f(x) for x in t[key][lang]]
    return out


def tools_for(feeling: str | None, lang: str, persona_gender: str = "f", user_gender: str = "neutral") -> list[dict]:
    return [tool(tid, lang, persona_gender, user_gender) for tid in feeling_block(feeling)["tools"]]


def _fresh(options: list[str], used: list[str], rng) -> str | None:
    """A line not used yet in this conversation, or None when all are used."""
    fresh = [o for o in options if o not in used]
    return rng.choice(fresh) if fresh else None


def echo_of(message: str, max_words: int = 10) -> str:
    """The person's own words, trimmed, to repeat back gently."""
    words = (message or "").strip().strip("।.!?,").split()
    short = " ".join(words[:max_words])
    return short + ("..." if len(words) > max_words else "")


# ---------------------------------------------------------------- a turn
def scripted_turn(
    stage: str,
    message: str,
    lang: str = "hi",
    topic: str | None = None,
    persona_gender: str = "f",
    user_gender: str = "neutral",
    used: list[str] | None = None,
    rng: random.Random | None = None,
    turn: int = 1,
    current: str | None = None,
) -> dict:
    """Text for one step of the conversation, from the notebook.

    reflect: first turn (or a new feeling) -> a reflection for that feeling;
             later turns -> repeat the person's own words back (follow up).
    explore: an unused question for the feeling, then a general one; when all
             are used, returns exhausted=True so the app moves to the exercise.
    Lines are never repeated within a conversation.
    """
    lang = normalise_lang(lang)
    rng = rng or random
    used = used or []
    level = crisis_level(message)
    nb = load()
    if level == "strong":
        return {"text": fill(nb["crisis"]["reply"][lang], persona_gender, user_gender), "crisis": "strong", "feeling": "crisis"}
    if level == "soft":
        q = fill(nb["crisis"]["safety_question"][lang], persona_gender, user_gender)
        return {"text": q, "crisis": "soft", "feeling": "crisis"}

    found = detect_feelings(message)
    feeling = found[0] if found else (current or (topic if topic in nb["feelings"] else None))
    block = feeling_block(feeling)
    values = {"echo": echo_of(message)}

    raw = None
    if stage == "summary":
        raw = block["summary"][lang]
    elif stage == "reflect":
        new_feeling = bool(found) and found[0] != current
        if turn <= 1 or new_feeling:
            raw = _fresh(block["reflections"][lang], used, rng)
        if raw is None:
            raw = _fresh(nb["follow_up"][lang], used, rng)
        if raw is None:
            raw = _fresh(block["reflections"][lang], used, rng) or rng.choice(nb["follow_up"][lang])
    else:  # explore
        raw = (
            _fresh(block["explore"][lang], used, rng)
            or _fresh(nb["deepen"][lang], used, rng)
            or _fresh(nb["general"]["explore"][lang], used, rng)
        )
        if raw is None:
            return {"text": None, "raw": None, "crisis": None, "feeling": feeling or "general", "exhausted": True}
    return {
        "text": fill(raw, persona_gender, user_gender, **values),
        "raw": raw,
        "crisis": None,
        "feeling": feeling or "general",
        "also": found[1:3],
    }


def line(key: str, lang: str, persona_gender: str = "f", user_gender: str = "neutral", **values) -> str:
    return fill(load()["lines"][key][normalise_lang(lang)], persona_gender, user_gender, **values)


def small_step(feeling: str | None, lang: str, user_gender: str = "neutral") -> str:
    return fill(feeling_block(feeling)["small_step"][normalise_lang(lang)], "f", user_gender)
