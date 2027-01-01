# GoodShot — Screenshot Annotator & Scratchpad

**English** | [繁體中文](./README.zh-TW.md)

> **Mark it up, share your thoughts.**  
> Built for everyone who loves to share and wants to communicate ideas clearly — a free, login-free, offline-ready (PWA) screenshot/photo annotator and grid/dot scratchpad (**100% client-side, zero server uploads**).

🌐 **Live App**: [https://goodshot.shinhann.com](https://goodshot.shinhann.com)  
🧩 **Chrome Extension**: [Install from Chrome Web Store](https://chrome.google.com/webstore/detail/eddpokffhnalhenhckmnkljcnnokmflo)  
📐 **Architecture**: [ARCHITECTURE.md](./ARCHITECTURE.md) | [繁體中文](./ARCHITECTURE.zh-TW.md)

---

## ✨ Features

### Flexible Input & Scratchpad Modes
- **Multiple ways to start**: Upload files, drag & drop, paste from clipboard (`Ctrl+V`), **capture screen** (automatically enters crop mode right after capture), or snap a photo with your camera.
- **Blank Scratchpad Mode**: Create plain, grid, or dot paper (A4 portrait/landscape and 16:9). Pasting screenshots onto paper inserts them as movable, resizable stickers so you can work directly underneath.
- **Built-in Demo Canvas**: Jump straight into a curated 4-card example canvas (desktop 16:9 / mobile 9:16) to try out tools immediately.

### Annotation, Drawing & Redaction Tools
- **Arrow** *(default tool when loading an image)*: Tapered wedge or rounded styles, adjustable border width, and drop shadow.
- **Shapes & Sticky Notes**: Rectangle, rounded rectangle, circle/ellipse, line, fill options, dashed strokes, `Shift` axis/aspect lock, drop shadow, and **spotlight dim**.
- **Text & Step Numbers**: Pill-background or outlined text with drop shadow, adjustable outline width, **auto-resizing multiline edit box**, multiple fonts including Zhuyin (`Bpmf Iansui`), plus auto-incrementing filled/outlined step numbers (①②③).
- **Brushes & Eraser**: Uniform normal pen, pressure/velocity-sensitive fountain nib, 35° chisel-tip highlighter (`Shift` for straight lines, multiply blend), and partial stroke eraser with a circular cursor.
- **Emoji Stickers**: Quick emoji picks and a full emoji picker with rotation support.
- **Privacy Redaction**: Rectangular and circular mosaic / blur masks.

### Cropping, Selection & Color System
- **Freehand & Rectangular Crop**: Scissors icon and cursor for freehand cropping with a 2.2× magnifier loupe. White sticker border and drop shadow are enabled by default after cropping and can be toggled off anytime.
- **Rotation & Layering**: 90° rotate and free rotation handle with ±5° snapping, plus Bring to Front / Forward / Backward / Send to Back.
- **Lasso Multi-Selection & Transparent PNG Export**: Select one or multiple objects and right-click to duplicate, **copy transparent PNG**, or **save transparent PNG** for stickers and reuse.
- **36-Color Palette & Memory**: Shared 36-color swatch grid (9 hues × 4 lightness steps), balanced dark/light border contrast, automatic recent-color memory (up to 6 quick colors in `localStorage`), and a one-click reset to defaults. Mobile uses a clean 2-layer vertical color bar with an enlarged 6×6 touch grid.

### Projects, Export, PWA & Languages
- **Non-Destructive Projects**: Save/load `.goodshot` project files, with automatic `IndexedDB` draft recovery.
- **Multi-Format Export**: One-click clipboard copy, **PNG / JPG / WebP / PDF** export, and Base64 copy.
- **Offline PWA Install**: Installable on desktop and mobile browsers (see in-app **Help → Install as App** guide).
- **i18n (4 Locales)**: Traditional Chinese (`zh-TW`), English (`en`), Japanese (`ja`), and Korean (`ko`).

---

## ⌨️ Keyboard Shortcuts

| Shortcut | Action | Shortcut | Action |
| :--- | :--- | :--- | :--- |
| `V` | Select / Move | `P` | Pen / Highlighter |
| `Q` | Lasso multi-select | `M` | Mosaic / Blur mask |
| `A` | Arrow | `E` | Eraser |
| `R` / `O` / `L` | Rectangle / Circle / Line | `Ctrl + Z` / `Y` | Undo / Redo |
| `T` | Text | `Ctrl + D` | Duplicate selected object(s) |
| `N` | Step number | `Ctrl + ]` / `[` | Bring forward / Send backward |
| `Space + Drag` | Pan canvas | `Ctrl + Wheel` | Zoom canvas |

---

## 🚀 Development & Testing

```bash
npm install          # Install dependencies
npm run dev          # Start Vite dev server
npm run typecheck    # TypeScript type check
npm test             # Run Vitest unit tests
npm run build        # Build production bundle (dist/)
```

---

## 🌐 Deployment & Custom Domain

The repository includes [`.github/workflows/deploy.yml`](./.github/workflows/deploy.yml) for automated GitHub Pages deployment:

1. Push changes to `main`.
2. GitHub Actions runs `npm ci`, `npm run typecheck && npm test`, and `npm run build`.
3. `dist/` is deployed via `actions/deploy-pages@v4`.
4. [`public/CNAME`](./public/CNAME) configures the custom domain **`goodshot.shinhann.com`**, and Vite builds with `base: './'` so relative assets work seamlessly across domains.

> **Note**: Because browser storage (`localStorage` and `IndexedDB`) is isolated per origin, drafts and recent colors do not transfer automatically between `shinhann.github.io` and `goodshot.shinhann.com`. Reinstall the PWA from `https://goodshot.shinhann.com`.

---

## 🔌 Embedding & GAS Integration (`?mode=embed`)

External apps (such as Google Apps Script projects) can open GoodShot via `iframe` or `window.open` with `?mode=embed` and exchange Base64 image Data URLs through `postMessage` (avoiding Google Drive CORS issues):

```html
<script>
  const editorWin = window.open(
    'https://goodshot.shinhann.com/?mode=embed&parentOrigin=' + encodeURIComponent(window.location.origin),
    'goodshot',
    'width=1100,height=760'
  );

  // 1. Send a Base64 image Data URL after the editor opens
  setTimeout(() => {
    editorWin.postMessage({ type: 'GOODSHOT_LOAD_IMAGE', dataUrl: 'data:image/png;base64,...' }, '*');
  }, 800);

  // 2. Receive the annotated PNG Data URL when the user clicks Save & Return
  window.addEventListener('message', (event) => {
    if (event.data?.type === 'GOODSHOT_SAVE_IMAGE') {
      const editedDataUrl = event.data.dataUrl;
      // Pass back to Google Apps Script backend to save to Google Drive
      google.script.run.saveEditedImage(editedDataUrl);
    }
  });
</script>
```

---

## 👤 Author & License

- **Author**: 蔡欣翰 Hsin-Han Tsai (Charlie) — [Google Certified Trainer](https://edudirectory.withgoogle.com/profiles/5927231143542784)
- **Email**: [shinhann@shinhann.com](mailto:shinhann@shinhann.com)
- **License**: [Creative Commons BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/)
- **Credits**: Built in collaboration with **Google Antigravity**.
