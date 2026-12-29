# GoodShot Architecture

**English** | [繁體中文](./ARCHITECTURE.zh-TW.md)

This document describes the module structure, state and rendering flow, local persistence, build/deployment pipeline, and extension points of **GoodShot** (`https://goodshot.shinhann.com`).

For user-facing features and setup, see [README.md](./README.md) ([繁體中文](./README.zh-TW.md)).

---

## 1. Design Principles

- **100% Client-Side & Privacy-First**: All image decoding, cropping, redaction, rendering, and export run locally in the browser with zero server uploads.
- **Zero-Framework Modular TypeScript**: Built with Vite + strict TypeScript (`tsc --noEmit`), HTML templates, CSS, and direct Canvas 2D APIs for minimal bundle overhead and fast load times.
- **Shared Core Across Desktop & Mobile**: Desktop toolbar and mobile HUD share the exact same store, color palette, rendering pipeline, and export logic; layout differences live in `src/ui/` and `src/styles/main.css`.
- **Relative-Base Portable Deployment**: `vite.config.ts` sets `base: './'` so the built `dist/` bundle works identically on GitHub Pages subpaths or custom domains (`goodshot.shinhann.com`).

---

## 2. Core Data Flow

```mermaid
flowchart LR
  User["User Input (Pointer / Keyboard / HUD)"] --> Controller["CanvasController"]
  Controller --> Store["EditorStore (State)"]
  Controller --> History["HistoryManager (Undo/Redo)"]
  History <--> Store
  Store --> Renderer["Renderer (Canvas 2D)"]
  Store --> Storage["ProjectStorage (IndexedDB / .goodshot)"]
  Store --> ExportCtrl["ExportController"]
  ExportCtrl --> Exporter["Exporter (PNG / JPG / WebP / PDF / Transparent PNG)"]
  Embed["Parent Window (GAS / Extension)"] <-->|"postMessage (?mode=embed)"| Bridge["EmbedBridge"]
  Bridge --> Controller
  Bridge --> ExportCtrl
```

1. **Bootstrap (`src/main.ts`)**: Mounts `EditorTemplate`, initializes i18n, PWA install handling (`PwaInstall.ts`), `EmbedBridge` (when `?mode=embed`), `StartScreen`, `MobileHud`, and `CanvasController`, and attaches global keyboard/paste/color-picker wiring.
2. **State & History**: All annotations, background image/paper state, crop metadata, selection IDs, tool settings, and viewport transforms live in `EditorStore`. Snapshots are pushed to `HistoryManager` before mutating operations so Undo/Redo covers objects, crops, and rotations.
3. **Rendering**: `Renderer` draws the background (photo or generated paper), annotations, freehand/fountain/chisel strokes, redaction masks, spotlight dimming, selection handles, and post-crop sticker border/shadow onto Canvas 2D using `ViewportMath` transforms.
4. **Export**: `ExportController` coordinates `Exporter` to produce flattened exports (PNG / JPG / WebP / PDF / Base64), clipboard images, or **cropped transparent PNGs** of single or lasso-selected objects.
5. **Embed Mode**: When loaded with `?mode=embed`, `EmbedBridge` validates incoming `data:image/...;base64,...` payloads (`GOODSHOT_LOAD_IMAGE`) and locks `postMessage` targets to the verified parent origin (falling back to `*` only for sandboxed `null`-origin iframes such as Google Apps Script) when emitting `GOODSHOT_SAVE_IMAGE`.

---

## 3. Directory & Module Map

### Entry, Types & Core State
| File | Responsibility |
| :--- | :--- |
| `src/main.ts` | Application entry point, UI event wiring, color-picker coordination, embed & PWA hooks. |
| `src/types/editor.ts` | Shared TypeScript interfaces for annotations, tools, background, viewport, and project files. |
| `src/core/EditorStore.ts` | Centralized mutable state container for objects, tool settings, selection, and viewport. |
| `src/core/HistoryManager.ts` | Undo/Redo snapshot stack (objects, background crops, rotations). |

### Canvas, Geometry & Interaction
| File | Responsibility |
| :--- | :--- |
| `src/core/CanvasController.ts` | Pointer/touch/wheel gesture engine, drawing lifecycle, lasso selection, drag/resize/rotate. |
| `src/core/Renderer.ts` | Canvas 2D renderer for backgrounds, shapes, arrows, text, step numbers, stickers, masks, and selection chrome. |
| `src/core/ViewportMath.ts` | Screen ↔ canvas coordinate conversions, zoom/pan clamping, snapping helpers. |
| `src/core/HitTest.ts` | Bounding-box and stroke hit-testing for selection, context menus, and dragging. |
| `src/core/LayerManager.ts` | Z-order operations (front, forward, backward, back) and duplication helpers. |

### Drawing, Cropping & Color Algorithms
| File | Responsibility |
| :--- | :--- |
| `src/core/Brushes.ts` | Uniform normal pen, pressure/velocity-sensitive fountain nib, and 35° chisel-tip highlighter paths. |
| `src/core/StrokeEraser.ts` | Partial stroke erasure geometry and splitting logic. |
| `src/core/CropManager.ts` | Rectangular crop state, preview, and non-destructive apply/reset. |
| `src/core/FreehandCrop.ts` | Freehand polygon crop path simplification, masking, and magnifier loupe support. |
| `src/core/BackgroundOps.ts` | Background rotation, crop commits, and sticker conversion helpers. |
| `src/core/ColorPalette.ts` | Shared 36-color swatch palette (`PALETTE_36`), `DEFAULT_QUICK_COLORS`, `localStorage` recent-color memory (max 6), and reset helper. |
| `src/core/colors.ts` | Color parsing and luminance contrast helper (`isLightColor`). |

### I/O, Capture, Templates & Export
| File | Responsibility |
| :--- | :--- |
| `src/core/ExportController.ts` | UI orchestration for copy/download/PDF/Base64/transparent PNG export and embed save. |
| `src/core/Exporter.ts` | Offscreen canvas compositing, transparent selection rendering, and `jspdf` PDF export. |
| `src/core/ProjectStorage.ts` | `.goodshot` JSON project serialization/loading and `IndexedDB` auto-draft persistence. |
| `src/core/FileLoader.ts` | Image file reading, drag-and-drop, and clipboard paste decoding. |
| `src/core/ScreenCapture.ts` | `getDisplayMedia` screen capture helper (triggers auto-crop after capture). |
| `src/core/WebcamCapture.ts` | Camera stream capture helper. |
| `src/core/PaperGenerator.ts` | Procedural plain, grid, and dot scratchpad canvas generation. |
| `src/core/DemoCanvas.ts` | Built-in 4-card example canvas generator (16:9 desktop / 9:16 mobile). |
| `src/core/EmbedBridge.ts` | `?mode=embed` `postMessage` bridge (`GOODSHOT_LOAD_IMAGE` / `GOODSHOT_SAVE_IMAGE`). |
| `src/core/PwaInstall.ts` | `beforeinstallprompt` handling and platform-specific install guide state. |

### UI Components, Styling & i18n
| File | Responsibility |
| :--- | :--- |
| `src/ui/EditorTemplate.ts` | Main editor DOM structure, desktop toolbar, menus, and modals. |
| `src/ui/MobileHud.ts` | Mobile HUD, 2-layer vertical color bar, and expanded 6×6 touch color drawer. |
| `src/ui/StartScreen.ts` | Landing overlay with privacy badge, draft restore, install pill, and quick-start cards. |
| `src/ui/HelpModal.ts` | Multi-tab Help modal (Quick Start, Shortcuts & Gestures, Install as App, About) with locked height. |
| `src/ui/ObjectContextMenu.ts` | Right-click / selection menu (layer order, duplicate, copy/save transparent PNG). |
| `src/ui/PaperModal.ts` | Custom paper size, orientation, and grid spacing modal. |
| `src/ui/TrashZone.ts` | Drag-to-delete overlay for mobile/touch workflows. |
| `src/ui/icons.ts` | `@mdi/js` icon path registry (including scissors icon for freehand crop). |
| `src/styles/main.css` | Theme tokens, desktop/mobile responsive styles, overlays, and z-index layering. |
| `src/i18n/index.ts` | Locale detection, translation lookup (`t()`), and DOM binding. |
| `src/i18n/locales.ts` | String tables for `zh-TW`, `en`, `ja`, and `ko`. |
| `src/i18n/fonts.ts` | Font stack definitions (including `Bpmf Iansui` Zhuyin font). |

### Test Suite (`tests/`)
11 Vitest unit test files cover core math/store, background ops, brushes, freehand crop, stroke eraser, i18n, smoke checks, and phased feature regressions (`core`, `backgroundOps`, `brushes`, `freehandCrop`, `strokeEraser`, `i18n`, `phase2`, `phase3`, `phase4`, `smoke`, `step3`).

---

## 4. Browser Storage & Origin Isolation

| Storage | Key / Scope | Purpose |
| :--- | :--- | :--- |
| `IndexedDB` | Draft database | Auto-saves the latest working canvas for recovery on the Start Screen. |
| `localStorage` | `goodshot.recentColors` | Stores up to 6 recently used hex colors (falls back to `DEFAULT_QUICK_COLORS` if empty or unavailable). |
| Service Worker Cache | `vite-plugin-pwa` (Workbox) | Precaches built assets (`maximumFileSizeToCacheInBytes: 3 MiB`) for offline launch with `registerType: 'autoUpdate'`. |

Storage is strictly origin-scoped: switching domains (e.g., from `shinhann.github.io/GoodShot/` to `goodshot.shinhann.com`) starts with clean `localStorage` and `IndexedDB`.

---

## 5. Build, CI/CD & Hosting

- **Vite (`vite.config.ts`)**: `base: './'`, `VitePWA` manifest and Workbox precache, output to `dist/`.
- **GitHub Actions (`.github/workflows/deploy.yml`)**: On push to `main`, runs `npm ci` → `npm run typecheck && npm test` → `npm run build` → `actions/upload-pages-artifact@v3` → `actions/deploy-pages@v4`.
- **Custom Domain (`public/CNAME`)**: Copied to `dist/CNAME` (`goodshot.shinhann.com`) with TLS managed automatically by GitHub Pages.

---

## 6. Planned / Optional Future Extensions

- **Lightweight Chrome Extension Shell**: Capture active tabs via `chrome.tabs.captureVisibleTab` and hand the image off to `https://goodshot.shinhann.com/?mode=embed` via `EmbedBridge`, keeping one canonical web codebase instead of maintaining duplicate editor builds.
- **Google Sheets / Drive Project Gallery**: Integrate with Google Apps Script to open and save `.goodshot` or PNG assets inside a dedicated Google Drive folder through `postMessage`.
