# GoodShot 埋め込み API（`?mode=embed`）

**言語**：[English](./EMBED_API.md) · [繁體中文](./EMBED_API.zh-TW.md) · **日本語** · [한국어](./EMBED_API.ko.md)

`window.postMessage` を使うだけで、**GoodShot** を任意の Web サイト・LMS・**Google Apps Script (GAS)** アプリに無料で組み込めます。**サーバー不要**で、画像処理・注釈・書き出しはすべてブラウザ上で完結します。

---

## 1. 起動 URL

`<iframe>` または `window.open()` で開きます：

```text
https://goodshot.shinhann.com/?mode=embed&parentOrigin=https://your-app.example.com
```

| パラメータ | 必須 | 説明 |
| :--- | :---: | :--- |
| `mode=embed` | 必須 | 埋め込みモードを有効化（スタート画面と下書き通知を非表示にし、「**完了**」ボタンを表示）。 |
| `parentOrigin` | 推奨 | `postMessage` の許可オリジンを固定（GAS など origin が `'null'` のサンドボックス iframe では省略）。 |
| `autosave=1` | 任意 | 操作停止から 4 秒後に `GOODSHOT_AUTOSAVE` を自動送信します。 |

---

## 2. メッセージ連携フロー

1. **GoodShot → 親画面**：`{ type: 'GOODSHOT_READY' }`
2. **親画面 → GoodShot**：`{ type: 'GOODSHOT_LOAD_IMAGE', dataUrl?, project?, meta? }`
3. **GoodShot → 親画面**（「**完了**」クリック時）：`{ type: 'GOODSHOT_SAVE_IMAGE', dataUrl, thumbnailDataUrl?, project?, meta? }`
4. **GoodShot → 親画面**（任意 `&autosave=1`）：`{ type: 'GOODSHOT_AUTOSAVE', dataUrl, thumbnailDataUrl?, project?, meta? }`

### 最小サンプル（HTML + JavaScript）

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
        dataUrl: myImageDataUrl, // 再編集する場合は `project` (.goodshot JSON) を送信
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

## 3. `.goodshot` プロジェクト形式（`version: 1`）

暗号化されていないオープンな JSON 形式です：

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

---

## 4. データサイズの目安（特に Google Apps Script）

- **Base64 は元画像より約 33% 大きく**なります。
- GAS `google.script.run` などのバックエンドは 1 回あたり **3〜5 MB** の上限があるため、入力画像は **1600〜1920px**（WebP/JPEG）にリサイズし、保存時は `dataUrl`・`thumbnailDataUrl`・`project` を分けて送信することをおすすめします。

---

© 2026 GoodShot · CC BY-NC-SA 4.0 · [GitHub](https://github.com/shinhann/GoodShot)
