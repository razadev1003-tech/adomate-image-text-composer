# Image Text Composer — Adomate Coding Challenge

A desktop-only, single-page image/text editor built with **Next.js + TypeScript**, **React Konva**, and **Zustand**.

## 🧪 Quick Start

## 🛠️ Local Development

1) **Install dependencies**
```bash
npm i -g pnpm
pnpm install
```

2) **Environment variables**
```bash
cp .env.example .env
# Fill in the GOOGLE_FONTS_API_KEY and NEXT_PUBLIC_APP_NAME
```

3) **Run the dev server**
```bash
pnpm dev
# opens http://localhost:3000  (desktop width ≥ 1024px)
```

4) **Available scripts**
```bash
pnpm dev        # start Next.js dev server (hot reload)
pnpm build      # production build
pnpm start      # start production server (after build)
pnpm lint       # run ESLint
pnpm typecheck  # run TypeScript type-checking (no emit)
pnpm test       # Vitest unit/integration tests
pnpm test:watch # watch mode
pnpm coverage   # test coverage report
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

> If fonts list fails to load, check the Google Fonts Developer API key under **Project → Settings → Environment Variables**.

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
pnpm test        # one-off
pnpm test:watch  # watch mode
pnpm coverage    # coverage report (text + html)
```

## 📝 Notes & Trade-offs
- TextPath renders smoothly onscreen; export uses a char-by-char arc to avoid SVG parsing overhead. For complex paths, we could switch to parsing SVG commands at export time.
- Smart spacing is implemented as **edge/center snapping**.
- Multi-select group **resize** uses Konva Transformer across nodes; **group drag** is implemented by propagating deltas.
- Custom fonts are session-only for privacy and to avoid storing binary data.

### 📝 Why is canvas in devDependencies?
During server builds, certain react-konva deep imports may resolve Konva’s node entry, which expects the native canvas module. Adding canvas as a devDependency satisfies that resolution. The app still uses Konva’s browser build on the client, so canvas is not bundled into the browser code.
