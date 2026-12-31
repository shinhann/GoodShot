# GoodShot 嵌入串接 API 說明（`?mode=embed`）

**語言**：[English](./EMBED_API.md) · **繁體中文** · [日本語](./EMBED_API.ja.md) · [한국어](./EMBED_API.ko.md)

只要透過 `window.postMessage`，就能把 **GoodShot** 免費嵌入任何網站、教學平台或 **Google Apps Script（GAS）** 應用中。**完全免自建伺服器**，所有圖片讀取、標註與匯出皆在使用者的瀏覽器本機端執行。

---

## 1. 快速啟動網址

使用 `<iframe>` 或 `window.open()` 開啟：

```text
https://goodshot.shinhann.com/?mode=embed&parentOrigin=https://your-app.example.com
```

| 參數 | 必填 | 說明 |
| :--- | :---: | :--- |
| `mode=embed` | 是 | 啟用嵌入模式（隱藏歡迎頁與舊草稿提醒，並顯示「**完成**」按鈕）。 |
| `parentOrigin` | 建議 | 鎖定 `postMessage` 允許的來源網域，提升安全性（若為 GAS 等 origin 為 `'null'` 的沙盒 iframe 請省略）。 |
| `autosave=1` | 選填 | 使用者停止編輯 4 秒後，自動發出 `GOODSHOT_AUTOSAVE` 訊息。 |

---

## 2. 訊息交握流程

1. **GoodShot → 宿主網頁**：`{ type: 'GOODSHOT_READY' }`
2. **宿主網頁 → GoodShot**：`{ type: 'GOODSHOT_LOAD_IMAGE', dataUrl?, project?, meta? }`
3. **GoodShot → 宿主網頁**（點擊「**完成**」時）：`{ type: 'GOODSHOT_SAVE_IMAGE', dataUrl, thumbnailDataUrl?, project?, meta? }`
4. **GoodShot → 宿主網頁**（選填 `&autosave=1`）：`{ type: 'GOODSHOT_AUTOSAVE', dataUrl, thumbnailDataUrl?, project?, meta? }`

### 最小可行範例（HTML + JavaScript）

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
        dataUrl: myImageDataUrl, // 或改傳 `project`（.goodshot JSON）即可繼續編輯！
        meta: { itemId: 'card-42' }
      },
      GOODSHOT_ORIGIN
    );
  }

  if (msg.type === 'GOODSHOT_SAVE_IMAGE') {
    console.log('標註後 PNG：', msg.dataUrl);
    console.log('縮圖 (<=480px)：', msg.thumbnailDataUrl);
    console.log('可編輯專案檔 JSON：', msg.project);
    console.log('原樣帶回的 meta：', msg.meta);
  }
});
```

---

## 3. 公開 `.goodshot` 專案格式（`version: 1`）

`.goodshot` 為未加密的純 JSON 開放格式：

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

再次透過 `GOODSHOT_LOAD_IMAGE` 傳入 `project`，即可完整還原所有箭頭、文字、便利貼、馬賽克與筆跡，繼續非破壞性編輯。

---

## 4. 檔案大小建議（特別針對 Google Apps Script）

- `postMessage` 本身在本機執行極快，但 **Base64 編碼會讓檔案體積膨脹約 33%**。
- 部分後端（例如 GAS `google.script.run`）單次傳輸上限約為 **3～5 MB**。
- **建議做法**：傳入前先將原圖縮放至 **1600～1920px**（WebP／JPEG），並在回存後端時將 `dataUrl`、`thumbnailDataUrl` 與 `project` 分開上傳。

---

© 2026 GoodShot · CC BY-NC-SA 4.0 · [GitHub 專案](https://github.com/shinhann/GoodShot)
