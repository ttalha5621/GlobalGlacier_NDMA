/**
 * Text-to-speech + speech-to-text for the AI guide.
 *
 * Why the old version was often silent:
 *  - Chrome loads voices asynchronously; speaking before `voiceschanged` can produce no audio.
 *  - Calling speak() immediately after cancel() is silently dropped in Chrome.
 *  - Chrome stops long utterances after ~15 s; long answers must be split into chunks.
 *  - Windows has no Urdu/Pashto/Sindhi system voice, so those languages never spoke.
 * This service fixes all four: it waits for voices, defers after cancel, speaks sentence
 * chunks, and falls back to Google Translate's speech (cloud voice) when no local voice exists.
 */

const LANG_TAGS = { en: "en-US", ur: "ur-PK", ps: "ps-AF", sd: "sd-PK", pa: "pa-IN", ar: "ar-SA", fa: "fa-IR", "zh-CN": "zh-CN", hi: "hi-IN", fr: "fr-FR", es: "es-ES", de: "de-DE", ru: "ru-RU", tr: "tr-TR" };
const synth = typeof window !== "undefined" ? window.speechSynthesis : null;

let voicesPromise = null;
function loadVoices() {
  if (!synth) return Promise.resolve([]);
  if (voicesPromise) return voicesPromise;
  voicesPromise = new Promise((resolve) => {
    const have = synth.getVoices();
    if (have.length) return resolve(have);
    const done = () => resolve(synth.getVoices());
    synth.addEventListener("voiceschanged", done, { once: true });
    setTimeout(done, 1500); // some browsers never fire the event
  });
  return voicesPromise;
}

function pickVoice(voices, code) {
  const tag = (LANG_TAGS[code] || code).toLowerCase();
  const base = code.split("-")[0].toLowerCase();
  const matches = voices.filter((v) => v.lang.toLowerCase().replace("_", "-") === tag || v.lang.toLowerCase().startsWith(base));
  // Prefer natural/online voices (Edge "Natural", Chrome "Google …") over robotic ones.
  return matches.find((v) => /natural|google|online/i.test(v.name)) || matches[0] || null;
}

/** Split into ≤ max-char chunks on sentence boundaries (Chrome cut-off + Google TTS limit). */
export function chunkText(text, max = 180) {
  const clean = text.replace(/[*_`#>]/g, "").replace(/\n+/g, ". ").replace(/\s+/g, " ").trim();
  const sentences = clean.match(/[^.!?؟।。]+[.!?؟।。]*/g) || [clean];
  const out = [];
  let cur = "";
  for (const s of sentences) {
    const part = s.trim();
    if (!part) continue;
    if (part.length > max) {
      if (cur) { out.push(cur); cur = ""; }
      for (let i = 0; i < part.length; i += max) out.push(part.slice(i, i + max));
    } else if ((cur + " " + part).length > max) { out.push(cur); cur = part; }
    else cur = cur ? `${cur} ${part}` : part;
  }
  if (cur) out.push(cur);
  return out;
}

let session = 0;
let audio = null;

export function stopSpeaking() {
  session += 1;
  synth?.cancel();
  if (audio) { audio.pause(); audio = null; }
}

function speakLocal(chunks, voice, lang, id) {
  return new Promise((resolve, reject) => {
    let i = 0;
    const next = () => {
      if (id !== session) return resolve();
      if (i >= chunks.length) return resolve();
      const u = new SpeechSynthesisUtterance(chunks[i++]);
      u.voice = voice;
      u.lang = voice.lang || lang;
      u.rate = 1;
      u.onend = next;
      u.onerror = (e) => (e.error === "interrupted" || e.error === "canceled" ? resolve() : reject(e));
      synth.speak(u);
      if (synth.paused) synth.resume(); // Chrome sometimes starts paused
    };
    next();
  });
}

function speakGoogle(chunks, code, id) {
  // Google Translate TTS: cloud voices for languages Windows lacks (Urdu, Pashto, Sindhi…).
  const tl = code === "zh-CN" ? "zh-CN" : code.split("-")[0];
  return new Promise((resolve, reject) => {
    let i = 0;
    const next = () => {
      if (id !== session || i >= chunks.length) return resolve();
      audio = new Audio(`https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${encodeURIComponent(tl)}&q=${encodeURIComponent(chunks[i++])}`);
      audio.onended = next;
      audio.onerror = () => reject(new Error("Google speech unavailable"));
      audio.play().catch(reject);
    };
    next();
  });
}

/**
 * Speak text in the given language. Resolves when finished (or stopped).
 * Rejects with a user-friendly Error if no voice could play it.
 */
export async function speak(text, code = "en") {
  stopSpeaking();
  const id = session;
  const chunks = chunkText(text);
  if (!chunks.length) return;
  const voices = await loadVoices();
  await new Promise((r) => setTimeout(r, 60)); // Chrome drops speak() issued right after cancel()
  if (id !== session) return;
  const voice = pickVoice(voices, code);
  if (voice) {
    try { return await speakLocal(chunks, voice, LANG_TAGS[code] || code, id); } catch { /* fall through to Google */ }
  }
  try {
    return await speakGoogle(chunks, code, id);
  } catch {
    if (id !== session) return;
    throw new Error(voice
      ? "Your browser could not play the voice. Check that the system volume is on and the tab isn't muted."
      : "No voice is installed for this language and Google speech could not be reached. Install the language's speech pack in Windows Settings → Time & language → Speech.");
  }
}

export const canSpeak = () => Boolean(synth) || typeof Audio !== "undefined";

// ---- Speech-to-text (voice questions) ----
const Recognition = typeof window !== "undefined" ? window.SpeechRecognition || window.webkitSpeechRecognition : null;
export const canListen = () => Boolean(Recognition);

export function listen(code, { onText, onEnd, onError }) {
  const r = new Recognition();
  r.lang = LANG_TAGS[code] || code;
  r.interimResults = true;
  r.maxAlternatives = 1;
  r.onresult = (e) => {
    const t = [...e.results].map((x) => x[0].transcript).join("");
    onText(t, e.results[e.results.length - 1].isFinal);
  };
  r.onerror = (e) => onError?.(e.error === "not-allowed" ? "Microphone access was blocked. Allow the microphone for this site and try again." : "Voice input stopped. Please try again.");
  r.onend = () => onEnd?.();
  r.start();
  return () => r.stop();
}
