// jun-hub 도구 레지스트리 — 새 도구 추가 시 여기에 한 항목만 더하면 허브에 자동으로 보임
// status: "live" | "soon"
window.JUN_TOOLS = [
  {
    id: "ocr",
    name: "이미지 글자 추출 (OCR)",
    desc: "이미지에서 텍스트를 추출. 한국어·영어·일본어 지원. 파일은 브라우저 밖으로 나가지 않음.",
    path: "/hub/tools/ocr/",
    status: "live",
    tags: ["ocr", "image", "한국어", "日本語", "english"],
    icon: "scan"
  },
  {
    id: "json",
    name: "JSON 포맷터",
    desc: "JSON 정렬·압축·유효성 검사. 붙여넣고 바로.",
    path: "/hub/tools/json/",
    status: "live",
    tags: ["json", "format", "validate", "개발"],
    icon: "braces"
  },
  {
    id: "pdf-to-word",
    name: "PDF → Word",
    desc: "PDF 텍스트를 .docx로 변환. 브라우저 안에서 처리.",
    path: "/hub/tools/pdf-to-word/",
    status: "soon",
    tags: ["pdf", "docx", "word", "변환"],
    icon: "file"
  },
  {
    id: "qr",
    name: "QR 코드 생성",
    desc: "URL·텍스트를 QR로. PNG 다운로드.",
    path: "/hub/tools/qr/",
    status: "soon",
    tags: ["qr", "이미지", "생성"],
    icon: "grid"
  },
  {
    id: "base64",
    name: "Base64 인코딩/디코딩",
    desc: "텍스트 ↔ Base64. UTF-8 안전.",
    path: "/hub/tools/base64/",
    status: "soon",
    tags: ["base64", "인코딩", "개발"],
    icon: "swap"
  },
  {
    id: "color",
    name: "색상 변환",
    desc: "HEX ↔ RGB ↔ HSL. 대비 비율 계산.",
    path: "/hub/tools/color/",
    status: "soon",
    tags: ["color", "hex", "rgb", "디자인"],
    icon: "palette"
  },
  {
    id: "cv",
    name: "CV",
    desc: "준의 이력서 사이트.",
    path: "/",
    status: "live",
    tags: ["cv", "이력서", "portfolio"],
    icon: "user",
    external: true
  }
];
