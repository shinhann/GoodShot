import type { Locale } from '../i18n/locales';

export interface IntroTranslations {
  pageTitle: string;
  pageDesc: string;
  navFeatures: string;
  navPrivacy: string;
  navOpenEditor: string;
  reduceMotionOn: string;
  reduceMotionOff: string;

  heroEyebrow: string;
  heroTitle: string;
  heroSubtitle: string;
  heroCtaPrimary: string;
  heroCtaScroll: string;
  heroPillFree: string;
  heroPillLocal: string;
  heroPillInstant: string;

  // Hero Visual Labels
  heroCardTitle: string;
  heroCardNote: string;
  heroCardTag: string;

  // Quick Start Options Showcase (between Hero and Features)
  startEyebrow: string;
  startTitle: string;
  startBody: string;
  startPoint1: string;
  startPoint2: string;
  startPoint3: string;
  startImgAlt: string;

  // Scrollytelling 5-Stage Showcase
  // Stage 1: Arrow, Steps, Text
  s1Tag: string;
  s1Title: string;
  s1Body: string;
  s1Chip1: string;
  s1Chip2: string;
  s1Chip3: string;
  s1VisualHeader: string;
  s1VisualStep1: string;
  s1VisualStep2: string;
  s1VisualCapsule: string;

  // Stage 2: Dashed Semi-transparent Box, Solid Sticky Note, Brushes & Layer Order
  s2Tag: string;
  s2Title: string;
  s2Body: string;
  s2Chip1: string;
  s2Chip2: string;
  s2Chip3: string;
  s2Chip4: string;
  s2VisualDashedLabel: string;
  s2VisualStickyTitle: string;
  s2VisualStickyHand: string;
  s2VisualLayerBadgeBefore: string;
  s2VisualLayerBadgeAfter: string;
  s2BrushPencil: string;
  s2BrushNormal: string;
  s2BrushFountain: string;

  // Stage 3: Scissors Sticker Cutout, Emoji & Free Rotation
  s3Tag: string;
  s3Title: string;
  s3Body: string;
  s3Chip1: string;
  s3Chip2: string;
  s3Chip3: string;
  s3Chip4: string;
  s3VisualCutHint: string;
  s3VisualLabel: string;
  s3VisualAngle: string;

  // Stage 4: Theater Mode — Spotlight & Privacy Mosaic
  s4Tag: string;
  s4Title: string;
  s4Body: string;
  s4Chip1: string;
  s4Chip2: string;
  s4Chip3: string;
  s4VisualDocTitle: string;
  s4VisualHighlight: string;
  s4VisualPrivateLabel: string;
  s4VisualPrivateDone: string;

  // Stage 5: Grid / Dot / Blank Scratchpad & Highlighter
  s5Tag: string;
  s5Title: string;
  s5Body: string;
  s5Chip1: string;
  s5Chip2: string;
  s5Chip3: string;
  s5PaperGrid: string;
  s5PaperDot: string;
  s5PaperBlank: string;
  s5ToneWhite: string;
  s5ToneCream: string;
  s5VisualFormulaNote: string;

  // Closing: Standalone Free Local vs Optional Extension Drive Sync
  ecoEyebrow: string;
  ecoTitle: string;
  ecoSubtitle: string;

  cardLocalBadge: string;
  cardLocalTitle: string;
  cardLocalBody: string;
  cardLocalPoint1: string;
  cardLocalPoint2: string;
  cardLocalPoint3: string;
  cardLocalCta: string;
  cardLocalMobileHint: string;

  cardCloudBadge: string;
  cardCloudTitle: string;
  cardCloudBody: string;
  cardCloudPoint1: string;
  cardCloudPoint2: string;
  cardCloudPoint3: string;
  cardCloudStatus: string;

  // Extension-Only: Open from Google Drive
  driveGuideBadge: string;
  driveGuideTitle: string;
  driveGuideBody: string;
  driveGuideStep1: string;
  driveGuideStep2: string;
  driveGuideStep3: string;
  driveGuideNote: string;
  driveGuideImgAlt: string;

  // Extension-Only: Cloud Library
  libraryGuideBadge: string;
  libraryGuideTitle: string;
  libraryGuideBody: string;
  libraryGuidePoint1: string;
  libraryGuidePoint2: string;
  libraryGuidePoint3: string;
  libraryGuideNote: string;
  libraryGuideImgAlt: string;

  cardEmbedBadge: string;
  cardEmbedTitle: string;
  cardEmbedBody: string;
  cardEmbedCta: string;
  cardEmbedDocFile: string;

  footerTagline: string;
  footerAuthorRole: string;
  footerOpenEditor: string;
  footerGithub: string;
  footerFeedback: string;
  footerLicense: string;
}

export const INTRO_TRANSLATIONS: Record<Locale, IntroTranslations> = {
  'zh-Hant': {
    pageTitle: 'GoodShot 功能導覽 — 記下你的想法，傳達你的心意',
    pageDesc: '免費、免登入、100% 本機獨立運作的截圖標註與數位計算紙工具。',
    navFeatures: '功能亮點',
    navPrivacy: '本機與雲端',
    navOpenEditor: '打開編輯器',
    reduceMotionOn: '已切換靜態預覽',
    reduceMotionOff: '減少動態',

    heroEyebrow: 'GoodShot 隨手標註與計算紙',
    heroTitle: '記下你的想法，\n傳達你的心意。',
    heroSubtitle:
      '有時候打再多字，不如在畫面上輕輕畫一道箭頭、貼一張便條紙。不用註冊登入，打開就能把你想說的重點，溫柔又清楚地傳給對方。',
    heroCtaPrimary: '立即打開編輯器',
    heroCtaScroll: '往下滑看重點功能',
    heroPillFree: '永久完全免費',
    heroPillLocal: '100% 本機獨立運作',
    heroPillInstant: '免登入・一秒開啟',

    heroCardTitle: '下週校外教學行前確認',
    heroCardNote: '記得帶雨具與水壺喔！',
    heroCardTag: '集合地點改在這裡',

    startEyebrow: '快速開始 · 多種起點任你選',
    startTitle: '打開就能畫，不用先煩惱檔案在哪。',
    startBody:
      '無論是要標註現成截圖、直接拍下眼前的東西、擷取電腦螢幕，還是鋪一張空白計算紙隨手算，都在同一個畫面一鍵開始。',
    startPoint1: '開啟本機圖片或 .goodshot 專案檔，隨時接續修改',
    startPoint2: '支援相機拍照、螢幕擷取，也隨時能 Ctrl+V 貼上或拖曳進來',
    startPoint3: '內建方格紙、點點紙、純白紙，還能自訂尺寸與格距',
    startImgAlt: 'GoodShot 啟動畫面：可選擇圖片、相機拍照、螢幕擷取或建立空白計算紙',

    s1Tag: '01 · 直覺標註',
    s1Title: '想說哪裡，就指哪裡。',
    s1Body:
      '拉出一道俐落的漸粗箭頭，順手點幾下蓋出 ① ② ③ 步驟順序，再配上一張會自動跟著字數長大的文字標貼。不用長篇大論，對方一眼就明白你的心意。',
    s1Chip1: '漸粗 / 圓潤箭頭（可拉彎）',
    s1Chip2: '一鍵連號 ① ② ③',
    s1Chip3: '自動放大多行文字框',
    s1VisualHeader: '繳交作業三步驟',
    s1VisualStep1: '先點右上角匯出',
    s1VisualStep2: '確認檔名與班級',
    s1VisualCapsule: '這裡選 PNG 最清楚！',

    s2Tag: '02 · 便條紙與圖層',
    s2Title: '貼張便條紙，拿起喜歡的筆隨手寫。',
    s2Body:
      '用「半透明虛線框」輕輕圈出範圍，完全不會擋住原本的字；畫面沒空位時，拉一個實心方框就變成溫暖的「便條紙」，無論鉛筆、一般筆還是有筆鋒的鋼筆都能直接寫在上面。圖層前後也能隨時上下調整，怎麼擺都順眼。',
    s2Chip1: '半透明虛線框',
    s2Chip2: '實心方框便條紙',
    s2Chip3: '鉛筆・一般筆・鋼筆',
    s2Chip4: '圖層上下自由移動',
    s2VisualDashedLabel: '虛線半透明框：標範圍不遮字',
    s2VisualStickyTitle: '重點小提醒：',
    s2VisualStickyHand: '這題觀念很棒！下一步試著約分看看 ✍️',
    s2VisualLayerBadgeBefore: '圖層：便條紙在上方',
    s2VisualLayerBadgeAfter: '圖層下移 ↓ 文字清晰浮現',
    s2BrushPencil: '鉛筆',
    s2BrushNormal: '一般筆',
    s2BrushFountain: '鋼筆',

    s3Tag: '03 · 剪貼與自由旋轉',
    s3Title: '剪下來、貼上去，歪一點也很好看。',
    s3Body:
      '用剪刀沿著圖案繞一圈，自動加上白邊與柔和陰影變成小貼紙。不管是裁切貼紙、文字標貼還是表情符號，都能拉著左下角的旋轉控制點輕輕轉個角度，像在桌上貼貼紙一樣自然生動。',
    s3Chip1: '剪刀不規則裁切',
    s3Chip2: '立體貼紙白邊與陰影',
    s3Chip3: '表情・標貼・裁切自由旋轉',
    s3Chip4: '一鍵複製透明 PNG',
    s3VisualCutHint: '剪刀繞一圈 → 秒變白邊貼紙',
    s3VisualLabel: '做得很用心！',
    s3VisualAngle: '自由旋轉 -8°',

    s4Tag: '04 · 視線聚焦與隱私',
    s4Title: '打亮你想分享的，藏好不該露出的。',
    s4Body:
      '開啟「聚光燈」把周圍輕輕壓暗，讓對方的視線自然停在重點上；遇到姓名、電話或帳號，隨手刷一層馬賽克或模糊遮罩。所有處理都在你自己的裝置裡完成，圖片永遠不會上傳到外部伺服器。',
    s4Chip1: '圓角柔和聚光燈',
    s4Chip2: '馬賽克 / 高斯模糊',
    s4Chip3: '本機處理不外流',
    s4VisualDocTitle: '班級報名名單確認單',
    s4VisualHighlight: '請確認這欄的餐點選擇是否正確',
    s4VisualPrivateLabel: '聯絡電話：0912-345-678',
    s4VisualPrivateDone: '個資已於本機遮蔽保護',

    s5Tag: '05 · 隨身數位計算紙',
    s5Title: '沒有截圖的時候，它就是你的計算紙。',
    s5Body:
      '隨時鋪開一張方格紙、點點紙或護眼米黃白紙。算一道數學題、畫張流程草圖、用螢光筆拉出筆直的重點線，也能直接把題目截圖貼進計算紙裡邊看邊解。',
    s5Chip1: '方格紙・點點紙・純白紙',
    s5Chip2: '護眼米黃底色與自訂格距',
    s5Chip3: '斜平頭螢光筆（Shift 畫直線）',
    s5PaperGrid: '方格紙',
    s5PaperDot: '點點紙',
    s5PaperBlank: '純白紙',
    s5ToneWhite: '白底',
    s5ToneCream: '護眼米黃',
    s5VisualFormulaNote: '面積 = 底 × 高 ÷ 2',

    ecoEyebrow: '透明安心的運作方式',
    ecoTitle: '獨立在本機運作，也能選配雲端聯動。',
    ecoSubtitle:
      '預設完全免費、免帳號即可獨立使用；若你想要跨電腦回頭修改以前的標註，也能自由選擇擴充功能。',

    cardLocalBadge: '預設模式 · 永久免費',
    cardLocalTitle: '網頁版 ＆ 離線 App (PWA)',
    cardLocalBody:
      '完全獨立在你的電腦、平板或手機本機端執行。不需註冊帳號、沒有後端伺服器，斷網也能打開使用。',
    cardLocalPoint1: '照片與標註 100% 留在你自己的裝置上',
    cardLocalPoint2: '可安裝至桌面或手機主畫面，全螢幕離線使用',
    cardLocalPoint3: '支援匯出 PNG / JPG / PDF 與 .goodshot 專案檔',
    cardLocalCta: '立即打開編輯器',
    cardLocalMobileHint: '手機與平板可從瀏覽器選單「加到主畫面」離線使用',

    cardCloudBadge: '進階選配 · 擴充應用',
    cardCloudTitle: 'Chrome 擴充功能 ＋ Google 雲端聯動',
    cardCloudBody:
      '有安裝擴充功能並經你本人授權同意時，才能與你自己的 Google 雲端硬碟聯動；不同意也完全不影響單機使用。',
    cardCloudPoint1: '一鍵擷取當前網頁畫面，直接送進 GoodShot 標註',
    cardCloudPoint2: '自動存入雲端硬碟 GoodShot 資料夾（縮圖＋專案檔）',
    cardCloudPoint3: '隨時重新開啟以前編輯過的畫面，繼續微調每一筆標註',
    cardCloudStatus: '前往 Chrome 商店安裝',

    driveGuideBadge: '擴充功能限定 · Google 雲端硬碟',
    driveGuideTitle: '裝好擴充功能後，也能從雲端硬碟直接開啟編輯',
    driveGuideBody:
      '雲端硬碟裡任何圖片檔或 .goodshot 專案，不用下載回電腦再上傳，照著這三步就能直接用 GoodShot 開起來編輯：',
    driveGuideStep1: '點檔案右側「⋮」選單',
    driveGuideStep2: '滑到「選擇開啟工具」',
    driveGuideStep3: '點擊「GoodShot」即可編輯',
    driveGuideNote:
      '需先安裝 Chrome 擴充功能並完成授權後才能使用（Google Workspace Marketplace 串接審核中，通過後即可直接整合）；不裝擴充功能也能 100% 單機免費使用。',
    driveGuideImgAlt: '在 Google 雲端硬碟透過右上角選單選擇開啟工具並點選 GoodShot 的三步驟示意',

    libraryGuideBadge: '擴充功能限定 · 雲端作品庫',
    libraryGuideTitle: '回頭找舊圖不用翻資料夾，作品庫一目了然。',
    libraryGuideBody:
      '裝好 Chrome 擴充功能後，開啟 GoodShot 會多出專屬的「我的雲端作品庫」，自動整理你在 Google 雲端硬碟裡存下來的標註作品。',
    libraryGuidePoint1: '支援關鍵字搜尋、依修改時間排序，以及格狀／列表檢視切換',
    libraryGuidePoint2: '每張作品都能一鍵重新編輯、複製、下載、到雲端開啟或刪除',
    libraryGuidePoint3: '可直接從右上角新增空白畫布，或一鍵打開雲端資料夾管理',
    libraryGuideNote:
      '需先安裝 Chrome 擴充功能並完成授權後才能使用；不裝擴充功能也能 100% 單機免費使用。',
    libraryGuideImgAlt: 'GoodShot 擴充功能專屬的我的雲端作品庫畫面，包含搜尋、排序、格狀與列表切換及每張作品的快捷操作',

    cardEmbedBadge: '開放串接 · 開發者 ＆ GAS',
    cardEmbedTitle: '也能嵌進你的網站或 Google Apps Script',
    cardEmbedBody:
      '透過免伺服器的 ?mode=embed postMessage 接口，從你自己的網頁或 GAS 試算表直接開啟 GoodShot 編輯，完成後帶回成品圖與可重複編輯的 .goodshot 專案檔。',
    cardEmbedCta: '查看串接說明',
    cardEmbedDocFile: 'EMBED_API.zh-TW.md',

    footerTagline: '記下你的想法，傳達你的心意。',
    footerAuthorRole: 'Google Certified Trainer',
    footerOpenEditor: '開啟編輯器',
    footerGithub: 'GitHub 專案',
    footerFeedback: '寫信回饋',
    footerLicense: '採 CC BY-NC-SA 4.0 授權條款 · 使用者匯出圖片之著作權歸原創作者所有'
  },

  en: {
    pageTitle: 'GoodShot Tour — Jot down your thoughts, share what you mean',
    pageDesc: 'Free, login-free, 100% client-side screenshot annotator and digital scratchpad.',
    navFeatures: 'Highlights',
    navPrivacy: 'Local & Cloud',
    navOpenEditor: 'Open Editor',
    reduceMotionOn: 'Static view active',
    reduceMotionOff: 'Reduce motion',

    heroEyebrow: 'GoodShot Annotator & Scratchpad',
    heroTitle: 'Jot down your thoughts,\nshare what you mean.',
    heroSubtitle:
      'Sometimes a gentle arrow or a quick sticky note says more than a long paragraph. No sign-up needed—open it in a second, mark what matters, and get your point across warmly and clearly.',
    heroCtaPrimary: 'Open Editor Now',
    heroCtaScroll: 'Scroll to explore',
    heroPillFree: '100% Free Forever',
    heroPillLocal: 'Runs Locally on Your Device',
    heroPillInstant: 'No Login · Opens in 1s',

    heroCardTitle: 'Field Trip Checklist',
    heroCardNote: 'Bring water & a raincoat!',
    heroCardTag: 'New meeting spot here',

    startEyebrow: 'Quick Start · Pick Any Way In',
    startTitle: 'Start editing right away—no hunting for files.',
    startBody:
      'Whether you are marking up a screenshot, snapping a quick photo, capturing your screen, or grabbing a blank sheet of scratch paper, every starting point is one click away.',
    startPoint1: 'Open local images or editable .goodshot project files anytime',
    startPoint2: 'Use Webcam, Screen Capture, drag-and-drop, or Ctrl+V paste',
    startPoint3: 'Instant Grid, Dot, or Blank paper with custom size and spacing',
    startImgAlt: 'GoodShot start screen with image upload, webcam, screen capture, and blank paper options',

    s1Tag: '01 · Clear Direction',
    s1Title: 'Point right to what you mean.',
    s1Body:
      'Draw a crisp tapered arrow, tap to drop ① ② ③ step numbers, and add a text label that grows automatically as you type. No long explanations—anyone can follow your thought at a glance.',
    s1Chip1: 'Tapered & curved arrows',
    s1Chip2: 'One-tap ① ② ③ steps',
    s1Chip3: 'Auto-expanding multiline labels',
    s1VisualHeader: '3 Steps to Submit',
    s1VisualStep1: 'Click Export at top-right',
    s1VisualStep2: 'Check filename & class',
    s1VisualCapsule: 'Choose PNG for best clarity!',

    s2Tag: '02 · Sticky Notes & Layers',
    s2Title: 'Drop a sticky note and write with your favorite pen.',
    s2Body:
      'Use a semi-transparent dashed box to highlight areas without covering text. Running out of space? Draw a solid rounded box as a warm sticky note, write right on top with a pencil, pen, or fountain pen, and move layers up or down anytime.',
    s2Chip1: 'Semi-transparent dashed box',
    s2Chip2: 'Solid sticky-note cards',
    s2Chip3: 'Pencil · Pen · Fountain pen',
    s2Chip4: 'Move layers up & down',
    s2VisualDashedLabel: 'Dashed soft fill: highlights without hiding',
    s2VisualStickyTitle: 'Quick note:',
    s2VisualStickyHand: 'Great reasoning! Try simplifying the fraction next ✍️',
    s2VisualLayerBadgeBefore: 'Layer: Sticky note on top',
    s2VisualLayerBadgeAfter: 'Sent backward ↓ Handwriting pops out',
    s2BrushPencil: 'Pencil',
    s2BrushNormal: 'Pen',
    s2BrushFountain: 'Fountain',

    s3Tag: '03 · Cutouts & Free Rotation',
    s3Title: 'Snip it, stick it, and tilt it naturally.',
    s3Body:
      'Trace around anything with the scissors tool to turn it into a sticker with a crisp white border and soft shadow. Stickers, text labels, and emojis can all rotate freely—just like placing real stickers on paper.',
    s3Chip1: 'Freehand scissors cutout',
    s3Chip2: 'Sticker white border & shadow',
    s3Chip3: 'Rotate emojis, labels & cutouts',
    s3Chip4: 'Copy as transparent PNG',
    s3VisualCutHint: 'Trace around → Instant white-border sticker',
    s3VisualLabel: 'Nicely done!',
    s3VisualAngle: 'Rotated -8°',

    s4Tag: '04 · Spotlight & Privacy',
    s4Title: 'Shine a light on what matters. Hide what’s private.',
    s4Body:
      'Turn on Spotlight to gently dim distractions so eyes go straight to the key point. Brush mosaic or blur over names, phone numbers, or accounts. Everything stays 100% on your own device—never uploaded to any server.',
    s4Chip1: 'Soft rounded Spotlight',
    s4Chip2: 'Pixel Mosaic & Blur',
    s4Chip3: '100% Local Privacy',
    s4VisualDocTitle: 'Class Registration Roster',
    s4VisualHighlight: 'Please double-check your meal selection here',
    s4VisualPrivateLabel: 'Phone: 0912-345-678',
    s4VisualPrivateDone: 'Redacted locally on device',

    s5Tag: '05 · Instant Scratchpad',
    s5Title: 'No screenshot? Open a fresh sheet of grid or dot paper.',
    s5Body:
      'Unfold grid paper, dot paper, or eye-friendly cream paper anytime an idea strikes. Sketch a diagram, work out a math problem, draw straight highlighter lines, or paste a question snippet right onto the page.',
    s5Chip1: 'Grid · Dot · Blank paper',
    s5Chip2: 'Cream tint & custom spacing',
    s5Chip3: 'Chisel highlighter (Shift for straight lines)',
    s5PaperGrid: 'Grid',
    s5PaperDot: 'Dot',
    s5PaperBlank: 'Blank',
    s5ToneWhite: 'White',
    s5ToneCream: 'Cream',
    s5VisualFormulaNote: 'Area = base × height ÷ 2',

    ecoEyebrow: 'Simple & Honest Architecture',
    ecoTitle: 'Independent on your device, with optional Google Drive sync.',
    ecoSubtitle:
      'Use GoodShot completely free and standalone in your browser forever—or connect the upcoming extension when you want cloud project history.',

    cardLocalBadge: 'Default · Free Forever',
    cardLocalTitle: 'Web App & Offline PWA',
    cardLocalBody:
      'Runs independently on your computer, tablet, or phone. No account required, zero backend servers, and works even without internet.',
    cardLocalPoint1: 'Photos and annotations stay 100% on your own device',
    cardLocalPoint2: 'Install to desktop or home screen for full-screen offline use',
    cardLocalPoint3: 'Export PNG / JPG / PDF or save editable .goodshot files',
    cardLocalCta: 'Open Editor Now',
    cardLocalMobileHint: 'On phone or tablet, choose “Add to Home Screen” for offline use',

    cardCloudBadge: 'Optional · Browser Extension',
    cardCloudTitle: 'Chrome Extension + Google Drive Sync',
    cardCloudBody:
      'When you install the extension and give your consent, GoodShot links directly with your own Google Drive to keep editable projects handy.',
    cardCloudPoint1: 'One-click visible tab capture straight into GoodShot',
    cardCloudPoint2: 'Auto-saves thumbnails & .goodshot projects to your Drive folder',
    cardCloudPoint3: 'Reopen past edits anytime and tweak every single arrow or note',
    cardCloudStatus: 'Install from Chrome Web Store',

    driveGuideBadge: 'Extension Only · Google Drive',
    driveGuideTitle: 'Open & re-edit right from Google Drive after installing',
    driveGuideBody:
      'Open any image file or .goodshot project in Google Drive—no need to download and re-upload. Follow these three steps to edit right away:',
    driveGuideStep1: 'Click the “⋮” menu on the file',
    driveGuideStep2: 'Hover over “Open with”',
    driveGuideStep3: 'Choose “GoodShot” to keep editing',
    driveGuideNote:
      'Requires the optional Chrome extension and your authorization (Google Workspace Marketplace integration is currently under review). Without it, the standalone web app stays 100% free and offline-ready.',
    driveGuideImgAlt: 'Three steps in Google Drive to open a file with GoodShot via the Open with menu',

    libraryGuideBadge: 'Extension Only · Cloud Library',
    libraryGuideTitle: 'Find past edits at a glance—no digging through folders.',
    libraryGuideBody:
      'With the Chrome extension installed, GoodShot unlocks your personal Cloud Library, keeping every annotated project saved in Google Drive neatly organized.',
    libraryGuidePoint1: 'Search by name, sort by last modified, and toggle grid or list view',
    libraryGuidePoint2: 'One-click edit, copy, download, open in Drive, or delete on every card',
    libraryGuidePoint3: 'Start a new blank canvas or open the Drive folder right from the header',
    libraryGuideNote:
      'Requires the optional Chrome extension and your authorization. Without it, the standalone web app stays 100% free and offline-ready.',
    libraryGuideImgAlt: 'GoodShot extension Cloud Library showing search, sorting, grid/list toggle, and quick action buttons on saved projects',

    cardEmbedBadge: 'Open Integration · Developers & GAS',
    cardEmbedTitle: 'Embed GoodShot into your own site or Google Apps Script',
    cardEmbedBody:
      'Call GoodShot via ?mode=embed and window.postMessage with zero backend servers. Annotate locally and receive the PNG, thumbnail, and editable .goodshot JSON back.',
    cardEmbedCta: 'Read Embed API Docs',
    cardEmbedDocFile: 'EMBED_API.md',

    footerTagline: 'Jot down your thoughts, share what you mean.',
    footerAuthorRole: 'Google Certified Trainer',
    footerOpenEditor: 'Open Editor',
    footerGithub: 'GitHub',
    footerFeedback: 'Send Feedback',
    footerLicense: 'Licensed under CC BY-NC-SA 4.0 · Exported images belong to their original creators'
  },

  ja: {
    pageTitle: 'GoodShot ガイド — 想いを書き留め、わかりやすく届ける',
    pageDesc: '無料・ログイン不要・100%端末内で動作するスクショ注釈＆デジタル計算用紙ツール。',
    navFeatures: '主な機能',
    navPrivacy: 'ローカルとクラウド',
    navOpenEditor: 'エディタを開く',
    reduceMotionOn: '静止プレビュー中',
    reduceMotionOff: '動きを減らす',

    heroEyebrow: 'GoodShot スクショ注釈＆計算用紙',
    heroTitle: '考えを書き留めて、\n気持ちをまっすぐ届ける。',
    heroSubtitle:
      '長い文章を書くよりも、矢印をひとつ引いたり、付箋をそっと貼るだけで伝わることがあります。ログイン不要でパッと開いて、伝えたいポイントをやさしく明確に届けられます。',
    heroCtaPrimary: '今すぐエディタを開く',
    heroCtaScroll: 'スクロールして見る',
    heroPillFree: 'ずっと完全無料',
    heroPillLocal: '100% 端末内で独立動作',
    heroPillInstant: '登録不要・1秒で起動',

    heroCardTitle: '来週の校外学習チェック',
    heroCardNote: '水筒と雨具を忘れずに！',
    heroCardTag: '集合場所はこちらに変更',

    startEyebrow: 'クイックスタート · 好きな方法で開始',
    startTitle: '開いたらすぐ始められる、シンプルな入口。',
    startBody:
      '画像の注釈づけも、カメラ撮影も、画面キャプチャも、白紙・方眼の計算用紙も、すべてひとつの画面からワンクリックで始められます。',
    startPoint1: 'ローカル画像や再編集できる .goodshot ファイルを開けます',
    startPoint2: 'カメラ撮影・画面キャプチャのほか、Ctrl+V貼り付けやドラッグにも対応',
    startPoint3: '方眼紙・ドット紙・白紙をカスタムサイズですぐに作成',
    startImgAlt: 'GoodShot の開始画面（画像選択・カメラ・画面キャプチャ・計算用紙）',

    s1Tag: '01 · 直感的なガイド',
    s1Title: '伝えたい場所を、そのまま指し示す。',
    s1Body:
      '見やすい先細り矢印を引き、タップで ① ② ③ の手順番号をポンと配置。文字数に合わせて自動で広がるラベルを添えれば、ひと目で伝わる案内図の完成です。',
    s1Chip1: '先細り・カーブ矢印',
    s1Chip2: 'ワンタップ連番 ① ② ③',
    s1Chip3: '自動拡大テキスト枠',
    s1VisualHeader: '課題提出の3ステップ',
    s1VisualStep1: '右上の書き出しをクリック',
    s1VisualStep2: 'ファイル名とクラスを確認',
    s1VisualCapsule: 'くっきり見えるPNGがおすすめ！',

    s2Tag: '02 · 付箋とレイヤー',
    s2Title: '付箋を貼って、好きなペンでさらりと手書き。',
    s2Body:
      '「半透明の点線枠」なら文字を隠さずふんわり強調。余白がないときは塗りつぶし枠を引けば「付箋」になり、鉛筆・ペン・万年筆で上から自由に書き込めます。レイヤーの前後順もいつでも調整できます。',
    s2Chip1: '半透明の点線枠',
    s2Chip2: '付箋になる塗りつぶし枠',
    s2Chip3: '鉛筆・ペン・万年筆',
    s2Chip4: 'レイヤーの上下移動',
    s2VisualDashedLabel: '点線＋半透明：文字を隠さず囲む',
    s2VisualStickyTitle: 'ポイントメモ：',
    s2VisualStickyHand: '考え方がとても良いです！次は約分してみよう ✍️',
    s2VisualLayerBadgeBefore: 'レイヤー：付箋が前面',
    s2VisualLayerBadgeAfter: '背面へ移動 ↓ 手書き文字がくっきり',
    s2BrushPencil: '鉛筆',
    s2BrushNormal: 'ペン',
    s2BrushFountain: '万年筆',

    s3Tag: '03 · 切り抜き＆自由回転',
    s3Title: 'ハサミで切って、ちょっと傾けて貼る楽しさ。',
    s3Body:
      'ハサミでぐるっと囲むだけで、白フチと影付きのステッカーに変身。切り抜きステッカーも文字ラベルも絵文字も、左下の回転ハンドルで好きな角度にくるっと回せます。',
    s3Chip1: 'ハサミで自由切り抜き',
    s3Chip2: '白フチ＆立体シャドウ',
    s3Chip3: '絵文字・ラベル・画像の回転',
    s3Chip4: '透過PNGでコピー',
    s3VisualCutHint: 'ぐるっと囲む → 白フチステッカーに',
    s3VisualLabel: 'とても丁寧！',
    s3VisualAngle: '自由回転 -8°',

    s4Tag: '04 · スポットライトとプライバシー',
    s4Title: '見せたい場所を照らし、大切な個人情報は守る。',
    s4Body:
      '「スポットライト」で周囲をほんのり暗くして視線を集中。名前や電話番号はモザイクやぼかしでサッと隠せます。すべての処理はお使いの端末内だけで完結し、外部サーバーへ送信されることはありません。',
    s4Chip1: '角丸スポットライト',
    s4Chip2: 'モザイク / ぼかし',
    s4Chip3: '100% 端末内処理で安心',
    s4VisualDocTitle: 'クラス申込確認シート',
    s4VisualHighlight: 'こちらの希望メニューをご確認ください',
    s4VisualPrivateLabel: '連絡先：0912-345-678',
    s4VisualPrivateDone: '端末内で安全にマスク済み',

    s5Tag: '05 · デジタル計算用紙',
    s5Title: 'スクショがなくても、すぐに開ける方眼・ドットノート。',
    s5Body:
      'ひらめいた瞬間に、方眼紙・ドット紙・目に優しいクリーム紙を広げてメモ。図を描いたり、計算をしたり、蛍光ペンでまっすぐ線を引いてそのまま共有できます。',
    s5Chip1: '方眼紙・ドット紙・白紙',
    s5Chip2: 'クリーム背景＆間隔カスタム',
    s5Chip3: '蛍光ペン（Shiftで直線）',
    s5PaperGrid: '方眼紙',
    s5PaperDot: 'ドット紙',
    s5PaperBlank: '白紙',
    s5ToneWhite: '白',
    s5ToneCream: 'クリーム',
    s5VisualFormulaNote: '面積 = 底辺 × 高さ ÷ 2',

    ecoEyebrow: 'シンプルで安心な仕組み',
    ecoTitle: '端末内で独立動作。必要に応じてGoogleドライブ連携も。',
    ecoSubtitle:
      '普段はブラウザだけで完全無料・登録不要。過去の編集を別PCでもやり直したい場合は拡張機能を選べます。',

    cardLocalBadge: '基本モード · ずっと無料',
    cardLocalTitle: 'Web版 ＆ オフラインPWAアプリ',
    cardLocalBody:
      'PC・タブレット・スマホの端末内だけで独立して動作します。アカウント登録もサーバー通信も不要で、オフラインでも使えます。',
    cardLocalPoint1: '画像やメモは100%ご自身の端末内にのみ保存',
    cardLocalPoint2: 'ホーム画面やデスクトップに追加してアプリとして利用可能',
    cardLocalPoint3: 'PNG / JPG / PDF 書き出し・.goodshot 保存に対応',
    cardLocalCta: 'エディタを開く',
    cardLocalMobileHint: 'スマホやタブレットは「ホーム画面に追加」でオフライン利用できます',

    cardCloudBadge: 'オプション · 拡張機能',
    cardCloudTitle: 'Chrome 拡張機能 ＋ Google ドライブ連携',
    cardCloudBody:
      '拡張機能をインストールし、ご本人が同意した場合のみ、ご自身のGoogleドライブと連携してプロジェクトを自動保存できます。',
    cardCloudPoint1: '表示中のタブをワンクリックで撮影してGoodShotへ',
    cardCloudPoint2: 'マイドライブの GoodShot フォルダへサムネイルとプロジェクトを保存',
    cardCloudPoint3: 'いつでも過去の編集を開き直して矢印や文字を再調整',
    cardCloudStatus: 'Chrome ウェブストアで追加',

    driveGuideBadge: '拡張機能限定 · Google ドライブ',
    driveGuideTitle: '拡張機能を入れると、Google ドライブから直接開けます',
    driveGuideBody:
      'Google ドライブ内のあらゆる画像ファイルや .goodshot プロジェクトを、ダウンロードし直すことなく次の3ステップですぐに編集できます。',
    driveGuideStep1: 'ファイル右側の「⋮」をクリック',
    driveGuideStep2: '「アプリで開く」を選択',
    driveGuideStep3: '「GoodShot」をクリックして編集',
    driveGuideNote:
      'Chrome 拡張機能のインストールと同意が必要です（Google Workspace Marketplace 連携は現在審査中）。拡張機能なしでも Web 版は 100% 無料・ローカルで利用できます。',
    driveGuideImgAlt: 'Google ドライブのメニューから GoodShot でファイルを開く3ステップ',

    libraryGuideBadge: '拡張機能限定 · クラウド作品庫',
    libraryGuideTitle: '過去の作品もフォルダを探さず、ひと目で一覧表示。',
    libraryGuideBody:
      'Chrome 拡張機能を入れると専用の「マイクラウド作品庫」が使え、Google ドライブに保存した注釈作品をきれいに整理できます。',
    libraryGuidePoint1: 'キーワード検索・更新順ソート・グリッド／リスト表示の切り替えに対応',
    libraryGuidePoint2: '各カードから再編集・コピー・ダウンロード・ドライブで開く・削除がワンクリック',
    libraryGuidePoint3: '右上から新規白紙キャンバスの作成や、ドライブフォルダを開く操作もすぐ',
    libraryGuideNote:
      'Chrome 拡張機能のインストールと同意が必要です。拡張機能なしでも Web 版は 100% 無料・ローカルで利用できます。',
    libraryGuideImgAlt: '検索・並び替え・表示切替・クイック操作を備えた GoodShot 拡張機能のクラウド作品庫画面',

    cardEmbedBadge: 'オープン連携 · 開発者 ＆ GAS',
    cardEmbedTitle: 'あなたの Web サイトや Google Apps Script に組み込めます',
    cardEmbedBody:
      'サーバー不要の ?mode=embed / postMessage 連携で GoodShot を呼び出し、編集後の PNG と再編集可能な .goodshot を受け取れます。',
    cardEmbedCta: '連携ドキュメントを見る',
    cardEmbedDocFile: 'EMBED_API.ja.md',

    footerTagline: '考えを書き留めて、気持ちをまっすぐ届ける。',
    footerAuthorRole: 'Google Certified Trainer',
    footerOpenEditor: 'エディタを開く',
    footerGithub: 'GitHub',
    footerFeedback: 'フィードバック',
    footerLicense: 'CC BY-NC-SA 4.0 ライセンス · 書き出した画像の著作権は原著作者に帰属します'
  },

  ko: {
    pageTitle: 'GoodShot 둘러보기 — 생각을 적고, 마음을 전하세요',
    pageDesc: '무료, 로그인 불필요, 100% 기기 내에서 독립 작동하는 스크린샷 주석 및 디지털 연습장.',
    navFeatures: '주요 기능',
    navPrivacy: '로컬 & 클라우드',
    navOpenEditor: '편집기 열기',
    reduceMotionOn: '정적 미리보기 켜짐',
    reduceMotionOff: '모션 줄이기',

    heroEyebrow: 'GoodShot 스크린샷 주석 & 연습장',
    heroTitle: '생각을 가볍게 적고,\n마음을 또렷하게 전하세요.',
    heroSubtitle:
      '긴 설명보다 화면 위에 그은 화살표 하나, 다정한 메모지 한 장이 더 잘 전달될 때가 있습니다. 로그인 없이 바로 열어 전하고 싶은 핵심을 따뜻하고 분명하게 표현해 보세요.',
    heroCtaPrimary: '지금 편집기 열기',
    heroCtaScroll: '아래로 스크롤하여 보기',
    heroPillFree: '평생 완전 무료',
    heroPillLocal: '100% 내 기기에서 독립 실행',
    heroPillInstant: '로그인 없이 1초 실행',

    heroCardTitle: '다음 주 현장학습 안내',
    heroCardNote: '물통과 우산을 꼭 챙겨 오세요!',
    heroCardTag: '집합 장소가 여기로 바뀌었어요',

    startEyebrow: '빠른 시작 · 원하는 방식으로 바로',
    startTitle: '열자마자 바로 시작, 복잡한 준비는 필요 없어요.',
    startBody:
      '이미지 주석, 카메라 촬영, 화면 캡처, 그리고 빈 모눈·도트 연습장까지 한 화면에서 원클릭으로 바로 열 수 있습니다.',
    startPoint1: '내 기기의 이미지나 다시 편집할 수 있는 .goodshot 파일 열기',
    startPoint2: '카메라 촬영·화면 캡처는 물론 Ctrl+V 붙여넣기와 드래그 지원',
    startPoint3: '모눈종이·도트 노트·빈 종이를 원하는 크기와 간격으로 생성',
    startImgAlt: 'GoodShot 시작 화면: 파일 선택, 카메라, 화면 캡처, 연습장 선택',

    s1Tag: '01 · 직관적인 안내',
    s1Title: '말하고 싶은 곳을 바로 가리키세요.',
    s1Body:
      '깔끔한 화살표를 긋고 클릭 몇 번으로 ① ② ③ 순서 번호를 찍은 뒤, 글자 수에 맞춰 저절로 커지는 텍스트 라벨을 붙여 보세요. 한눈에 이해되는 친절한 안내도가 완성됩니다.',
    s1Chip1: '점점 굵어지는 곡선 화살표',
    s1Chip2: '원클릭 ① ② ③ 번호',
    s1Chip3: '자동 확대 여러 줄 텍스트 상자',
    s1VisualHeader: '과제 제출 3단계',
    s1VisualStep1: '오른쪽 위 내보내기 클릭',
    s1VisualStep2: '파일명과 반 번호 확인',
    s1VisualCapsule: '선명한 PNG 저장을 추천해요!',

    s2Tag: '02 · 메모지와 레이어',
    s2Title: '메모지를 붙이고 좋아하는 펜으로 쓱쓱 적어 보세요.',
    s2Body:
      '‘반투명 점선 상자’로 글자를 가리지 않고 영역을 표시하고, 여백이 부족할 땐 단색 상자를 그려 따뜻한 ‘메모지’로 쓸 수 있습니다. 연필, 일반 펜, 만년필로 그 위에 바로 적고 레이어 순서도 위아래로 자유롭게 바꿔 보세요.',
    s2Chip1: '반투명 점선 상자',
    s2Chip2: '메모지로 쓰는 단색 상자',
    s2Chip3: '연필 · 일반 펜 · 만년필',
    s2Chip4: '레이어 위아래 순서 이동',
    s2VisualDashedLabel: '반투명 점선 상자: 글자를 안 가리고 강조',
    s2VisualStickyTitle: '핵심 메모:',
    s2VisualStickyHand: '풀이 과정이 아주 좋아요! 다음엔 약분도 해볼까요? ✍️',
    s2VisualLayerBadgeBefore: '레이어: 메모지가 맨 위',
    s2VisualLayerBadgeAfter: '뒤로 보내기 ↓ 손글씨가 또렷하게',
    s2BrushPencil: '연필',
    s2BrushNormal: '일반 펜',
    s2BrushFountain: '만년필',

    s3Tag: '03 · 오려내기 & 자유 회전',
    s3Title: '가위로 오려 붙이고 살짝 기울이면 더 자연스러워요.',
    s3Body:
      '가위 도구로 그림 둘레를 한 바퀴 감싸면 흰 테두리와 그림자가 있는 스티커가 됩니다. 오려낸 스티커, 텍스트 라벨, 이모지 모두 왼쪽 아래 회전 핸들로 원하는 각도로 자연스럽게 돌릴 수 있어요.',
    s3Chip1: '가위 자유 오려내기',
    s3Chip2: '입체 흰 테두리 & 그림자',
    s3Chip3: '이모지 · 라벨 · 스티커 회전',
    s3Chip4: '투명 PNG 복사',
    s3VisualCutHint: '한 바퀴 감싸기 → 흰 테두리 스티커 완성',
    s3VisualLabel: '정말 정성스러워요!',
    s3VisualAngle: '자유 회전 -8°',

    s4Tag: '04 · 스포트라이트 & 개인정보 보호',
    s4Title: '보여줄 곳은 환하게 비추고, 민감한 정보는 안전하게 가리세요.',
    s4Body:
      '‘스포트라이트’로 주변을 부드럽게 어둡게 해 시선을 집중시키고, 이름이나 전화번호는 모자이크나 흐림 효과로 가려 보세요. 모든 작업은 내 기기 안에서만 처리되며 외부 서버로 절대 전송되지 않습니다.',
    s4Chip1: '부드러운 스포트라이트',
    s4Chip2: '픽셀 모자이크 / 흐리게',
    s4Chip3: '100% 기기 내 로컬 처리',
    s4VisualDocTitle: '학급 신청 명단 확인서',
    s4VisualHighlight: '이 칸의 식사 선택이 맞는지 확인해 주세요',
    s4VisualPrivateLabel: '연락처: 0912-345-678',
    s4VisualPrivateDone: '기기 내에서 안전하게 가려짐',

    s5Tag: '05 · 언제든 펼치는 연습장',
    s5Title: '스크린샷이 없어도 바로 펼치는 모눈 · 도트 연습장.',
    s5Body:
      '아이디어가 떠오를 때 언제든 모눈종이, 도트 노트, 눈이 편한 미색 종이를 펼쳐 보세요. 공식을 적거나 스케치를 하고 형광펜으로 반듯한 밑줄을 그어 바로 공유할 수 있습니다.',
    s5Chip1: '모눈종이 · 도트 노트 · 빈 종이',
    s5Chip2: '눈이 편한 미색 배경 & 간격 조절',
    s5Chip3: '형광펜 (Shift로 직선 긋기)',
    s5PaperGrid: '모눈종이',
    s5PaperDot: '도트 노트',
    s5PaperBlank: '빈 종이',
    s5ToneWhite: '흰색',
    s5ToneCream: '미색',
    s5VisualFormulaNote: '넓이 = 밑변 × 높이 ÷ 2',

    ecoEyebrow: '투명하고 안심되는 구조',
    ecoTitle: '내 기기에서 독립 실행, 원할 때만 Google 드라이브 연동.',
    ecoSubtitle:
      '기본 웹 버전은 평생 무료로 로그인 없이 독립 실행되며, 이전 작업을 다시 열어 수정하고 싶을 때만 확장 프로그램을 선택할 수 있습니다.',

    cardLocalBadge: '기본 모드 · 평생 무료',
    cardLocalTitle: '웹 버전 & 오프라인 앱 (PWA)',
    cardLocalBody:
      '컴퓨터, 태블릿, 스마트폰 기기 안에서 독립적으로 작동합니다. 회원가입도 서버 업로드도 없으며 오프라인에서도 언제든 열립니다.',
    cardLocalPoint1: '사진과 필기 데이터는 100% 내 기기에만 머뭅니다',
    cardLocalPoint2: '바탕화면이나 홈 화면에 설치해 전체 화면으로 사용',
    cardLocalPoint3: 'PNG / JPG / PDF 내보내기 및 .goodshot 프로젝트 저장',
    cardLocalCta: '지금 편집기 열기',
    cardLocalMobileHint: '모바일·태블릿에서는 브라우저 메뉴의 ‘홈 화면에 추가’를 눌러 설치할 수 있어요',

    cardCloudBadge: '선택 기능 · 확장 프로그램',
    cardCloudTitle: 'Chrome 확장 프로그램 + Google 드라이브 연동',
    cardCloudBody:
      '확장 프로그램을 설치하고 직접 동의한 경우에만 본인의 Google 드라이브와 연동되어 편집 프로젝트를 자동 보관합니다.',
    cardCloudPoint1: '현재 웹 화면을 원클릭 캡처해 바로 GoodShot에서 편집',
    cardCloudPoint2: '내 드라이브 GoodShot 폴더에 썸네일과 프로젝트 자동 저장',
    cardCloudPoint3: '언제든 예전 작업을 다시 열어 화살표와 메모를 재수정',
    cardCloudStatus: 'Chrome 웹 스토어에서 설치',

    driveGuideBadge: '확장 프로그램 전용 · Google 드라이브',
    driveGuideTitle: '확장 프로그램 설치 후 Google 드라이브에서 바로 열기',
    driveGuideBody:
      'Google 드라이브에 있는 모든 이미지 파일과 .goodshot 프로젝트를 다시 내려받을 필요 없이, 아래 세 단계로 바로 열어 편집할 수 있어요.',
    driveGuideStep1: '파일 오른쪽 ‘⋮’ 메뉴 클릭',
    driveGuideStep2: '‘연결 앱’에 마우스 올리기',
    driveGuideStep3: '‘GoodShot’ 선택 후 바로 편집',
    driveGuideNote:
      'Chrome 확장 프로그램 설치 및 권한 동의가 필요합니다(Google Workspace Marketplace 연동은 현재 심사 중). 설치하지 않아도 기본 웹 버전은 100% 무료로 독립 실행됩니다.',
    driveGuideImgAlt: 'Google 드라이브 메뉴에서 GoodShot으로 파일을 여는 3단계 안내',

    libraryGuideBadge: '확장 프로그램 전용 · 클라우드 보관함',
    libraryGuideTitle: '예전 작업을 폴더에서 찾지 말고, 한눈에 모아 보세요.',
    libraryGuideBody:
      'Chrome 확장 프로그램을 설치하면 전용 ‘내 클라우드 보관함’이 열려, Google 드라이브에 저장한 주석 작업물을 깔끔하게 정리해 줍니다.',
    libraryGuidePoint1: '키워드 검색, 최근 수정순 정렬, 격자/목록 보기 전환 지원',
    libraryGuidePoint2: '카드마다 다시 편집, 복사, 다운로드, 드라이브 열기, 삭제 원클릭',
    libraryGuidePoint3: '상단에서 새 빈 캔버스를 만들거나 드라이브 폴더를 바로 열 수 있어요',
    libraryGuideNote:
      'Chrome 확장 프로그램 설치 및 권한 동의가 필요합니다. 설치하지 않아도 기본 웹 버전은 100% 무료로 독립 실행됩니다.',
    libraryGuideImgAlt: '검색, 정렬, 격자/목록 전환 및 빠른 작업 버튼을 갖춘 GoodShot 확장 프로그램 클라우드 보관함 화면',

    cardEmbedBadge: '오픈 연동 · 개발자 ＆ GAS',
    cardEmbedTitle: '내 웹사이트나 Google Apps Script에 바로 연동하세요',
    cardEmbedBody:
      '별도 서버 없이 ?mode=embed / postMessage로 GoodShot을 열어 편집하고, 완성된 PNG와 재편집 가능한 .goodshot 파일을 돌려받을 수 있습니다.',
    cardEmbedCta: '연동 문서 보기',
    cardEmbedDocFile: 'EMBED_API.ko.md',

    footerTagline: '생각을 가볍게 적고, 마음을 또렷하게 전하세요.',
    footerAuthorRole: 'Google Certified Trainer',
    footerOpenEditor: '편집기 열기',
    footerGithub: 'GitHub',
    footerFeedback: '의견 보내기',
    footerLicense: 'CC BY-NC-SA 4.0 라이선스 · 내보낸 이미지의 저작권은 원작자에게 있습니다'
  }
};
