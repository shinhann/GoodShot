# GoodShot — 截圖標註與計算紙編輯器 / Screenshot Annotator & Scratchpad

一款**完全免費、免登入、支援離線安裝（PWA）**的網頁截圖標註與數學／筆記計算紙工具，採用 **Vite + TypeScript** 模組化架構開發。

---

## ✨ 主要功能 (Features)

* **多種載入與計算紙模式**：
  * 支援上傳圖片、拖曳檔案、`Ctrl+V` 貼上剪貼簿截圖。
  * **空白計算紙模式**：可建立純白紙、方格紙、點點紙（支援 A4 直/橫式與 16:9），在計算紙上按 `Ctrl+V` 會將題目截圖以**可移動／縮放的貼圖**貼入，下方直接手寫算式。
* **完整標註與遮蔽工具**：
  * **箭頭**：漸粗／圓潤樣式、粗細調整、立體陰影。
  * **幾何圖形**：矩形、圓角矩形、圓形／橢圓、直線（純框線、支援 `Shift` 鎖定、虛線、陰影與**聚光燈外部調暗**效果）。
  * **文字與順序**：膠囊底色／描邊文字（皆含陰影）、4 款字型、實心圓／帶圈數字（①②③）自動遞增。
  * **畫筆與螢光筆**：觸控筆感壓與滑鼠速度模擬筆鋒；螢光筆採正片疊底不遮蓋文字，按住 `Shift` 可畫直線。
  * **遮蔽工具**：方形／圓形馬賽克與模糊遮蔽。
  * **貼圖編輯**：支援矩形／不規則裁切、還原原圖、90° 旋轉與左下角自由旋轉（±5° 自動微吸附）。
* **主流軟體操作邏輯**：
  * 物件前後圖層順序（置頂／上移／下移／置底）、`Ctrl+C`/`V`/`D` 快速複製、套索群組縮放平移、Undo/Redo（含底圖裁切與旋轉）。
  * `Space + 拖曳` 平移畫布、`Ctrl + 滾輪` 縮放、雙指觸控縮放。
* **專案檔與多格式匯出**：
  * 儲存／載入 `.goodshot` 非破壞性專案檔（含 `IndexedDB` 自動草稿暫存）。
  * 支援一鍵複製圖片、**PNG / JPG / WebP / PDF** 匯出與 Base64 複製。
* **多國語言（i18n）**：繁體中文、English、日本語、한국어。

---

## ⌨️ 快捷鍵一覽 (Shortcuts)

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

## 🚀 本地開發與測試 (Development)

```bash
npm install          # 安裝依賴
npm run dev          # 啟動開發伺服器
npm run typecheck    # TypeScript 型別檢查
npm test             # 執行 Vitest 單元測試
npm run build        # 建置正式版 (dist/)
```

---

## 🌐 GitHub Pages 自動部署

本專案已內建 `.github/workflows/deploy.yml`：
1. 將程式碼推送至 GitHub Repository 的 `main` 分支。
2. 到 GitHub Repository 的 **Settings → Pages → Source** 選擇 **GitHub Actions**。
3. 每次推送後即會自動完成型別檢查、單元測試與部署。

---

## 🔌 Google Apps Script (GAS) 嵌入式串接範例 (`?mode=embed`)

外部系統（如 GAS 類 Padlet 專案）可透過 `iframe` 或 `window.open` 開啟 `?mode=embed`，並使用 `postMessage` 傳入 Base64 圖片、接收編輯完成結果（完全避開 Google Drive CORS 限制）：

```html
<script>
  const editorWin = window.open('https://YOUR_DOMAIN/goodshot/?mode=embed', 'goodshot', 'width=1100,height=760');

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
