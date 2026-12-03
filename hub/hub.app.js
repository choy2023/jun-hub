// jun-hub 허브 — React 18 (UMD 전역) + htm (ES 모듈 import), 빌드 단계 없음
import htm from "./vendor/htm.module.js";
const { useState, useEffect, useMemo, useCallback } = React;
const html = htm.bind(React.createElement);

// ---------- 아이콘 (인라인 SVG, 외부 아이콘 라이브러리 없음) ----------
const ICONS = {
  scan: html`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7V5a2 2 0 0 1 2-2h2"/><path d="M17 3h2a2 2 0 0 1 2 2v2"/><path d="M21 17v2a2 2 0 0 1-2 2h-2"/><path d="M7 21H5a2 2 0 0 1-2-2v-2"/><line x1="7" y1="12" x2="17" y2="12"/></svg>`,
  braces: html`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3H7a2 2 0 0 0-2 2v5a2 2 0 0 1-2 2 2 2 0 0 1 2 2v5c0 1.1.9 2 2 2h1"/><path d="M16 21h1a2 2 0 0 0 2-2v-5c0-1.1.9-2 2-2a2 2 0 0 1-2-2V5a2 2 0 0 0-2-2h-1"/></svg>`,
  file: html`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>`,
  grid: html`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18"/><path d="M9 21V9"/></svg>`,
  swap: html`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/></svg>`,
  palette: html`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="13.5" cy="6.5" r=".5"/><circle cx="17.5" cy="10.5" r=".5"/><circle cx="8.5" cy="7.5" r=".5"/><circle cx="6.5" cy="12.5" r=".5"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z"/></svg>`,
  user: html`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`,
  sun: html`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>`,
  moon: html`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>`,
  search: html`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>`,
  github: html`<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.1.79-.25.79-.56v-2.17c-3.2.7-3.87-1.37-3.87-1.37-.52-1.33-1.28-1.68-1.28-1.68-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.19 1.76 1.19 1.03 1.76 2.69 1.25 3.35.95.1-.74.4-1.25.72-1.54-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.18 1.18a11 11 0 0 1 5.8 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.83 1.19 3.09 0 4.41-2.69 5.38-5.26 5.67.41.35.78 1.05.78 2.12v3.14c0 .31.21.67.8.56C20.21 21.39 23.5 17.08 23.5 12 23.5 5.65 18.35.5 12 .5z"/></svg>`,
  snow: html`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><line x1="2" y1="12" x2="22" y2="12"/><line x1="12" y1="2" x2="12" y2="22"/><path d="m20 16-4-4 4-4"/><path d="m4 8 4 4-4 4"/><path d="m16 4-4 4-4-4"/><path d="m8 20 4-4 4 4"/></svg>`
};

// ---------- 테마 ----------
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

// ---------- 토스트 ----------
function Toast({ msg }) {
  if (!msg) return null;
  return html`<div className=${"toast" + (msg ? " show" : "")}>${msg}</div>`;
}

// ---------- 도구 카드 ----------
function ToolCard({ tool }) {
  const soon = tool.status === "soon";
  const inner = html`
    <div className="card" style=${{ height: "100%", display: "flex", flexDirection: "column", opacity: soon ? 0.7 : 1 }}>
      <div className="row" style=${{ justifyContent: "space-between", marginBottom: 12 }}>
        <div style=${{ width: 36, height: 36, color: "var(--accent)" }}>${ICONS[tool.icon] || ICONS.grid}</div>
        ${soon ? html`<span className="badge soon">soon</span>` : html`<span className="badge">live</span>`}
      </div>
      <div style=${{ fontWeight: 600, fontSize: 16, marginBottom: 6 }}>${tool.name}</div>
      <div className="muted" style=${{ fontSize: 14, flex: 1 }}>${tool.desc}</div>
      <div className="row" style=${{ marginTop: 12, gap: 6 }}>
        ${tool.tags.slice(0, 3).map((t) => html`<span key=${t} className="mono" style=${{ fontSize: 11, color: "var(--text-dim)" }}>#${t}</span>`)}
      </div>
    </div>
  `;
  if (soon) return html`<div style=${{ cursor: "not-allowed" }} title="준비 중">${inner}</div>`;
  return html`<a href=${tool.path} style=${{ display: "block", height: "100%", color: "inherit" }}>${inner}</a>`;
}

// ---------- 허브 ----------
function Hub() {
  const [theme, setTheme] = useTheme();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all"); // all | live | soon
  const tools = window.JUN_TOOLS || [];

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tools.filter((t) => {
      if (filter === "live" && t.status !== "live") return false;
      if (filter === "soon" && t.status !== "soon") return false;
      if (!q) return true;
      const hay = [t.name, t.desc, ...t.tags, t.id].join(" ").toLowerCase();
      return hay.includes(q);
    });
  }, [tools, query, filter]);

  const liveCount = tools.filter((t) => t.status === "live").length;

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

  return html`
    <div>
      <header className="top">
        <a className="brand" href="./">
          <span style=${{ width: 22, height: 22, color: "var(--accent)", display: "inline-flex" }}>${ICONS.snow}</span>
          <span>jun-hub</span>
          <small>v0.1</small>
        </a>
        <div className="row">
          <a href="https://github.com/choy2023" target="_blank" rel="noopener" title="GitHub" style=${{ width: 20, height: 20, display: "inline-flex", color: "var(--text-dim)" }}>${ICONS.github}</a>
          <button onClick=${toggleTheme} title="테마 전환" className="icon-btn">
            ${theme === "dark" ? ICONS.sun : ICONS.moon}
          </button>
        </div>
      </header>

      <main className="container">
        <section style=${{ padding: "40px 0 28px" }}>
          <h1 style=${{ margin: "0 0 8px", fontSize: 34, letterSpacing: "-0.02em", lineHeight: 1.2 }}>
            브라우저 안에서 끝나는 도구 모음
          </h1>
          <p className="muted" style=${{ margin: 0, fontSize: 16, maxWidth: 640 }}>
            파일을 서버로 올리지 않아. 프레임워크도 빌드도 없이, HTML과 JavaScript만으로 작동해.
          </p>
          <div className="row" style=${{ marginTop: 14, gap: 8 }}>
            <span className="badge">${liveCount}/${tools.length} live</span>
            <span className="badge meta">빌드 0 · 의존성 3 · 서버 전송 0</span>
          </div>
        </section>

        <section className="row" style=${{ marginBottom: 20, gap: 10 }}>
          <div style=${{ position: "relative", flex: 1, minWidth: 220 }}>
            <span style=${{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", width: 16, height: 16, color: "var(--text-dim)", display: "inline-flex" }}>${ICONS.search}</span>
            <input
              id="hub-search"
              type="text"
              placeholder="도구 검색... ( / 키 )"
              value=${query}
              onInput=${(e) => setQuery(e.target.value)}
              style=${{ paddingLeft: 36 }}
            />
          </div>
          <div className="row" style=${{ gap: 4 }}>
            ${[["all", "전체"], ["live", "사용 가능"], ["soon", "준비 중"]].map(([k, label]) => html`
              <button key=${k} onClick=${() => setFilter(k)} className=${filter === k ? "primary" : ""} style=${{ padding: "8px 12px", fontSize: 13 }}>${label}</button>
            `)}
          </div>
        </section>

        <section className="grid">
          ${visible.map((t) => html`<${ToolCard} key=${t.id} tool=${t} />`)}
        </section>

        ${visible.length === 0 && html`
          <div className="card muted" style=${{ textAlign: "center", marginTop: 20 }}>
            검색 결과가 없어. "<span className="mono">${query}</span>"
          </div>
        `}

        <footer className="muted" style=${{ marginTop: 48, fontSize: 13, display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 8 }}>
          <span>HTML · vanilla JS · React(허브만) · 의존성 3개, 빌드 0</span>
          <span>
            <a href="/hub/tools/ocr/">OCR</a> · <a href="/hub/tools/pdf-text/">PDF 글자 추출</a> · <a href="/">CV</a>
          </span>
        </footer>
      </main>
    </div>
  `;
}

ReactDOM.createRoot(document.getElementById("root")).render(html`<${Hub} />`);
