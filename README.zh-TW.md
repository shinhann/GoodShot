# GoodShot — 截圖標註與計算紙編輯器

[English](./README.md) | **繁體中文**

> **隨手註記，傳達你的想法。**  
> 獻給每一個樂於分享、想把想法說清楚的人。一款免費、免登入、支援離線安裝（PWA）的網頁圖片標註與方格／點點筆記工具，**100% 本機處理，所有照片與資料皆不會上傳伺服器。**

🌐 **正式網址**：[https://goodshot.shinhann.com](https://goodshot.shinhann.com)  
🧩 **Chrome 擴充功能**：[前往 Chrome 線上應用程式商店安裝](https://chrome.google.com/webstore/detail/eddpokffhnalhenhckmnkljcnnokmflo)  
📐 **架構文件**：[ARCHITECTURE.md](./ARCHITECTURE.md) | [繁體中文](./ARCHITECTURE.zh-TW.md)

---

## ✨ 主要功能

### 多種載入與計算紙模式
- **多種開始方式**：上傳圖片、拖曳檔案、`Ctrl+V` 貼上剪貼簿截圖、**螢幕擷取**（擷取完成後自動進入裁切模式）、相機拍照。
- **空白計算紙模式**：支援純白紙、方格紙、點點紙（A4 直/橫式與 16:9）。在計算紙上按 `Ctrl+V` 會將題目截圖以**可移動／縮放的貼圖**貼入，方便直接在下方手寫算式。
- **內建示範畫布**：提供 4 張卡片的示範畫布（桌機 16:9／手機 9:16），開啟即可直接練習各項工具。

### 標註、筆刷與遮蔽工具
- **箭頭**（載入圖片時預設工具）：漸粗／圓潤樣式、**外框粗細調整**、立體陰影。
- **幾何圖形與便利貼**：矩形、圓角矩形、圓形／橢圓、直線、填色／便利貼、虛線、`Shift` 鎖定、陰影與**聚光燈外部調暗**。
- **文字與號碼順序**：膠囊底色／描邊文字（含陰影）、描邊粗細調整、**自動放大的多行編輯框**、多款字型（含 `Bpmf Iansui` 注音字型），以及實心圓／帶圈數字（①②③）自動遞增。
- **畫筆、螢光筆與橡皮擦**：均寬一般筆、模擬筆鋒鋼筆、35° 斜頭螢光筆（正片疊底，`Shift` 可畫直線），以及**部分筆畫橡皮擦**（附圓形游標）。
- **Emoji 貼圖**：常用快速 Emoji 與完整選擇器，支援旋轉。
- **隱私遮蔽**：方形／圓形馬賽克與模糊遮蔽。

### 裁切、選取與色彩系統
- **矩形與不規則裁切**：不規則裁切採**剪刀圖示與剪刀游標**，並附 2.2× 放大鏡；裁切後預設套用**白邊與陰影**，事後可隨時開關。
- **旋轉與圖層**：90° 旋轉與左下角自由旋轉（±5° 自動微吸附），以及置頂／上移／下移／置底。
- **套索多選與透明 PNG 匯出**：圈選單一或多個物件後按右鍵，可快速複製、**複製透明底 PNG** 或 **儲存透明底 PNG**，方便做成貼紙重複使用。
- **36 色色階盤與最近色記憶**：桌機與手機共用 36 色色盤（9 色系 × 4 階明暗），黑白框對比均衡，自動記憶最近使用色（最多 6 色存於 `localStorage`），並提供一鍵還原預設色。手機版採用雙層直列色條與放大版 `6×6` 觸控色盤。

### 專案檔、匯出、PWA 與多語系
- **非破壞性專案檔**：支援儲存／載入 `.goodshot` 專案檔，並具備 `IndexedDB` 草稿自動暫存與還原。
- **多格式匯出**：一鍵複製圖片、**PNG / JPG / WebP / PDF** 匯出與 Base64 複製。
- **離線安裝（PWA）**：支援桌機與手機瀏覽器安裝（詳見 App 內「使用說明 → 安裝成 App」）。
- **多國語系（i18n）**：繁體中文、English、日本語、한국어。

---

## ⌨️ 快捷鍵一覽

| 快捷鍵 | 功能 | 快捷鍵 | 功能 |
| :--- | :--- | :--- | :--- |
| `V` | 選取 / 移動 | `P` | 畫筆 / 螢光筆 |
| `Q` | 套索多選 | `M` | 馬賽克 / 模糊遮蔽 |
| `A` | 箭頭 | `E` | 橡皮擦 |
| `R` / `O` / `L` | 矩形 / 圓形 / 直線 | `Ctrl + Z` / `Y` | 復原 / 重做 |
| `T` | 文字 | `Ctrl + D` | 快速複製選取物件 |
| `N` | 號碼順序 | `Ctrl + ]` / `[` | 圖層上移 / 下移 |
| `Space + 拖曳` | 平移畫布 | `Ctrl + 滾輪` | 縮放畫布 |

---

## 🚀 本地開發與測試

```bash
npm install          # 安裝依賴
npm run dev          # 啟動開發伺服器
npm run typecheck    # TypeScript 型別檢查
npm test             # 執行 Vitest 單元測試
npm run build        # 建置正式版 (dist/)
```

---

## 🌐 自動部署與自訂網域

本專案已內建 [`.github/workflows/deploy.yml`](./.github/workflows/deploy.yml)：

1. 將程式碼推送至 `main` 分支。
2. GitHub Actions 會自動執行 `npm ci`、`npm run typecheck && npm test` 與 `npm run build`。
3. 透過 `actions/deploy-pages@v4` 自動部署至 GitHub Pages。
4. [`public/CNAME`](./public/CNAME) 指定自訂網域 **`goodshot.shinhann.com`**，搭配 `vite.config.ts` 的 `base: './'` 相對路徑設定，可在任何網域正常運作。

> **提醒**：由於瀏覽器的 `localStorage` 與 `IndexedDB` 依網域隔離，原本在 `shinhann.github.io` 的草稿與最近色不會自動搬移至 `goodshot.shinhann.com`；PWA 也建議從 `https://goodshot.shinhann.com` 重新安裝。

---

## 🔌 Google Apps Script (GAS) 嵌入式串接（`?mode=embed`）

外部系統（例如 GAS 類 Padlet 專案）可透過 `iframe` 或 `window.open` 開啟 `?mode=embed`，並使用 `postMessage` 傳入 Base64 圖片、接收編輯完成結果（避開 Google Drive CORS 限制）：

```html
<script>
  const editorWin = window.open(
    'https://goodshot.shinhann.com/?mode=embed&parentOrigin=' + encodeURIComponent(window.location.origin),
    'goodshot',
    'width=1100,height=760'
  );

  // 1. 編輯器開啟後，將 Google Drive 讀出的 Base64 Data URL 傳入
  setTimeout(() => {
    editorWin.postMessage({ type: 'GOODSHOT_LOAD_IMAGE', dataUrl: 'data:image/png;base64,...' }, '*');
  }, 800);

  // 2. 接收使用者按下「完成並回傳」後的 PNG Base64
  window.addEventListener('message', (event) => {
    if (event.data?.type === 'GOODSHOT_SAVE_IMAGE') {
      const editedDataUrl = event.data.dataUrl;
      // 呼叫 GAS 後端儲存回 Google Drive
      google.script.run.saveEditedImage(editedDataUrl);
    }
  });
</script>
```

---

## 👤 作者與授權

- **作者**：蔡欣翰 Hsin-Han Tsai (Charlie)（[Google Certified Trainer](https://edudirectory.withgoogle.com/profiles/5927231143542784)）
- **聯絡信箱**：[shinhann@shinhann.com](mailto:shinhann@shinhann.com)
- **授權條款**：[創用 CC BY-NC-SA 4.0 國際授權條款](https://creativecommons.org/licenses/by-nc-sa/4.0/deed.zh_TW)
- **協作致謝**：本工具與 **Google Antigravity** 協作開發。
