/**
 * Google Gemini integration for the AI feature guide.
 * Uses the Generative Language REST API with a browser-restricted key (VITE_GEMINI_API_KEY).
 * When no key is configured the assistant falls back to the built-in offline guide.
 */
import axios from "axios";
import { ENV, HAS_GEMINI } from "../config/env";
import { FEATURE_GUIDE, featureGuideAsText } from "../data/featureGuide";
import { MAP_LAYERS } from "../components/map/mapLayers";
import { SCENES } from "../components/map/mapScenes";
import { getLanguage } from "./googleTranslate";

const ENDPOINT = "https://generativelanguage.googleapis.com/v1beta/models";

function systemPrompt({ languageCode, context }) {
  const lang = getLanguage(languageCode);
  const layers = MAP_LAYERS.map((l) => `- ${l.name} [${l.source}]: ${l.description}`).join("\n");
  const modules = SCENES.map((s) => `- ${s.title}: ${s.summary}`).join("\n");
  return [
    "You are the built-in guide for the NDMA Global Glacier Monitoring Portal, a GIS web app used by Pakistan's National Disaster Management Authority.",
    "Explain features clearly to non-specialists: what it is, why it matters for disaster monitoring, and exact steps to use it in this app.",
    "Only describe features that exist in the documentation below. If something is not supported, say so and suggest the closest feature.",
    `Always answer in ${lang.label} (${lang.native}). Keep technical layer names in English in parentheses where useful.`,
    "Use short paragraphs and bullet lists. Use **bold** for UI element names. Keep feature explanations under 220 words.",
    "When the user asks about a data layer, give rich detail: what it shows, the live statistics provided below (quote the numbers), published facts, and how NDMA should use it.",
    "When asked for a FUTURE OUTLOOK or prediction, structure the answer with these headings: **Current state** (live numbers), **Observed trend**, **Projection** (near term to 2030, mid-century 2050, end of century 2100 — use the portal's own trend extrapolation where given and the published projections below, naming the source and scenario), **What it means for Pakistan / NDMA**, and **Confidence & caveats**.",
    "Never invent statistics, dates or sources. Only use numbers that appear in the live statistics or published facts below; anything else must be described qualitatively and labelled as an expectation.",
    "",
    "## App features",
    featureGuideAsText(),
    "",
    "## Monitoring modules",
    modules,
    "",
    "## Data layers",
    layers,
    "",
    "## The user's current context",
    context || "Unknown",
  ].join("\n");
}

/**
 * Models tried in order. Google retires model names (gemini-2.5-flash is closed to new keys) and
 * free-tier keys hit per-model limits (≈5 requests/min) or "high demand" (503), so we fall through
 * to the next model instead of failing. Each model has its own free-tier quota.
 */
const FALLBACK_MODELS = ["gemini-3.8-flash", "gemini-3.5-flash", "gemini-3.1-flash-lite", "gemini-3.5-flash-lite", "gemini-flash-lite-latest"];
let preferred = null; // last model that answered successfully this session

export class GeminiError extends Error {
  constructor(message, code) { super(message); this.code = code; }
}

async function callModel(model, body, signal, withThinking) {
  const payload = withThinking
    ? { ...body, generationConfig: { ...body.generationConfig, thinkingConfig: { thinkingLevel: "low" } } }
    : body;
  const { data } = await axios.post(`${ENDPOINT}/${encodeURIComponent(model)}:generateContent`, payload, {
    headers: { "Content-Type": "application/json", "x-goog-api-key": ENV.GEMINI_API_KEY }, signal, timeout: 45000,
  });
  const cand = data?.candidates?.[0];
  const text = cand?.content?.parts?.filter((p) => !p.thought).map((p) => p.text || "").join("").trim();
  if (!text) throw new GeminiError(cand?.finishReason === "SAFETY" ? "The answer was blocked by Gemini's safety filter." : "Gemini returned an empty answer.", "EMPTY");
  return cand?.finishReason === "MAX_TOKENS" ? `${text} …` : text;
}

export async function askGemini({ messages, languageCode = "en", context, layerContext, signal }) {
  if (!HAS_GEMINI) throw new GeminiError("No Gemini API key configured.", "NO_KEY");
  const body = {
    systemInstruction: { parts: [{ text: systemPrompt({ languageCode, context }) + (layerContext ? `\n\n## Layer analysis for this question\n${layerContext}` : "") }] },
    contents: messages.map((m) => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: m.text }] })),
    // Newer Gemini models spend output tokens on hidden "thinking"; a small budget truncated answers.
    generationConfig: { temperature: 0.4, maxOutputTokens: 4096 },
  };
  const models = [...new Set([preferred, ENV.GEMINI_MODEL, ...FALLBACK_MODELS].filter(Boolean))];
  let last = null;
  for (const model of models) {
    const thinking = /^gemini-3/.test(model);
    try {
      let text;
      try {
        text = await callModel(model, body, signal, thinking);
      } catch (e) {
        // Some models reject a thinking level — retry the same model without it.
        if (thinking && e?.response?.status === 400 && /thinking/i.test(e.response?.data?.error?.message || "")) text = await callModel(model, body, signal, false);
        else throw e;
      }
      preferred = model;
      return { text, model };
    } catch (e) {
      if (e?.name === "CanceledError" || e?.name === "AbortError") throw e;
      const status = e?.response?.status;
      last = { status, message: e?.response?.data?.error?.message || e.message };
      if (status === 400 && /api key/i.test(last.message)) break; // bad key: no point trying other models
      if (status === 401 || status === 403) break;
      // 404 retired model, 429 quota, 500/503 overload, network/timeout → try next model
    }
  }
  const s = last?.status;
  if (s === 429) {
    const wait = /retry in ([\d.]+)s/i.exec(last.message);
    throw new GeminiError(`Gemini's free-tier limit was reached on every model. Please wait${wait ? ` about ${Math.ceil(Number(wait[1]))} seconds` : " a minute"} and ask again, or enable billing on the key for higher limits.`, "QUOTA");
  }
  if (s === 400 || s === 401 || s === 403) throw new GeminiError("The Gemini API key was rejected. Check VITE_GEMINI_API_KEY in .env (and any domain restriction on the key), then restart the dev server.", "KEY");
  if (s === 503 || s === 500) throw new GeminiError("Gemini is under heavy demand right now. Please try again in a moment.", "BUSY");
  throw new GeminiError("Gemini could not be reached. Check your internet connection.", "NETWORK");
}

/** Offline structured answer for a layer, built from the knowledge base + live statistics. */
export function offlineLayerAnswer(insights, outlook) {
  const { def, kb, live } = insights;
  const parts = [`**${def.name}** (${def.source})`, def.description];
  if (live?.length) parts.push("**Current state (from the portal's data)**", live.map((l) => `- ${l}`).join("\n"));
  if (kb?.facts?.length) parts.push("**Published facts**", kb.facts.map((l) => `- ${l}`).join("\n"));
  if (kb?.outlook?.length) parts.push(outlook ? "**Future outlook**" : "**Looking ahead**", kb.outlook.map((l) => `- ${l}`).join("\n"));
  if (kb?.ndma) parts.push("**What it means for NDMA**", kb.ndma);
  if (outlook) parts.push("_Projections are published scenario results or simple trend lines from the portal's data — not forecasts for a specific place or date._");
  return parts.join("\n\n");
}

/** Offline answer: rank guide entries by keyword overlap. */
export function offlineAnswer(question) {
  const words = question.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 2);
  const scored = FEATURE_GUIDE.map((f) => {
    const hay = `${f.title} ${f.keywords.join(" ")} ${f.summary}`.toLowerCase();
    return { f, score: words.reduce((s, w) => s + (hay.includes(w) ? (f.keywords.some((k) => k.includes(w)) ? 3 : 1) : 0), 0) };
  }).sort((a, b) => b.score - a.score);

  const layer = MAP_LAYERS.find((l) => words.some((w) => l.name.toLowerCase().includes(w) || l.id.includes(w)));
  const top = scored.filter((s) => s.score > 0).slice(0, 2).map((s) => s.f);

  if (!top.length && !layer) {
    return "I can explain any part of the portal — try asking about **layers**, **measuring**, **search**, **reports**, **basemaps**, **GLOF**, or **translation**. Open the **Feature Guide** page for the full tour.";
  }
  const parts = [];
  if (layer) parts.push(`**${layer.name}** (${layer.source})\n${layer.description}\n\nTurn it on in **Layers** on the map, then use its slider to change opacity.`);
  top.forEach((f) => parts.push(`**${f.title}**\n${f.summary}\n\n${f.steps.map((s, i) => `${i + 1}. ${s}`).join("\n")}`));
  return parts.join("\n\n");
}
