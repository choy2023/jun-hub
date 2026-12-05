// QR generator — qrcode-generator (Kazuhiko Arase, MIT). Renders the module matrix directly to SVG / Canvas.
import { t, onChange as onLangChange } from "/hub/i18n.js";
(function () {
  // The library default stringToBytes is ASCII-only (charCodeAt & 0xff), which corrupts Korean/emoji → use the UTF-8 encoder
  qrcode.stringToBytes = qrcode.stringToBytesFuncs["UTF-8"];

  const $ = (id) => document.getElementById(id);
  const input = $("qr-input");
  const preview = $("qr-preview");
  const status = $("qr-status");
  const statSize = $("stat-size");
  const statEc = $("stat-ec");
  const btnSvg = $("btn-svg");
  const btnPng = $("btn-png");
  const btnCopy = $("btn-copy");
  const tabs = document.querySelectorAll(".tab");
  const panes = document.querySelectorAll(".pane-input");
  const optEc = $("opt-ec");
  const optFg = $("opt-fg");
  const optBg = $("opt-bg");
  const optMargin = $("opt-margin");
  const optSize = $("opt-size");
  const optRound = $("opt-round");

  let mode = "text"; // text | wifi | vcard
  let lastSvg = "";

  // ---------- input value → payload string ----------
  function readText() {
    const v = input.value.trim();
    if (!v) return "";
    // No scheme but looks like a domain → prepend https://
    if (!/^[a-z][a-z0-9+.-]*:/i.test(v) && /^[\w-]+(\.[\w-]+)+([/?#]|$)/i.test(v)) return "https://" + v;
    return v;
  }
  function readWifi() {
    const ssid = $("wifi-ssid").value.trim();
    const pass = $("wifi-pass").value;
    const enc = $("wifi-enc").value;
    const hidden = $("wifi-hidden").checked;
    if (!ssid) return "";
    // ZXing/Android convention: escape \ ; , " only; leave ":" as is.
    const esc = (s) => s.replace(/([\\;,"])/g, "\\$1");
    return `WIFI:T:${enc};S:${esc(ssid)};P:${esc(pass)};${hidden ? "H:true;" : ""};`;
  }
  function readVcard() {
    const name = $("vc-name").value.trim();
    if (!name) return "";
    const org = $("vc-org").value.trim();
    const phone = $("vc-phone").value.trim();
    const email = $("vc-email").value.trim();
    const url = $("vc-url").value.trim();
    const lines = ["BEGIN:VCARD", "VERSION:3.0", `FN:${name}`, `N:${name};;;;`];
    if (org) lines.push(`ORG:${org}`);
    if (phone) lines.push(`TEL;TYPE=CELL:${phone}`);
    if (email) lines.push(`EMAIL:${email}`);
    if (url) lines.push(`URL:${url}`);
    lines.push("END:VCARD");
    return lines.join("\n");
  }
  function readData() {
    if (mode === "wifi") return readWifi();
    if (mode === "vcard") return readVcard();
    return readText();
  }

  // ---------- QR build ----------
  // qrcode-generator throws plain strings ("code length overflow") — normalise to a readable, localised message.
  const htmlEsc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  function qrError(e) {
    const msg = String((e && e.message) || e || "");
    if (/overflow|too long/i.test(msg)) return t("qr.err.tooLong", null, "Content is too long for a QR code. Lower the error-correction level or shorten it.");
    return msg || t("common.failed", null, "Failed");
  }
  function build() {
    const data = readData();
    btnSvg.disabled = btnPng.disabled = btnCopy.disabled = true;
    if (!data) {
      preview.innerHTML = "";
      status.innerHTML = `<span class="muted">${t("qr.status.waiting", null, "Waiting for input")}</span>`;
      statSize.textContent = statEc.textContent = "–";
      lastSvg = "";
      return;
    }
    try {
      const ec = optEc.value; // L M Q H
      const qr = qrcode(0, ec);
      qr.addData(data, "Byte");
      qr.make();
      const n = qr.getModuleCount();
      const fg = optFg.value;
      const bg = optBg.value;
      const margin = parseInt(optMargin.value, 10);
      const round = parseFloat(optRound.value); // 0 ~ 0.5
      const unit = 10; // viewBox units per module
      const size = (n + margin * 2) * unit;

      // modules → one SVG path (compact file, crisp at any size)
      let d = "";
      for (let y = 0; y < n; y++) {
        for (let x = 0; x < n; x++) {
          if (!qr.isDark(x, y)) continue;
          const px = (x + margin) * unit, py = (y + margin) * unit;
          // round only exposed corners (check neighbours)
          const up = y > 0 && qr.isDark(x, y - 1);
          const dn = y < n - 1 && qr.isDark(x, y + 1);
          const lf = x > 0 && qr.isDark(x - 1, y);
          const rt = x < n - 1 && qr.isDark(x + 1, y);
          if (round > 0) {
            const r = unit * round;
            const tl = !up && !lf ? r : 0, tr = !up && !rt ? r : 0, br = !dn && !rt ? r : 0, bl = !dn && !lf ? r : 0;
            d += `M${px + tl},${py}H${px + unit - tr}${tr ? `A${tr},${tr} 0 0 1 ${px + unit},${py + tr}` : ""}V${py + unit - br}${br ? `A${br},${br} 0 0 1 ${px + unit - br},${py + unit}` : ""}H${px + bl}${bl ? `A${bl},${bl} 0 0 1 ${px},${py + unit - bl}` : ""}V${py + tl}${tl ? `A${tl},${tl} 0 0 1 ${px + tl},${py}` : ""}Z`;
          } else {
            d += `M${px},${py}h${unit}v${unit}h${-unit}z`;
          }
        }
      }
      lastSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" shape-rendering="crispEdges">
  <rect width="100%" height="100%" fill="${bg}"/>
  <path fill="${fg}" d="${d}"/>
</svg>`;
      preview.innerHTML = lastSvg;
      // apply preview size to the SVG
      const svg = preview.querySelector("svg");
      svg.setAttribute("width", parseInt(optSize.value, 10));
      svg.setAttribute("height", parseInt(optSize.value, 10));
      status.innerHTML = `<span class="ok">${t("qr.status.ready", null, "Ready")}</span>`;
      statSize.textContent = `${n}×${n}`;
      statEc.textContent = `${ec} · ${{ L: "7%", M: "15%", Q: "25%", H: "30%" }[ec]}`;
      btnSvg.disabled = btnPng.disabled = btnCopy.disabled = false;
    } catch (e) {
      status.innerHTML = `<span class="err">${htmlEsc(qrError(e))}</span>`;
      preview.innerHTML = "";
      lastSvg = "";
    }
  }

  // ---------- download ----------
  function download(blob, name) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  function baseName() {
    const v = (mode === "text" ? input.value : mode === "wifi" ? $("wifi-ssid").value : $("vc-name").value).trim();
    const s = (v || "qr").replace(/^https?:\/\//, "").replace(/[^a-zA-Z0-9가-힣._-]+/g, "-").slice(0, 40);
    return "qr-" + s;
  }
  function svgBlob() {
    return new Blob([lastSvg], { type: "image/svg+xml;charset=utf-8" });
  }
  function pngBlob(scale) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      const url = URL.createObjectURL(svgBlob());
      img.onload = () => {
        const c = document.createElement("canvas");
        c.width = c.height = scale;
        const ctx = c.getContext("2d");
        ctx.drawImage(img, 0, 0, scale, scale);
        URL.revokeObjectURL(url);
        c.toBlob((b) => (b ? resolve(b) : reject(new Error(t("qr.err.png", null, "PNG conversion failed")))), "image/png");
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error(t("qr.err.svg2png", null, "SVG → PNG failed"))); };
      img.src = url;
    });
  }

  btnSvg.addEventListener("click", () => download(svgBlob(), baseName() + ".svg"));
  btnPng.addEventListener("click", async () => {
    btnPng.disabled = true;
    try {
      download(await pngBlob(2048), baseName() + ".png");
      status.innerHTML = `<span class="ok">${t("qr.status.png", null, "PNG downloaded")}</span>`;
    } catch (e) {
      status.innerHTML = `<span class="err">${e.message}</span>`;
    } finally {
      btnPng.disabled = false;
    }
  });
  btnCopy.addEventListener("click", async () => {
    try {
      const blob = await pngBlob(1024);
      const item = new ClipboardItem({ "image/png": blob });
      await navigator.clipboard.write([item]);
      status.innerHTML = `<span class="ok">${t("qr.status.copied", null, "Image copied to clipboard")}</span>`;
    } catch (e) {
      // fallback: copy SVG markup as text
      try {
        await navigator.clipboard.writeText(lastSvg);
        status.innerHTML = `<span class="ok">${t("qr.status.copiedsvg", null, "SVG markup copied (image copy unsupported)")}</span>`;
      } catch (_) {
        status.innerHTML = `<span class="err">${t("qr.status.copyfail", null, "Clipboard copy failed")}</span>`;
      }
    }
  });

  // ---------- tabs ----------
  tabs.forEach((t) =>
    t.addEventListener("click", () => {
      tabs.forEach((x) => x.classList.toggle("active", x === t));
      mode = t.dataset.mode;
      panes.forEach((p) => p.classList.toggle("hidden", p.dataset.mode !== mode));
      build();
    })
  );

  // ---------- input events ----------
  let timer = null;
  const debounce = () => {
    clearTimeout(timer);
    timer = setTimeout(build, 120);
  };
  document.querySelectorAll(".pane-input input, .pane-input textarea, .pane-input select").forEach((el) => {
    el.addEventListener("input", debounce);
    el.addEventListener("change", debounce);
  });
  [optEc, optFg, optBg, optMargin, optSize, optRound].forEach((el) => el.addEventListener("input", debounce));

  // ---------- language change → refresh dynamic strings ----------
  onLangChange(() => build());

  // ---------- initial value ----------
  input.value = "https://junhub.dev/hub/";
  build();
})();
