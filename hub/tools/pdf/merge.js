// PDF merge · extract · reorder · rotate · split — pdf-lib (MIT). Everything runs in the browser.
import { t, onChange as onLangChange } from "/hub/i18n.js";
(function () {
  const lib = () => PDFLib; // accessed after lazy load
  const $ = (id) => document.getElementById(id);
  const drop = $("m-drop");
  const fileInput = $("m-file-input");
  const list = $("m-pdf-list");
  const status = $("m-pdf-status");
  const bar = $("m-pdf-bar").firstElementChild;
  const btnMerge = $("m-btn-merge");
  const btnSplit = $("m-btn-split");
  const btnClear = $("m-btn-clear");
  const optSplitMode = $("m-opt-split-mode");
  const optSplitRanges = $("m-opt-split-ranges");
  const optSplitEvery = $("m-opt-split-every");

  /** @type {{file:File, name:string, size:number, pages:number, doc?:PDFDocument, error?:string, open?:boolean}[]} */
  let docs = [];

  function fmtBytes(n) {
    if (n == null) return "–";
    if (n < 1024) return n + " B";
    if (n < 1024 * 1024) return (n / 1024).toFixed(0) + " KB";
    return (n / 1024 / 1024).toFixed(2) + " MB";
  }
  function esc(s) {
    return String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  }
  function setBar(p, txt) {
    bar.style.width = Math.round(p * 100) + "%";
    if (txt) status.innerHTML = `<span class="muted">${txt}</span>`;
  }
  function done(txt) {
    bar.style.width = "0";
    status.innerHTML = `<span class="ok">${txt}</span>`;
  }
  function fail(txt) {
    bar.style.width = "0";
    status.innerHTML = `<span class="err">${txt}</span>`;
  }

  async function addFiles(files) {
    const arr = [...files].filter((f) => f.type === "application/pdf" || /\.pdf$/i.test(f.name));
    if (!arr.length) return;
    let i = 0;
    for (const f of arr) {
      i++;
      setBar(i / arr.length, t("pdf.merge.status.reading", { a: i, b: arr.length }, "Reading {a}/{b}"));
      const d = { file: f, name: f.name, size: f.size, pages: 0, open: false };
      try {
        const buf = await f.arrayBuffer();
        const pdf = await lib().PDFDocument.load(buf, { ignoreEncryption: true });
        d.doc = pdf;
        d.pages = pdf.getPageCount();
        if (d.pages === 0) throw new Error(t("pdf.merge.err.nopages", null, "No pages"));
      } catch (e) {
        d.error = /encrypt/i.test(e.message) ? t("pdf.merge.err.encrypted", null, "Encrypted") : t("pdf.merge.err.open", null, "Failed to open");
      }
      docs.push(d);
    }
    render();
    done(t("pdf.merge.status.loaded", { files: docs.filter((d) => !d.error).length, pages: docs.reduce((a, d) => a + (d.pages || 0), 0) }, "{files} files · {pages} pages"));
  }

  // ---------- page range parser: "1-3,5,7-" → [[1,3],[5,5],[7,N]] ----------
  function parseRanges(str, n) {
    const out = [];
    for (const part of str.split(/[,;\s]+/).filter(Boolean)) {
      const m = part.match(/^(\d+)?\s*-\s*(\d+)?$/) || part.match(/^(\d+)$/);
      if (!m) throw new Error(t("pdf.merge.err.range", { s: part }, 'Cannot parse range: "{s}"'));
      let a = m[1] ? +m[1] : 1;
      let b = m[2] ? +m[2] : m[1] ? +m[1] : n;
      if (a < 1 || b > n || a > b) throw new Error(t("pdf.merge.err.over", { s: part, n }, 'Out of range: "{s}" (1–{n})'));
      out.push([a, b]);
    }
    return out;
  }

  function download(blob, name) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }

  // ---------- merge (order = list order; per-file keep range is honoured if set) ----------
  async function merge() {
    const ready = docs.filter((d) => d.doc && !d.error);
    if (!ready.length) return;
    btnMerge.disabled = btnSplit.disabled = true;
    try {
      const out = await lib().PDFDocument.create();
      let total = 0;
      for (let i = 0; i < ready.length; i++) {
        setBar(i / ready.length, t("pdf.merge.status.copying", { name: ready[i].name }, "Copying… {name}"));
        const d = ready[i];
        let idx = [...Array(d.pages).keys()];
        const input = list.querySelector(`.keep[data-i="${docs.indexOf(d)}"]`);
        const row = input && input.closest(".keep-row");
        const rg = row && row.style.display !== "none" ? input.value.trim() : "";
        if (rg) {
          const ranges = parseRanges(rg, d.pages);
          idx = ranges.flatMap(([a, b]) => [...Array(b - a + 1).keys()].map((k) => a - 1 + k));
        }
        const pages = await out.copyPages(d.doc, idx);
        pages.forEach((p) => out.addPage(p));
        total += pages.length;
      }
      setBar(0.95, t("pdf.merge.status.saving", null, "Saving…"));
      const bytes = await out.save();
      const name = ready.length === 1 ? ready[0].name.replace(/\.pdf$/i, "") + "-extract.pdf" : "merged-" + ready.length + ".pdf";
      download(new Blob([bytes], { type: "application/pdf" }), name);
      done(t("pdf.merge.status.merged", { pages: total, size: fmtBytes(bytes.length) }, "Merged · {pages} pages · {size}"));
    } catch (e) {
      fail(e.message);
    } finally {
      btnMerge.disabled = btnSplit.disabled = false;
    }
  }

  // ---------- split ----------
  async function split() {
    const ready = docs.filter((d) => d.doc && !d.error);
    if (!ready.length) return;
    btnMerge.disabled = btnSplit.disabled = true;
    try {
      const mode = optSplitMode.value;
      const outputs = []; // {name, doc}
      if (mode === "every") {
        const every = Math.max(1, parseInt(optSplitEvery.value, 10) || 1);
        for (const d of ready) {
          const parts = Math.ceil(d.pages / every);
          for (let k = 0; k < parts; k++) {
            const a = k * every, b = Math.min(d.pages, a + every) - 1;
            const out = await lib().PDFDocument.create();
            const pages = await out.copyPages(d.doc, [...Array(b - a + 1).keys()].map((i) => a + i));
            pages.forEach((p) => out.addPage(p));
            outputs.push({ name: `${d.name.replace(/\.pdf$/i, "")}-part${k + 1}of${parts}.pdf`, doc: out });
          }
        }
      } else if (mode === "pages") {
        for (const d of ready) {
          for (let i = 0; i < d.pages; i++) {
            const out = await lib().PDFDocument.create();
            const [pg] = await out.copyPages(d.doc, [i]);
            out.addPage(pg);
            outputs.push({ name: `${d.name.replace(/\.pdf$/i, "")}-p${i + 1}.pdf`, doc: out });
          }
        }
      } else if (mode === "ranges") {
        if (ready.length !== 1) throw new Error(t("pdf.merge.err.single", null, "Range split needs exactly one file"));
        const d = ready[0];
        const ranges = parseRanges(optSplitRanges.value, d.pages);
        for (let k = 0; k < ranges.length; k++) {
          const [a, b] = ranges[k];
          const out = await lib().PDFDocument.create();
          const pages = await out.copyPages(d.doc, [...Array(b - a + 1).keys()].map((i) => a - 1 + i));
          pages.forEach((p) => out.addPage(p));
          outputs.push({ name: `${d.name.replace(/\.pdf$/i, "")}-p${a}-${b}.pdf`, doc: out });
        }
      }
      if (outputs.length > 1) {
        // multiple outputs → ZIP (STORE, minimal writer)
        const files = [];
        for (let i = 0; i < outputs.length; i++) {
          setBar(0.3 + 0.6 * (i / outputs.length), t("pdf.merge.status.splitting", { a: i + 1, b: outputs.length }, "Splitting {a}/{b}"));
          files.push({ name: outputs[i].name, data: await outputs[i].doc.save() });
        }
        setBar(0.95, t("pdf.merge.status.zipping", null, "Zipping…"));
        const zip = await zipStore(files);
        download(zip, `split-${outputs.length}.zip`);
        done(t("pdf.merge.status.split", { n: outputs.length }, "Split · {n} files (ZIP)"));
      } else if (outputs.length === 1) {
        const bytes = await outputs[0].doc.save();
        download(new Blob([bytes], { type: "application/pdf" }), outputs[0].name);
        done(t("pdf.merge.status.split1", { name: outputs[0].name }, "Split · {name}"));
      } else {
        throw new Error(t("pdf.merge.err.none", null, "No output"));
      }
    } catch (e) {
      fail(e.message);
    } finally {
      btnMerge.disabled = btnSplit.disabled = false;
    }
  }

  // ---------- minimal ZIP (method 0 STORE, CRC32) ----------
  function crc32(u8) {
    let table = [], c;
    for (let n = 0; n < 256; n++) {
      c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      table[n] = c >>> 0;
    }
    let crc = 0xffffffff;
    for (let i = 0; i < u8.length; i++) crc = table[(crc ^ u8[i]) & 0xff] ^ (crc >>> 8);
    return (crc ^ 0xffffffff) >>> 0;
  }
  async function zipStore(files) {
    const enc = new TextEncoder();
    const parts = [], central = [];
    let offset = 0;
    const now = new Date();
    const t = ((now.getHours() & 0x1f) << 11) | ((now.getMinutes() & 0x3f) << 5) | ((now.getSeconds() / 2) & 0x1f);
    const dt = (((now.getFullYear() - 1980) & 0x7f) << 9) | (((now.getMonth() + 1) & 0xf) << 5) | (now.getDate() & 0x1f);
    for (const f of files) {
      const u8 = f.data instanceof Uint8Array ? f.data : new Uint8Array(f.data);
      const nb = enc.encode(f.name);
      const crc = crc32(u8);
      const h = new DataView(new ArrayBuffer(30));
      h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(10, 0, true);
      h.setUint16(12, t, true); h.setUint16(14, dt, true); h.setUint32(14, crc, true);
      h.setUint32(18, u8.length, true); h.setUint32(22, u8.length, true); h.setUint16(26, nb.length, true);
      parts.push(new Uint8Array(h.buffer), nb, u8);
      central.push({ nb, crc, size: u8.length, offset });
      offset += 30 + nb.length + u8.length;
    }
    const cd = offset;
    for (const c of central) {
      const h = new DataView(new ArrayBuffer(46));
      h.setUint32(0, 0x02014b50, true); h.setUint16(4, 20, true); h.setUint16(6, 20, true); h.setUint16(8, 0x0800, true); h.setUint16(10, 0, true);
      h.setUint16(12, t, true); h.setUint16(14, dt, true); h.setUint32(16, c.crc, true); h.setUint32(20, c.size, true); h.setUint32(24, c.size, true);
      h.setUint16(28, c.nb.length, true); h.setUint32(42, c.offset, true);
      parts.push(new Uint8Array(h.buffer), c.nb);
      offset += 46 + c.nb.length;
    }
    const e = new DataView(new ArrayBuffer(22));
    e.setUint32(0, 0x06054b50, true); e.setUint16(8, central.length, true); e.setUint16(10, central.length, true);
    e.setUint32(12, offset - cd, true); e.setUint32(16, cd, true);
    parts.push(new Uint8Array(e.buffer));
    return new Blob(parts, { type: "application/zip" });
  }

  // ---------- list UI (reorder · keep range · rotate · remove) ----------
  function render() {
    if (!docs.length) {
      list.innerHTML = `<div class="empty">${t("pdf.merge.list.empty", null, "Nothing yet.")}</div>`;
      btnMerge.disabled = btnSplit.disabled = btnClear.disabled = true;
      return;
    }
    const ok = docs.some((d) => d.doc && !d.error);
    btnMerge.disabled = btnSplit.disabled = !ok;
    btnClear.disabled = false;
    list.innerHTML = docs
      .map((d, i) => {
        if (d.error) {
          return `<div class="doc err"><div class="doc-info"><div class="doc-name">${esc(d.name)}</div><div class="doc-meta">${fmtBytes(d.size)} · <span class="err">${d.error}</span></div></div><button class="rm" data-i="${i}">✕</button></div>`;
        }
        return `<div class="doc" data-i="${i}">
          <div class="grip" title="${t("pdf.merge.doc.grip", null, "Drag to reorder")}">⠿</div>
          <div class="doc-info">
            <div class="doc-name">${esc(d.name)}</div>
            <div class="doc-meta">${t("pdf.merge.doc.pages", { n: d.pages }, "{n}p")} · ${fmtBytes(d.size)}</div>
            <div class="keep-row" ${d.open ? "" : "style=\"display:none\""}>
              <input class="keep" data-i="${i}" placeholder="${t("pdf.merge.doc.keep.ph", null, "Pages to keep (e.g. 1-3,5) — empty = all")}">
              <button class="rot" data-i="${i}" data-r="-90" title="${t("pdf.merge.doc.rotL", null, "Rotate left 90°")}">↺</button>
              <button class="rot" data-i="${i}" data-r="90" title="${t("pdf.merge.doc.rotR", null, "Rotate right 90°")}">↻</button>
            </div>
          </div>
          <div class="doc-actions">
            <button class="pg" data-i="${i}" title="${t("pdf.merge.doc.expand", null, "Page range")}">⋯</button>
            <button class="rm" data-i="${i}" title="${t("common.remove", null, "Remove")}">✕</button>
          </div>
        </div>`;
      })
      .join("");
    list.querySelectorAll("button.rm").forEach((b) =>
      b.addEventListener("click", () => {
        docs.splice(+b.dataset.i, 1);
        render();
      })
    );
    list.querySelectorAll("button.pg").forEach((b) =>
      b.addEventListener("click", () => {
        const d = docs[+b.dataset.i];
        d.open = !d.open;
        render();
      })
    );
    list.querySelectorAll("button.rot").forEach((b) =>
      b.addEventListener("click", async () => {
        const d = docs[+b.dataset.i];
        const r = +b.dataset.r;
        d.doc.getPages().forEach((p) => p.setRotation(lib().degrees((p.getRotation().angle + r) % 360)));
        d.name = d.name.replace(/\.pdf$/i, "") + (r > 0 ? "-R" : "-L") + ".pdf";
        d.pages = d.doc.getPageCount();
        render();
        status.innerHTML = `<span class="ok">${t("pdf.merge.status.rotated", { name: esc(d.name), dir: r > 0 ? t("pdf.merge.rotated.r", null, "right") : t("pdf.merge.rotated.l", null, "left") }, "{name}: rotated {dir} 90°")}</span>`;
      })
    );
    // drag to reorder (HTML5 DnD)
    let dragI = null;
    list.querySelectorAll(".doc").forEach((el) => {
      el.draggable = true;
      el.addEventListener("dragstart", () => (dragI = +el.dataset.i));
      el.addEventListener("dragover", (e) => e.preventDefault());
      el.addEventListener("drop", (e) => {
        e.preventDefault();
        const to = +el.dataset.i;
        if (dragI == null || dragI === to) return;
        const [m] = docs.splice(dragI, 1);
        docs.splice(to, 0, m);
        render();
      });
    });
  }

  btnMerge.addEventListener("click", merge);
  btnSplit.addEventListener("click", split);
  btnClear.addEventListener("click", () => {
    docs = [];
    fileInput.value = "";
    status.innerHTML = "";
    render();
  });
  optSplitMode.addEventListener("change", () => {
    optSplitRanges.style.display = optSplitMode.value === "ranges" ? "" : "none";
    optSplitEvery.style.display = optSplitMode.value === "every" ? "" : "none";
  });

  // ---------- language change → refresh list (titles, page labels) ----------
  onLangChange(() => render());

  // ---------- dropzone ----------
  drop.addEventListener("click", () => fileInput.click());
  drop.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      fileInput.click();
    }
  });
  fileInput.addEventListener("change", () => addFiles(fileInput.files));
  ["dragenter", "dragover"].forEach((ev) =>
    drop.addEventListener(ev, (e) => {
      e.preventDefault();
      drop.classList.add("over");
    })
  );
  ["dragleave", "drop"].forEach((ev) =>
    drop.addEventListener(ev, (e) => {
      e.preventDefault();
      drop.classList.remove("over");
    })
  );
  drop.addEventListener("drop", (e) => addFiles(e.dataTransfer.files));
})();
