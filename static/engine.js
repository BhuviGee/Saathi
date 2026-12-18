// Offline notebook engine for the browser. Mirrors app/notebook.py using
// window.SAATHI_NOTEBOOK, so Saathi still answers (and still shows helplines)
// if the server cannot be reached, and in the phone preview.

(() => {
  "use strict";
  const NB = window.SAATHI_NOTEBOOK;
  const strongRe = new RegExp(NB.crisis.strong.join("|"), "i");
  const softRe = new RegExp(NB.crisis.soft.join("|"), "i");
  const negationRe = /\b(not|no longer|never|isn't|aren't|wasn't|don't|didn't)\s+(\w+\s+)?$/i;

  const lang2 = (l) => (l === "en" ? "en" : "hi");

  function fill(text, personaGender, userGender, values) {
    const p = personaGender === "f" ? 1 : 0;
    const u = userGender === "man" ? 0 : userGender === "woman" ? 1 : 2;
    return String(text).replace(/\{(\w+)\}/g, (m, key) => {
      if (NB.tokens.persona[key]) return NB.tokens.persona[key][p];
      if (NB.tokens.user[key]) return NB.tokens.user[key][u];
      if (values && key in values) return String(values[key]);
      return m;
    });
  }

  function crisisLevel(text) {
    text = text || "";
    if (strongRe.test(text)) return "strong";
    if (softRe.test(text)) return "soft";
    return null;
  }

  function matches(word, lower) {
    if (/[a-z]/.test(word)) {
      const esc = word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const m = new RegExp("\\b" + esc + "\\b").exec(lower);
      if (!m) return false;
      return !negationRe.test(lower.slice(0, m.index));
    }
    return lower.includes(word);
  }

  function detectFeelings(text) {
    const lower = (text || "").toLowerCase();
    const scores = [];
    Object.entries(NB.feelings).forEach(([id, f]) => {
      // Phrases are more specific than single words, so weigh them more.
      const score = f.words.filter((w) => matches(w.toLowerCase(), lower)).reduce((sum, w) => sum + 1 + (w.split(" ").length - 1), 0);
      if (score) scores.push([id, score]);
    });
    return scores.sort((a, b) => b[1] - a[1]).map((s) => s[0]);
  }

  const block = (feeling) => NB.feelings[feeling] || NB.general;

  function tool(id, lang, personaGender, userGender) {
    const t = NB.tools[id];
    lang = lang2(lang);
    const f = (x) => fill(x, personaGender || "f", userGender || "neutral");
    const out = { id, kind: t.kind, minutes: t.minutes, title: f(t.title[lang]), why: f(t.why[lang]), steps: t.steps[lang].map(f) };
    if (t.plan) {
      out.plan = t.plan.map((s) => [s[lang === "hi" ? 0 : 1], s[2], s[3]]);
      out.cycles = t.cycles;
    }
    if (t.seconds) out.seconds = t.seconds;
    if (t.counts) out.counts = t.counts;
    if (t.say_steps) out.say_steps = t.say_steps;
    if (t.examples) out.examples = t.examples[lang].map(f);
    if (t.options) out.options = t.options[lang].map(f);
    if (t.items) out.items = t.items[lang].map(f);
    if (t.labels) out.labels = t.labels[lang];
    if (t.music) out.music = true;
    if (t.sounds) out.sounds = t.sounds.map((s) => ({ hz: s.hz, label: s.label[lang] }));
    return out;
  }

  function toolsFor(feeling, lang, personaGender, userGender) {
    return block(feeling).tools.map((id) => tool(id, lang, personaGender, userGender));
  }

  function fresh(options, used) {
    const pool = options.filter((o) => !used.includes(o));
    return pool.length ? pool[Math.floor(Math.random() * pool.length)] : null;
  }

  function echoOf(message, maxWords = 10) {
    const words = String(message || "").trim().replace(/^[।.!?,]+|[।.!?,]+$/g, "").split(/\s+/).filter(Boolean);
    return words.slice(0, maxWords).join(" ") + (words.length > maxWords ? "..." : "");
  }

  // Mirrors app/notebook.py scripted_turn: never repeats a line; later turns echo the person's words.
  function turn({ stage, message, lang, topic, personaGender, userGender, used, turnNo, current }) {
    lang = lang2(lang);
    used = used || [];
    turnNo = turnNo || 1;
    const level = crisisLevel(message);
    if (level === "strong") return { text: fill(NB.crisis.reply[lang], personaGender, userGender), crisis: "strong", feeling: "crisis", source: "safety" };
    if (level === "soft") {
      return { text: fill(NB.crisis.safety_question[lang], personaGender, userGender), crisis: "soft", feeling: "crisis", source: "safety" };
    }
    const found = detectFeelings(message);
    const feeling = found[0] || current || (NB.feelings[topic] ? topic : null);
    const b = block(feeling);
    let raw = null;
    if (stage === "summary") raw = b.summary[lang];
    else if (stage === "reflect") {
      const newFeeling = found.length > 0 && found[0] !== current;
      if (turnNo <= 1 || newFeeling) raw = fresh(b.reflections[lang], used);
      if (!raw) raw = fresh(NB.follow_up[lang], used);
      if (!raw) raw = fresh(b.reflections[lang], used) || NB.follow_up[lang][0];
    } else {
      raw = fresh(b.explore[lang], used) || fresh(NB.deepen[lang], used) || fresh(NB.general.explore[lang], used);
      if (!raw) return { text: null, raw: null, crisis: null, feeling: feeling || "general", exhausted: true, source: "scripted" };
    }
    return {
      text: fill(raw, personaGender, userGender, { echo: echoOf(message) }),
      raw,
      crisis: null,
      feeling: feeling || "general",
      source: "scripted",
      notice: null,
    };
  }

  function line(key, lang, personaGender, userGender, values) {
    return fill(NB.lines[key][lang2(lang)], personaGender, userGender, values);
  }

  function smallStep(feeling, lang, userGender) {
    return fill(block(feeling).small_step[lang2(lang)], "f", userGender);
  }

  // A topic on the start screen ("Work/Money") points to a feeling block ("stress").
  // Old saved topics that are feelings themselves still work.
  function topicFeeling(topic) {
    const tp = (NB.topics || []).find((x) => x.id === topic);
    if (tp) return tp.feeling || null;
    return NB.feelings[topic] ? topic : null;
  }

  // Does the person seem to face a decision? ("should I", "kya karun", "फ़ैसला")
  function isDecision(text) {
    const lower = (text || "").toLowerCase();
    return (NB.decision_words || []).some((w) => matches(w.toLowerCase(), lower));
  }

  // ---------- Demo scenes: hand-written flows for one story ----------
  function sceneFor(text, topic) {
    const lower = (text || "").toLowerCase();
    for (const [id, sc] of Object.entries(NB.scenes || {})) {
      // Only when their own words match the story: a picked topic alone doesn't start a demo flow.
      if (sc.trigger.some((w) => matches(w.toLowerCase(), lower))) return id;
    }
    return null;
  }

  function sceneLine(id, key, text, lang, personaGender, userGender) {
    lang = lang2(lang);
    const obj = NB.scenes[id][key];
    const lower = (text || "").toLowerCase();
    let pickObj = obj;
    if (obj.variants) {
      pickObj = obj.variants.find((v) => v.words.some((w) => matches(w.toLowerCase(), lower))) || obj.default;
    }
    return { text: fill(pickObj[lang], personaGender, userGender, { echo: echoOf(text) }), raw: pickObj[lang], crisis: null, source: "scene" };
  }

  // First reply after an exercise: acknowledge what they noticed, without assuming it was good or bad.
  function afterToolReflect(message, lang, personaGender, userGender, used) {
    lang = lang2(lang);
    const raw = fresh(NB.after_tool_reflect[lang], used || []) || NB.after_tool_reflect[lang][0];
    return { text: fill(raw, personaGender, userGender, { echo: echoOf(message) }), raw, crisis: null, source: "scripted" };
  }

  window.SaathiEngine = {
    afterToolReflect,
    isDecision,
    topicFeeling,
    sceneFor,
    sceneLine, fill, crisisLevel, detectFeelings, toolsFor, tool, turn, line, smallStep, NB };
})();
