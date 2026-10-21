import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Languages, Check, LoaderCircle } from "lucide-react";
import { GlassDropdown, IconButton } from "../ui/Glass";
import { cx } from "../../utils/cx";
import { LANGUAGES, applyLanguage } from "../../services/googleTranslate";
import { setLanguage } from "../../store/slices/statusSlice";
import { notify } from "../../store/slices/uiSlice";

/** Google Translate language picker. */
export default function LanguageMenu() {
  const dispatch = useDispatch();
  const current = useSelector((s) => s.status.language);
  const [busy, setBusy] = useState(null);
  const choose = async (code, close) => {
    setBusy(code);
    try {
      await applyLanguage(code);
      dispatch(setLanguage(code));
      close();
    } catch {
      dispatch(notify({ type: "warning", title: "Translation unavailable", message: "Google Translate could not be reached. Please check your internet connection.", log: false }));
    } finally {
      setBusy(null);
    }
  };
  return (
    <GlassDropdown
      width="w-64"
      trigger={({ toggle, open }) => <IconButton icon={Languages} label="Translate (Google)" active={open} onClick={toggle} />}
    >
      {({ close }) => (
        <div className="notranslate" translate="no">
          <div className="border-b border-glass px-4 py-3">
            <div className="text-sm font-semibold">Interface language</div>
            <div className="text-xs text-muted">Powered by Google Translate</div>
          </div>
          <ul className="scroll-thin max-h-80 overflow-y-auto p-1.5" role="listbox" aria-label="Languages">
            {LANGUAGES.map((l) => (
              <li key={l.code}>
                <button type="button" role="option" aria-selected={current === l.code} onClick={() => choose(l.code, close)}
                  className={cx("flex w-full items-center gap-3 rounded-xl px-3 py-2 text-start text-sm hover-glass", current === l.code && "bg-[var(--glass-hover)]")}>
                  <span className="flex-1">{l.label}</span>
                  <span className="text-muted" dir={l.rtl ? "rtl" : undefined}>{l.native}</span>
                  {busy === l.code ? <LoaderCircle size={14} className="animate-spin" /> : current === l.code ? <Check size={14} className="text-cyan-400" /> : <span className="w-3.5" />}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </GlassDropdown>
  );
}
