/**
 * Google Website Translator integration.
 * Translates the whole interface (menus, panels, guide, AI answers) client-side.
 * Persistence uses Google's own `googtrans` cookie so the choice survives reloads.
 */
export const LANGUAGES = [
  { code: "en", label: "English", native: "English" },
  { code: "ur", label: "Urdu", native: "اردو", rtl: true },
  { code: "ps", label: "Pashto", native: "پښتو", rtl: true },
  { code: "sd", label: "Sindhi", native: "سنڌي", rtl: true },
  { code: "pa", label: "Punjabi", native: "ਪੰਜਾਬੀ" },
  { code: "ar", label: "Arabic", native: "العربية", rtl: true },
  { code: "fa", label: "Persian", native: "فارسی", rtl: true },
  { code: "zh-CN", label: "Chinese", native: "中文" },
  { code: "hi", label: "Hindi", native: "हिन्दी" },
  { code: "fr", label: "French", native: "Français" },
  { code: "es", label: "Spanish", native: "Español" },
  { code: "de", label: "German", native: "Deutsch" },
  { code: "ru", label: "Russian", native: "Русский" },
  { code: "tr", label: "Turkish", native: "Türkçe" },
];

export const getLanguage = (code) => LANGUAGES.find((l) => l.code === code) || LANGUAGES[0];

let loader = null;

export function loadGoogleTranslate() {
  if (loader) return loader;
  loader = new Promise((resolve, reject) => {
    if (!document.getElementById("google_translate_element")) {
      const el = document.createElement("div");
      el.id = "google_translate_element";
      el.setAttribute("aria-hidden", "true");
      document.body.appendChild(el);
    }
    window.googleTranslateElementInit = () => {
      try {
        new window.google.translate.TranslateElement(
          { pageLanguage: "en", includedLanguages: LANGUAGES.map((l) => l.code).join(","), autoDisplay: false },
          "google_translate_element",
        );
        resolve();
      } catch (e) {
        reject(e);
      }
    };
    const s = document.createElement("script");
    s.src = "https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit";
    s.async = true;
    s.onerror = () => { loader = null; reject(new Error("Google Translate could not be loaded")); };
    document.head.appendChild(s);
  });
  return loader;
}

const waitForCombo = (timeout = 8000) =>
  new Promise((resolve, reject) => {
    const start = Date.now();
    const tick = () => {
      const combo = document.querySelector("select.goog-te-combo");
      if (combo && combo.options.length > 1) return resolve(combo);
      if (Date.now() - start > timeout) return reject(new Error("Translator not ready"));
      setTimeout(tick, 150);
    };
    tick();
  });

function setCookie(value) {
  const host = window.location.hostname;
  const expiry = value ? "" : "; expires=Thu, 01 Jan 1970 00:00:00 GMT";
  const v = value ? `/en/${value}` : "";
  document.cookie = `googtrans=${v}; path=/${expiry}`;
  if (host.includes(".")) document.cookie = `googtrans=${v}; path=/; domain=.${host}${expiry}`;
}

export const currentTranslateLanguage = () => {
  const m = /googtrans=\/en\/([^;]+)/.exec(document.cookie);
  return m ? m[1] : "en";
};

/** Switch the interface language. Returning to English restores the original text. */
export async function applyLanguage(code) {
  const lang = getLanguage(code);
  document.documentElement.lang = lang.code;
  if (lang.code === "en") {
    if (currentTranslateLanguage() !== "en") { setCookie(null); window.location.reload(); }
    return;
  }
  setCookie(lang.code);
  await loadGoogleTranslate();
  const combo = await waitForCombo();
  combo.value = lang.code;
  combo.dispatchEvent(new Event("change"));
}
