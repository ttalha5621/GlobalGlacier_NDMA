import { useState } from "react";
import { Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { Menu, Sun, Moon, Sparkles, Search, X } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import logo from "../../assets/ndma_logo.png";
import MapSearch from "../map/MapSearch";
import LanguageMenu from "./LanguageMenu";
import NotificationMenu from "./NotificationMenu";
import { IconButton, StatusDot, GlassTooltip } from "../ui/Glass";
import { toggleTheme, setMobileNav, openAssistant } from "../../store/slices/uiSlice";
import { STATUS_COLORS } from "../../config/theme";

const STATUS_LABEL = { online: "GeoServer online", offline: "GeoServer offline", checking: "Checking GeoServer", unconfigured: "GeoServer not set" };

export default function Navbar() {
  const dispatch = useDispatch();
  const theme = useSelector((s) => s.ui.theme);
  const gs = useSelector((s) => s.status.geoserver);
  const [mobileSearch, setMobileSearch] = useState(false);
  const color = STATUS_COLORS[gs] || STATUS_COLORS.unknown;

  return (
    <header className="glass relative z-30 flex h-16 shrink-0 items-center gap-2 rounded-none border-x-0 border-t-0 px-3 sm:gap-3 sm:px-4">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:start-2 focus:top-2 focus:z-50 focus:rounded-lg focus:bg-cyan-600 focus:px-3 focus:py-2 focus:text-white">Skip to content</a>
      <IconButton icon={Menu} label="Open navigation" className="lg:hidden" onClick={() => dispatch(setMobileNav(true))} />

      <Link to="/" className="flex min-w-0 items-center gap-3" aria-label="Global Glacier Monitoring Portal home">
        <span className="gradient-border grid size-10 shrink-0 place-items-center rounded-xl bg-white/95 p-1">
          <img src={logo} alt="NDMA logo" className="size-8 object-contain" />
        </span>
        <span className="hidden min-w-0 flex-col leading-tight sm:flex">
          <span className="truncate font-display text-[15px] font-bold tracking-tight md:text-base">
            Global Glacier <span className="text-grad">Monitoring Portal</span>
          </span>
          <span className="truncate text-[11px] text-muted">National Disaster Management Authority · Pakistan</span>
        </span>
      </Link>

      <div className="mx-auto hidden w-full max-w-md md:block">
        <MapSearch />
      </div>

      <div className="ms-auto flex items-center gap-1 md:ms-0">
        <GlassTooltip label={STATUS_LABEL[gs] || "Status"}>
          <span className="glass-soft hidden h-9 items-center gap-2 rounded-xl px-3 text-xs font-medium xl:flex" role="status">
            <StatusDot color={color} pulse={gs === "online"} />
            {gs === "online" ? "Systems online" : STATUS_LABEL[gs]}
          </span>
        </GlassTooltip>
        <IconButton icon={Search} label="Search" className="md:hidden" onClick={() => setMobileSearch(true)} />
        <button type="button" onClick={() => dispatch(openAssistant())}
          className="hidden h-9 items-center gap-2 whitespace-nowrap rounded-xl bg-accent-grad px-3 text-sm font-semibold text-white shadow-lg shadow-violet-500/25 transition hover:brightness-110 sm:inline-flex">
          <Sparkles size={16} /> Ask AI
        </button>
        <IconButton icon={Sparkles} label="Ask AI" className="sm:hidden" onClick={() => dispatch(openAssistant())} />
        <LanguageMenu />
        <NotificationMenu />
        <IconButton icon={theme === "dark" ? Sun : Moon} label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"} onClick={() => dispatch(toggleTheme())} />
        <span className="ms-1 hidden h-9 items-center whitespace-nowrap rounded-xl bg-brand-grad px-3 text-xs font-bold text-white sm:flex" title="Operations group">G-6</span>
      </div>

      <AnimatePresence>
        {mobileSearch && (
          <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
            className="glass-strong absolute inset-x-0 top-0 z-40 flex h-16 items-center gap-2 px-3 md:hidden">
            <MapSearch className="flex-1" autoFocus onDone={() => setMobileSearch(false)} />
            <IconButton icon={X} label="Close search" onClick={() => setMobileSearch(false)} />
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
