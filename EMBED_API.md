# GoodShot Embed API (`?mode=embed`)

**Languages**: **English** · [繁體中文](./EMBED_API.zh-TW.md) · [日本語](./EMBED_API.ja.md) · [한국어](./EMBED_API.ko.md)

Integrate **GoodShot** directly into any web application, CMS, LMS, or Google Apps Script (GAS) app with **zero backend servers**. All image decoding, annotation, and export run 100% client-side in the user's browser via `window.postMessage`.

---

## 1. Quick Start URL

Open GoodShot in an `<iframe>` or popup window (`window.open`):

```text
https://goodshot.shinhann.com/?mode=embed&parentOrigin=https://your-app.example.com
```

| Query Param | Required | Description |
| :--- | :---: | :--- |
| `mode=embed` | Yes | Enables embed mode, hides the Start Screen and local draft banner, and shows the **Done** button. |
| `parentOrigin` | Recommended | Locks `postMessage` origin verification to your exact origin (omit only for sandboxed iframes like Google Apps Script whose origin is `'null'`). |
| `autosave=1` | Optional | Emits debounced `GOODSHOT_AUTOSAVE` messages 4 seconds after the user stops editing. |

---

## 2. Message Handshake Flow

1. **GoodShot → Host**: `{ type: 'GOODSHOT_READY' }`
2. **Host → GoodShot**: `{ type: 'GOODSHOT_LOAD_IMAGE', dataUrl?, project?, meta? }`
3. **GoodShot → Host** (on clicking **Done**): `{ type: 'GOODSHOT_SAVE_IMAGE', dataUrl, thumbnailDataUrl?, project?, meta? }`
4. **GoodShot → Host** (optional, when `&autosave=1`): `{ type: 'GOODSHOT_AUTOSAVE', dataUrl, thumbnailDataUrl?, project?, meta? }`

### Minimal Working Example (HTML + JavaScript)

```js
const GOODSHOT_ORIGIN = 'https://goodshot.shinhann.com';
const editorWin = window.open(
  `${GOODSHOT_ORIGIN}/?mode=embed&parentOrigin=${encodeURIComponent(window.location.origin)}`,
  'goodshot-editor'
);

window.addEventListener('message', (event) => {
  if (event.origin !== GOODSHOT_ORIGIN) return;
  const msg = event.data;
  if (!msg || typeof msg !== 'object') return;

  if (msg.type === 'GOODSHOT_READY') {
    editorWin?.postMessage(
      {
        type: 'GOODSHOT_LOAD_IMAGE',
        dataUrl: myImageDataUrl, // or pass `project` (.goodshot JSON) to resume editing!
        meta: { itemId: 'card-42' }
      },
      GOODSHOT_ORIGIN
    );
  }

  if (msg.type === 'GOODSHOT_SAVE_IMAGE') {
    console.log('Annotated PNG:', msg.dataUrl);
    console.log('Thumbnail (<=480px):', msg.thumbnailDataUrl);
    console.log('Editable project JSON:', msg.project);
    console.log('Echoed metadata:', msg.meta);
  }
});
```

---

## 3. Open `.goodshot` Project Format (`version: 1`)

`.goodshot` files are plain, unencrypted JSON:

```json
{
  "version": 1,
  "savedAt": "2026-12-31T00:00:00.000Z",
  "canvasWidth": 1280,
  "canvasHeight": 720,
  "paperMode": false,
  "bgDataUrl": "data:image/png;base64,...",
  "origBgDataUrl": "data:image/png;base64,...",
  "objects": []
}
```

Sending `project` back inside `GOODSHOT_LOAD_IMAGE` restores every arrow, text label, sticky note, mosaic, and brush stroke so users can continue editing non-destructively.

---

## 4. Payload Size Tips (Especially for Google Apps Script)

- `postMessage` itself is fast and local, but **Base64 expands image size by ~33%**.
- Some backends (e.g., GAS `google.script.run`) cap single payloads around **3–5 MB**.
- **Best practice**: Resize input images to **1600–1920px** (WebP/JPEG), and send `dataUrl`, `thumbnailDataUrl`, and `project` separately if uploading to a backend.

---

© 2026 GoodShot · CC BY-NC-SA 4.0 · [Source on GitHub](https://github.com/shinhann/GoodShot)
