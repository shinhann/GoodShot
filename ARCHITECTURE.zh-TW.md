# GoodShot 系統架構說明

[English](./ARCHITECTURE.md) | **繁體中文**

本文件說明 **GoodShot**（`https://goodshot.shinhann.com`）的模組分層、核心資料流、本機儲存機制、CI/CD 部署流程與後續擴充方向。

使用者功能介紹與串接範例請參考 [README.zh-TW.md](./README.zh-TW.md)（[English](./README.md)）。

---

## 1. 設計原則

- **100% 純前端與隱私優先**：圖片解碼、裁切、遮蔽、繪製與匯出全部在瀏覽器本機完成，完全不上傳伺服器。
- **無框架模組化 TypeScript**：採用 Vite + 嚴格型別 TypeScript（`tsc --noEmit`）、原生 DOM 與 Canvas 2D API，保持體積輕巧、啟動迅速。
- **桌機與手機共用核心**：桌機工具列與手機 HUD 共用同一套狀態庫、色盤、繪製引擎與匯出邏輯，版型差異集中在 `src/ui/` 與 `src/styles/main.css`。
- **相對路徑可攜部署**：`vite.config.ts` 設定 `base: './'`，讓 `dist/` 產物同時相容 GitHub Pages 子路徑與自訂網域（`goodshot.shinhann.com`）。

---

## 2. 核心資料流

```mermaid
flowchart LR
  User["使用者操作 (Pointer / 鍵盤 / HUD)"] --> Controller["CanvasController"]
  Controller --> Store["EditorStore (狀態)"]
  Controller --> History["HistoryManager (復原/重做)"]
  History <--> Store
  Store --> Renderer["Renderer (Canvas 2D)"]
  Store --> Storage["ProjectStorage (IndexedDB / .goodshot)"]
  Store --> ExportCtrl["ExportController"]
  ExportCtrl --> Exporter["Exporter (PNG / JPG / WebP / PDF / 透明 PNG)"]
  Embed["外部視窗 (GAS / 擴充功能)"] <-->|"postMessage (?mode=embed)"| Bridge["EmbedBridge"]
  Bridge --> Controller
  Bridge --> ExportCtrl
```

1. **啟動流程（`src/main.ts`）**：掛載 `EditorTemplate`，初始化多語系、PWA 安裝邏輯（`PwaInstall.ts`）、`EmbedBridge`（`?mode=embed`）、`StartScreen`、`MobileHud` 與 `CanvasController`，並綁定鍵盤快捷鍵、貼上事件與共用的選色流程。
2. **狀態與歷史紀錄**：所有標註物件、底圖／計算紙狀態、裁切資訊、選取 ID、工具參數與視窗縮放皆集中於 `EditorStore`。異動前會將快照推入 `HistoryManager`，讓 Undo/Redo 完整涵蓋物件、裁切與旋轉。
3. **繪製引擎**：`Renderer` 透過 `ViewportMath` 座標轉換，在 Canvas 2D 依序繪製底圖（照片或計算紙）、標註圖形、筆刷筆畫、遮蔽效果、聚光燈遮罩、裁切後白邊／陰影與選取控制點。
4. **匯出流程**：`ExportController` 協調 `Exporter` 輸出平面圖檔（PNG / JPG / WebP / PDF / Base64）、剪貼簿圖片，以及單一或套索多選物件的**透明底 PNG**。
5. **嵌入串接模式**：帶有 `?mode=embed` 時，`EmbedBridge` 會驗證傳入的 `data:image/...;base64,...`（`GOODSHOT_LOAD_IMAGE`）；回傳 `GOODSHOT_SAVE_IMAGE` 時優先鎖定已驗證的 `parentOrigin`（僅在 Google Apps Script 這類 `origin === 'null'` 的沙盒 iframe 回退使用 `'*'`）。

---

## 3. 目錄與模組地圖

### 入口、型別與核心狀態
| 檔案 | 職責 |
| :--- | :--- |
| `src/main.ts` | 應用程式入口、UI 事件綁定、選色流程整合、嵌入與 PWA 掛載。 |
| `src/types/editor.ts` | 標註物件、工具、底圖、視窗與專案檔的共用 TypeScript 型別。 |
| `src/core/EditorStore.ts` | 集中式狀態容器（物件清單、工具設定、選取狀態、視窗變換）。 |
| `src/core/HistoryManager.ts` | Undo/Redo 快照堆疊（涵蓋物件、底圖裁切與旋轉）。 |

### 畫布、座標與互動
| 檔案 | 職責 |
| :--- | :--- |
| `src/core/CanvasController.ts` | 滑鼠／觸控／滾輪手勢處理、繪圖生命週期、套索多選、拖曳縮放旋轉。 |
| `src/core/Renderer.ts` | Canvas 2D 繪製器（底圖、形狀、箭頭、文字、號碼、貼圖、遮蔽、選取框）。 |
| `src/core/ViewportMath.ts` | 螢幕 ↔ 畫布座標轉換、縮放平移邊界與微吸附計算。 |
| `src/core/HitTest.ts` | 物件邊界框與筆畫命中偵測（選取、右鍵選單、拖曳）。 |
| `src/core/LayerManager.ts` | 圖層順序調整（置頂／上移／下移／置底）與複製輔助。 |

### 筆刷、裁切與色彩演算法
| 檔案 | 職責 |
| :--- | :--- |
| `src/core/Brushes.ts` | 均寬一般筆、感壓／速度鋼筆筆鋒與 35° 斜頭螢光筆演算法。 |
| `src/core/StrokeEraser.ts` | 部分筆畫橡皮擦幾何切割與路徑拆分邏輯。 |
| `src/core/CropManager.ts` | 矩形裁切狀態、預覽與套用／還原。 |
| `src/core/FreehandCrop.ts` | 不規則自由裁切路徑簡化、遮罩與放大鏡支援。 |
| `src/core/BackgroundOps.ts` | 底圖旋轉、裁切提交與貼圖轉換輔助。 |
| `src/core/ColorPalette.ts` | 共用 36 色色階盤（`PALETTE_36`）、`DEFAULT_QUICK_COLORS`、`localStorage` 最近色記憶（最多 6 色）與還原預設函式。 |
| `src/core/colors.ts` | 色彩解析與明暗對比判斷（`isLightColor`）。 |

### 匯入、擷取、範本與匯出
| 檔案 | 職責 |
| :--- | :--- |
| `src/core/ExportController.ts` | 複製／下載／PDF／Base64／透明 PNG 與嵌入回傳的 UI 協調。 |
| `src/core/Exporter.ts` | 離屏畫布合成、選取物件透明底繪製與 `jspdf` PDF 匯出。 |
| `src/core/ProjectStorage.ts` | `.goodshot` JSON 專案檔序列化／載入與 `IndexedDB` 自動草稿暫存。 |
| `src/core/FileLoader.ts` | 檔案讀取、拖曳載入與剪貼簿貼上解碼。 |
| `src/core/ScreenCapture.ts` | `getDisplayMedia` 螢幕擷取（完成後自動進入裁切模式）。 |
| `src/core/WebcamCapture.ts` | 相機拍照串流擷取。 |
| `src/core/PaperGenerator.ts` | 純白、方格、點點計算紙動態產生器。 |
| `src/core/DemoCanvas.ts` | 內建 4 張卡片示範畫布產生器（桌機 16:9／手機 9:16）。 |
| `src/core/EmbedBridge.ts` | `?mode=embed` 的 `postMessage` 橋接（`GOODSHOT_LOAD_IMAGE` / `GOODSHOT_SAVE_IMAGE`）。 |
| `src/core/PwaInstall.ts` | `beforeinstallprompt` 安裝提示與各平台安裝教學狀態。 |

### UI 元件、樣式與多語系
| 檔案 | 職責 |
| :--- | :--- |
| `src/ui/EditorTemplate.ts` | 主編輯器 DOM 結構、桌機工具列、選單與對話框。 |
| `src/ui/MobileHud.ts` | 手機 HUD、雙層直列色條與展開式 `6×6` 觸控色盤。 |
| `src/ui/StartScreen.ts` | 開始畫面（隱私徽章、恢復草稿、安裝膠囊按鈕、快速開始卡片）。 |
| `src/ui/HelpModal.ts` | 使用說明對話框（快速上手、快捷鍵與手勢、安裝成 App、關於），各分頁高度一致。 |
| `src/ui/ObjectContextMenu.ts` | 物件右鍵／選取選單（圖層順序、複製、複製／儲存透明底 PNG）。 |
| `src/ui/PaperModal.ts` | 自訂計算紙尺寸、方向與格距設定對話框。 |
| `src/ui/TrashZone.ts` | 手機／觸控拖曳刪除區。 |
| `src/ui/icons.ts` | `@mdi/js` 圖示路徑集中管理（含不規則裁切剪刀圖示）。 |
| `src/styles/main.css` | 色彩變數、桌機／手機響應式樣式、遮罩與 z-index 分層。 |
| `src/i18n/index.ts` | 語系偵測、翻譯查詢（`t()`）與 DOM 綁定。 |
| `src/i18n/locales.ts` | `zh-TW`、`en`、`ja`、`ko` 四語系字串表。 |
| `src/i18n/fonts.ts` | 字型清單定義（含 `Bpmf Iansui` 注音字型）。 |

### 單元測試（`tests/`）
共 11 支 Vitest 測試檔，涵蓋核心狀態與數學計算、底圖操作、筆刷、不規則裁切、筆畫橡皮擦、多語系、煙霧測試與各階段回歸測試（`core`、`backgroundOps`、`brushes`、`freehandCrop`、`strokeEraser`、`i18n`、`phase2`、`phase3`、`phase4`、`smoke`、`step3`）。

---

## 4. 本機儲存與網域隔離

| 儲存機制 | Key / 範圍 | 用途 |
| :--- | :--- | :--- |
| `IndexedDB` | 草稿資料庫 | 自動暫存最後編輯的畫布，供開始畫面「恢復草稿」。 |
| `localStorage` | `goodshot.recentColors` | 記錄最近使用的最多 6 個色碼（空值或無痕模式無法寫入時回退 `DEFAULT_QUICK_COLORS`）。 |
| Service Worker Cache | `vite-plugin-pwa`（Workbox） | 預先快取建置資源（單檔上限 3 MiB），採 `registerType: 'autoUpdate'` 支援離線啟動。 |

瀏覽器儲存空間依網域隔離：從 `shinhann.github.io/GoodShot/` 切換至 `goodshot.shinhann.com` 後，草稿與最近色不會自動轉移。

---

## 5. 建置、CI/CD 與部署

- **Vite（`vite.config.ts`）**：`base: './'`、整合 `VitePWA` manifest 與 Workbox 快取，輸出至 `dist/`。
- **GitHub Actions（`.github/workflows/deploy.yml`）**：推送到 `main` 分支後自動執行 `npm ci` → `npm run typecheck && npm test` → `npm run build` → `actions/upload-pages-artifact@v3` → `actions/deploy-pages@v4`。
- **自訂網域（`public/CNAME`）**：建置時複製至 `dist/CNAME`（`goodshot.shinhann.com`），HTTPS 憑證由 GitHub Pages 自動續簽。

---

## 6. 後續可選擴充方向

- **輕量 Chrome 擴充功能外殼**：僅負責 `chrome.tabs.captureVisibleTab` 擷取分頁，再透過 `EmbedBridge` 開啟 `https://goodshot.shinhann.com/?mode=embed` 傳入圖片，維持單一網頁版程式碼庫，不必雙邊同步維護。
- **Google Sheets / Drive 專案圖庫**：結合 Google Apps Script 與 `postMessage`，從固定 Google Drive 資料夾開啟與回存 `.goodshot` 或 PNG 專案。
