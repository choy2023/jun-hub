// jun-hub 도구 레지스트리 — 새 도구 추가 시 여기에 한 항목만 더하면 허브에 자동으로 보임
// status: "live" | "soon"
// 원칙: 파일을 다루고, 브라우저 안에서 끝나는 도구만. 텍스트 몇 글자 변환(Base64 등)은 제외.
window.JUN_TOOLS = [
  {
    id: "pdf-text",
    name: "PDF 글자 추출",
    desc: "PDF에서 텍스트를 뽑아 TXT 또는 Word(.docx)로 다운로드. 문단·줄바꿈 복원. 파일은 브라우저 밖으로 나가지 않음.",
    path: "/hub/tools/pdf-text/",
    status: "live",
    tags: ["pdf", "docx", "txt", "변환"],
    icon: "file"
  },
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
    name: "PDF 병합 · 분할",
    desc: "여러 PDF 합치기, 쪽 단위로 자르기, 순서·회전. 파일은 브라우저 밖으로 나가지 않음.",
    path: "/hub/tools/pdf/",
    status: "live",
    tags: ["pdf", "merge", "split", "병합"],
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
