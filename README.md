# jun-hub

브라우저 안에서 끝나는 도구 모음 + CV. **빌드 단계 0, npm 0.** 정적 파일을 nginx가 그대로 서빙.

```
junhub.dev/              → CV (기존 jun-cv 빌드 결과물, 주소 변경 없음)
junhub.dev/hub/          → 허브 (React 18 + htm, 빌드 없음)
junhub.dev/hub/tools/pdf       → PDF: 글자 추출(TXT/Word) · 병합 · 분할 · 회전 (pdfjs-dist + docx + pdf-lib)
junhub.dev/hub/tools/qr        → QR 코드 생성 → SVG / PNG (qrcode-generator)
junhub.dev/hub/tools/image     → 이미지 리사이즈 · JPG/PNG/WebP 변환 · 압축 · HEIC 디코딩 (heic2any)
```

## 철학

- **프레임워크 없음.** 허브만 React를 쓰되 CDN 파일을 `vendor/`에 커밋해 두고 `htm`으로 JSX 비슷하게 씀. Vite/webpack/Next 없음.
- **도구는 각자 독립 HTML.** 폴더 하나 = 기능 하나. 다른 도구에 영향 0.
- **외부 전송 0.** 파일은 서버로 안 올라가고, pdfjs·docx·QR 엔진도 전부 로컬 `vendor/`에서 로드 (CDN 미사용).
- **vendor 버전 고정.** 라이브러리가 깨지면 그 파일 하나만 교체.
- **도구 선정 기준: 파일을 다루고 브라우저 안에서 끝나는 것만.** 텍스트 몇 글자 변환(Base64·색상)은 구글에 있으니 안 만듦. 품질이 안 나오면(OCR) 지운다.

의존성 총 7개: `react` + `htm` (허브), `pdfjs-dist` + `docx` + `pdf-lib` (PDF), `qrcode-generator` (QR), `heic2any` (이미지). 그 외 전부 바닐라.

## 구조

```
jun-hub/
├── Dockerfile              # FROM nginx:alpine + COPY. 빌드 단계 없음
├── docker-compose.yml      # 127.0.0.1:8080 → cloudflared 터널 (기존 CV 컨테이너가 쓰던 포트를 그대로 승계)
├── nginx.conf              # 루트=CV, /hub/=허브, MIME·gzip·캐시
├── hub/
│   ├── index.html          # 허브
│   ├── hub.app.js          # React + htm (ESM)
│   ├── tools.registry.js   # ⭐ 도구 목록 — 새 도구는 여기에 한 항목
│   ├── css/style.css       # 공통 디자인 토큰 (허브·도구 공유, 다크/라이트)
│   ├── vendor/             # react, react-dom, htm, pdfjs-dist(4.x legacy), docx, pdf-lib, qrcode-generator, heic2any
│   └── tools/
│       ├── pdf/            # index.html(탭 2개) + text.js(글자 추출) + merge.js(병합·분할)
│       ├── qr/             # index.html + app.js (QR → SVG/PNG)
│       └── image/          # index.html + app.js (리사이즈·변환·HEIC)
└── cv/                     # jun-cv 빌드 결과물 (docker cp 로 가져옴, .gitignore)
```

## 새 도구 추가 (3단계)

1. `hub/tools/<id>/index.html` (+ `app.js`) 작성. 공통 CSS는 `/hub/css/style.css`.
2. `hub/tools.registry.js`에 항목 추가. `status: "soon"`이면 카드만, `"live"`면 링크.
3. 재배포.

## 배포

```
cd ~/projects/jun-hub
# CV 갱신이 필요하면:
docker cp <cv-빌드-컨테이너>:/usr/share/nginx/html/. cv/  # jun-cv 재빌드 시
# 허브/도구 변경:
docker compose up -d --build
```

`cv/`는 `jun-cv` 저장소의 빌드 산출물이므로 `.gitignore`. CV 소스는 `~/projects/jun-cv`.

## Cloudflare

기존 터널 `junhub` → `http://localhost:8080`. **Cloudflare 변경 0회.**
jun-hub이 내려간 jun-cv-site(8080)를 대체했으므로 터널 설정은 그대로.

## 테스트

jsdom (로직) + Playwright (실제 Chromium E2E). `/tmp/hubtest/` 참고 — 향후 `tests/`로 이동 예정.
PDF는 텍스트 레이어 PDF를 생성해 TXT/DOCX 다운로드·하이픈·문단·페이지 마커·스캔 감지까지. **QR은 jsqr로 PNG를 실제 디코딩해 원문 일치까지 검증**(한국어·이모지·Wi-Fi·vCard).

## PDF 글자 추출 — 설계 메모

- **pdfjs-dist 4.x legacy 빌드**를 씀. 6.x는 `Uint8Array.prototype.toHex`(Chrome 139+)를 요구해서 구형 브라우저에서 죽음. legacy는 폴백 내장.
- 텍스트 아이템의 `transform[4]=x, transform[5]=y`로 **줄 그룹핑**(y 오차 = 글자높이 40%), 줄 간격 > 1.6×줄높이 또는 들여쓰기 > 1.5×줄높이로 **문단 복원**.
- 하이픈: 줄 끝 `-` + 소문자 시작, 또는 같은 줄 안 `-␣소문자` → 합침. `well-known`처럼 공백 없는 하이픈은 보존.
- nginx: `.mjs`는 `mime.types`에 없어 별도 location으로 `application/javascript` 지정 (모듈 스크립트는 MIME 엄격).

## QR 코드 생성 — 설계 메모

- `qrcode-generator` 2.x. **기본 `stringToBytes`는 ASCII(`charCodeAt & 0xff`)라 한국어가 깨짐** → 페이지에서 `qrcode.stringToBytes = stringToBytesFuncs['UTF-8']`로 교체. 이걸 놓치면 테스트 없인 못 찾는 버그.
- 매트릭스(`isDark`)를 직접 읽어 **SVG path 하나로** 렌더 (인접 모듈은 좌표만 이어붙임). PNG는 SVG→Canvas 2048px. 파일 6KB.
- Wi-Fi 형식은 ZXing 규약: `\ ; , "`만 이스케이프, `:`는 그대로.

## PDF (통합) — 설계 메모

- `/hub/tools/pdf/` 하나에 **탭 2개**: 글자 추출(pdfjs + docx) · 병합/분할(pdf-lib). 라이브러리 2세트가 무거워서 **탭을 처음 열 때만** 동적 로드. 기본 탭(글자 추출)만 로드하면 pdf-lib(207KB)는 안 내려받음.
- 구현: `index.html` 인라인 스크립트가 탭 전환 + `loaders[name]()` 호출 → docx/pdf-lib는 `<script>`로 전역, text.js/merge.js는 `import()`. `?tab=merge`로 직접 진입 가능, 레거시 `/pdf-text/`는 301.
- 병합 쪽 요소 ID는 `m-` 접두사(두 탭이 한 DOM에 있어 충돌 방지).
- nginx `absolute_redirect off` — Cloudflare 터널 뒤에서 301이 `http://127.0.0.1/`로 떨어지는 걸 막음.
