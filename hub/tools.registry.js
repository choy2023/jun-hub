// jun-hub tool registry — add one entry here and the hub picks it up automatically.
// Rule: tools must handle files and finish in the browser. No Base64/colour-picker style text toys.
//
// name/desc are { en, ko, ja } — English is the source of truth; other languages may lag and fall back.
// tags are lowercase search hooks (searched in every language, so include both scripts when useful).

window.JUN_TOOLS = [
  {
    id: "qr",
    name: { en: "QR Code", ko: "QR 코드", ja: "QRコード" },
    desc: {
      en: "Text, URL, Wi-Fi or vCard → QR code. Save as SVG or PNG. Nothing leaves the browser.",
      ko: "텍스트·URL·Wi-Fi·연락처 → QR 코드. SVG·PNG로 저장. 파일은 브라우저 밖으로 나가지 않음.",
      ja: "テキスト・URL・Wi-Fi・連絡先 → QRコード。SVG・PNGで保存。ファイルはブラウザの外に出ません。",
    },
    path: "/hub/tools/qr/",
    status: "live",
    tags: ["qr", "wifi", "vcard", "qr코드", "qrcode"],
    icon: "grid"
  },
  {
    id: "image",
    name: { en: "Image Resize · Convert", ko: "이미지 리사이즈 · 변환", ja: "画像リサイズ・変換" },
    desc: {
      en: "Batch resize, JPG/PNG/WebP conversion, compression. Opens HEIC. Strips EXIF. Nothing leaves the browser.",
      ko: "여러 장 크기 바꾸기·JPG/PNG/WebP 변환·압축. HEIC도 열어. EXIF 자동 제거. 파일은 브라우저 밖으로 나가지 않음.",
      ja: "一括リサイズ・JPG/PNG/WebP変換・圧縮。HEICも開けます。EXIF自動除去。ファイルはブラウザの外に出ません。",
    },
    path: "/hub/tools/image/",
    status: "live",
    tags: ["image", "resize", "webp", "heic", "compress", "이미지", "압축", "画像"],
    icon: "image"
  },
  {
    id: "pdf",
    name: { en: "PDF", ko: "PDF", ja: "PDF" },
    desc: {
      en: "Text extraction (TXT/Word) · merge · split · rotate. Nothing leaves the browser.",
      ko: "글자 추출(TXT·Word) · 병합 · 분할 · 회전. 파일은 브라우저 밖으로 나가지 않음.",
      ja: "テキスト抽出（TXT/Word）・結合・分割・回転。ファイルはブラウザの外に出ません。",
    },
    path: "/hub/tools/pdf/",
    status: "live",
    tags: ["pdf", "docx", "txt", "merge", "split", "병합", "結合", "抽出"],
    icon: "file"
  },
  {
    id: "cv",
    name: { en: "CV", ko: "이력서", ja: "履歴書" },
    desc: {
      en: "Jun's résumé.",
      ko: "준의 이력서 사이트.",
      ja: "ジュンの履歴書サイト。",
    },
    path: "/",
    status: "live",
    tags: ["cv", "resume", "이력서", "履歴書"],
    icon: "user"
  },
];
