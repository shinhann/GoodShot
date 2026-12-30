# Google Cloud & Chrome 擴充功能本機測試設定指南

這份文件教你如何讓 GoodShot Chrome 擴充功能完成 **Google 雲端硬碟（`drive.file`）** 與 **Google Picker（方案 B）** 設定，並在本機 Chrome 載入測試。

---

## 一、先在本機 Chrome 載入擴充功能（免 OAuth 就能測截圖！）

1. 打開 Chrome 網址列輸入：`chrome://extensions`
2. 開啟右上角 **「開發人員模式」**
3. 點擊左上角 **「載入未封裝項目」**
4. 選擇專案裡的資料夾：
   `d:\下載（D）\[webapp]GoodShot_Screenshot_annotate\extension`
5. 載入後，記下卡片上顯示的 **「ID」**（例如 `abcdefghijklmnop...`）。
   - **現在就已經可以測試**：擷取目前畫面、編輯剪貼簿圖片、擷取其他視窗／桌面、空白畫布、右鍵編輯網頁圖片、一鍵推薦分享、語系切換與深淺色主題！

---

## 二、設定 Google Cloud OAuth Client ID（啟用 Google 雲端硬碟）

1. 前往 [Google Cloud Console](https://console.cloud.google.com/) 建立新專案（例如 `GoodShot Extension`）。
2. 到 **「API 和服務」→「程式庫」**，搜尋並啟用：
   - **Google Drive API**
   - （若要用方案 B 選既有資料夾）**Google Picker API**
3. 到 **「API 和服務」→「OAuth 同意畫面」**：
   - 選擇 **外部（External）**
   - 填入應用程式名稱 `GoodShot`、支援電子郵件與開發者聯絡信箱
   - **隱私權政策網址**：`https://goodshot.shinhann.com/privacy.html`
   - 在 **範圍（Scopes）** 新增非敏感權限：
     `https://www.googleapis.com/auth/drive.file`
   - 測試階段請在 **「測試使用者」** 加入你自己的 Gmail。
4. 到 **「API 和服務」→「憑證」→「建立憑證」→「OAuth 用戶端 ID」**：
   - 應用程式類型選擇 **Chrome 擴充功能（Chrome Extension）**
   - **項目 ID** 貼上你在步驟一記下的 Extension ID
   - 建立後會拿到一組 `XXXX.apps.googleusercontent.com`
5. 打開 `extension/manifest.json`，把 `REPLACE_WITH_YOUR_OAUTH_CLIENT_ID.apps.googleusercontent.com` 換成你的 Client ID。
6. 回到 `chrome://extensions`，點 GoodShot 卡片上的 **重新整理圖示（↻）**，即可完成雲端硬碟連結！

> **上架 Chrome Web Store 時提醒**：
> 正式上架後，商店會分配一個永久的 Extension ID。請務必回到 Google Cloud Console，把 OAuth 用戶端 ID 的項目 ID 更新（或新增一組）為商店分配的正式 ID。

---

## 三、設定 Google Picker API Key（選填，啟用方案 B 挑選既有資料夾）

不填也完全可以正常使用方案 A（自動建立 `GoodShot` 資料夾、可新建並切換資料夾、改名搬移自動追蹤）。

若要啟用方案 B：
1. 在同一個 Google Cloud 專案的 **「憑證」→「建立憑證」→「API 金鑰」**。
2. 建議限制金鑰：
   - 應用程式限制 → **網站** → 加入 `https://goodshot.shinhann.com/*`
   - API 限制 → 僅勾選 **Google Picker API**
3. 到 GoodShot 擴充功能 **「設定」→「雲端硬碟」→「進階：Google Picker API 設定」** 填入：
   - **Picker API Key**（剛建立的 `AIza...`）
   - **Project Number (App ID)**（在 Cloud Console 專案資訊頁可看到純數字）
4. 按「儲存設定」後，就能點擊「透過 Google Picker 挑選既有資料夾」。

---

## 四、為什麼還是建議之後推一次 GitHub？

- **擴充功能本體 (`extension/`)**：推上 GitHub 不會自動上架 Chrome 商店，但可以幫你做**版本備份**。
- **網頁端配合檔案 (`public/privacy.html`、`public/picker.html`、`EmbedBridge` 自動儲存)**：這三個檔案**必須推上 GitHub** 讓 GitHub Pages 部署到 `https://goodshot.shinhann.com`，正式環境的隱私權政策頁、Google Picker 與 `&autosave=1` 自動儲存才會生效。
