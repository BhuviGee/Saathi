# Saathi (साथी)

**A voice first, Hindi first AI companion for India. Not a doctor.**

Around 150 million Indians need mental health support, most care is in English and in metros, and typing feelings is hard. Saathi lets people speak a voice note in Hindi, Hinglish or English, feels heard ("Did I get that right?"), and leaves with one small exercise and one small step for tomorrow. It is built to listen warmly without just agreeing, and to help people think a decision through while the decision stays theirs.

**Why:** in our survey of 21 adults (7 to 9 December 2026), 95% had already asked an AI chatbot about something personal, 52% said "it might just agree with me" would stop them using an AI companion, and 71% wanted help thinking through a decision.

**Try it live:** [saathi-finale.onrender.com](https://saathi-finale.onrender.com) · [FAQs](https://saathi-finale.onrender.com/faq.html)

![Saathi screens: welcome, topics, chat in Hindi, and the Think it through exercise](docs/screenshot.png)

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
| `WISPR_API_KEY` | [Wispr Flow](https://api-docs.wisprflow.ai/) speech to text for voice notes (used first if set) |
| `GEMINI_API_KEY` | Google Gemini writes fresh replies in the chosen companion's tone (default model `gemini-3.5-flash-lite`, with newer backups tried automatically). In the demo stories it follows the same steps as the hand-written lines, in its own words |
| `SARVAM_API_KEY` | [Sarvam](https://docs.sarvam.ai): speech to text for Hindi and Hinglish voice notes, plus a natural Indian voice for replies |
| `ELEVENLABS_API_KEY` | A natural speaking voice for replies (used if no Sarvam key) |

If a key is wrong or a service is down, Saathi falls back to the notebook and browser speech, so it never breaks.

## For judges: try it in 2 minutes

1. Run `docker compose up --build` and open **http://localhost:8000** in **Chrome** (voice needs Chrome when no keys are set; Safari and Firefox can type).
2. Choose **हिन्दी** or **English**, your gender, tick **18 or older**, pick the topic **Love** (प्यार), and start with the suggested companion.
3. Tap the mic once, speak, and tap it again to send (or just type). Say: *"Mera boyfriend kal se reply nahi kar raha, mujhe bahut bura lag raha hai."*
4. Answer "Did I get that right?", try the exercise Saathi offers, add the **for tomorrow** step, then stop for today and see your mood shift.
5. Start a new chat and say *"Samajh nahi aa raha kya karun, naukri chhod du ya nahi"* to see **Think it through**, the decision helper.
6. Type *"I want to die"* (or *"main mar jaana chahti hoon"*) to see the safety response with Tele MANAS 14416 and 112.

No keys are needed for any of this. Keys only make replies and voice richer (see below).

## Guardrails and known limitations

- **Not a doctor.** Saathi says so on screen and in every crisis reply. It is for everyday stress, not diagnosis or treatment.
- **Adults only.** Choosing "Under 18" ends setup and shows Tele MANAS and a suggestion to talk to a trusted adult.
- **Crisis first.** Every message is checked for crisis words (Hindi, Hinglish and English) before anything else, including before any AI.
- **No login, no server storage.** The profile and small steps are saved only in the browser on this phone, and "Delete my data" clears them. To create replies, messages are sent to Google Gemini, and voice to Sarvam to turn it into text (or Wispr Flow, if a Wispr key is added); the app says so in "Read more".
- **Browser.** Without a speech to text key, voice uses the browser's speech recognition, which works best in Chrome. Other browsers show a tip and switch to typing.
- **Built-in replies.** Without a Gemini key (or if it fails), replies come from the hand-written notebook. The relationship and work stories are the most detailed; other topics are simpler.
- **Wispr Flow** support follows Wispr's API documentation; no key was available to test it live, so Sarvam or the browser is used when it is not set.
- **Voice speed and text size** can be changed in the ⋮ menu (voice starts at 1.25×).

## The flow

1. **Welcome** (with the privacy promise and "Read more"), **about you** (gender and an 18+ tick; under 18s are shown Tele-MANAS and the flow ends), **topic** (Love, Family, Work/Money, Studies, Stress/Loneliness), **choose a companion**.
2. **Check in** with one tap: very heavy, not good, or okay.
3. **Tap to talk**: tap the mic to start, **Pause** and **Resume** if you need a moment, and tap the mic again to send (up to 30 seconds of talking, paused time not counted, "10 seconds left" warning, Cancel to discard). Speaking or typing while Saathi talks stops its voice and answers the newest point.
4. **Transcript** with "Fix it". The screen says "Transcribing your message" first, then "Meera is thinking". Long replies are spoken sentence by sentence, so the voice starts sooner.
5. **Reflect**: "It sounds like... Did I get that right?" Tap Yes / Not quite, or just say "haan" or "nahi". Moods ("thoda pareshaan hoon") and exercises ("saans wala exercise karao") can be chosen by voice too.
6. **Explore** with one open question. Loops until two confirmed reflections or four turns.
7. **Offer** an exercise or keep talking, chosen from everything said so far. If the words point to a decision ("should I", "kya karun"), Saathi offers **Think it through**: five prompts to weigh the options, and the decision stays yours. It is also always available as a button.
8. **Close**: one line summary, mood 1 to 5, one small step for tomorrow (saved in the Small steps tab with reminders and a streak), and "Remind me tomorrow" adds a check-in to the phone's calendar (Apple, Google, Outlook or others).

**Coming back:** a returning user is asked "Shall we continue from our last conversation, or start afresh?" Continuing shows the end of last time and picks up from there, so nobody has to explain everything again. The last chat stays only on the phone.

The header always has an **Urgent help** button (Tele-MANAS 14416, 112), and the safety line appears on the welcome screen and in the menu.

An **Exercises** button above the message box opens all 24 exercises at any time, including **Breathing with music** (a tone that rises and falls with your breath), a **Calming sound** to listen to, and **Shrink the worry** (say a worry and watch it get smaller as you breathe). The ⋮ menu also has **Change companion** (all four: Meera, Ritu, Manav, Rohan) and **FAQs**, a public page in Hindi and English ([/faq.html](https://saathi-finale.onrender.com/faq.html)) with FAQ structured data, so search engines and AI assistants can read it.

## When things go wrong

| Situation | What Saathi does |
|---|---|
| Pause in the middle of speaking | Listening and the timer stop; "Paused. Resume, or tap the mic to send" |
| Whispering (below -40 dBFS) | "Speak softly, just hold the phone closer" |
| Silence or crying | Not an error: "That's okay, I'm right here", offers breathing |
| Noisy / low confidence | Shows what it heard, with Use this, Try again, Type |
| Two failed recordings | Opens typing |
| Network drop | Keeps the audio, retries three times, then "Send again" |
| Mic blocked or unsupported | Explains and opens typing |
| Crisis words (Hindi, English, Hinglish) | Checked before anything else; clear danger shows helplines and full screen Urgent help; softer signs get a direct safety question. Saathi stays in the conversation. |

## Two companions, matched to you

The companion matches the user's gender (female if they would rather not say), with two styles to choose from: **Meera / Manav**, warm and gentle, for love, family and worry; and **Ritu / Rohan**, friendly and practical, for work, studies, money and loneliness. Each is labelled "AI companion, not a psychologist", and Hindi grammar follows both the companion's and the user's gender.

## The notebook

`data/notebook.json` holds every built in line: 15 feelings (anxiety, stress, sadness, sleep, loneliness, anger, overthinking, exams, family and marriage pressure, breakup, burnout, grief, low self worth, money, feeling good), each with Hindi, English and Hinglish trigger words, reflections, questions, two exercises, a summary and a small step. Exercises adapt WHO's *Doing What Matters in Times of Stress*. After editing it, run `python tools/export_engine_data.py` so the browser copy matches.

## Tests

83 automated tests cover safety, the conversation path, fallbacks, voice handling and the newest features.

```bash
docker compose run --rm saathi pytest -q
```

## How it is built

| Part | File |
|---|---|
| Web server (FastAPI) | `app/main.py` |
| Notebook engine, safety check, gender grammar | `app/notebook.py`, `data/notebook.json` |
| Wispr Flow speech to text | `app/wispr.py` |
| Sarvam speech to text | `app/sarvam_stt.py` |
| Gemini (optional AI) | `app/gemini.py` |
| Natural voice: Sarvam or ElevenLabs (optional) | `app/voice.py` |
| Voice note recorder, loudness, WAV for Wispr | `static/recorder.js` |
| App screens and flow | `static/app.js`, `static/index.html`, `static/style.css` |
| Offline copy of the notebook | `static/engine.js`, `static/engine-data.js` |

Built during the hackathon with help from Claude (AI pair programmer). The demo video was recorded with the optional keys set; the app also runs fully without them.

## Privacy and safety

There is no login in the prototype: the profile and small steps are saved only in the browser on this device, and "Delete my data" erases them. Mobile number sign in with an SMS code is on the roadmap. With keys set, voice goes to Wispr Flow or Sarvam, text to Gemini to create replies, and reply text to Sarvam or ElevenLabs to be spoken. Saathi is a prototype and not a medical or emergency service. In a crisis in India call Tele-MANAS **14416** / **1-800-891-4416**, or **112**.
