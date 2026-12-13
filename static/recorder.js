// Voice note recorder.
// - Captures microphone audio with the Web Audio API.
// - Measures loudness (dBFS) live, for the level bars, whisper and silence checks.
// - Produces a 16 kHz mono WAV (base64) for Wispr Flow.
// - Runs the browser's own speech recognition at the same time, as the
//   fallback transcript when no Wispr Flow key is set or Wispr fails.

(() => {
  "use strict";

  let sharedStream = null; // one mic stream reused for the whole visit
  const SILENCE_DB = -50; // frames quieter than this count as silence
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;

  function rmsDb(buf) {
    let sum = 0;
    for (let i = 0; i < buf.length; i++) sum += buf[i] * buf[i];
    const rms = Math.sqrt(sum / buf.length);
    return rms > 0 ? 20 * Math.log10(rms) : -100;
  }

  function downsample(chunks, inRate, outRate) {
    let length = 0;
    chunks.forEach((c) => (length += c.length));
    const all = new Float32Array(length);
    let off = 0;
    chunks.forEach((c) => {
      all.set(c, off);
      off += c.length;
    });
    if (inRate === outRate) return all;
    const ratio = inRate / outRate;
    const out = new Float32Array(Math.floor(all.length / ratio));
    for (let i = 0; i < out.length; i++) {
      const start = Math.floor(i * ratio);
      const end = Math.min(all.length, Math.floor((i + 1) * ratio));
      let s = 0;
      for (let j = start; j < end; j++) s += all[j];
      out[i] = s / Math.max(1, end - start);
    }
    return out;
  }

  function wavBase64(samples, rate) {
    const buffer = new ArrayBuffer(44 + samples.length * 2);
    const v = new DataView(buffer);
    const w = (o, s) => [...s].forEach((ch, i) => v.setUint8(o + i, ch.charCodeAt(0)));
    w(0, "RIFF");
    v.setUint32(4, 36 + samples.length * 2, true);
    w(8, "WAVE");
    w(12, "fmt ");
    v.setUint32(16, 16, true);
    v.setUint16(20, 1, true);
    v.setUint16(22, 1, true);
    v.setUint32(24, rate, true);
    v.setUint32(28, rate * 2, true);
    v.setUint16(32, 2, true);
    v.setUint16(34, 16, true);
    w(36, "data");
    v.setUint32(40, samples.length * 2, true);
    for (let i = 0; i < samples.length; i++) {
      const s = Math.max(-1, Math.min(1, samples[i]));
      v.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    }
    const bytes = new Uint8Array(buffer);
    let bin = "";
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return btoa(bin);
  }

  class VoiceRecorder {
    constructor({ lang, onLevel, onInterim }) {
      this.lang = lang;
      this.onLevel = onLevel || (() => {});
      this.onInterim = onInterim || (() => {});
      this.chunks = [];
      this.levels = [];
      this.finalText = "";
      this.interim = "";
      this.confidences = [];
      this.recognitionWorked = false;
    }

    static supported() {
      return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && (window.AudioContext || window.webkitAudioContext));
    }

    async start() {
      // Ask for the mic once per page and keep it, so the browser does not
      // ask permission again on every press (it always asks on file:// pages).
      const live = sharedStream && sharedStream.getAudioTracks().some((t) => t.readyState === "live");
      if (!live) {
        sharedStream = await navigator.mediaDevices.getUserMedia({
          audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
        });
      }
      this.stream = sharedStream;
      const Ctx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new Ctx();
      this.source = this.ctx.createMediaStreamSource(this.stream);
      this.proc = this.ctx.createScriptProcessor(4096, 1, 1);
      this.proc.onaudioprocess = (e) => {
        if (this.paused) return;
        const data = e.inputBuffer.getChannelData(0);
        this.chunks.push(new Float32Array(data));
        const db = rmsDb(data);
        this.levels.push(db);
        this.onLevel(db);
      };
      this.source.connect(this.proc);
      this.proc.connect(this.ctx.destination);
      this.startRecognition();
    }

    startRecognition() {
      if (!Recognition) return;
      try {
        const r = new Recognition();
        r.lang = this.lang === "en" ? "en-IN" : "hi-IN";
        r.interimResults = true;
        r.continuous = true;
        r.onresult = (event) => {
          this.recognitionWorked = true;
          let interim = "";
          for (let i = event.resultIndex; i < event.results.length; i++) {
            const res = event.results[i];
            if (res.isFinal) {
              this.finalText += res[0].transcript + " ";
              if (res[0].confidence > 0) this.confidences.push(res[0].confidence);
            } else {
              interim += res[0].transcript;
            }
          }
          this.interim = interim;
          this.onInterim((this.finalText + interim).trim());
        };
        r.onerror = () => {};
        r.start();
        this.recognition = r;
      } catch (_) {
        this.recognition = null;
      }
    }

    // Pause: stop keeping sound and words; resume starts them again.
    pause() {
      if (this.paused) return;
      this.paused = true;
      if (this.interim) this.finalText += this.interim + " ";
      this.interim = "";
      if (this.recognition) {
        const r = this.recognition;
        this.recognition = null;
        r.onresult = null;
        try {
          r.abort();
        } catch (_) {}
      }
    }

    resume() {
      if (!this.paused) return;
      this.paused = false;
      this.startRecognition();
    }

    async stop() {
      this.paused = false;
      // Give speech recognition a moment to deliver its final words.
      if (this.recognition) {
        await new Promise((resolve) => {
          const done = () => resolve();
          this.recognition.onend = done;
          try {
            this.recognition.stop();
          } catch (_) {
            done();
          }
          setTimeout(done, 1200);
        });
      }
      try {
        this.proc && this.proc.disconnect();
        this.source && this.source.disconnect();
      } catch (_) {}
            const rate = this.ctx ? this.ctx.sampleRate : 48000;
      if (this.ctx) this.ctx.close().catch(() => {});
      return this.analyse(rate);
    }

    cancel() {
      try {
        this.recognition && this.recognition.abort();
      } catch (_) {}
      try {
        this.proc && this.proc.disconnect();
        this.source && this.source.disconnect();
      } catch (_) {}
            if (this.ctx) this.ctx.close().catch(() => {});
    }

    analyse(rate) {
      const levels = this.levels;
      const voiced = levels.filter((d) => d > SILENCE_DB);
      const sorted = [...levels].sort((a, b) => a - b);
      const pct = (p) => (sorted.length ? sorted[Math.floor((sorted.length - 1) * p)] : -100);
      const avgVoiced = voiced.length ? voiced.reduce((a, b) => a + b, 0) / voiced.length : -100;
      const browserText = (this.finalText + " " + this.interim).trim();
      const conf = this.confidences.length ? this.confidences.reduce((a, b) => a + b, 0) / this.confidences.length : null;
      return {
        speechFraction: levels.length ? voiced.length / levels.length : 0,
        avgVoicedDb: avgVoiced,
        loudDb: pct(0.9), // the louder parts of the note
        noiseFloorDb: pct(0.1), // the quietest parts, roughly the background
        browserText,
        browserConfidence: conf,
        recognitionWorked: this.recognitionWorked,
        wav: () => wavBase64(downsample(this.chunks, rate, 16000), 16000),
      };
    }
  }

  window.VoiceRecorder = VoiceRecorder;
})();
