// jun-hub tool registry — add one entry here and the hub picks it up automatically
// status: "live" | "soon"
// Rule: tools must handle files and finish in the browser. No Base64/colour-picker style text toys.
window.JUN_TOOLS = [
  {
    id: "qr",
    name: "QR 코드 생성",
    desc: "URL·텍스트·Wi-Fi·연락처를 QR로. PNG·SVG 다운로드. 생성도 브라우저 안에서.",
    path: "/hub/tools/qr/",
    status: "live",
    tags: ["qr", "이미지", "생성"],
    icon: "grid"
  },
  {
    id: "image",
    name: "이미지 리사이즈 · 변환",
    desc: "여러 장 크기 바꾸기·JPG/PNG/WebP 변환·압축. HEIC도 열어. EXIF 자동 제거. 파일은 브라우저 밖으로 나가지 않음.",
    path: "/hub/tools/image/",
    status: "live",
    tags: ["image", "resize", "webp", "heic", "압축"],
    icon: "image"
  },
  {
    id: "pdf",
    name: "PDF",
    desc: "글자 추출(TXT·Word) · 병합 · 분할 · 회전. 파일은 브라우저 밖으로 나가지 않음.",
    path: "/hub/tools/pdf/",
    status: "live",
    tags: ["pdf", "docx", "txt", "merge", "split", "병합", "변환"],
    icon: "file"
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
