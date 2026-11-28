# Saathi (साथी)

**A voice first, Hindi first AI companion for India. Not a doctor.**

Around 150 million Indians need mental health support, most care is in English and in metros, and typing feelings is hard. Saathi lets people speak a voice note in Hindi, Hinglish or English, feels heard ("Did I get that right?"), and leaves with one small exercise and one small step for tomorrow.

![Saathi screenshot](docs/screenshot.png)

## Run it (one command, no keys needed)

You need [Docker Desktop](https://www.docker.com/products/docker-desktop/).

```bash
docker compose up --build
```

Open **http://localhost:8000** in Chrome. Without keys the app shows a "Demo mode: key not set" message and uses its built in replies (the notebook) and the browser's speech recognition.

### Optional keys

Copy `.env.example` to `.env` and fill in either key, then run `docker compose up --build` again.

| Key | What it turns on |
|---|---|
| `WISPR_API_KEY` | [Wispr Flow](https://api-docs.wisprflow.ai/) speech to text for voice notes |
| `GEMINI_API_KEY` | Google Gemini writes fresh replies in the chosen companion's tone |
| `SARVAM_API_KEY` or `ELEVENLABS_API_KEY` | A natural Indian speaking voice for replies (female or male, following the companion) |

If a key is wrong or a service is down, Saathi falls back to the notebook and browser speech, so it never breaks.

## The flow

1. **Welcome, consent, about you** (age band; under 18s are shown Tele-MANAS and the flow ends), **topic**, **choose a companion**.
2. **Check in** with a mood face.
3. **Hold to talk** (up to 2 minutes, "10 seconds left" warning, swipe left to cancel).
4. **Transcript** with "Fix it".
5. **Reflect**: "It sounds like... Did I get that right?" Yes / Not quite.
6. **Explore** with one open question. Loops until two confirmed reflections or four turns.
7. **Offer** an exercise or keep talking. **Support**: two exercises, pick one (guided breathing, grounding, unhooking, making room, self compassion, writing, values, wind down, reaching out).
8. **Close**: one line summary, mood 1 to 5, one small step for tomorrow (saved in the Small steps tab with reminders and a streak).

Every screen shows "AI companion, not a doctor" and a red **Urgent help** button (Tele-MANAS 14416, 112).

## When things go wrong

| Situation | What Saathi does |
|---|---|
| Tap under 1.5 seconds | "Hold the button to speak" |
| Whispering (below -40 dBFS) | "Speak softly, just hold the phone closer" |
| Silence or crying | Not an error: "That's okay, I'm right here", offers breathing |
| Noisy / low confidence | Shows what it heard, with Use this, Try again, Type |
| Two failed recordings | Opens typing |
| Network drop | Keeps the audio, retries three times, then "Send again" |
| Mic blocked or unsupported | Explains and opens typing |
| Crisis words (Hindi, English, Hinglish) | Checked before anything else; clear danger shows helplines and full screen Urgent help; softer signs get a direct safety question. Saathi stays in the conversation. |

## Five companions

Meera/Manav (relationships, family), Anjali/Arjun (exams, career), Kavita/Kailash (grief, job loss), Ritu/Rohan (loneliness, work), Zoya/Zubin (anxiety, overthinking). Each has a female and male voice and is labelled "AI companion, not a psychologist". Hindi grammar follows both the companion's and the user's gender.

## The notebook

`data/notebook.json` holds every built in line: 15 feelings (anxiety, stress, sadness, sleep, loneliness, anger, overthinking, exams, family and marriage pressure, breakup, burnout, grief, low self worth, money, feeling good), each with Hindi, English and Hinglish trigger words, reflections, questions, two exercises, a summary and a small step. Exercises adapt WHO's *Doing What Matters in Times of Stress*. After editing it, run `python tools/export_engine_data.py` so the browser copy matches.

## Tests

```bash
docker compose run --rm saathi pytest -q
```

## How it is built

| Part | File |
|---|---|
| Web server (FastAPI) | `app/main.py` |
| Notebook engine, safety check, gender grammar | `app/notebook.py`, `data/notebook.json` |
| Wispr Flow speech to text | `app/wispr.py` |
| Gemini (optional AI) | `app/gemini.py` |
| Natural voice: Sarvam or ElevenLabs (optional) | `app/voice.py` |
| Voice note recorder, loudness, WAV for Wispr | `static/recorder.js` |
| App screens and flow | `static/app.js`, `static/index.html`, `static/style.css` |
| Offline copy of the notebook | `static/engine.js`, `static/engine-data.js` |

Built during the hackathon with help from Claude (AI pair programmer). The demo video was recorded with the optional keys set; the app also runs fully without them.

## Privacy and safety

There is no login in the prototype: profiles, conversations and small steps are saved only in the browser on this device (if the user ticks the box), and "Delete my data" erases them. Unticked, nothing is saved. Mobile number sign in with an SMS code is on the roadmap. With keys set, voice goes to Wispr Flow, text to Gemini to create replies, and reply text to Sarvam or ElevenLabs to be spoken. Saathi is a prototype and not a medical or emergency service. In a crisis in India call Tele-MANAS **14416** / **1-800-891-4416**, or **112**.
