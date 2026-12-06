// jun-hub shell, React 18 (UMD global) + htm (ESM import), no build step
import htm from "./vendor/htm.module.js";
import { t, init as i18nInit, onChange as onLangChange, getLang, switcher } from "/hub/i18n.js";
const { useState, useEffect, useMemo, useCallback, useRef } = React;
const html = htm.bind(React.createElement);

// ---------- icons (inline SVG, no icon library) ----------
const ICONS = {
  file: html`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>`,
  grid: html`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18"/><path d="M9 21V9"/></svg>`,
  image: html`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5L5 21"/></svg>`,
  user: html`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`,
  sun: html`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>`,
  moon: html`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>`,
  search: html`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>`,
  github: html`<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.1.79-.25.79-.56v-2.17c-3.2.7-3.87-1.37-3.87-1.37-.52-1.33-1.28-1.68-1.28-1.68-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.19 1.76 1.19 1.03 1.76 2.69 1.25 3.35.95.1-.74.4-1.25.72-1.54-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.18 1.18a11 11 0 0 1 5.8 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.83 1.19 3.09 0 4.41-2.69 5.38-5.26 5.67.41.35.78 1.05.78 2.12v3.14c0 .31.21.67.8.56C20.21 21.39 23.5 17.08 23.5 12 23.5 5.65 18.35.5 12 .5z"/></svg>`,
  snow: html`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><line x1="2" y1="12" x2="22" y2="12"/><line x1="12" y1="2" x2="12" y2="22"/><path d="m20 16-4-4 4-4"/><path d="m4 8 4 4-4 4"/><path d="m16 4-4 4-4-4"/><path d="m8 20 4-4 4 4"/></svg>`
};

const VERSION = "v0.6";

// ---------- theme ----------
function useTheme() {
  const [theme, setTheme] = useState(() => {
    try {
      const saved = localStorage.getItem("jun-theme");
      if (saved) return saved;
    } catch (_) {}
    return window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
  });
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    try { localStorage.setItem("jun-theme", theme); } catch (_) {}
  }, [theme]);
  return [theme, setTheme];
}

// ---------- language (re-render on change) ----------
function useLang() {
  const [lang, setLang] = useState(getLang());
  useEffect(() => onLangChange(setLang), []);
  return lang;
}

/** Pick a localized field: { en, ko, ja } or plain string. Falls back to English, then any. */
function loc(v, lang) {
  if (v == null) return "";
  if (typeof v === "string") return v;
  return v[lang] ?? v.en ?? Object.values(v)[0] ?? "";
}

/** Tags are searched in every language but only shown in the script of the current UI language (ASCII for English). */
function displayTags(tags, lang) {
  const test = lang === "ko" ? /[\uac00-\ud7a3]/ : lang === "ja" ? /[\u3040-\u30ff\uac00-\ud7a3]/ : /^[a-z0-9]+$/;
  return tags.filter((tag) => test.test(tag));
}

// ---------- tool card ----------
function ToolCard({ tool, lang }) {
  const soon = tool.status === "soon";
  const inner = html`
    <div className="card" style=${{ height: "100%", display: "flex", flexDirection: "column", opacity: soon ? 0.7 : 1 }}>
      <div className="row" style=${{ justifyContent: "space-between", marginBottom: 12 }}>
        <div style=${{ width: 36, height: 36, color: "var(--accent)" }}>${ICONS[tool.icon] || ICONS.grid}</div>
        ${soon ? html`<span className="badge soon">${t("badge.soon", null, "soon")}</span>` : html`<span className="badge">${t("badge.live", null, "live")}</span>`}
      </div>
      <div style=${{ fontWeight: 600, fontSize: 16, marginBottom: 6 }}>${loc(tool.name, lang)}</div>
      <div className="muted" style=${{ fontSize: 14, flex: 1 }}>${loc(tool.desc, lang)}</div>
      <div className="row" style=${{ marginTop: 12, gap: 6 }}>
        ${displayTags(tool.tags, lang).slice(0, 3).map((tag) => html`<span key=${tag} className="mono" style=${{ fontSize: 11, color: "var(--text-dim)" }}>#${tag}</span>`)}
      </div>
    </div>
  `;
  if (soon) return html`<div style=${{ cursor: "not-allowed" }} title=${t("badge.soon", null, "soon")}>${inner}</div>`;
  return html`<a href=${tool.path} style=${{ display: "block", height: "100%", color: "inherit" }}>${inner}</a>`;
}

// ---------- language switcher (vanilla node mounted into React) ----------
function LangSwitcher() {
  const ref = useRef(null);
  useEffect(() => {
    const el = switcher();
    ref.current.replaceChildren(el);
  }, []);
  return html`<div ref=${ref} className="lang-sw-host" />`;
}

// ---------- hub ----------
function Hub() {
  const [theme, setTheme] = useTheme();
  const lang = useLang();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all"); // all | live | soon
  const tools = window.JUN_TOOLS || [];

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tools.filter((tool) => {
      if (filter === "live" && tool.status !== "live") return false;
      if (filter === "soon" && tool.status !== "soon") return false;
      if (!q) return true;
      // search across every language variant so a Korean query finds a tool even in English mode
      const names = Object.values(tool.name ?? {}).join(" ");
      const descs = Object.values(tool.desc ?? {}).join(" ");
      return [names, descs, ...(tool.tags || []), tool.id].join(" ").toLowerCase().includes(q);
    });
  }, [tools, query, filter]);

  const liveCount = tools.filter((tool) => tool.status === "live").length;

  const onKey = useCallback((e) => {
    if (e.key === "/" && document.activeElement.tagName !== "INPUT" && document.activeElement.tagName !== "TEXTAREA") {
      e.preventDefault();
      const el = document.getElementById("hub-search");
      if (el) el.focus();
    }
  }, []);
  useEffect(() => {
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onKey]);

  const toggleTheme = () => setTheme(theme === "dark" ? "light" : "dark");

  const FILTERS = [
    ["all", t("filter.all", null, "All")],
    ["live", t("filter.live", null, "Available")],
    ["soon", t("filter.soon", null, "Coming")],
  ];

  return html`
    <div>
      <header className="top">
        <a className="brand" href="./">
          <span style=${{ width: 22, height: 22, color: "var(--accent)", display: "inline-flex" }}>${ICONS.snow}</span>
          <span>jun-hub</span>
          <small>${VERSION}</small>
        </a>
        <nav className="topnav">
          <a href="/base/" title="jun-base, server-backed tools">jun-base</a>
        </nav>
        <div className="row">
          <${LangSwitcher} />
          <a href="https://github.com/choy2023/jun-hub" target="_blank" rel="noopener" title="GitHub" style=${{ width: 20, height: 20, display: "inline-flex", color: "var(--text-dim)" }}>${ICONS.github}</a>
          <button onClick=${toggleTheme} title=${t("theme.toggle", null, "Toggle theme")} className="icon-btn">
            ${theme === "dark" ? ICONS.sun : ICONS.moon}
          </button>
        </div>
      </header>

      <main className="container">
        <section style=${{ padding: "40px 0 28px" }}>
          <h1 style=${{ margin: "0 0 8px", fontSize: 34, letterSpacing: "-0.02em", lineHeight: 1.2 }}>
            ${t("hero.title", null, "Tools that finish in your browser")}
          </h1>
          <p className="muted" style=${{ margin: 0, fontSize: 16, maxWidth: 640 }}>
            ${t("hero.sub", null, "Your files never leave the browser. No framework, no build step, just HTML and JavaScript.")}
          </p>
          <div className="row" style=${{ marginTop: 14, gap: 8 }}>
            <span className="badge">${liveCount}/${tools.length} live</span>
            <span className="badge meta">${t("hero.stats", null, "0 builds · 7 dependencies · 0 uploads")}</span>
          </div>
        </section>

        <section className="row" style=${{ marginBottom: 20, gap: 10 }}>
          <div style=${{ position: "relative", flex: 1, minWidth: 220 }}>
            <span style=${{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", width: 16, height: 16, color: "var(--text-dim)", display: "inline-flex" }}>${ICONS.search}</span>
            <input
              id="hub-search"
              type="text"
              aria-label=${t("search.label", null, "Search tools")}
              placeholder=${t("search.ph", null, "Search tools…  ( / )")}
              value=${query}
              onInput=${(e) => setQuery(e.target.value)}
              style=${{ paddingLeft: 36 }}
            />
          </div>
          <div className="row" style=${{ gap: 4 }}>
            ${FILTERS.map(([k, label]) => html`
              <button key=${k} onClick=${() => setFilter(k)} className=${filter === k ? "primary" : ""} style=${{ padding: "8px 12px", fontSize: 13 }}>${label}</button>
            `)}
          </div>
        </section>

        <section className="grid">
          ${visible.map((tool) => html`<${ToolCard} key=${tool.id} tool=${tool} lang=${lang} />`)}
        </section>

        ${visible.length === 0 && html`
          <div className="empty muted" style=${{ textAlign: "center", marginTop: 20, padding: 20, border: "1px dashed var(--border)", borderRadius: 12 }}>
            ${filter === "soon"
              ? t("empty.soon", null, "Nothing in the pipeline right now, everything is live.")
              : t("empty.search", { q: query }, 'No results for "{q}"').replace("{q}", query)}
          </div>
        `}

        <footer className="muted" style=${{ marginTop: 48, fontSize: 13, display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 8 }}>
          <span>${t("footer.stack", null, "HTML · vanilla JS · React (hub only) · 7 dependencies, 0 builds")}</span>
          <span>
            <a href="/hub/tools/pdf/">PDF</a> · <a href="/hub/tools/qr/">QR</a> · <a href="/hub/tools/image/">${t("footer.image", null, "Image")}</a> · <a href="/base/">jun-base</a> · <a href="/">CV</a>
          </span>
        </footer>
      </main>
    </div>
  `;
}

i18nInit().finally(() => {
  ReactDOM.createRoot(document.getElementById("root")).render(html`<${Hub} />`);
});
