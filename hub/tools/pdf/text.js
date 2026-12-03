// PDF text extraction — pdfjs-dist (text layer) + docx (Word output). Everything runs in the browser.
import { t } from "/hub/i18n.js";
import * as pdfjsLib from "/hub/vendor/pdfjs/pdf.min.mjs";
pdfjsLib.GlobalWorkerOptions.workerSrc = "/hub/vendor/pdfjs/pdf.worker.min.mjs";

(function () {
  const drop = document.getElementById("drop");
  const fileInput = document.getElementById("file-input");
  const preview = document.getElementById("preview");
  const status = document.getElementById("pdf-status");
  const bar = document.querySelector("#pdf-bar i");
  const btnTxt = document.getElementById("btn-txt");
  const btnDocx = document.getElementById("btn-docx");
  const optParagraphs = document.getElementById("opt-paragraphs");
  const optPages = document.getElementById("opt-pages");
  const optHyphen = document.getElementById("opt-hyphen");
  const statPages = document.getElementById("stat-pages");
  const statChars = document.getElementById("stat-chars");
  const statParas = document.getElementById("stat-paras");
  const sampleText = document.getElementById("sample-text");

  let current = null; // { name, pages: [{ lines: [[items]] }], chars, paragraphs }

  function setStatus(kind, msg) {
    status.innerHTML = `<span class="${kind}">${msg}</span>`;
  }
  function setProgress(p) {
    bar.style.width = Math.round(p * 100) + "%";
  }
  function reset() {
    current = null;
    btnTxt.disabled = btnDocx.disabled = true;
    statPages.textContent = statChars.textContent = statParas.textContent = "–";
    renderSample(null);
    preview.innerHTML = "";
    document.getElementById("preview-empty").style.display = "";
    bar.style.width = "0%";
  }
  function fmtInt(n) {
    return n.toLocaleString("ko-KR");
  }
  function baseName(name) {
    return name.replace(/\.pdf$/i, "");
  }

  // ---- text layer → group items into lines ----
  // pdfjs TextItem: str, transform([a,b,c,d,e,f]) → x=e, y=f, width, height
  // Same line = items with similar y. Tolerance = 40% of glyph height.
  function pageToLines(textContent) {
    const items = textContent.items
      .filter((it) => it.str && it.str.length > 0 && !it.str.match(/^\s+$/))
      .map((it) => ({
        str: it.str,
        x: it.transform[4],
        y: it.transform[5],
        w: it.width || 0,
        h: Math.abs(it.transform[3]) || Math.abs(it.transform[0]) || 10,
        hasEOL: !!it.hasEOL,
      }))
      .sort((a, b) => b.y - a.y || a.x - b.x);

    const lines = [];
    let line = null;
    for (const it of items) {
      if (!line || Math.abs(line.y - it.y) > Math.max(2, it.h * 0.4)) {
        line = { y: it.y, x: it.x, h: it.h, items: [it] };
        lines.push(line);
      } else {
        line.items.push(it);
      }
    }
    // sort items in the line by x, then join (gap between items → space)
    for (const l of lines) {
      l.items.sort((a, b) => a.x - b.x);
      let s = "";
      let prevEnd = null;
      for (const it of l.items) {
        if (prevEnd !== null) {
          const gap = it.x - prevEnd;
          if (gap > it.h * 0.2 && !s.endsWith(" ") && !it.str.startsWith(" ")) s += " ";
        }
        s += it.str;
        prevEnd = it.x + it.w;
      }
      l.text = s.replace(/\s+/g, " ").trim();
      l.x = l.items[0].x;
      l.w = (prevEnd || 0) - l.x;
    }
    return lines.filter((l) => l.text.length > 0);
  }

  // ---- lines → paragraphs ----
  // Paragraph break when: (1) vertical gap ≥ 1.5× line height, or (2) the line is indented. Font-size changes are ignored (kept simple).
  // Hyphenation: trailing "-" + next line starts lowercase → drop the hyphen and join
  function linesToParagraphs(lines, opts) {
    const paras = [];
    let cur = [];
    let prev = null;
    const push = () => {
      if (cur.length) paras.push(cur);
      cur = [];
    };
    for (const l of lines) {
      if (prev) {
        const gap = prev.y - l.y;
        const lineH = Math.max(prev.h, l.h, 1);
        const indent = l.x - (opts.leftMargin ?? l.x);
        const newPara =
          gap > lineH * 1.6 ||
          (indent > lineH * 1.5 && cur.length > 0) ||
          (opts.hardBreakBefore && opts.hardBreakBefore(l, prev));
        if (newPara) push();
      }
      cur.push(l);
      prev = l;
    }
    push();

    // join the line
    return paras.map((pl) => {
      let s = "";
      for (let i = 0; i < pl.length; i++) {
        const t = pl[i].text;
        if (i === 0) {
          s = t;
          continue;
        }
        if (opts.joinHyphen && /[\u00AD-]$/.test(s) && /^[a-z\u00e0-\u00ff]/.test(t)) {
          s = s.replace(/[\u00AD-]$/, "") + t;
        } else {
          s += " " + t;
        }
      }
      // also join in-line "responsi- ble" (hyphen followed by a space)
      return joinHyphen(s, opts.joinHyphen).replace(/\s+$/g, "");
    });
  }

  // ---- file loading ----
  async function load(file) {
    reset();
    if (!file || !/\.pdf$/i.test(file.name)) {
      setStatus("err", t("pdf.text.status.onlypdf", null, "PDF files only"));
      return;
    }
    document.getElementById("preview-empty").style.display = "none";
    preview.innerHTML = `<div class="file-chip">${file.name} · ${(file.size / 1024 / 1024).toFixed(2)} MB</div>`;
    setStatus("", t("pdf.text.status.reading", null, "Reading…"));
    try {
      const buf = await file.arrayBuffer();
      const doc = await pdfjsLib.getDocument({ data: new Uint8Array(buf) }).promise;
      const num = doc.numPages;
      const pages = [];
      let totalChars = 0;
      let emptyPages = 0;
      for (let i = 1; i <= num; i++) {
        const page = await doc.getPage(i);
        const tc = await page.getTextContent();
        const lines = pageToLines(tc);
        if (lines.length === 0) emptyPages++;
        totalChars += lines.reduce((n, l) => n + l.text.length, 0);
        pages.push({ num: i, lines });
        setProgress(i / num);
      }
      doc.destroy();
      if (totalChars === 0) {
        setStatus("err", t("pdf.text.status.scanned", null, "No text layer — this looks like a scanned PDF"));
        return;
      }
      current = { name: file.name, pages, totalChars, emptyPages };
      const opts = readOpts();
      const paras = buildOutput(current, opts);
      statPages.textContent = t("pdf.text.stat.npages", { n: num }, "{n}p") + (emptyPages ? t("pdf.text.stat.empty", { n: emptyPages }, " ({n} empty)") : "");
      statChars.textContent = t("pdf.text.stat.nchars", { n: fmtInt(totalChars) }, "{n}");
      statParas.textContent = t("pdf.text.stat.nparas", { n: fmtInt(paras.reduce((n, p) => n + p.paragraphs.length, 0)) }, "{n}");
      renderSample(current, opts);
      btnTxt.disabled = btnDocx.disabled = false;
      setStatus("ok", t("pdf.text.status.done", { n: fmtInt(totalChars) }, "Done · {n} chars") + (emptyPages ? t("pdf.text.status.emptyimg", { n: emptyPages }, " · {n}p image-only") : ""));
    } catch (e) {
      console.error(e);
      setStatus("err", t("common.failed", null, "Failed") + ": " + (e && e.message ? e.message : e));
    }
  }

  function readOpts() {
    return {
      paragraphs: optParagraphs.checked,
      pageBreaks: optPages.checked,
      joinHyphen: optHyphen.checked,
    };
  }

  // hyphen + space + lowercase → remove hyphen and space, join (true hyphenated words like "well-known" have no following space, so they survive)
  function joinHyphen(s, on) {
    if (!on) return s.replace(/\u00AD/g, "");
    return s.replace(/[\u00AD-]\s+([a-z\u00e0-\u00ff])/g, "$1").replace(/\u00AD/g, "");
  }

  function buildOutput(cur, opts) {
    return cur.pages.map((p) => {
      const lines = p.lines;
      let paragraphs;
      if (opts.paragraphs) {
        const leftMargin = lines.length ? Math.min(...lines.map((l) => l.x)) : 0;
        paragraphs = linesToParagraphs(lines, { ...opts, leftMargin });
      } else {
        paragraphs = lines.map((l) => joinHyphen(l.text, opts.joinHyphen));
      }
      return { num: p.num, paragraphs };
    });
  }

  function toTxt(cur, opts) {
    const pages = buildOutput(cur, opts);
    return pages
      .map((p) => (opts.pageBreaks ? t("pdf.text.pagebreak", { n: p.num }, "--- page {n} ---") + "\n" : "") + p.paragraphs.join("\n\n"))
      .join("\n\n");
  }

  function download(blob, filename) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      URL.revokeObjectURL(a.href);
      a.remove();
    }, 1000);
  }

  // ---- Word output ----
  async function toDocx(cur, opts) {
    const { Document, Packer, Paragraph, TextRun, PageBreak } = docx;
    const pages = buildOutput(cur, opts);
    const children = [];
    pages.forEach((p, pi) => {
      if (pi > 0 && opts.pageBreaks) {
        children.push(new Paragraph({ children: [new PageBreak()] }));
      }
      for (const text of p.paragraphs) {
        children.push(
          new Paragraph({
            children: [new TextRun({ text, size: 22, font: "Calibri" })],
            spacing: { after: opts.paragraphs ? 160 : 0, line: 300 },
          })
        );
      }
    });
    const doc = new Document({
      creator: "jun-hub",
      title: baseName(cur.name),
      sections: [{ properties: {}, children }],
    });
    return Packer.toBlob(doc);
  }

  function renderSample(cur, opts) {
    if (!cur) {
      sampleText.textContent = "";
      return;
    }
    // preview = first 2 pages through the exact same code path as the TXT output
    const head = toTxt({ ...cur, pages: cur.pages.slice(0, 2) }, opts);
    sampleText.textContent = head.length > 1800 ? head.slice(0, 1800) + "\n…" : head;
  }

  // ---- events ----
  fileInput.addEventListener("change", () => load(fileInput.files[0]));
  drop.addEventListener("dragover", (e) => {
    e.preventDefault();
    drop.classList.add("over");
  });
  drop.addEventListener("dragleave", () => drop.classList.remove("over"));
  drop.addEventListener("drop", (e) => {
    e.preventDefault();
    drop.classList.remove("over");
    const f = e.dataTransfer.files && e.dataTransfer.files[0];
    if (f) load(f);
  });
  drop.addEventListener("click", () => fileInput.click());

  [optParagraphs, optPages, optHyphen].forEach((el) =>
    el.addEventListener("change", () => {
      if (!current) return;
      const opts = readOpts();
      const paras = buildOutput(current, opts);
      statParas.textContent = t("pdf.text.stat.nparas", { n: fmtInt(paras.reduce((n, p) => n + p.paragraphs.length, 0)) }, "{n}");
      renderSample(current, opts);
    })
  );

  btnTxt.addEventListener("click", () => {
    if (!current) return;
    const txt = toTxt(current, readOpts());
    download(new Blob(["\uFEFF" + txt], { type: "text/plain;charset=utf-8" }), baseName(current.name) + ".txt");
  });
  btnDocx.addEventListener("click", async () => {
    if (!current) return;
    btnDocx.disabled = true;
    setStatus("", t("pdf.text.status.wording", null, "Building Word…"));
    try {
      const blob = await toDocx(current, readOpts());
      download(blob, baseName(current.name) + ".docx");
      setStatus("ok", t("pdf.text.status.worddone", null, "Done · Word downloaded"));
    } catch (e) {
      console.error(e);
      setStatus("err", t("pdf.text.status.wordfail", null, "Word build failed") + ": " + (e && e.message ? e.message : e));
    } finally {
      btnDocx.disabled = false;
    }
  });
})();
