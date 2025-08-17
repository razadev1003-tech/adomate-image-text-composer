# Image Text Composer — Adomate Coding Challenge

A desktop-only, single-page image/text editor built with **Next.js + TypeScript**, **React Konva**, and **Zustand**. Upload PNG, add/edit text layers (including **curved text**), reorder, lock, **multi-select** with marquee, **snap to center/edges**, **nudge** precisely, and export PNG at the **original image dimensions**. Includes **custom font upload** (TTF/OTF/WOFF).

> Designed for quick review: minimal UI, clean code, strong comments, and a short demo outline.

## 🧪 Quick Start

## 🛠️ Local Development

1) **Install dependencies**
```bash
npm i
# or: pnpm i / yarn
```

2) **Environment variables**
```bash
cp .env.example .env
# Fill in GOOGLE_FONTS_API_KEY=...
```

3) **Run the dev server**
```bash
npm run dev
# opens http://localhost:3000  (desktop width ≥ 1024px)
```

4) **Available scripts**
```bash
npm run dev        # start Next.js dev server (hot reload)
npm run build      # production build
npm run start      # start production server (after build)
npm run lint       # run ESLint
npm run typecheck  # run TypeScript type-checking (no emit)
npm run test       # Vitest unit/integration tests
npm run test:watch # watch mode
npm run coverage   # test coverage report
```

## ✨ Features
- PNG upload (keeps original width/height throughout and on export)
- Text layers: multi-line, font family/size/weight/color/opacity/alignment, line-height, letter-spacing, shadow
- **Curved / Warped text** (via SVG path arc): radius, start angle, end angle
- **Layer management**: reorder (drag), lock/unlock, duplicate, delete
- **Selection**: single, **Shift multi-select**, **marquee selection**, Cmd/Ctrl+A select-all
- **Transforms**: drag, resize, rotate; when multi-selecting, dragging one moves the group together
- **Snapping**: to canvas center and **other layer edges/centers** (visual guides)
- **Undo/Redo**: snapshot history (≥20 steps; actually 50) with indicator
- **Autosave**: persists design in `localStorage` and restores on reload
- **Export PNG**: composites in an offscreen Canvas to match **original image dimensions**
- **Custom fonts**: Upload TTF/OTF/WOFF/WOFF2 via FontFace API (session-scoped)

## 🚀 Deploy to Vercel
- Import the repo in Vercel
- Add env vars: `GOOGLE_FONTS_API_KEY` (required), `NEXT_PUBLIC_APP_NAME` (optional)
- Click Deploy

> If fonts list fails to load, verify your Google Fonts Developer API key under **Project → Settings → Environment Variables**.

## 🧱 Architecture
- `app/` — App Router + API
  - `api/fonts/route.ts` → fetches Google Fonts families (free API; requires key)
- `components/`
  - `CanvasEditor.tsx` → Stage + snapping + marquee + group drag + curved TextPath
  - `LayersPanel.tsx` / `SortableLayer.tsx` → layer list management
  - `PropertiesPanel.tsx` → dynamic controls (text + curved params), custom fonts
  - `TopBar.tsx`, `HistoryIndicator.tsx`, `DropZone.tsx`, `FontUploader.tsx`
- `lib/`
  - `store.ts` → Zustand store (+persist), history, export-to-PNG, custom fonts
  - `types.ts` → Layer union: `text` + `curved`

### Export Strategy
The export function creates an offscreen canvas at the **original image size**, draws the background, then:
- For regular text: renders multi-line text with letter-spacing and shadow settings.
- For curved text: approximates text-on-path by placing each character along the arc and rotating tangentially.

## 📦 Custom Fonts
Use the left panel **Custom font** input to upload `.ttf/.otf/.woff/.woff2`. Fonts are registered via the **FontFace API** and available immediately in the **Font** dropdown.
> Note: custom font binaries are **not persisted** across refreshes (session-scoped by design).

## ✅ Testing
Run unit/component tests with Vitest + React Testing Library:
```bash
npm run test        # one-off
npm run test:watch  # watch mode
npm run coverage    # coverage report (text + html)
```

## 🎯 Demo Plan (≤ 3 minutes)
1. Open the app on desktop, **Upload PNG**.
2. **+ Text** → change font via Google Fonts dropdown; adjust color, size, weight.
3. **Snap** to center; **nudge** with arrows; **Undo/Redo**.
4. **+ Curved** → tweak radius and angles for a logo-like arc.
5. **Shift-select** two layers → **marquee** multiple elements → drag to move group.
6. **Upload custom font** → apply it to a layer instantly.
7. **Export PNG** → verify resolution equals the original image.

## 📝 Notes & Trade-offs
- TextPath renders smoothly onscreen; export uses a char-by-char arc to avoid SVG parsing overhead. For complex paths, we could switch to parsing SVG commands at export time.
- Smart spacing is implemented as **edge/center snapping**.
- Multi-select group **resize** uses Konva Transformer across nodes; **group drag** is implemented by propagating deltas.
- Custom fonts are session-only for privacy and to avoid storing binary data.

## 📄 License
MIT for code. Google Fonts are subject to their respective licenses.
