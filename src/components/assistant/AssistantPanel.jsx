import { useCallback, useEffect, useRef, useState } from "react";
import { useDispatch, useSelector, useStore } from "react-redux";
import { useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles, X, Send, Volume2, VolumeX, Square, Copy, Check, RotateCcw, BookOpen, Mic, MicOff } from "lucide-react";
import { Link } from "react-router-dom";
import { closeAssistant, consumeAssistantPrompt, notify } from "../../store/slices/uiSlice";
import { speak, stopSpeaking, canListen, listen } from "../../services/speech";
import { askGemini, offlineAnswer, offlineLayerAnswer } from "../../services/googleAI";
import { getLayerInsights } from "../../services/layerInsights";
import { MAP_LAYERS } from "../map/mapLayers";
import { getLanguage } from "../../services/googleTranslate";
import { HAS_GEMINI } from "../../config/env";
import { getScene } from "../map/mapScenes";
import { getLayer } from "../map/mapLayers";
import { getBasemap } from "../map/mapConfig";
import Markdown from "./Markdown";
import { IconButton, GlassBadge } from "../ui/Glass";
import { cx } from "../../utils/cx";

const SUGGESTIONS = [
  "Explain this page",
  "Give me a tour of all features",
  "How do I measure the area of a glacial lake?",
  "What does the GLOF layer show?",
  "Future outlook for GLOF hazard in Pakistan",
  "How is HKH snow & ice cover changing, and what is the prediction to 2040?",
  "How do I compare glacier extent between years?",
  "How can I export a report?",
];

const PAGE_NAMES = { "/": "Dashboard", "/analytics": "Analytics", "/reports": "Reports", "/alerts": "Alerts", "/settings": "Settings", "/guide": "Feature Guide" };

function useContextString() {
  const store = useStore();
  const { pathname } = useLocation();
  return useCallback(() => {
    const { map } = store.getState();
    const scene = pathname.startsWith("/map") ? getScene(map.sceneId) : null;
    const visible = Object.entries(map.layers).filter(([, l]) => l.visible).map(([id]) => getLayer(id)?.name);
    return [
      `Page: ${scene ? `Map — ${scene.title}` : PAGE_NAMES[pathname] || pathname}`,
      `Visible layers: ${visible.join(", ") || "none"}`,
      `Basemap: ${getBasemap(map.basemap).label}; projection: ${map.projection}; active tool: ${map.activeTool || "none"}`,
    ].join("\n");
  }, [store, pathname]);
}

function Message({ m, idx, speaking, onSpeak }) {
  const [copied, setCopied] = useState(false);
  const isUser = m.role === "user";
  return (
    <motion.li initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className={cx("flex", isUser ? "justify-end" : "justify-start")}>
      <div className={cx("max-w-[88%] rounded-2xl px-3.5 py-2.5", isUser ? "bg-brand-grad text-white" : "glass-soft text-muted", speaking && "ring-2 ring-violet-400/60")}>
        {isUser ? <p className="text-sm">{m.text}</p> : (
          // Gemini answers are already in the chosen language — don't let Google Translate re-translate them.
          <div data-msg={idx} className={m.source?.startsWith("Google Gemini") ? "notranslate" : undefined} translate={m.source?.startsWith("Google Gemini") ? "no" : undefined}>
            <Markdown text={m.text} />
          </div>
        )}
        {!isUser && (
          <div className="mt-1.5 flex items-center gap-1 text-faint">
            {m.source && <span className="me-auto text-[10px] uppercase tracking-wider">{m.source}</span>}
            <button type="button" onClick={() => onSpeak(idx)} aria-label={speaking ? "Stop reading" : "Read aloud"}
              className={cx("inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium transition hover:text-[var(--text)]", speaking && "bg-violet-500/20 text-violet-300")}>
              {speaking ? <><Square size={12} /> Stop</> : <><Volume2 size={13} /> Listen</>}
            </button>
            <button type="button" className="rounded-md p-1 hover:text-[var(--text)]" aria-label="Copy answer"
              onClick={() => { navigator.clipboard?.writeText(m.text); setCopied(true); setTimeout(() => setCopied(false), 1500); }}>
              {copied ? <Check size={13} /> : <Copy size={13} />}
            </button>
          </div>
        )}
      </div>
    </motion.li>
  );
}

const readPref = () => { try { return localStorage.getItem("ggp-voice-replies") !== "off"; } catch { return true; } };

export default function AssistantPanel() {
  const dispatch = useDispatch();
  const { open, prompt } = useSelector((s) => s.ui.assistant);
  const langCode = useSelector((s) => s.status.language);
  const lang = getLanguage(langCode);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [speakingIdx, setSpeakingIdx] = useState(null);
  const [voiceReplies, setVoiceReplies] = useState(readPref);
  const [listening, setListening] = useState(false);
  const stopListenRef = useRef(null);
  const sendRef = useRef(null);
  const speakRef = useRef(null);
  const voiceRepliesRef = useRef(voiceReplies);
  const listRef = useRef(null);
  const inputRef = useRef(null);
  const ctrlRef = useRef(null);
  const getContext = useContextString();
  const messagesRef = useRef(messages);
  useEffect(() => { messagesRef.current = messages; }, [messages]);

  /** Read a message aloud. Uses the text as displayed, so Google-translated answers are spoken in that language. */
  const speakMessage = useCallback(async (idx) => {
    if (speakingIdx === idx) { stopSpeaking(); setSpeakingIdx(null); return; }
    const el = listRef.current?.querySelector(`[data-msg="${idx}"]`);
    const text = el?.innerText || messagesRef.current[idx]?.text || "";
    setSpeakingIdx(idx);
    try {
      await speak(text, langCode);
    } catch (e) {
      dispatch(notify({ type: "warning", title: "Voice unavailable", message: e.message, log: false }));
    }
    setSpeakingIdx((cur) => (cur === idx ? null : cur));
  }, [speakingIdx, langCode, dispatch]);

  const toggleVoiceReplies = () => {
    const next = !voiceReplies;
    setVoiceReplies(next);
    try { localStorage.setItem("ggp-voice-replies", next ? "on" : "off"); } catch { /* ignore */ }
    if (!next) { stopSpeaking(); setSpeakingIdx(null); }
  };

  const toggleListening = () => {
    if (listening) { stopListenRef.current?.(); return; }
    stopSpeaking();
    setSpeakingIdx(null);
    setListening(true);
    stopListenRef.current = listen(langCode, {
      onText: (t, final) => { setInput(t); if (final) { stopListenRef.current?.(); sendRef.current?.(t); } },
      onEnd: () => setListening(false),
      onError: (msg) => { setListening(false); dispatch(notify({ type: "warning", title: "Voice input", message: msg, log: false })); },
    });
  };

  const send = useCallback(async (raw, opts = {}) => {
    const text = raw.trim();
    if (!text || busy) return;
    const question = text === "Explain this page" ? "Explain the page I am currently on: what it shows and how to use each part of it." : text;
    const history = [...messagesRef.current.filter((m) => !m.pending), { role: "user", text: question }];
    setMessages([...history.slice(0, -1), { role: "user", text }, { role: "assistant", text: "…", pending: true }]);
    setInput("");
    setBusy(true);
    ctrlRef.current?.abort();
    ctrlRef.current = new AbortController();
    // Attach live analysis when a layer is involved (explicit from a button, or named in the question).
    const lower = question.toLowerCase();
    const layerId = opts.layerId || MAP_LAYERS.find((l) => lower.includes(l.name.toLowerCase()))?.id
      || (/glof|outburst|glacial lake/.test(lower) ? "glof" : /snow (&|and) ice|time.?series/.test(lower) ? "glacier-2026" : null);
    const wantsOutlook = /future|predict|projection|outlook|forecast|2030|2050|2100/.test(lower);
    let insights = null;
    if (layerId) {
      setMessages((prev) => prev.map((m) => (m.pending ? { ...m, status: "Analysing layer data from GeoServer…" } : m)));
      insights = await getLayerInsights(layerId);
    }
    let answer;
    let source;
    try {
      const res = await askGemini({ messages: history.slice(-10), languageCode: langCode, context: getContext(), layerContext: [insights?.text, opts.context].filter(Boolean).join("\n\n"), signal: ctrlRef.current.signal });
      answer = res.text;
      source = `Google Gemini · ${res.model}`;
    } catch (e) {
      if (e?.name === "CanceledError" || e?.name === "AbortError") { setBusy(false); return; }
      source = "Offline guide";
      answer = insights ? offlineLayerAnswer(insights, wantsOutlook) : offlineAnswer(question);
      if (opts.context) answer = `${opts.context.replace(/^## (.*)$/gm, "**$1**")}\n\n${answer}`;
      if (e?.code !== "NO_KEY") answer = `_${e.message} Meanwhile, here is the built-in guide:_\n\n${answer}`;
    }
    const newIdx = messagesRef.current.filter((m) => !m.pending).length;
    setMessages((prev) => [...prev.filter((m) => !m.pending), { role: "assistant", text: answer, source }]);
    setBusy(false);
    if (voiceRepliesRef.current) {
      // Give Google Translate a moment to translate offline answers before reading the displayed text.
      setTimeout(() => speakRef.current?.(newIdx), source.startsWith("Google Gemini") || langCode === "en" ? 80 : 1200);
    }
  }, [busy, langCode, getContext]);
  useEffect(() => { sendRef.current = send; speakRef.current = speakMessage; voiceRepliesRef.current = voiceReplies; }, [send, speakMessage, voiceReplies]);

  // Prompts sent from elsewhere ("Explain with AI" buttons).
  useEffect(() => {
    if (open && prompt) {
      dispatch(consumeAssistantPrompt());
      send(prompt.prompt, { layerId: prompt.layerId, context: prompt.context });
    }
  }, [open, prompt, dispatch, send]);

  useEffect(() => { listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" }); }, [messages]);
  useEffect(() => {
    if (!open) { ctrlRef.current?.abort(); stopSpeaking(); stopListenRef.current?.(); return; }
    setTimeout(() => inputRef.current?.focus(), 200);
    const onKey = (e) => e.key === "Escape" && dispatch(closeAssistant());
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, dispatch]);

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div className="fixed inset-0 z-[60] bg-black/30 sm:bg-transparent sm:pointer-events-none" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => dispatch(closeAssistant())} />
          <motion.aside
            role="dialog" aria-label="AI feature guide"
            initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }} transition={{ type: "spring", stiffness: 320, damping: 34 }}
            className="glass-strong fixed inset-y-0 end-0 z-[70] flex w-full flex-col sm:inset-y-3 sm:end-3 sm:w-[420px] sm:rounded-2xl"
          >
            <header className="relative overflow-hidden border-b border-glass px-4 py-3.5">
              <div className="pointer-events-none absolute inset-0 bg-accent-grad opacity-15" />
              <div className="relative flex items-center gap-3">
                <span className="grid size-10 place-items-center rounded-xl bg-accent-grad text-white shadow-lg shadow-violet-500/30"><Sparkles size={19} /></span>
                <div className="min-w-0 flex-1">
                  <h2 className="font-display font-semibold">AI Feature Guide</h2>
                  <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                    <GlassBadge tone={HAS_GEMINI ? "purple" : "amber"}>{HAS_GEMINI ? "Google Gemini" : "Offline guide"}</GlassBadge>
                    <GlassBadge tone="cyan"><span className="notranslate">Answers in {lang.label}</span></GlassBadge>
                  </div>
                </div>
                <IconButton icon={voiceReplies ? Volume2 : VolumeX} label={voiceReplies ? "Voice replies on — click to mute" : "Voice replies off — click to read answers aloud"} size="sm" active={voiceReplies} onClick={toggleVoiceReplies} />
                {messages.length > 0 && <IconButton icon={RotateCcw} label="New conversation" size="sm" onClick={() => { stopSpeaking(); setSpeakingIdx(null); setMessages([]); }} />}
                <IconButton icon={X} label="Close AI guide" size="sm" onClick={() => dispatch(closeAssistant())} />
              </div>
            </header>

            <div ref={listRef} className="scroll-thin flex-1 overflow-y-auto px-4 py-4">
              {messages.length === 0 ? (
                <div>
                  <p className="text-sm text-muted">
                    Ask anything about the portal — every module, layer and tool. Answers come in your selected language
                    {HAS_GEMINI ? " from Google Gemini." : ". Add a Gemini API key in .env for full AI answers; the built-in guide answers meanwhile."}
                  </p>
                  <div className="mt-4 grid gap-2">
                    {SUGGESTIONS.map((s) => (
                      <button key={s} type="button" onClick={() => send(s)} className="glass-soft hover-glass rounded-xl px-3 py-2.5 text-start text-sm">
                        {s}
                      </button>
                    ))}
                  </div>
                  <Link to="/guide" onClick={() => dispatch(closeAssistant())} className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-cyan-400 hover:underline">
                    <BookOpen size={15} /> Open the full Feature Guide
                  </Link>
                </div>
              ) : (
                <ul className="space-y-3" aria-live="polite">
                  {messages.map((m, i) => (
                    m.pending ? (
                      <li key={i} className="flex"><span className="glass-soft flex items-center gap-1 rounded-2xl px-4 py-3" aria-label="Thinking">
                        {[0, 1, 2].map((d) => <span key={d} className="size-1.5 animate-bounce rounded-full bg-violet-400" style={{ animationDelay: `${d * 120}ms` }} />)}
                        {m.status && <span className="ms-2 text-xs text-muted">{m.status}</span>}
                      </span></li>
                    ) : <Message key={i} idx={i} m={m} speaking={speakingIdx === i} onSpeak={speakMessage} />
                  ))}
                </ul>
              )}
            </div>

            <form className="border-t border-glass p-3" onSubmit={(e) => { e.preventDefault(); send(input); }}>
              <div className="glass-soft flex items-end gap-2 rounded-2xl p-1.5 focus-within:ring-2 focus-within:ring-violet-400/50">
                <textarea
                  ref={inputRef} rows={1} value={input} onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(input); } }}
                  placeholder={listening ? "Listening…" : "Ask how any feature works…"} aria-label="Your question"
                  className="max-h-32 min-h-9 flex-1 resize-none bg-transparent px-2 py-2 text-sm outline-none placeholder:text-[var(--text-faint)]"
                />
                {canListen() && (
                  <button type="button" onClick={toggleListening} aria-label={listening ? "Stop voice input" : "Ask by voice"} title={listening ? "Listening… click to stop" : "Ask by voice"}
                    className={cx("grid size-9 shrink-0 place-items-center rounded-xl transition", listening ? "animate-pulse bg-red-500 text-white" : "text-muted hover-glass")}>
                    {listening ? <MicOff size={16} /> : <Mic size={16} />}
                  </button>
                )}
                <button type="submit" disabled={!input.trim() || busy} aria-label="Send"
                  className="grid size-9 shrink-0 place-items-center rounded-xl bg-accent-grad text-white transition disabled:opacity-40">
                  <Send size={16} />
                </button>
              </div>
            </form>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
