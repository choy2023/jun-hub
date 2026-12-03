# jun-hub

Browser-only file tools + my CV, served as plain static files. **No build step. No npm. No bundler.** nginx serves what's in the repo.

Live at **[junhub.dev](https://junhub.dev)**.

```
junhub.dev/                 → CV (build output of a separate Vite project)
junhub.dev/hub/             → the hub (React 18 + htm, no build)
junhub.dev/hub/tools/pdf    → PDF: text extraction (TXT/Word) · merge · split · rotate
junhub.dev/hub/tools/qr     → QR generator (text / Wi-Fi / vCard) → SVG / PNG
junhub.dev/hub/tools/image  → image resize · JPG/PNG/WebP convert · compress · HEIC decode
```

The UI is in Korean (it's for me). Code, comments and this README are in English.

## Why no build step

I wanted something I can read in a year and deploy by copying files. Every dependency is a vendored file with a pinned version, committed to the repo and loaded from the same origin — no CDN, no transitive dependency tree, no lockfile churn.

- **Hub is the only React.** Loaded as UMD from `vendor/`, templates via [`htm`](https://github.com/developit/htm) (JSX-like tagged templates). No Vite/webpack/Next.
- **Each tool is a standalone HTML page.** One folder = one feature. Tools share a CSS file and nothing else.
- **Zero uploads.** Files never leave the browser. Every engine (pdfjs, docx, pdf-lib, QR, HEIC) runs client-side from `vendor/`.
- **Pinned vendor versions.** If a library breaks, swap that one file.
- **Heavy libraries load lazily.** pdf-lib only loads when you open the merge tab; the HEIC decoder only loads when you actually drop a `.heic` file.

7 vendored libraries total: `react` + `htm` (hub), `pdfjs-dist` + `docx` + `pdf-lib` (PDF), `qrcode-generator` (QR), `heic2any` (image). Everything else is vanilla.

### What gets built (and what doesn't)

The bar for a tool: **it must handle files and finish in the browser.** Conversions of a few characters (Base64, colour pickers) are a Google search away and have no privacy story, so they don't belong here. Tools that don't reach quality are removed — an OCR tool shipped and was deleted after real-world tests came back garbled.

## Structure

```
jun-hub/
├── Dockerfile              # FROM nginx:alpine + COPY. No build stage.
├── docker-compose.yml      # 127.0.0.1:8080 → cloudflared tunnel
├── nginx.conf              # root=CV, /hub/=hub, MIME for .mjs, gzip, cache headers
├── hub/
│   ├── index.html          # hub shell (inline theme script to avoid FOUC)
│   ├── hub.app.js          # React + htm (ESM)
│   ├── tools.registry.js   # ★ tool list — adding a tool = one entry here
│   ├── css/style.css       # shared design tokens (dark/light), used by hub and tools
│   ├── vendor/             # react, react-dom, htm, pdfjs-dist (4.x legacy), docx, pdf-lib, qrcode-generator, heic2any
│   └── tools/
│       ├── pdf/            # index.html (2 tabs) + text.js (extract) + merge.js (merge/split)
│       ├── qr/             # index.html + app.js
│       └── image/          # index.html + app.js
└── cv/                     # CV build output (gitignored; source lives in jun-cv)
```

## Adding a tool

1. Create `hub/tools/<id>/index.html` (plus `app.js` if needed). Link `/hub/css/style.css` for the shared look.
2. Add one entry to `hub/tools.registry.js`. `status: "soon"` renders a card; `"live"` renders a link.
3. Redeploy.

If the tool pulls in a library, vendor it under `hub/vendor/` and load it only when the user actually needs it.

## Deploy

```sh
cd ~/projects/jun-hub
docker compose up -d --build      # hub/tool changes
# CV changes: build jun-cv, copy dist/ into cv/ (gitignored), then the same command
```

## Cloudflare

An existing tunnel routes `junhub.dev` → `http://localhost:8080`. This project took over the port from the previous CV container, so **no Cloudflare config changed**. `nginx.conf` sets `absolute_redirect off` so redirects behind the tunnel keep the public host.

## Testing

Playwright E2E against a real Chromium, plus jsdom for the hub's React rendering. The suites live outside the repo for now (`/tmp/hubtest/`, planned move to `tests/`). Roughly 200 checks; highlights:

- **PDF**: generate PDFs with pdf-lib, then re-read the *output* with pdf-lib to verify page count, page sizes, rotation angles and merge order. Text extraction is checked against a known 2-page / 586-char sample (hyphenation, paragraph, page markers, scanned-PDF detection).
- **QR**: decode the generated PNG with `jsqr` and compare to the original string — including Korean, emoji, Wi-Fi and vCard payloads. This caught a real bug (see below).
- **Image**: parse output JPEG/WebP headers for dimensions, check EXIF is stripped, verify ZIP structure, decode a real `.heic`.

## Design notes

### PDF text extraction
- Uses the **pdfjs-dist 4.x legacy build**. 6.x requires `Uint8Array.prototype.toHex` (Chrome 139+) and dies on older browsers.
- Lines are grouped by `transform[5]` (y) within 40% of glyph height. Paragraph breaks: line gap > 1.6× line height, or indent > 1.5× line height.
- Hyphenation: trailing `-` + lowercase next line, or `-␣lowercase` on the same line → joined. No-space hyphens like `well-known` are preserved.
- `.mjs` isn't in nginx's `mime.types`; a dedicated location sets `application/javascript` (module scripts are strict about MIME).

### QR
- `qrcode-generator` 2.x ships a **default `stringToBytes` that is ASCII-only** (`charCodeAt & 0xff`) — Korean and emoji silently corrupt. The page overrides it with `stringToBytesFuncs['UTF-8']`. Without a decode-and-compare test this would have shipped broken.
- The module matrix (`isDark`) is rendered directly as a single SVG `<path>`; PNG is SVG → canvas at 2048px. A QR is ~6 KB of SVG.
- Wi-Fi payload follows the ZXing convention: escape `\ ; , "` only, leave `:` as is.

### Image
- Canvas re-encodes, so EXIF (GPS, device info) is stripped by construction.
- Quality slider is `%` → must divide by 100 before passing to `toBlob`. (It shipped as a no-op for a day because a flat test image compresses identically at any quality — the fix was a noise image.)

### PDF (unified page)
- Two tabs on one page, **each library loads on first tab open**. Opening the default tab never downloads pdf-lib (207 KB); `?tab=merge` never downloads pdfjs/docx (355 KB).
- Legacy `/hub/tools/pdf-text/` → 301 → `/hub/tools/pdf/`.

## License

Code: MIT. Vendored libraries keep their own licenses (all MIT or LGPL; see file headers).
