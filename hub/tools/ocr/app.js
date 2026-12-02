// 이미지 글자 추출 (OCR) — tesseract.js, 언어팩까지 전부 로컬 vendor에서 로드 (CDN 미사용)
(function () {
  const drop = document.getElementById("drop");
  const fileInput = document.getElementById("file-input");
  const preview = document.getElementById("preview");
  const output = document.getElementById("ocr-output");
  const status = document.getElementById("ocr-status");
  const bar = document.getElementById("ocr-bar");
  const langSel = document.getElementById("lang");
  const psmSel = document.getElementById("psm");
  const btnRun = document.getElementById("btn-run");
  const btnCopy = document.getElementById("btn-copy");
  const btnClear = document.getElementById("btn-clear");
  const toast = document.getElementById("toast");

  let currentFile = null;
  let toastTimer = null;

  function showToast(msg) {
    toast.textContent = msg;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 1800);
  }

  function setStatus(kind, msg) {
    status.innerHTML = "";
    const s = document.createElement("span");
    s.className = kind;
    s.textContent = msg;
    status.appendChild(s);
  }

  function setProgress(p) {
    bar.firstElementChild.style.width = Math.round(p * 100) + "%";
  }

  function loadImage(file) {
    if (!file || !file.type.startsWith("image/")) {
      setStatus("err", "이미지 파일만 가능해 (png/jpg/webp/bmp)");
      return;
    }
    currentFile = file;
    const url = URL.createObjectURL(file);
    preview.src = url;
    preview.style.display = "block";
    document.getElementById("preview-empty").style.display = "none";
    setStatus("ok", file.name + " · " + (file.size / 1024).toFixed(0) + " KB");
    btnRun.disabled = false;
  }

  // 드래그 앤 드롭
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
  drop.addEventListener("drop", (e) => {
    const f = e.dataTransfer.files && e.dataTransfer.files[0];
    if (f) loadImage(f);
  });
  drop.addEventListener("click", () => fileInput.click());
  fileInput.addEventListener("change", () => {
    if (fileInput.files[0]) loadImage(fileInput.files[0]);
  });

  // 붙여넣기 (Ctrl+V) 지원
  window.addEventListener("paste", (e) => {
    const items = e.clipboardData && e.clipboardData.items;
    if (!items) return;
    for (const it of items) {
      if (it.type.startsWith("image/")) {
        loadImage(it.getAsFile());
        break;
      }
    }
  });

  // 테마 토글
  const themeBtn = document.getElementById("btn-theme");
  if (themeBtn) {
    themeBtn.addEventListener("click", () => {
      const cur = document.documentElement.getAttribute("data-theme");
      const next = cur === "dark" ? "light" : "dark";
      document.documentElement.setAttribute("data-theme", next);
      try { localStorage.setItem("jun-theme", next); } catch (_) {}
    });
  }

  // tesseract 워커/코어/언어팩을 전부 로컬 vendor로 지정
  // corePath 는 디렉토리여야 함 (tesseract.js 가 SIMD/비SIMD 파일명을 자동으로 붙임)
  const VENDOR = "/hub/vendor/";
  const workerPath = VENDOR + "tesseract.worker.min.js";
  const corePath = VENDOR;
  const langPath = VENDOR + "tesseract-lang/";

  async function run() {
    if (!currentFile) {
      setStatus("warn", "이미지를 먼저 넣어");
      return;
    }
    const lang = langSel.value;
    btnRun.disabled = true;
    btnRun.textContent = "인식 중...";
    output.value = "";
    setProgress(0.02);
    setStatus("warn", "엔진 로드 중...");

    try {
      const worker = await Tesseract.createWorker(lang, 1, {
        workerPath,
        corePath,
        langPath,
        logger: (m) => {
          if (m.status === "loading language traineddata") setStatus("warn", "언어팩 로드 중...");
          else if (m.status === "initializing api") setStatus("warn", "엔진 초기화...");
          else if (m.status === "recognizing text") {
            setProgress(m.progress);
            setStatus("warn", "인식 중... " + Math.round(m.progress * 100) + "%");
          }
        }
      });
      const psm = parseInt(psmSel.value, 10);
      if (psm !== 3) await worker.setParameters({ tessedit_pageseg_mode: psm });
      const { data } = await worker.recognize(currentFile);
      await worker.terminate();
      output.value = data.text || "";
      const lines = (data.text || "").split("\n").filter((l) => l.trim()).length;
      const chars = (data.text || "").replace(/\s/g, "").length;
      document.getElementById("ocr-count").textContent = lines + "줄 · " + chars + "자";
      setStatus("ok", "완료 · " + (data.confidence || 0).toFixed(0) + "% 신뢰도");
      setProgress(1);
      showToast("인식 완료");
    } catch (e) {
      console.error(e);
      setStatus("err", "실패: " + (e && e.message ? e.message : e));
      setProgress(0);
    } finally {
      btnRun.disabled = false;
      btnRun.textContent = "인식 시작";
    }
  }

  btnRun.addEventListener("click", run);

  btnCopy.addEventListener("click", async () => {
    if (!output.value) {
      showToast("복사할 텍스트가 없어");
      return;
    }
    try {
      await navigator.clipboard.writeText(output.value);
      showToast("복사됨");
    } catch (_) {
      output.select();
      document.execCommand("copy");
      showToast("복사됨 (fallback)");
    }
  });

  btnClear.addEventListener("click", () => {
    currentFile = null;
    preview.src = "";
    preview.style.display = "none";
    document.getElementById("preview-empty").style.display = "block";
    output.value = "";
    setProgress(0);
    setStatus("warn", "이미지를 넣으면 시작");
    fileInput.value = "";
  });
})();
