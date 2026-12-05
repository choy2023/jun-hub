// Image resize · compress · convert — Canvas API. HEIC/HEIF is decode-only via heic2any (wasm).
import { t, onChange as onLangChange } from "/hub/i18n.js";
(function () {
  const $ = (id) => document.getElementById(id);
  const drop = $("drop");
  const fileInput = $("file-input");
  const list = $("file-list");
  const status = $("img-status");
  const optW = $("opt-w");
  const optH = $("opt-h");
  const optLock = $("opt-lock");
  const optMode = $("opt-mode");
  const optFmt = $("opt-fmt");
  const optQ = $("opt-q");
  const optQVal = $("opt-q-val");
  const optStrip = $("opt-strip");
  const btnZip = $("btn-zip");
  const btnClear = $("btn-clear");

  // ---------- HEIC decoder, lazy-loaded (1.3MB — only when a .heic file is dropped) ----------
  let heicLoading = null;
  function loadHeic() {
    if (typeof heic2any === "function") return Promise.resolve();
    if (heicLoading) return heicLoading;
    status.innerHTML = `<span class="muted">${t("image.status.heic", null, "Loading HEIC decoder… (1.3MB, once)")}</span>`;
    heicLoading = new Promise((res, rej) => {
      const s = document.createElement("script");
      s.src = "/hub/vendor/heic/heic2any.min.js";
      s.onload = () => res();
      s.onerror = () => { heicLoading = null; rej(new Error(t("image.err.heicfail", null, "HEIC decoder failed to load"))); };
      document.head.appendChild(s);
    });
    return heicLoading;
  }

  /** @type {{file:File, name:string, w:number, h:number, size:number, blob?:Blob, outW?:number, outH?:number, outSize?:number, error?:string}[]} */
  let items = [];
  let objectUrls = [];

  const fmtMime = { jpeg: "image/jpeg", png: "image/png", webp: "image/webp" };
  const fmtExt = { jpeg: "jpg", png: "jpg", webp: "webp" };
  fmtExt.png = "png";

  // ---------- file reading ----------
  async function decodeImage(file) {
    let blob = file;
    const isHeic = /\.heic$|\.heif$/i.test(file.name) || file.type === "image/heic" || file.type === "image/heif";
    if (isHeic) {
      await loadHeic();
      const out = await heic2any({ blob: file, toType: "image/jpeg", quality: 0.95 });
      blob = Array.isArray(out) ? out[0] : out;
    }
    const url = URL.createObjectURL(blob);
    objectUrls.push(url);
    const img = await new Promise((res, rej) => {
      const i = new Image();
      i.onload = () => res(i);
      i.onerror = () => rej(new Error(t("image.err.open", null, "Cannot open image")));
      i.src = url;
    });
    return { img, blob, heic: isHeic };
  }

  async function addFiles(files) {
    const arr = [...files].filter((f) => /^image\//.test(f.type) || /\.(heic|heif|jxl)$/i.test(f.name));
    if (!arr.length) return;
    status.innerHTML = `<span class="muted">${t("image.status.reading", { a: 0, b: arr.length }, "Reading {a}/{b}")}</span>`;
    let i = 0;
    for (const f of arr) {
      i++;
      const it = { file: f, name: f.name, size: f.size, w: 0, h: 0 };
      try {
        const { img, heic } = await decodeImage(f);
        it.img = img; // keep the decoded image (no re-decode on reprocess)
        it.w = img.naturalWidth;
        it.h = img.naturalHeight;
        it.heic = heic;
      } catch (e) {
        it.error = e.message;
      }
      items.push(it);
      status.innerHTML = `<span class="muted">${t("image.status.reading", { a: i, b: arr.length }, "Reading {a}/{b}")}</span>`;
    }
    render();
    process();
  }

  // ---------- processing ----------
  // Guard against rapid input events: while processing, remember one pending request and run only the last
  let processing = false, pending = false;
  async function process() {
    if (processing) { pending = true; return; }
    processing = true;
    try {
      await processAll();
    } finally {
      processing = false;
      if (pending) { pending = false; process(); }
    }
  }
  async function processAll() {
    const fmt = optFmt.value;
    const q = Math.min(1, Math.max(0, parseFloat(optQ.value) / 100)); // slider is %, toBlob wants 0–1
    let done = 0;
    for (const it of items) {
      if (it.error || !it.w || !it.img) continue;
      try {
        const [ow, oh] = targetSize(it.w, it.h);
        const c = document.createElement("canvas");
        c.width = ow;
        c.height = oh;
        const ctx = c.getContext("2d");
        if (fmt === "jpeg") {
          ctx.fillStyle = "#fff";
          ctx.fillRect(0, 0, ow, oh);
        }
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(it.img, 0, 0, ow, oh);
        const blob = await new Promise((r) => c.toBlob(r, fmtMime[fmt], fmt === "png" ? undefined : q));
        it.blob = blob;
        it.outW = ow;
        it.outH = oh;
        it.outSize = blob.size;
        it.fmt = fmt;
        it.error = undefined;
      } catch (e) {
        it.error = e.message;
      }
      done++;
      status.innerHTML = `<span class="ok">${t("image.status.done", { a: done, b: items.filter((x) => !x.error).length }, "Processed {a}/{b}")}</span>`;
    }
    render();
  }
  function targetSize(w, h) {
    const mode = optMode.value;
    const W = parseInt(optW.value, 10) || 0;
    const H = parseInt(optH.value, 10) || 0;
    if (mode === "none" || (!W && !H)) return [w, h];
    if (mode === "fit") {
      // fit inside the box, keep aspect ratio
      if (W && H) {
        const r = Math.min(W / w, H / h);
        return [Math.round(w * r), Math.round(h * r)];
      }
      if (W) return [W, Math.round((h * W) / w)];
      return [Math.round((w * H) / h), H];
    }
    if (mode === "exact") {
      // exact size (ignore aspect ratio, stretch)
      return [W || w, H || h];
    }
    if (mode === "percent") {
      const p = (W || 100) / 100;
      return [Math.round(w * p), Math.round(h * p)];
    }
    return [w, h];
  }

  // ---------- render ----------
  function fmtBytes(n) {
    if (n == null) return "–";
    if (n < 1024) return n + " B";
    if (n < 1024 * 1024) return (n / 1024).toFixed(0) + " KB";
    return (n / 1024 / 1024).toFixed(2) + " MB";
  }
  function pct(a, b) {
    if (!a || !b) return "";
    const p = Math.round((1 - b / a) * 100);
    return p >= 0 ? `−${p}%` : `+${-p}%`;
  }
  function outName(it) {
    const base = it.name.replace(/\.[^.]+$/, "");
    const suffix = optMode.value === "none" || (!parseInt(optW.value, 10) && !parseInt(optH.value, 10)) ? "" : `-${it.outW}x${it.outH}`;
    return `${base}${suffix}.${fmtExt[it.fmt || optFmt.value]}`;
  }
  function render() {
    if (!items.length) {
      list.innerHTML = `<div class="empty">${t("image.result.empty", null, "Nothing yet.")}</div>`;
      btnZip.disabled = btnClear.disabled = true;
      return;
    }
    btnZip.disabled = false;
    // if every file has finished (output blob present), refresh the status line so it follows the UI language
    const done = items.filter((x) => x.blob).length;
    if (done === items.length) {
      status.innerHTML = `<span class="ok">${t("image.status.done", { a: done, b: items.filter((x) => !x.error).length }, "Processed {a}/{b}")}</span>`;
    }
    btnClear.disabled = false;
    list.innerHTML = items
      .map((it, i) => {
        if (it.error) {
          return `<div class="file-row err"><div class="file-info"><div class="file-name">${esc(it.name)}</div><div class="file-meta">${fmtBytes(it.size)} · <span class="err">${t("image.err.openfail", null, "Failed to open")}: ${esc(it.error)}</span></div></div></div>`;
        }
        const saving = pct(it.size, it.outSize);
        const savingCls = it.outSize && it.outSize < it.size ? "ok" : it.outSize ? "warn" : "";
        return `<div class="file-row">
          <div class="thumb" data-i="${i}"></div>
          <div class="file-info">
            <div class="file-name">${esc(it.name)}${it.heic ? ' <span class="badge meta">HEIC</span>' : ""}</div>
            <div class="file-meta">${it.w}×${it.h} · ${fmtBytes(it.size)} → <b>${it.outW}×${it.outH}</b> · <b>${fmtBytes(it.outSize)}</b> <span class="${savingCls}">${saving}</span></div>
          </div>
          <div class="file-actions">
            <button class="dl" data-i="${i}" ${it.blob ? "" : "disabled"}>⬇</button>
            <button class="rm" data-i="${i}" title="${t("common.remove", null, "Remove")}">✕</button>
          </div>
        </div>`;
      })
      .join("");
    // thumbnail shows the actual output blob (preview === download)
    items.forEach((it, i) => {
      if (!it.blob) return;
      const t = list.querySelector(`.thumb[data-i="${i}"]`);
      if (!t) return;
      const url = URL.createObjectURL(it.blob);
      objectUrls.push(url);
      const img = new Image();
      img.src = url;
      t.appendChild(img);
    });
    list.querySelectorAll("button.dl").forEach((b) =>
      b.addEventListener("click", () => {
        const it = items[+b.dataset.i];
        if (!it || !it.blob) return;
        const a = document.createElement("a");
        a.href = URL.createObjectURL(it.blob);
        a.download = outName(it);
        document.body.appendChild(a);
        a.click();
        setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
      })
    );
    list.querySelectorAll("button.rm").forEach((b) =>
      b.addEventListener("click", () => {
        items.splice(+b.dataset.i, 1);
        render();
      })
    );
  }
  function esc(s) {
    return String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  }

  // ---------- ZIP (batch) — minimal STORE-only ZIP writer ----------
  // Standard ZIP (method 0, CRC32). Enough to bundle a few files without a library.
  function crc32(buf) {
    let c, table = [];
    for (let n = 0; n < 256; n++) {
      c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      table[n] = c >>> 0;
    }
    let crc = 0xffffffff;
    const dv = new DataView(buf);
    for (let i = 0; i < buf.byteLength; i++) crc = table[(crc ^ dv.getUint8(i)) & 0xff] ^ (crc >>> 8);
    return (crc ^ 0xffffffff) >>> 0;
  }
  async function buildZip(files) {
    // files: [{name, data:Uint8Array}]
    const enc = new TextEncoder();
    const parts = [];
    const central = [];
    let offset = 0;
    const now = new Date();
    const dosTime = ((now.getHours() & 0x1f) << 11) | ((now.getMinutes() & 0x3f) << 5) | ((now.getSeconds() / 2) & 0x1f);
    const dosDate = (((now.getFullYear() - 1980) & 0x7f) << 9) | (((now.getMonth() + 1) & 0xf) << 5) | (now.getDate() & 0x1f);
    for (const f of files) {
      const nameB = enc.encode(f.name);
      const crc = crc32(f.data.buffer);
      const local = new DataView(new ArrayBuffer(30));
      local.setUint32(0, 0x04034b50, true);
      local.setUint16(4, 20, true); // version
      local.setUint16(6, 0x0800, true); // UTF-8 flag
      local.setUint16(8, 0, true); // method STORE
      local.setUint16(10, dosTime, true);
      local.setUint16(12, dosDate, true);
      local.setUint32(14, crc, true);
      local.setUint32(18, f.data.byteLength, true);
      local.setUint32(22, f.data.byteLength, true);
      local.setUint16(26, nameB.byteLength, true);
      local.setUint16(28, 0, true);
      parts.push(new Uint8Array(local.buffer), nameB, f.data);
      central.push({ nameB, crc, size: f.data.byteLength, offset });
      offset += 30 + nameB.byteLength + f.data.byteLength;
    }
    const cdStart = offset;
    for (const c of central) {
      const h = new DataView(new ArrayBuffer(46));
      h.setUint32(0, 0x02014b50, true);
      h.setUint16(4, 20, true);
      h.setUint16(6, 20, true);
      h.setUint16(8, 0x0800, true);
      h.setUint16(10, 0, true);
      h.setUint16(12, dosTime, true);
      h.setUint16(14, dosDate, true);
      h.setUint32(16, c.crc, true);
      h.setUint32(20, c.size, true);
      h.setUint32(24, c.size, true);
      h.setUint16(28, c.nameB.byteLength, true);
      h.setUint16(30, 0, true);
      h.setUint16(32, 0, true);
      h.setUint16(34, 0, true);
      h.setUint16(36, 0, true);
      h.setUint32(38, 0, true);
      h.setUint32(42, c.offset, true);
      parts.push(new Uint8Array(h.buffer), c.nameB);
      offset += 46 + c.nameB.byteLength;
    }
    const eocd = new DataView(new ArrayBuffer(22));
    eocd.setUint32(0, 0x06054b50, true);
    eocd.setUint16(8, central.length, true);
    eocd.setUint16(10, central.length, true);
    eocd.setUint32(12, offset - cdStart, true);
    eocd.setUint32(16, cdStart, true);
    parts.push(new Uint8Array(eocd.buffer));
    return new Blob(parts, { type: "application/zip" });
  }

  btnZip.addEventListener("click", async () => {
    const ready = items.filter((it) => it.blob);
    if (!ready.length) return;
    btnZip.disabled = true;
    status.innerHTML = `<span class="muted">${t("image.status.zipping", null, "Building ZIP…")}</span>`;
    try {
      const files = [];
      const used = new Set();
      for (const it of ready) {
        let n = outName(it);
        let k = 1;
        while (used.has(n)) n = n.replace(/(\.[^.]+)$/, ` (${k++})$1`);
        used.add(n);
        files.push({ name: n, data: new Uint8Array(await it.blob.arrayBuffer()) });
      }
      const zip = await buildZip(files);
      const a = document.createElement("a");
      a.href = URL.createObjectURL(zip);
      a.download = `junhub-images-${ready.length}.zip`;
      document.body.appendChild(a);
      a.click();
      setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
      status.innerHTML = `<span class="ok">${t("image.status.zip", { n: ready.length, size: fmtBytes(zip.size) }, "ZIP · {n} files · {size}")}</span>`;
    } catch (e) {
      status.innerHTML = `<span class="err">${e.message}</span>`;
    } finally {
      btnZip.disabled = false;
    }
  });
  btnClear.addEventListener("click", () => {
    items = [];
    objectUrls.forEach((u) => URL.revokeObjectURL(u));
    objectUrls = [];
    fileInput.value = "";
    status.innerHTML = "";
    render();
  });

  // ---------- form ----------
  function lockOn() {
    return optLock.classList.contains("active");
  }
  function syncLock() {
    if (!lockOn()) return;
    // width changed → derive height from the first image's aspect ratio
    const first = items.find((x) => x.w);
    if (!first) return;
    const w = parseInt(optW.value, 10);
    if (w) optH.value = Math.round((first.h * w) / first.w);
  }
  optW.addEventListener("input", () => { syncLock(); process(); });
  optH.addEventListener("input", process);
  optMode.addEventListener("change", () => {
    optMode.value === "percent" ? (optW.value = 50) : (optW.value = "");
    optH.value = "";
    process();
  });
  optFmt.addEventListener("change", process);
  optQ.addEventListener("input", () => {
    optQVal.textContent = optQ.value + "%";
    process();
  });
  optLock.addEventListener("click", () => {
    const on = !lockOn();
    optLock.classList.toggle("active", on);
    optLock.setAttribute("aria-pressed", on);
    optLock.textContent = on ? "🔒" : "🔓";
    if (on) syncLock();
    process();
  });

  // ---------- language change → refresh dynamic UI ----------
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

  // release ObjectURLs on unload
  window.addEventListener("beforeunload", () => objectUrls.forEach((u) => URL.revokeObjectURL(u)));
})();
