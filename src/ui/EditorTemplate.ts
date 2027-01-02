import { renderIcon } from './icons';

/**
 * 產生編輯器主體 HTML 結構（桌面版 FigJam 四角懸浮島 + 雙層底部工具塢、共用子選項列、畫布容器、Modal 與浮層掛載點）。
 */
export function renderEditorTemplate(): string {
  return `
  <!-- 桌面版左上懸浮島：新增（＋）、復原（↶）、重做（↷） — 與手機一致 -->
  <div class="desk-island desk-top-left">
    <div class="dropdown-wrap">
      <button type="button" id="btnAddSourceMenu" class="icon-btn" title="新增圖片 / 畫布" aria-haspopup="menu" aria-expanded="false">${renderIcon('add', 20)}</button>
      <div id="addSourceMenu" class="dropdown-menu desk-top-menu desk-top-menu-left hidden" role="menu">
        <button id="btnUpload" type="button" class="desk-menu-item" role="menuitem" title="上傳圖片或 .goodshot 專案檔">
          ${renderIcon('upload', 18)}
          <span data-i18n="menuUpload">上傳圖片</span>
        </button>
        <input type="file" id="fileInput" accept="image/*,.goodshot" class="hidden" />
        <button id="btnNewPaper" type="button" class="desk-menu-item" role="menuitem" title="新增空白畫紙 / 計算紙（純白／方格／點點）">
          ${renderIcon('note_add', 18)}
          <span data-i18n="menuPaper">空白計算紙</span>
        </button>
        <button id="btnWebcam" type="button" class="desk-menu-item" role="menuitem" data-i18n-title="webcamTitle" title="相機拍照 (Webcam)">
          ${renderIcon('photo_camera', 18)}
          <span data-i18n="menuCamera">相機拍照</span>
        </button>
        <button id="btnScreenCapture" type="button" class="desk-menu-item" role="menuitem" data-i18n-title="screenCaptureTitle" title="擷取螢幕畫面 / 視窗">
          ${renderIcon('monitor_screenshot', 18)}
          <span data-i18n="menuScreen">擷取螢幕</span>
        </button>
      </div>
    </div>
    <button id="btnUndo" class="icon-btn" title="復原 (Ctrl+Z)" disabled>${renderIcon('undo')}</button>
    <button id="btnRedo" class="icon-btn" title="重做 (Ctrl+Y)" disabled>${renderIcon('redo')}</button>
  </div>

  <!-- 桌面版右上懸浮島：裁切／清空｜一鍵複製／下載／更多（⋮） — 與手機一致 -->
  <div class="desk-island desk-top-right">
    <div class="group">
      <button id="btnBgCrop" class="icon-btn" title="調整底圖（裁切 / 旋轉）">${renderIcon('crop')}</button>
      <button id="btnClear" class="icon-btn" data-i18n-title="clearAll" title="清空所有標註" style="color:var(--danger);">${renderIcon('delete_sweep')}</button>
    </div>
    <div class="group" style="border-right:none; padding-right:0;">
      <button id="btnEmbedSave" class="primary hidden" data-i18n-title="embedSaveTitle" title="完成並儲存">
        ${renderIcon('check', 18)}
        <span data-i18n="embedSave">完成</span>
      </button>
      <button type="button" id="btnQuickCopyImg" class="icon-btn" data-i18n-title="copyImage" title="複製圖片">${renderIcon('content_copy', 19)}</button>
      <button id="btnShare" class="icon-btn share-icon-btn" data-i18n-title="shareTitle" title="下載與匯出">${renderIcon('download', 19)}</button>
      <div class="dropdown-wrap">
        <button type="button" id="btnDeskMore" class="icon-btn" title="更多" aria-haspopup="menu" aria-expanded="false">${renderIcon('more_vert', 19)}</button>
        <div id="deskMoreMenu" class="dropdown-menu desk-top-menu desk-top-menu-right hidden" role="menu">
          <button id="btnDelete" type="button" class="desk-menu-item hidden" role="menuitem" title="刪除選取物件 (Delete)" style="color:var(--danger);" disabled>
            ${renderIcon('delete', 18)}
            <span data-i18n="deleteObj">刪除選取物件</span>
          </button>
          <a href="./intro.html" target="_blank" rel="noopener noreferrer" class="desk-menu-item menu-link-item" role="menuitem">
            ${renderIcon('highlight', 18)}
            <span data-i18n="featureTour">功能動畫導覽</span>
          </a>
          <button type="button" id="btnDeskMoreHelp" class="desk-menu-item" role="menuitem">
            ${renderIcon('help', 18)}
            <span data-i18n="helpTitle">操作說明與快捷鍵</span>
          </button>
        </div>
      </div>
    </div>
  </div>

  <!-- 共用分享與匯出選單（桌機：右上角下拉／手機：底部滑出抽屜） -->
  <div id="shareSheetBackdrop" class="sheet-backdrop hidden"></div>
  <div id="shareMenu" class="dropdown-menu share-menu hidden" style="min-width:210px;">
    <div class="sheet-header mobile-only-flex">
      <span class="sheet-title" data-i18n="shareTitle">分享與匯出</span>
      <button type="button" id="btnShareClose" class="icon-btn sheet-close-btn" data-i18n-title="close" title="關閉">${renderIcon('close', 18)}</button>
    </div>
    <button type="button" id="btnNativeShare" class="native-share-btn hidden" style="justify-content:flex-start;">
      ${renderIcon('share', 18)}
      <span data-i18n="nativeShare">系統分享</span>
    </button>
    <button type="button" id="btnCopyImage" style="justify-content:flex-start;">
      ${renderIcon('content_copy', 18)}
      <span data-i18n="copyImage">複製圖片</span>
    </button>
    <button type="button" id="btnDownloadPng" style="justify-content:flex-start;">
      ${renderIcon('download', 18)}
      <span data-i18n="downloadPng">下載 PNG</span>
    </button>
    <button type="button" id="btnExportSelectionPng" class="hidden" style="justify-content:flex-start;">
      ${renderIcon('sticker', 18)}
      <span data-i18n="exportSelectionPng">匯出選取物件（透明 PNG）</span>
    </button>
    <button type="button" id="btnToggleOtherFormats" class="share-more-toggle" aria-expanded="false" aria-controls="shareOtherFormats">
      <span class="share-more-label">${renderIcon('more_horiz', 18)}<span data-i18n="otherFormats">其他格式</span></span>
      <span class="share-more-chevron" aria-hidden="true">▸</span>
    </button>
    <div id="shareOtherFormats" class="share-format-grid hidden">
      <button type="button" id="btnDownloadJpg" class="share-format-btn" style="justify-content:flex-start;">
        ${renderIcon('download', 18)}
        <span>JPG</span>
      </button>
      <button type="button" id="btnDownloadWebp" class="share-format-btn" style="justify-content:flex-start;">
        ${renderIcon('download', 18)}
        <span>WebP</span>
      </button>
      <button type="button" id="btnDownloadPdf" class="share-format-btn" style="justify-content:flex-start;">
        ${renderIcon('picture_as_pdf', 18)}
        <span>PDF</span>
      </button>
    </div>
    <div class="share-divider"></div>
    <button type="button" id="btnSaveProject" style="justify-content:flex-start;">
      ${renderIcon('save', 18)}
      <span data-i18n="saveProject">儲存專案檔 (.goodshot)</span>
    </button>
  </div>

  <!-- 手機版：更多功能抽屜（⋮） -->
  <div id="mobMoreBackdrop" class="sheet-backdrop hidden"></div>
  <div id="mobMoreSheet" class="mob-more-sheet hidden">
    <div class="sheet-header">
      <span class="sheet-title" data-i18n="moreOptions">更多選項</span>
      <button type="button" id="btnMobMoreClose" class="icon-btn sheet-close-btn" data-i18n-title="close" title="關閉">${renderIcon('close', 18)}</button>
    </div>
    <div class="mob-more-row">
      <span class="mob-more-label">${renderIcon('fit_screen', 18)}<span data-i18n="viewZoom">檢視比例</span></span>
      <div class="mob-more-actions">
        <button type="button" id="btnMobZoomFit" class="style-preview-btn" data-i18n="zoomFit">符合視窗</button>
        <button type="button" id="btnMobZoom100" class="style-preview-btn">100%</button>
      </div>
    </div>
    <button type="button" id="btnMobClearAll" class="mob-more-item danger">
      ${renderIcon('delete_sweep', 20)}
      <span data-i18n="clearAll">清空所有標註</span>
    </button>
    <div class="mob-more-row">
      <span class="mob-more-label">${renderIcon('translate', 18)}<span data-i18n="language">語言</span></span>
      <select id="mobLocaleSelect" class="ui-select">
        <option value="zh-Hant">繁體中文</option>
        <option value="en">English</option>
        <option value="ja">日本語</option>
        <option value="ko">한국어</option>
      </select>
    </div>
    <a href="./intro.html" target="_blank" rel="noopener noreferrer" class="mob-more-item intro-tour-link">
      ${renderIcon('highlight', 20)}
      <span data-i18n="featureTour">功能動畫導覽</span>
    </a>
    <button type="button" id="btnMobHelp" class="mob-more-item">
      ${renderIcon('help', 20)}
      <span data-i18n="helpTitle">操作說明與手勢技巧</span>
    </button>
  </div>

  <!-- 手機版：LINE 式底圖裁切專注頂列 -->
  <div id="mobCropTopBar" class="mob-crop-top-bar">
    <button type="button" id="btnMobCropCancel" class="mob-crop-pill">${renderIcon('close', 18)}<span data-i18n="cancel">取消</span></button>
    <div class="mob-crop-mid">
      <button type="button" id="btnMobCropReset" class="mob-crop-icon-btn" data-i18n-title="cropReset" title="還原原圖">${renderIcon('restart_alt', 20)}</button>
      <button type="button" id="btnMobCropFit" class="mob-crop-icon-btn" data-i18n-title="zoomFit" title="符合視窗">${renderIcon('fit_screen', 20)}</button>
    </div>
    <button type="button" id="btnMobCropApply" class="mob-crop-pill primary">${renderIcon('check', 18)}<span data-i18n="applyShort">套用</span></button>
  </div>

  <!-- 桌面版右下懸浮島：縮放膠囊與 ? 輔助選單 -->
  <div class="desk-bottom-right">
    <div class="desk-island zoom-island">
      <button id="btnZoomOut" class="icon-btn zoom-icon-btn" title="縮小顯示比例">${renderIcon('remove', 18)}</button>
      <button id="btnZoomLabel" class="style-preview-btn zoom-label-btn" title="點擊切換：符合視窗 / 100%">
        <span id="zoomLabelText">符合視窗</span>
      </button>
      <button id="btnZoomIn" class="icon-btn zoom-icon-btn" title="放大顯示比例">${renderIcon('add', 18)}</button>
    </div>
    <div class="dropdown-wrap hidden">
      <button type="button" id="btnHelpMenu" class="desk-island help-fab-btn" data-i18n-title="helpTitle" title="操作說明與語言">${renderIcon('help', 20)}</button>
      <div id="helpMenuPopover" class="dropdown-menu upward-menu hidden" style="min-width:200px;">
        <a href="./intro.html" target="_blank" rel="noopener noreferrer" class="menu-link-item">
          ${renderIcon('highlight', 18)}
          <span data-i18n="featureTour">功能動畫導覽</span>
        </a>
        <button type="button" id="btnHelp" style="justify-content:flex-start;">
          ${renderIcon('help', 18)}
          <span data-i18n="helpTitle">操作說明與快捷鍵</span>
        </button>
        <div style="height:1px; background:var(--border); margin:2px 0;"></div>
        <div class="help-locale-row">
          <span data-i18n="language">語言</span>
          <select id="localeSelect" class="ui-select" data-i18n-title="language" title="語言 / Language" style="padding:4px 8px; font-size:12px; height:30px;">
            <option value="zh-Hant">繁中</option>
            <option value="en">EN</option>
            <option value="ja">日本語</option>
            <option value="ko">한국어</option>
          </select>
        </div>
      </div>
    </div>
  </div>

  <!-- 雙層底部工具塢：上層動態次選單（手機版共用此容器） -->
  <div class="subbar">
    <!-- 選取物件時的複製與圖層順序（二階層） -->
    <div id="layerOptions" class="group hidden" style="gap:4px;">
      <button type="button" id="btnLayerDuplicate" class="style-preview-btn hidden" data-i18n-title="duplicate" title="複製 (Ctrl+D)">${renderIcon('content_copy', 15)}<span data-i18n="duplicate">複製</span></button>
      <div class="dropdown-wrap layer-order-wrap hidden">
        <button type="button" id="btnLayerPngMenu" class="style-preview-btn" data-i18n-title="exportSelectionPng" title="匯出選取物件（透明 PNG）">${renderIcon('sticker', 15)}<span data-i18n="pngMenuLabel">透明 PNG</span></button>
        <div id="layerPngMenu" class="dropdown-menu upward-menu layer-order-menu hidden">
          <button type="button" id="btnLayerCopyPng" class="layer-menu-item">${renderIcon('content_copy', 16)}<span data-i18n="copyObjPng">複製透明 PNG</span></button>
          <button type="button" id="btnLayerExportPng" class="layer-menu-item">${renderIcon('download', 16)}<span data-i18n="exportObjPng">存透明 PNG</span></button>
        </div>
      </div>
      <div class="dropdown-wrap layer-order-wrap">
        <button type="button" id="btnLayerOrder" class="style-preview-btn" data-i18n-title="layerOrderTitle" title="圖層順序">${renderIcon('layers', 15)}<span data-i18n="layerOrder">順序</span></button>
        <div id="layerOrderMenu" class="dropdown-menu upward-menu layer-order-menu hidden">
          <button type="button" id="btnLayerTop" class="layer-menu-item" title="置頂">${renderIcon('vertical_align_top', 16)}<span data-i18n="layerTopShort">最上層</span></button>
          <button type="button" id="btnLayerUp" class="layer-menu-item" title="上移一層 (Ctrl+])">${renderIcon('arrow_upward', 16)}<span data-i18n="layerUpMenu">上一層</span></button>
          <button type="button" id="btnLayerDown" class="layer-menu-item" title="下移一層 (Ctrl+[)">${renderIcon('arrow_downward', 16)}<span data-i18n="layerDownMenu">下一層</span></button>
          <button type="button" id="btnLayerBottom" class="layer-menu-item" title="置底">${renderIcon('vertical_align_bottom', 16)}<span data-i18n="layerBottomShort">最下層</span></button>
        </div>
      </div>
    </div>

    <div id="arrowOptions" class="group hidden" style="border-right:none; gap:8px;">
      <button type="button" class="style-preview-btn active" data-arrow-style="tapered">
        <svg id="arrowPreviewTapered" width="44" height="18" viewBox="0 0 44 18"></svg>
        <span data-i18n="arrowTapered">漸粗</span>
      </button>
      <button type="button" class="style-preview-btn" data-arrow-style="rounded">
        <svg id="arrowPreviewRounded" width="44" height="18" viewBox="0 0 44 18"></svg>
        <span data-i18n="arrowRounded">圓潤</span>
      </button>
      <div class="slider-wrap">
        <span data-i18n="outlineWidth">描邊</span>
        <input type="range" id="arrowWidth" min="0" max="48" value="8" />
        <span id="arrowWidthVal">8</span>
      </div>
      <button type="button" id="btnArrowShadow" class="style-preview-btn active" data-i18n="shadow" title="切換陰影">陰影</button>
    </div>

    <!-- 幾何圖形設定（兩層摺疊：圖形種類 / 樣式 ＋ 常用填色與聚光燈） -->
    <div id="shapeOptions" class="group hidden" style="border-right:none; gap:8px;">
      <div class="dropdown-wrap shape-popover-wrap">
        <button type="button" id="btnShapeKindMenu" class="style-preview-btn shape-menu-trigger" aria-haspopup="menu" aria-expanded="false" data-i18n-title="shapeRect" title="幾何圖形">
          <span id="shapeKindTriggerIcon" class="shape-trigger-icon">${renderIcon('rounded_corner', 16)}</span>
          <span id="shapeKindTriggerLabel" data-i18n="shapeRect">矩形</span>
          <span class="shape-caret" aria-hidden="true">▾</span>
        </button>
        <div id="shapeKindMenu" class="dropdown-menu upward-menu shape-kind-menu hidden" role="menu">
          <button type="button" class="style-preview-btn active shape-kind-item" data-shape-kind="roundRect" role="menuitem" data-i18n-title="shapeRect" title="矩形（可調整圓角）">
            ${renderIcon('rounded_corner', 16)}<span data-i18n="shapeRect">矩形</span>
          </button>
          <button type="button" class="style-preview-btn shape-kind-item" data-shape-kind="ellipse" role="menuitem" data-i18n-title="shapeEllipse" title="圓形 / 橢圓">
            ${renderIcon('circle', 16)}<span data-i18n="shapeEllipse">圓/橢圓</span>
          </button>
          <button type="button" class="style-preview-btn shape-kind-item" data-shape-kind="line" role="menuitem" data-i18n-title="shapeLine" title="直線">
            ${renderIcon('horizontal_rule', 16)}<span data-i18n="shapeLine">直線</span>
          </button>
        </div>
      </div>

      <div class="dropdown-wrap shape-popover-wrap">
        <button type="button" id="btnShapeStyleMenu" class="style-preview-btn shape-menu-trigger" aria-haspopup="true" aria-expanded="false" data-i18n-title="shapeStyle" title="樣式">
          ${renderIcon('tune', 16)}<span data-i18n="shapeStyle">樣式</span>
          <span class="shape-caret" aria-hidden="true">▾</span>
        </button>
        <div id="shapeStyleMenu" class="dropdown-menu upward-menu shape-style-menu hidden">
          <div class="slider-wrap shape-style-row">
            <span data-i18n="width">粗細</span>
            <input type="range" id="shapeStrokeWidth" min="1" max="32" value="4" />
            <span id="shapeStrokeWidthVal">4</span>
          </div>
          <div id="shapeRadiusWrap" class="slider-wrap shape-style-row">
            <span data-i18n="radius">圓角</span>
            <input type="range" id="shapeRadius" min="0" max="60" value="18" />
            <span id="shapeRadiusVal">18</span>
          </div>
          <div id="spotlightOpacityWrap" class="slider-wrap shape-style-row hidden">
            <span data-i18n="spotlightOpacity">暗度</span>
            <input type="range" id="spotlightOpacity" min="25" max="85" value="55" />
            <span id="spotlightOpacityVal">55%</span>
          </div>
          <div class="shape-style-toggles">
            <button type="button" id="btnShapeDashed" class="style-preview-btn" data-i18n="dashed">虛線</button>
            <button type="button" id="btnShapeShadow" class="style-preview-btn active" data-i18n="shadow">陰影</button>
          </div>
        </div>
      </div>

      <button type="button" id="btnShapeFill" class="style-preview-btn" data-i18n-title="fillTitle" title="切換填色模式（無 → 半透明 → 實心便利貼）"><span id="shapeFillLabel" data-i18n="fillNone">無填色</span></button>
      <button type="button" id="btnShapeSpotlight" class="style-preview-btn" data-i18n-title="spotlightTitle" title="將框線之外的畫面調暗（聚光燈）">
        ${renderIcon('highlight', 16)}<span data-i18n="spotlight">聚光燈</span>
      </button>
    </div>

    <div id="textOptions" class="group hidden" style="border-right:none; gap:8px;">
      <button type="button" class="style-preview-btn active" data-text-style="capsule">
        <span id="textPreviewCapsule" style="display:inline-flex;align-items:center;padding:2px 8px;border-radius:999px;font-weight:700;font-size:12px;">Aa</span>
        <span data-i18n="textCapsule">膠囊底色</span>
      </button>
      <button type="button" class="style-preview-btn" data-text-style="outline">
        <span id="textPreviewOutline" style="display:inline-flex;align-items:center;padding:2px 4px;font-weight:700;font-size:14px;">Aa</span>
        <span data-i18n="textOutline">描邊文字</span>
      </button>
      <div class="slider-wrap">
        <span data-i18n="font">字型</span>
        <select id="fontFamilySelect" class="ui-select" style="padding:3px 6px; font-size:12px;">
          <option value='"Noto Sans TC", "PingFang TC", "Microsoft JhengHei", sans-serif'>思源黑體 / 系統黑體</option>
          <option value='"Iansui", "DFKai-SB", "BiauKai", cursive'>芫荽體 / 標楷體</option>
          <option value='"Huninn", "Arial Rounded MT Bold", "Microsoft JhengHei", sans-serif'>粉圓體 / 圓體</option>
          <option value='"Noto Serif TC", "PMingLiU", "MingLiU", serif'>思源宋體 / 明體</option>
        </select>
      </div>
      <div class="slider-wrap">
        <span data-i18n="size">大小</span>
        <input type="range" id="fontSize" min="12" max="240" value="28" />
        <span id="fontSizeVal">28</span>
      </div>
      <div id="textOutlineWidthWrap" class="slider-wrap hidden">
        <span data-i18n="outlineWidth">描邊</span>
        <input type="range" id="textOutlineWidth" min="0" max="16" value="4" />
        <span id="textOutlineWidthVal">4</span>
      </div>
      <button type="button" id="btnTextShadow" class="style-preview-btn active" data-i18n="shadow">陰影</button>
    </div>

    <div id="stepOptions" class="group hidden" style="border-right:none; gap:8px;">
      <button type="button" class="style-preview-btn active" data-step-style="circle">
        <span id="stepPreviewCircle" style="display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;border-radius:50%;font-weight:700;font-size:13px;">1</span>
        <span data-i18n="stepCircle">實心圓</span>
      </button>
      <button type="button" class="style-preview-btn" data-step-style="circled">
        <span id="stepPreviewCircled" style="display:inline-flex;align-items:center;justify-content:center;font-weight:700;font-size:18px;">①</span>
        <span data-i18n="stepCircled">帶圈符號</span>
      </button>
      <div class="slider-wrap">
        <span data-i18n="nextNum">下一個號碼</span>
        <input type="number" id="stepNextNum" min="1" max="99" value="1" />
      </div>
      <div class="slider-wrap">
        <span data-i18n="size">大小</span>
        <input type="range" id="stepSize" min="16" max="160" value="32" />
        <span id="stepSizeVal">32</span>
      </div>
    </div>

    <div id="emojiOptions" class="group hidden" style="border-right:none; gap:6px; position:relative;">
      <button type="button" class="emoji-item active" data-emoji="✅">✅</button>
      <button type="button" class="emoji-item" data-emoji="❌">❌</button>
      <button type="button" class="emoji-item" data-emoji="💯">💯</button>
      <button type="button" class="emoji-item" data-emoji="❤️">❤️</button>
      <button type="button" class="emoji-item" data-emoji="🤣">🤣</button>
      <button type="button" class="emoji-item" data-emoji="👍">👍</button>
      <div class="dropdown-wrap">
        <button type="button" id="btnMoreEmoji" class="style-preview-btn" data-i18n-title="moreEmojiTitle" title="更多表情符號">${renderIcon('add', 16)}</button>
      </div>
      <div class="slider-wrap">
        <span data-i18n="size">大小</span>
        <input type="range" id="emojiSize" min="24" max="120" value="44" />
        <span id="emojiSizeVal">44</span>
      </div>
    </div>

    <div id="penOptions" class="group hidden" style="border-right:none; gap:8px;">
      <button type="button" class="style-preview-btn active" data-pen-mode="pen">${renderIcon('draw', 16)}<span data-i18n="penNormal">一般</span></button>
      <button type="button" class="style-preview-btn" data-pen-mode="fountain">${renderIcon('fountain_pen', 16)}<span data-i18n="penFountain">鋼筆</span></button>
      <button type="button" class="style-preview-btn" data-pen-mode="pencil">${renderIcon('pencil', 16)}<span data-i18n="penPencil">鉛筆</span></button>
      <button type="button" class="style-preview-btn" data-pen-mode="highlighter">${renderIcon('border_color', 16)}<span data-i18n="penHighlighter">螢光筆</span></button>
      <div class="size-presets" data-preset-target="pen">
        <button type="button" class="size-preset-btn" data-preset-idx="0" data-i18n-title="sizeSmall" title="細"><span class="size-dot size-dot-sm"></span></button>
        <button type="button" class="size-preset-btn active" data-preset-idx="1" data-i18n-title="sizeMedium" title="中"><span class="size-dot size-dot-md"></span></button>
        <button type="button" class="size-preset-btn" data-preset-idx="2" data-i18n-title="sizeLarge" title="粗"><span class="size-dot size-dot-lg"></span></button>
      </div>
      <div class="slider-wrap">
        <span data-i18n="width">粗細</span>
        <input type="range" id="penWidth" min="2" max="24" value="6" />
        <span id="penWidthVal">6</span>
      </div>
    </div>

    <div id="maskOptions" class="group hidden" style="border-right:none; gap:8px;">
      <button type="button" class="style-preview-btn active" data-mask-type="mosaic">${renderIcon('grid_on', 16)}<span data-i18n="maskMosaic">馬賽克</span></button>
      <button type="button" class="style-preview-btn" data-mask-type="blur">${renderIcon('blur_on', 16)}<span data-i18n="maskBlur">模糊</span></button>
      <div style="width:1px; height:18px; background:var(--border); margin:0 2px;"></div>
      <button type="button" class="style-preview-btn active" data-mask-shape="rect">${renderIcon('rectangle', 16)}<span data-i18n="maskRect">方形</span></button>
      <button type="button" class="style-preview-btn" data-mask-shape="ellipse">${renderIcon('circle', 16)}<span data-i18n="maskEllipse">圓形</span></button>
      <div class="slider-wrap">
        <span data-i18n="strength">強度</span>
        <input type="range" id="maskStrength" min="6" max="32" value="20" />
        <span id="maskStrengthVal">20</span>
      </div>
    </div>

    <div id="eraserOptions" class="group hidden" style="border-right:none; gap:8px;">
      <button type="button" class="style-preview-btn active" data-eraser-mode="object" data-i18n-title="eraserObjectTitle" title="點擊或滑過即可刪除整條筆畫、箭頭、文字或貼圖">
        ${renderIcon('delete_sweep', 16)}<span data-i18n="eraserObject">整筆擦</span>
      </button>
      <button type="button" class="style-preview-btn" data-eraser-mode="partial" data-i18n-title="eraserPartialTitle" title="像橡皮擦一樣只擦掉鉛筆／鋼筆／畫筆／螢光筆的一小段">
        ${renderIcon('ink_eraser', 16)}<span data-i18n="eraserPartial">局部擦</span>
      </button>
      <div id="eraserSizeWrap" class="slider-wrap hidden">
        <span data-i18n="size">大小</span>
        <input type="range" id="eraserSize" min="8" max="64" value="22" />
        <span id="eraserSizeVal">22</span>
      </div>
    </div>

    <div id="imageOptions" class="group hidden" style="border-right:none; gap:8px;">
      <button type="button" id="btnCropRect" class="style-preview-btn">${renderIcon('crop', 16)}<span data-i18n="cropRect">矩形裁切</span></button>
      <button type="button" id="btnCropFree" class="style-preview-btn">${renderIcon('cut', 16)}<span data-i18n="cropFree">不規則裁切</span></button>
      <button type="button" id="btnImgBorder" class="style-preview-btn hidden" aria-pressed="false" data-i18n-title="stickerBorderTitle" title="替不規則裁切邊緣加上白色貼紙外框">${renderIcon('sticker', 16)}<span data-i18n="stickerBorder">白邊</span></button>
      <button type="button" id="btnImgShadow" class="style-preview-btn hidden" aria-pressed="false" data-i18n-title="stickerShadowTitle" title="替不規則裁切邊緣加上立體陰影">${renderIcon('layers', 16)}<span data-i18n="shadow">陰影</span></button>
      <button type="button" id="btnCropReset" class="style-preview-btn">${renderIcon('restart_alt', 16)}<span data-i18n="cropReset">還原原圖</span></button>
      <div style="width:1px; height:18px; background:var(--border); margin:0 2px;"></div>
      <button type="button" id="btnImgRotateLeft" class="style-preview-btn">${renderIcon('rotate_left', 16)}<span data-i18n="rotateLeft">左轉 90°</span></button>
      <button type="button" id="btnImgRotateRight" class="style-preview-btn">${renderIcon('rotate_right', 16)}<span data-i18n="rotateRight">右轉 90°</span></button>
    </div>

    <div id="bgCropOptions" class="group hidden bg-crop-row" style="border-right:none; gap:8px;">
      <button type="button" id="btnBgCropRect" class="style-preview-btn active">${renderIcon('crop', 16)}<span data-i18n="bgCropRect">矩形</span></button>
      <button type="button" id="btnBgCropFree" class="style-preview-btn">${renderIcon('cut', 16)}<span data-i18n="bgCropFree">不規則</span></button>
      <div id="bgCropRatios" class="group ratio-scroll">
        <button type="button" class="style-preview-btn active" data-ratio="free" style="font-size:12px; padding:3px 8px;" data-i18n="ratioFree">自訂</button>
        <button type="button" class="style-preview-btn" data-ratio="1:1" style="font-size:12px; padding:3px 8px;">1:1</button>
        <button type="button" class="style-preview-btn" data-ratio="4:3" style="font-size:12px; padding:3px 8px;">4:3</button>
        <button type="button" class="style-preview-btn" data-ratio="3:4" style="font-size:12px; padding:3px 8px;">3:4</button>
        <button type="button" class="style-preview-btn" data-ratio="16:9" style="font-size:12px; padding:3px 8px;">16:9</button>
        <button type="button" class="style-preview-btn" data-ratio="9:16" style="font-size:12px; padding:3px 8px;">9:16</button>
      </div>
      <button type="button" id="btnRotateLeft" class="style-preview-btn" style="font-size:12px; padding:4px 8px;" data-i18n-title="rotateLeft" title="左轉 90°">${renderIcon('rotate_left', 16)}</button>
      <button type="button" id="btnRotateRight" class="style-preview-btn" style="font-size:12px; padding:4px 8px;" data-i18n-title="rotateRight" title="右轉 90°">${renderIcon('rotate_right', 16)}</button>
      <button type="button" id="btnAddBorder" class="style-preview-btn" data-i18n-title="addBorderTitle" title="四週延伸白邊（方便在圖片外圍寫字標註）" style="font-size:12px; padding:4px 8px;">${renderIcon('add', 16)}<span data-i18n="addBorder">加白邊</span></button>
      <button type="button" id="btnBgCropReset" class="style-preview-btn hidden" style="font-size:12px; padding:4px 8px;">${renderIcon('restart_alt', 15)}<span data-i18n="cropReset">還原原圖</span></button>
      <button type="button" id="btnBgCropApply" class="primary" style="padding:4px 10px; font-size:12px; white-space:nowrap;">${renderIcon('check', 16)}<span data-i18n="applyShort">套用</span></button>
      <button type="button" id="btnBgCropCancel" class="style-preview-btn" style="font-size:12px; padding:4px 8px;" data-i18n="cancel">取消</button>
    </div>

    <!-- 整合於動態次選單內的色票列（最近使用 6 色＋點擊展開 36 色色階與廣域自訂色） -->
    <div class="group color-dock-group hidden" id="colorGroup">
      <div id="quickColorRow" class="quick-color-row"></div>
      <div class="dropdown-wrap color-popover-wrap">
        <button type="button" id="btnMoreColors" class="color-more-btn" data-i18n-title="moreColors" title="更多顏色">${renderIcon('palette', 18)}</button>
        <div id="colorPopover" class="color-popover hidden">
          <div class="palette-section-label" data-i18n="paletteColors36">36 色色階</div>
          <div id="palette36Grid" class="palette-36-grid"></div>
          <div class="palette-footer">
            <label class="palette-custom-btn" id="customColorWrap" data-i18n-title="customColor" title="自訂顏色">
              ${renderIcon('palette', 15)}
              <span data-i18n="customColor">自訂顏色</span>
              <input type="color" id="colorPicker" value="#ef4444" data-i18n-title="customColor" title="自訂顏色" />
            </label>
            <button type="button" id="btnResetPalette" class="palette-reset-btn" data-i18n-title="paletteReset" title="還原預設">
              ${renderIcon('restart_alt', 15)}
              <span data-i18n="paletteReset">還原預設</span>
            </button>
          </div>
        </div>
      </div>
    </div>

    <div class="hint hidden" id="hintText">可拖曳圖片或 .goodshot 到此，或按 Ctrl+V 貼上截圖</div>
  </div>

  <!-- 雙層底部工具塢：下層常駐主工具列 -->
  <div class="toolbar">
    <div class="group" id="toolButtons" style="border-right:none; padding-right:0;">
      <button class="icon-btn" data-tool="select" title="選取 / 移動 (V)">${renderIcon('near_me')}</button>
      <button class="icon-btn" data-tool="lasso" title="套索多選 (Q)">${renderIcon('lasso_select')}</button>
      <div class="dock-divider"></div>
      <button class="icon-btn" data-tool="pen" title="畫筆 (P)">${renderIcon('draw')}</button>
      <button class="icon-btn active" data-tool="arrow" title="箭頭 (A)">${renderIcon('north_east')}</button>
      <button class="icon-btn" data-tool="shape" title="幾何圖形：矩形 / 圓 / 直線 (R/O/L)">${renderIcon('rounded_corner')}</button>
      <button class="icon-btn" data-tool="text" title="文字 (T)">${renderIcon('title')}</button>
      <button class="icon-btn" data-tool="step" title="號碼順序 (N)">${renderIcon('looks_one')}</button>
      <button class="icon-btn" data-tool="emoji" title="表情符號">${renderIcon('mood')}</button>
      <button id="btnInsertImage" class="icon-btn" title="插入圖片 / 貼圖">${renderIcon('add_photo_alternate')}</button>
      <input type="file" id="insertImageInput" accept="image/*" class="hidden" />
      <button class="icon-btn" data-tool="mask" title="遮蔽：馬賽克 / 模糊 (M)">${renderIcon('water_drop')}</button>
      <button class="icon-btn" data-tool="eraser" title="橡皮擦 (E)">${renderIcon('ink_eraser')}</button>
    </div>
  </div>

  <div class="canvas-wrap" id="canvasWrap">
    <div id="freehandCropBar" class="freehand-crop-bar hidden" role="toolbar">
      <button type="button" id="btnFreehandBorder" class="freehand-crop-btn" aria-pressed="false" data-i18n-title="stickerBorderTitle" title="替不規則裁切邊緣加上白色貼紙外框">${renderIcon('sticker', 16)}<span data-i18n="stickerBorder">白邊</span></button>
      <button type="button" id="btnFreehandShadow" class="freehand-crop-btn" aria-pressed="false" data-i18n-title="stickerShadowTitle" title="替不規則裁切邊緣加上立體陰影">${renderIcon('layers', 16)}<span data-i18n="shadow">陰影</span></button>
      <div class="freehand-crop-sep" aria-hidden="true"></div>
      <button type="button" id="btnFreehandRedraw" class="freehand-crop-btn hidden">${renderIcon('restart_alt', 16)}<span data-i18n="redraw">重畫</span></button>
      <button type="button" id="btnFreehandCancel" class="freehand-crop-btn danger">${renderIcon('close', 16)}<span data-i18n="cancel">取消</span></button>
    </div>
    <div class="canvas-stage">
      <canvas id="canvas"></canvas>
      <textarea id="textOverlay" class="hidden" rows="1"></textarea>
    </div>
  </div>

  <!-- 新增空白畫紙 / 計算紙 Modal -->
  <div id="paperModal" class="modal-backdrop hidden">
    <div class="modal-card" style="max-width:480px;">
      <h3 class="modal-title" data-i18n="paperModalTitle">新增空白畫紙（計算紙模式）</h3>
      <div class="paper-preview-stage">
        <canvas id="paperPreviewCanvas" width="280" height="158"></canvas>
        <span id="paperPreviewDims" class="paper-preview-dims">920 × 520 px</span>
      </div>
      <div class="modal-row">
        <span data-i18n="paperPatternLabel">紙張樣式</span>
        <div class="modal-grid" id="paperPatternGroup" style="grid-template-columns:repeat(3, 1fr);">
          <button type="button" class="paper-pattern-card active" data-pattern="grid">
            <svg class="paper-thumb" viewBox="0 0 64 44">
              <rect class="paper-thumb-bg" width="64" height="44" fill="#ffffff"/>
              <path d="M16 0V44M32 0V44M48 0V44M0 11H64M0 22H64M0 33H64" stroke="#94a3b8" stroke-width="1" opacity="0.65"/>
            </svg>
            <span data-i18n="paperGrid">方格紙</span>
          </button>
          <button type="button" class="paper-pattern-card" data-pattern="dot">
            <svg class="paper-thumb" viewBox="0 0 64 44">
              <rect class="paper-thumb-bg" width="64" height="44" fill="#ffffff"/>
              <g fill="#64748b" opacity="0.8">
                <circle cx="12" cy="11" r="1.4"/><circle cx="24" cy="11" r="1.4"/><circle cx="36" cy="11" r="1.4"/><circle cx="48" cy="11" r="1.4"/>
                <circle cx="12" cy="22" r="1.4"/><circle cx="24" cy="22" r="1.4"/><circle cx="36" cy="22" r="1.4"/><circle cx="48" cy="22" r="1.4"/>
                <circle cx="12" cy="33" r="1.4"/><circle cx="24" cy="33" r="1.4"/><circle cx="36" cy="33" r="1.4"/><circle cx="48" cy="33" r="1.4"/>
              </g>
            </svg>
            <span data-i18n="paperDot">點點紙</span>
          </button>
          <button type="button" class="paper-pattern-card" data-pattern="blank">
            <svg class="paper-thumb" viewBox="0 0 64 44">
              <rect class="paper-thumb-bg" width="64" height="44" fill="#ffffff"/>
            </svg>
            <span data-i18n="paperBlank">純白紙</span>
          </button>
        </div>
      </div>
      <div class="modal-row">
        <span data-i18n="paperSizeLabel">畫紙尺寸</span>
        <select id="paperSizeSelect" class="ui-select">
          <option value="920x520" data-i18n="paperSizeDefault">預設畫布 (920 × 520)</option>
          <option value="750x1200" data-i18n="paperSizeMobile">手機直向 (750 × 1200)</option>
          <option value="794x1123" data-i18n="paperSizeA4P">A4 直式計算紙 (794 × 1123)</option>
          <option value="1123x794" data-i18n="paperSizeA4L">A4 橫式計算紙 (1123 × 794)</option>
          <option value="1280x720" data-i18n="paperSizeWide">寬螢幕 16:9 (1280 × 720)</option>
        </select>
      </div>
      <div class="modal-row">
        <span data-i18n="paperBgSpacingLabel">紙張底色 & 格距</span>
        <div style="display:flex; gap:8px; align-items:center;">
          <select id="paperBgSelect" class="ui-select" style="flex:1;">
            <option value="#ffffff" data-i18n="paperBgWhite">純白 (#FFFFFF)</option>
            <option value="#fefce8" data-i18n="paperBgCream">護眼米黃 (#FEFCE8)</option>
          </select>
          <select id="paperSpacingSelect" class="ui-select">
            <option value="20" data-i18n="paperSpacingFine">細格 (20px)</option>
            <option value="28" selected data-i18n="paperSpacingStd">標準 (28px)</option>
            <option value="36" data-i18n="paperSpacingLarge">大格 (36px)</option>
          </select>
        </div>
      </div>
      <div class="modal-actions">
        <button type="button" id="btnPaperCancel" class="style-preview-btn" data-i18n="cancel">取消</button>
        <button type="button" id="btnPaperConfirm" class="primary" data-i18n="paperCreate">建立畫紙</button>
      </div>
    </div>
  </div>

  <!-- HTML5 開場過場動畫（箭頭飛入 → GOOD 印章蓋下 → 標題浮現；同分頁僅播一次） -->
  <div id="splashScreen" class="splash-screen hidden" aria-hidden="true">
    <div class="splash-inner">
      <svg class="splash-stage" viewBox="0 0 512 512" aria-hidden="true">
        <defs>
          <clipPath id="splashClip">
            <rect width="512" height="512" rx="116"/>
          </clipPath>
          <linearGradient id="splashSky" x1="0" y1="0" x2="0.35" y2="1">
            <stop offset="0%" stop-color="#0d9488"/>
            <stop offset="50%" stop-color="#0f766e"/>
            <stop offset="100%" stop-color="#0f172a"/>
          </linearGradient>
          <linearGradient id="splashSea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#0b3f3d"/>
            <stop offset="100%" stop-color="#020617"/>
          </linearGradient>
          <filter id="splashSh" x="-20%" y="-20%" width="140%" height="150%">
            <feDropShadow dx="0" dy="10" stdDeviation="10" flood-color="#020617" flood-opacity="0.46"/>
          </filter>
        </defs>
        <g clip-path="url(#splashClip)">
          <rect width="512" height="512" fill="url(#splashSky)"/>
          <g class="splash-bg-land" opacity="0.22">
            <path d="M 18 370 L 106 326 L 208 206 L 258 242 L 332 328 L 396 286 L 468 332 L 502 370 Z" fill="#021f22"/>
            <path d="M 208 206 L 258 242 L 222 370 L 106 326 Z" fill="#14b8a6" opacity="0.28"/>
            <rect x="0" y="368" width="512" height="148" fill="url(#splashSea)"/>
            <rect x="296" y="392" width="128" height="7" rx="3.5" fill="#99f6e4" opacity="0.45"/>
            <rect x="322" y="416" width="84" height="5" rx="2.5" fill="#99f6e4" opacity="0.30"/>
            <rect x="348" y="438" width="44" height="4" rx="2" fill="#99f6e4" opacity="0.18"/>
          </g>
          <g class="splash-stamp-group" transform="translate(274 128) rotate(3)" filter="url(#splashSh)">
            <rect x="-242" y="-86" width="484" height="172" rx="86" fill="#0f172a" stroke="#0f172a" stroke-width="32"/>
            <rect x="-242" y="-86" width="484" height="172" rx="86" fill="#facc15"/>
            <text x="-8" y="40" text-anchor="middle" font-family="Inter, 'Segoe UI', 'Noto Sans TC', system-ui, sans-serif" font-weight="900" font-size="122" letter-spacing="2" fill="#0f172a">GOOD</text>
          </g>
          <g class="splash-arrow-group" filter="url(#splashSh)">
            <path d="M -52 558 L 194 274 L 78 282 L 392 152 L 316 468 L 280 342 L 24 590 Q -28 608 -52 558 Z"
                  fill="#ffffff" stroke="#ffffff" stroke-width="44" stroke-linejoin="round" stroke-linecap="round"/>
            <path d="M -52 558 L 194 274 L 78 282 L 392 152 L 316 468 L 280 342 L 24 590 Q -28 608 -52 558 Z"
                  fill="#ef4444"/>
          </g>
        </g>
      </svg>
      <h1 class="splash-title">GoodShot</h1>
      <p class="splash-tagline" data-i18n="splashTagline">隨手註記，傳達你的想法</p>
    </div>
  </div>

  <!-- 操作說明 / 快捷鍵 / 關於 Modal -->
  <div id="helpModal" class="modal-backdrop hidden">
    <div class="modal-card help-modal-card">
      <div class="help-modal-header">
        <h3 class="modal-title" data-i18n="helpModalTitleAbout">GoodShot 使用說明與關於</h3>
        <div class="help-tabs" role="tablist">
          <button type="button" class="help-tab active" data-help-tab="guide" role="tab" aria-selected="true" data-i18n="helpTabGuide">快速上手</button>
          <button type="button" class="help-tab" data-help-tab="shortcuts" role="tab" aria-selected="false" data-i18n="helpTabShortcuts">快捷鍵與手勢</button>
          <button type="button" class="help-tab" data-help-tab="install" role="tab" aria-selected="false" data-i18n="helpTabInstall">安裝</button>
          <button type="button" class="help-tab" data-help-tab="about" role="tab" aria-selected="false" data-i18n="helpTabAbout">關於</button>
        </div>
      </div>

      <div class="help-tab-panel" data-help-panel="guide">
        <div class="help-tip-block">
          <strong data-i18n="helpGuide1Title">匯入底圖與計算紙</strong>
          <p data-i18n-html="helpGuide1Body">支援上傳照片、拖曳檔案、<code>Ctrl+V</code> 貼上截圖、相機拍照與螢幕擷取；也能開啟<strong>方格／點點計算紙</strong>，再貼上題目截圖當作可移動貼圖解題。</p>
        </div>
        <div class="help-tip-block">
          <strong data-i18n="helpGuide2Title">標註小技巧</strong>
          <p data-i18n-html="helpGuide2Body">文字與 Emoji 皆支援左下角<strong>旋轉把手（±5° 自動吸附水平）</strong>與雙指扭轉；中文字型內建<strong>芫荽注音字體（Bpmf Iansui）</strong>。矩形可切換圓角、<strong>填色（便利貼模式）</strong>與<strong>聚光燈</strong>；畫筆支援一般、鋼筆、鉛筆與螢光筆。</p>
        </div>
        <div class="help-tip-block">
          <strong data-i18n="helpGuide3Title">裁切底圖</strong>
          <p data-i18n-html="helpGuide3Body">支援比例矩形裁切、<strong>不規則圈選裁切（含 2.2× 放大鏡、白邊與陰影）</strong>、左右旋轉 90° 與四週加白邊。</p>
        </div>
        <div class="help-tip-block">
          <strong data-i18n="helpGuide4Title">手機操作小技巧</strong>
          <p data-i18n-html="helpGuide4Body">使用畫筆／箭頭／圖形時，上下滑動<strong>左側邊緣滑桿</strong>可即時調整粗細（中央 1:1 圓點預覽）。拖曳物件至底部垃圾桶可刪除，長按物件可叫出複製／順序／刪除選單。</p>
        </div>
        <div class="help-tip-block">
          <strong data-i18n="helpGuide5Title">匯出與分享</strong>
          <p data-i18n-html="helpGuide5Body">支援複製圖片、下載 <strong>PNG / JPG / WebP / PDF</strong>、儲存可再編輯的 <strong>.goodshot 專案檔</strong>；手機與 <strong>Chromebook</strong> 支援一鍵系統原生分享。</p>
        </div>
      </div>

      <div class="help-tab-panel hidden" data-help-panel="shortcuts">
        <strong style="color:var(--text); font-size:13px;" data-i18n="helpDesktopShortcuts">桌機常用快捷鍵</strong>
        <div class="shortcut-grid">
          <div class="shortcut-item"><span data-i18n="scSelect">選取 / 移動</span><span class="kbd">V</span></div>
          <div class="shortcut-item"><span data-i18n="scLasso">套索多選</span><span class="kbd">Q</span></div>
          <div class="shortcut-item"><span data-i18n="scArrow">箭頭</span><span class="kbd">A</span></div>
          <div class="shortcut-item"><span data-i18n="scShape">矩形 / 圓 / 直線</span><span class="kbd">R / O / L</span></div>
          <div class="shortcut-item"><span data-i18n="scTextStepPen">文字 / 編號 / 畫筆</span><span class="kbd">T / N / P</span></div>
          <div class="shortcut-item"><span data-i18n="scMaskEraser">遮蔽 / 橡皮擦</span><span class="kbd">M / E</span></div>
          <div class="shortcut-item"><span data-i18n="scUndoRedo">復原 / 重做</span><span class="kbd">Ctrl+Z / Y</span></div>
          <div class="shortcut-item"><span data-i18n="scDupLayer">複製 / 圖層</span><span class="kbd">Ctrl+D / ] [</span></div>
          <div class="shortcut-item"><span data-i18n="scPan">平移畫布</span><span class="kbd">Space + Drag</span></div>
          <div class="shortcut-item"><span data-i18n="scZoom">縮放畫布</span><span class="kbd">Ctrl + Wheel</span></div>
        </div>
        <div class="help-tip-block" style="margin-top:8px;">
          <strong data-i18n="helpMobileGesturesTitle">手機手勢</strong>
          <p data-i18n="helpMobileGesturesBody">雙指捏合：縮放畫布或物件｜雙指扭轉：旋轉圖片／文字／Emoji｜長按物件：快速選單</p>
        </div>
      </div>

      <div class="help-tab-panel hidden" data-help-panel="install">
        <p class="pwa-install-intro" data-i18n="pwaInstallIntro">將 GoodShot 安裝到主畫面或桌面後，開啟就是全螢幕無網址列，課堂與離線時也能隨時使用。</p>
        <div id="pwaInstalledBanner" class="pwa-installed-badge hidden">
          ${renderIcon('check', 16)}
          <span data-i18n="pwaInstalledBadge">目前已在 App 模式執行，可離線使用。</span>
        </div>
        <button type="button" id="btnHelpPwaInstall" class="primary pwa-install-now-btn hidden">
          ${renderIcon('download', 18)}
          <span data-i18n="pwaInstallNowBtn">一鍵安裝 GoodShot</span>
        </button>
        <div class="help-tip-block">
          <strong data-i18n="pwaInstallIosTitle">iPhone / iPad（Safari）</strong>
          <p data-i18n-html="pwaInstallIosBody">請使用 <strong>Safari</strong> 開啟本頁，點選工具列的「<strong>分享</strong>」圖示 → 向下滑找到「<strong>加入主畫面</strong>」→ 按右上角「<strong>新增</strong>」。</p>
        </div>
        <div class="help-tip-block">
          <strong data-i18n="pwaInstallAndroidTitle">Android（Chrome）</strong>
          <p data-i18n-html="pwaInstallAndroidBody">點選右上角「<strong>⋮</strong>」選單 → 選擇「<strong>安裝應用程式</strong>」或「<strong>加到主畫面</strong>」，確認後即可完成。</p>
        </div>
        <div class="help-tip-block">
          <strong data-i18n="pwaInstallDesktopTitle">電腦 / Chromebook（Chrome / Edge）</strong>
          <p data-i18n-html="pwaInstallDesktopBody">點選網址列右側的「<strong>安裝</strong>」圖示，或從瀏覽器選單選擇「<strong>安裝 GoodShot</strong>」。</p>
        </div>
        <div id="helpChromeExtCard" class="help-tip-block">
          <strong data-i18n="chromeExtTitle">Chrome 擴充功能（電腦 / Chromebook 適用）</strong>
          <p data-i18n="chromeExtDesc">需要一鍵截圖網頁並自動備份可重複編輯的專案到 Google 雲端硬碟嗎？</p>
          <a class="about-link-btn primary" href="https://chrome.google.com/webstore/detail/eddpokffhnalhenhckmnkljcnnokmflo" target="_blank" rel="noopener noreferrer" style="margin-top:8px;" data-i18n="chromeExtBtn">Chrome 擴充功能</a>
        </div>
        <p class="pwa-install-note" data-i18n="pwaInstallNote">提醒：若從 LINE、Facebook 等內建瀏覽器開啟，請先點「在瀏覽器開啟」再進行安裝。</p>
      </div>

      <div class="help-tab-panel hidden" data-help-panel="about">
        <div class="about-hero">
          <img src="./icon.svg" alt="GoodShot" class="about-logo" />
          <div>
            <div class="about-app-name">GoodShot <span class="about-version">v1.0</span></div>
            <div class="about-app-tagline" data-i18n="splashTagline">隨手註記，傳達你的想法</div>
          </div>
        </div>
        <div class="help-tip-block">
          <strong data-i18n="aboutPrivacyTitle">隱私與安全承諾</strong>
          <p data-i18n-html="aboutPrivacyBody"><strong>100% 本機處理</strong>，所有照片、截圖與標註資料都不會上傳到任何伺服器；支援 PWA 安裝與離線使用。</p>
        </div>
        <div class="about-author-card">
          <div class="about-author-label" data-i18n="aboutAuthorLabel">作者</div>
          <div class="about-author-name">蔡欣翰 Hsin-Han Tsai (Charlie)</div>
          <div class="about-author-role">
            <a href="https://edudirectory.withgoogle.com/profiles/5927231143542784" target="_blank" rel="noopener noreferrer" style="color:inherit;text-decoration:underline;text-underline-offset:2px;">Google Certified Trainer</a>
          </div>
          <p class="about-author-desc" data-i18n="aboutAuthorDesc">獻給每一個樂於分享、想把想法說清楚的人。免費的圖片標註與筆記工具，讓重點標記、視覺說明與想法傳達更直覺。本工具與 Google Antigravity 協作開發。</p>
          <div class="about-links">
            <a class="about-link-btn primary" href="./intro.html" target="_blank" rel="noopener noreferrer" data-i18n="featureTour">功能動畫導覽</a>
            <a id="aboutChromeExtLink" class="about-link-btn" href="https://chrome.google.com/webstore/detail/eddpokffhnalhenhckmnkljcnnokmflo" target="_blank" rel="noopener noreferrer" data-i18n="chromeExtBtn">Chrome 擴充功能</a>
            <button id="btnAboutShare" type="button" class="about-link-btn" data-i18n="aboutShareBtn">推薦 GoodShot 給朋友</button>
            <a id="aboutFeedbackLink" class="about-link-btn" href="mailto:shinhann@shinhann.com" data-i18n="aboutFeedbackBtn">意見回饋（寄信）</a>
            <a class="about-link-btn" href="https://github.com/shinhann/GoodShot" target="_blank" rel="noopener noreferrer" data-i18n="aboutGithubBtn">GitHub 專案</a>
          </div>
        </div>
        <div class="about-license">
          <div>© 2026 蔡欣翰 Hsin-Han Tsai (Charlie)</div>
          <div data-i18n-html="aboutLicenseHtml">本工具之設計與內容採 <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/deed.zh-hant" target="_blank" rel="noopener noreferrer">創用 CC BY-NC-SA 4.0 國際授權條款</a>（姓名標示－非商業性－相同方式分享）。</div>
          <div class="about-license-note" data-i18n="aboutLicenseNote">使用者以 GoodShot 標註與匯出之圖片，其著作權仍歸原創作者所有。</div>
        </div>
        <details class="about-credits">
          <summary data-i18n="aboutCreditsTitle">開源軟體與字型誌謝</summary>
          <ul class="about-credits-list">
            <li><strong>Material Design Icons (@mdi/js)</strong> <span data-i18n="aboutCreditMdi">— Apache-2.0（介面圖示）</span></li>
            <li><strong>emoji-picker-element</strong> <span data-i18n="aboutCreditEmoji">— Apache-2.0（完整 Emoji 選擇器）</span></li>
            <li><strong>jsPDF</strong> <span data-i18n="aboutCreditJspdf">— MIT（PDF 匯出）</span></li>
            <li><strong>mypaint-brushes</strong> <span data-i18n="aboutCreditMypaint">— CC0 1.0（鉛筆筆刷動態配方靈感參考）</span></li>
            <li><strong>Iansui / Bpmf Iansui</strong> — ButTaiwan（SIL OFL 1.1）</li>
            <li><strong>Huninn</strong> — justfont（SIL OFL 1.1）</li>
            <li><strong>Noto Sans / Serif (TC・JP・KR)</strong> — Google Fonts（SIL OFL 1.1）</li>
            <li><strong>Vite, TypeScript, vite-plugin-pwa, Vitest</strong> — <span data-i18n="aboutCreditFonts">開發建置與測試工具</span></li>
          </ul>
        </details>
      </div>

      <div class="modal-actions">
        <button type="button" id="btnHelpClose" class="primary" data-i18n="close">關閉</button>
      </div>
    </div>
  </div>

  <!-- 自動草稿恢復提示 -->
  <div id="draftBanner" class="draft-banner hidden">
    <span data-i18n="draftFound">偵測到上次未儲存的編輯草稿</span>
    <button type="button" id="btnRestoreDraft" class="primary" style="padding:4px 10px; font-size:12px;" data-i18n="draftRestore">恢復草稿</button>
    <button type="button" id="btnDismissDraft" class="style-preview-btn" style="padding:4px 8px; font-size:12px;" data-i18n="draftDismiss">略過</button>
  </div>

  <div id="startScreenHost"></div>
  <div id="mobileHudHost"></div>
  <div id="trashZoneHost"></div>
  <div id="objContextMenuHost"></div>
  <div id="emojiPopoverBackdrop" class="sheet-backdrop hidden"></div>
  <div id="emojiPopover" class="emoji-popover hidden">
    <div class="sheet-header mobile-only-flex">
      <span class="sheet-title" data-i18n="moreEmojiTitle">更多表情符號</span>
      <button type="button" id="btnEmojiPopoverClose" class="icon-btn sheet-close-btn" data-i18n-title="close" title="關閉">${renderIcon('close', 18)}</button>
    </div>
    <div id="moreEmojiGrid" class="emoji-picker-host"></div>
  </div>
  <div id="toast" class="toast hidden"></div>
`;
}
