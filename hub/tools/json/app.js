// JSON 포맷터 — 외부 의존성 0, 순수 브라우저 API만 사용
(function () {
  const input = document.getElementById("json-input");
  const output = document.getElementById("json-output");
  const status = document.getElementById("json-status");
  const btnFormat = document.getElementById("btn-format");
  const btnMinify = document.getElementById("btn-minify");
  const btnSort = document.getElementById("btn-sort");
  const btnCopy = document.getElementById("btn-copy");
  const btnClear = document.getElementById("btn-clear");
  const btnSample = document.getElementById("btn-sample");
  const indentSel = document.getElementById("indent");
  const toast = document.getElementById("toast");

  let toastTimer = null;
  function showToast(msg) {
    toast.textContent = msg;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 1500);
  }

  function setStatus(kind, msg) {
    status.innerHTML = "";
    const span = document.createElement("span");
    span.className = kind;
    span.textContent = msg;
    status.appendChild(span);
  }

  function tryParse() {
    const raw = input.value;
    if (!raw.trim()) {
      setStatus("warn", "입력이 비어 있어");
      return null;
    }
    try {
      const v = JSON.parse(raw);
      setStatus("ok", "유효한 JSON · " + raw.length.toLocaleString() + " bytes");
      return v;
    } catch (e) {
      setStatus("err", "오류: " + e.message);
      return null;
    }
  }

  function sortKeysDeep(v) {
    if (Array.isArray(v)) return v.map(sortKeysDeep);
    if (v && typeof v === "object") {
      const out = {};
      for (const k of Object.keys(v).sort()) out[k] = sortKeysDeep(v[k]);
      return out;
    }
    return v;
  }

  function render(v, space) {
    try {
      output.value = JSON.stringify(v, null, space);
      return true;
    } catch (e) {
      setStatus("err", "직렬화 실패: " + e.message);
      return false;
    }
  }

  function getIndent() {
    const v = indentSel.value;
    return v === "tab" ? "\t" : v === "min" ? 0 : parseInt(v, 10);
  }

  btnFormat.addEventListener("click", () => {
    const v = tryParse();
    if (v === null) return;
    render(v, getIndent());
  });

  btnMinify.addEventListener("click", () => {
    const v = tryParse();
    if (v === null) return;
    render(v, 0);
  });

  btnSort.addEventListener("click", () => {
    const v = tryParse();
    if (v === null) return;
    render(sortKeysDeep(v), getIndent());
    showToast("키 정렬 완료");
  });

  btnCopy.addEventListener("click", async () => {
    const text = output.value;
    if (!text) {
      showToast("복사할 결과가 없어");
      return;
    }
    try {
      await navigator.clipboard.writeText(text);
      showToast("복사됨");
    } catch (_) {
      output.select();
      document.execCommand("copy");
      showToast("복사됨 (fallback)");
    }
  });

  btnClear.addEventListener("click", () => {
    input.value = "";
    output.value = "";
    setStatus("warn", "입력이 비어 있어");
    input.focus();
  });

  btnSample.addEventListener("click", () => {
    input.value = JSON.stringify({
      name: "jun-hub",
      version: "0.1.0",
      tools: ["ocr", "json", "pdf-to-word"],
      meta: { deps: 3, build: null, stack: ["html", "js", "react"] },
      private: true
    });
    const v = tryParse();
    if (v !== null) render(v, 2);
  });

  // 실시간 유효성 (디바운스)
  let t = null;
  input.addEventListener("input", () => {
    clearTimeout(t);
    t = setTimeout(() => {
      if (input.value.trim()) tryParse();
    }, 300);
  });

  // Tab 키로 들여쓰기
  input.addEventListener("keydown", (e) => {
    if (e.key === "Tab") {
      e.preventDefault();
      const s = input.selectionStart, en = input.selectionEnd;
      input.value = input.value.slice(0, s) + "  " + input.value.slice(en);
      input.selectionStart = input.selectionEnd = s + 2;
    }
  });

  // Ctrl/Cmd+Enter = 포맷
  input.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      e.preventDefault();
      btnFormat.click();
    }
  });

  // 샘플로 시작
  btnSample.click();
  input.focus();
})();
