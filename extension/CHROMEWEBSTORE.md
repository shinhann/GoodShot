# Chrome Web Store Listing Draft — GoodShot

**Last Updated:** 2026-12-30  
**Version:** 1.0.0  
**Privacy Policy URL:** `https://goodshot.shinhann.com/privacy.html`  
**Homepage / Showcase:** `https://goodshot.shinhann.com/intro.html`

---

## Store Listing Copy

- **Name (zh-TW):** GoodShot — 截圖標註與筆記
- **Name (en):** GoodShot — Screenshot Annotator
- **Summary (en, <= 132 chars):** Capture webpages, clipboard images, or windows and annotate fast. Optional Google Drive sync with re-editable projects.
- **Category:** Productivity / Tools

### Detailed Description (en)
GoodShot is a fast, free, privacy-first screenshot annotation and scratchpad tool built for teachers, students, and everyday creators.

**Key Features:**
- Capture the visible webpage in one click or with a customizable shortcut.
- Edit images directly from your clipboard or capture another window/screen.
- Right-click any image on a webpage and choose "Edit image with GoodShot".
- Open a blank, grid, or dot scratchpad canvas for quick notes and sketches.
- Annotate with arrows, numbered steps, text capsules, sticky notes, freehand pens/pencils, mosaic, spotlight, scissors cutout, and emoji.
- Optional Google Drive integration: save both a viewable PNG and a re-editable `.goodshot` project file to your chosen folder, and browse or resume editing from your Cloud Library anytime.
- One-click share to recommend GoodShot to friends or colleagues.

**Privacy First:**
All editing runs locally in your browser with no ads and no tracking. Connecting Google Drive is completely optional and uses only the non-sensitive `drive.file` scope.

---

## Permissions Justification

| Permission | Justification |
| :--- | :--- |
| `activeTab` | Captures the currently visible tab image and reads its title for a default filename only when the user clicks the extension or presses the capture shortcut. |
| `scripting` | Temporarily injects the lightweight drag-select overlay on the active tab when the user clicks "Capture Region" so they can crop an area directly on the page. |
| `contextMenus` | Provides a right-click menu entry ("Edit image with GoodShot") on webpage images so users can open an image directly for annotation. |
| `clipboardRead` | Reads an image from the user's clipboard only when they explicitly click "Edit Clipboard Image" in the popup menu. |
| `storage` | Stores local extension preferences (language, theme, image quality, auto-save toggle, selected Drive folder ID) and temporary captured image data passed to the editor tab. |
| `identity` | Performs optional Google OAuth sign-in so users who opt in can save and reopen their `.goodshot` projects in Google Drive. |
| `host_permissions`: `https://www.googleapis.com/*` | Communicates solely with the Google Drive REST API v3 when the user connects Google Drive to save, rename, list, or reopen their own GoodShot files. |
| OAuth Scope: `drive.file` | Non-sensitive scope allowing GoodShot to access only files and folders it creates or folders explicitly selected by the user via Google Picker. |

---

## Data Use Disclosure
- Does NOT sell user data to third parties.
- Does NOT use data for advertising or analytics.
- Does NOT collect personal information on any developer-owned server.
- Files are uploaded directly from the user's browser to their own Google Drive **only** if they explicitly connect Google Drive.

---

## Pre-Publish Checklist
- [ ] Replace `oauth2.client_id` in `extension/manifest.json` with production Google Cloud OAuth Client ID.
- [ ] Push main repo updates (`privacy.html`, `picker.html`, `EmbedBridge` autosave) to GitHub Pages and verify HTTP 200.
- [ ] Prepare at least 1 Chrome Web Store screenshot (`1280×800` or `640×400`) and store promo tile (`440×280`).
- [ ] Verify all icons exist: `icons/icon-16.png`, `icons/icon-48.png`, `icons/icon-128.png`.
- [ ] Zip contents of `extension/` (excluding `GOOGLE_CLOUD_SETUP.md` and `CHROMEWEBSTORE.md` if desired).
- [ ] After store assigns permanent Extension ID, update OAuth Client ID in Google Cloud Console.
