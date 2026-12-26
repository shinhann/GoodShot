import { renderIcon } from './icons';

/**
 * 產生編輯器主體 HTML 結構（工具列、子選項列、畫布容器、紙張 Modal、說明 Modal、草稿提示與浮層掛載點）。
 */
export function renderEditorTemplate(): string {
  return `
  <div class="toolbar">
    <div class="group">
      <button id="btnUpload" class="icon-btn" title="上傳圖片或 .goodshot 專案檔">${renderIcon('upload')}</button>
      <input type="file" id="fileInput" accept="image/*,.goodshot" class="hidden" />
      <button id="btnNewPaper" class="icon-btn" title="新增空白畫紙 / 計算紙（純白／方格／點點）">${renderIcon('note_add')}</button>
      <button id="btnWebcam" class="icon-btn" data-i18n-title="webcamTitle" title="相機拍照 (Webcam)">${renderIcon('photo_camera')}</button>
      <button id="btnScreenCapture" class="icon-btn" data-i18n-title="screenCaptureTitle" title="擷取螢幕畫面 / 視窗">${renderIcon('monitor_screenshot')}</button>
      <button id="btnBgCrop" class="icon-btn" title="調整底圖（裁切 / 旋轉）">${renderIcon('crop')}</button>
    </div>

    <div class="group" id="toolButtons">
      <button class="icon-btn active" data-tool="select" title="選取 / 移動 (V)">${renderIcon('near_me')}</button>
      <button class="icon-btn" data-tool="lasso" title="套索多選 (Q)">${renderIcon('lasso_select')}</button>
      <button class="icon-btn" data-tool="arrow" title="箭頭 (A)">${renderIcon('north_east')}</button>
      <button class="icon-btn" data-tool="shape" title="幾何圖形：矩形 / 圓角 / 圓 / 直線 (R/O/L)">${renderIcon('rectangle')}</button>
      <button class="icon-btn" data-tool="text" title="文字 (T)">${renderIcon('title')}</button>
      <button class="icon-btn" data-tool="step" title="號碼順序 (N)">${renderIcon('looks_one')}</button>
      <button class="icon-btn" data-tool="emoji" title="表情符號">${renderIcon('mood')}</button>
      <button id="btnInsertImage" class="icon-btn" title="插入圖片 / 貼圖">${renderIcon('add_photo_alternate')}</button>
      <input type="file" id="insertImageInput" accept="image/*" class="hidden" />
      <button class="icon-btn" data-tool="pen" title="畫筆 (P)">${renderIcon('draw')}</button>
      <button class="icon-btn" data-tool="mask" title="遮蔽：馬賽克 / 模糊 (M)">${renderIcon('water_drop')}</button>
      <button class="icon-btn" data-tool="eraser" title="橡皮擦 (E)">${renderIcon('ink_eraser')}</button>
    </div>

    <div class="group" id="colorGroup">
      <div class="swatch active" data-color="#ef4444" style="background:#ef4444" title="紅色"></div>
      <div class="swatch" data-color="#facc15" style="background:#facc15" title="黃色"></div>
      <div class="swatch" data-color="#111827" style="background:#111827" title="黑色"></div>
      <div class="dropdown-wrap">
        <button type="button" id="btnMoreColors" class="color-more-btn" data-i18n-title="moreColors" title="更多顏色">${renderIcon('palette', 16)}</button>
        <div id="colorPopover" class="color-popover hidden">
          <div class="swatch" data-color="#f97316" style="background:#f97316" title="橘色"></div>
          <div class="swatch" data-color="#22c55e" style="background:#22c55e" title="綠色"></div>
          <div class="swatch" data-color="#3b82f6" style="background:#3b82f6" title="藍色"></div>
          <div class="swatch" data-color="#a855f7" style="background:#a855f7" title="紫色"></div>
          <div class="swatch" data-color="#ffffff" style="background:#ffffff" title="白色"></div>
          <label class="custom-color-wrap" id="customColorWrap" title="自訂顏色">
            ${renderIcon('add', 15)}
            <input type="color" id="colorPicker" value="#ef4444" title="自訂顏色" />
          </label>
        </div>
      </div>
    </div>

    <div class="group" style="margin-left:auto; border-right:none;">
      <div class="group" style="padding-right:6px; gap:2px;">
        <button id="btnZoomOut" class="icon-btn" title="縮小顯示比例" style="width:28px; height:28px;">${renderIcon('remove', 18)}</button>
        <button id="btnZoomLabel" class="style-preview-btn" title="點擊切換：符合視窗 / 100%" style="min-width:68px; justify-content:center; padding:4px 6px; font-size:12px;">
          <span id="zoomLabelText">符合視窗</span>
        </button>
        <button id="btnZoomIn" class="icon-btn" title="放大顯示比例" style="width:28px; height:28px;">${renderIcon('add', 18)}</button>
      </div>
      <button id="btnUndo" class="icon-btn" title="復原 (Ctrl+Z)" disabled>${renderIcon('undo')}</button>
      <button id="btnRedo" class="icon-btn" title="重做 (Ctrl+Y)" disabled>${renderIcon('redo')}</button>
      <button id="btnDelete" class="icon-btn" title="刪除選取物件 (Delete)" disabled>${renderIcon('delete')}</button>
      <button id="btnEmbedSave" class="primary hidden" title="完成並回傳至原系統">
        ${renderIcon('check', 18)}
        <span>完成並回傳</span>
      </button>
      <div class="dropdown-wrap">
        <button id="btnShare" class="icon-btn primary" data-i18n-title="shareTitle" title="分享與匯出">
          ${renderIcon('share', 18)}
        </button>
        <div id="shareMenu" class="dropdown-menu hidden" style="min-width:190px;">
          <button id="btnCopyImage" style="justify-content:flex-start;">
            ${renderIcon('content_copy', 18)}
            <span data-i18n="copyImage">複製圖片</span>
          </button>
          <button id="btnDownloadPng" style="justify-content:flex-start;">
            ${renderIcon('download', 18)}
            <span data-i18n="downloadPng">下載 PNG</span>
          </button>
          <button id="btnDownloadJpg" style="justify-content:flex-start;">
            ${renderIcon('download', 18)}
            <span data-i18n="downloadJpg">下載 JPG</span>
          </button>
          <button id="btnDownloadWebp" style="justify-content:flex-start;">
            ${renderIcon('download', 18)}
            <span data-i18n="downloadWebp">下載 WebP</span>
          </button>
          <button id="btnDownloadPdf" style="justify-content:flex-start;">
            ${renderIcon('picture_as_pdf', 18)}
            <span data-i18n="downloadPdf">下載 PDF</span>
          </button>
          <div style="height:1px; background:var(--border); margin:2px 0;"></div>
          <button id="btnSaveProject" style="justify-content:flex-start;">
            ${renderIcon('save', 18)}
            <span data-i18n="saveProject">儲存專案檔 (.goodshot)</span>
          </button>
          <button id="btnCopyBase64" data-i18n-title="copyBase64Title" title="複製圖片的 Base64 編碼文字（可直接貼進網頁 HTML、CSS 或 Markdown 中使用）" style="justify-content:flex-start;">
            ${renderIcon('code', 18)}
            <span data-i18n="copyBase64">複製 Base64</span>
          </button>
        </div>
      </div>
      <button id="btnClear" class="icon-btn" data-i18n-title="clearAll" title="清空所有標註" style="color:#f87171;">${renderIcon('delete_sweep')}</button>
      <button id="btnHelp" class="icon-btn" data-i18n-title="helpTitle" title="操作說明與快捷鍵">${renderIcon('help')}</button>
      <select id="localeSelect" class="ui-select" data-i18n-title="language" title="語言 / Language" style="padding:4px 6px; font-size:12px; height:32px;">
        <option value="zh-Hant">繁中</option>
        <option value="en">EN</option>
        <option value="ja">日本語</option>
        <option value="ko">한국어</option>
      </select>
    </div>
  </div>

  <div class="subbar">
    <!-- 選取物件時的圖層順序控制 -->
    <div id="layerOptions" class="group hidden" style="gap:4px;">
      <button type="button" id="btnLayerDuplicate" class="style-preview-btn" data-i18n-title="duplicate" title="複製 (Ctrl+D)">${renderIcon('content_copy', 15)}<span data-i18n="duplicate">複製</span></button>
      <button type="button" id="btnLayerTop" class="style-preview-btn" title="置頂">${renderIcon('vertical_align_top', 15)}</button>
      <button type="button" id="btnLayerUp" class="style-preview-btn" title="上移一層 (Ctrl+])">${renderIcon('arrow_upward', 15)}</button>
      <button type="button" id="btnLayerDown" class="style-preview-btn" title="下移一層 (Ctrl+[)">${renderIcon('arrow_downward', 15)}</button>
      <button type="button" id="btnLayerBottom" class="style-preview-btn" title="置底">${renderIcon('vertical_align_bottom', 15)}</button>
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
      <div class="size-presets" data-preset-target="arrow">
        <button type="button" class="size-preset-btn" data-preset-idx="0" data-i18n-title="sizeSmall" title="細"><span class="size-dot size-dot-sm"></span></button>
        <button type="button" class="size-preset-btn active" data-preset-idx="1" data-i18n-title="sizeMedium" title="中"><span class="size-dot size-dot-md"></span></button>
        <button type="button" class="size-preset-btn" data-preset-idx="2" data-i18n-title="sizeLarge" title="粗"><span class="size-dot size-dot-lg"></span></button>
      </div>
      <div class="slider-wrap">
        <span data-i18n="width">粗細</span>
        <input type="range" id="arrowWidth" min="1" max="60" value="8" />
        <span id="arrowWidthVal">8</span>
      </div>
      <button type="button" id="btnArrowShadow" class="style-preview-btn active" data-i18n="shadow" title="切換陰影">陰影</button>
    </div>

    <!-- 幾何圖形設定（純框線 + 陰影 + 聚光燈） -->
    <div id="shapeOptions" class="group hidden" style="border-right:none; gap:8px;">
      <button type="button" class="style-preview-btn active" data-shape-kind="rect" data-i18n-title="shapeRect" title="矩形">
        ${renderIcon('rectangle', 16)}<span data-i18n="shapeRect">矩形</span>
      </button>
      <button type="button" class="style-preview-btn" data-shape-kind="roundRect" data-i18n-title="shapeRoundRect" title="圓角矩形">
        ${renderIcon('rounded_corner', 16)}<span data-i18n="shapeRoundRect">圓角矩形</span>
      </button>
      <button type="button" class="style-preview-btn" data-shape-kind="ellipse" data-i18n-title="shapeEllipse" title="圓形 / 橢圓">
        ${renderIcon('circle', 16)}<span data-i18n="shapeEllipse">圓/橢圓</span>
      </button>
      <button type="button" class="style-preview-btn" data-shape-kind="line" data-i18n-title="shapeLine" title="直線">
        ${renderIcon('horizontal_rule', 16)}<span data-i18n="shapeLine">直線</span>
      </button>
      <div class="size-presets" data-preset-target="shape">
        <button type="button" class="size-preset-btn" data-preset-idx="0" data-i18n-title="sizeSmall" title="細"><span class="size-dot size-dot-sm"></span></button>
        <button type="button" class="size-preset-btn active" data-preset-idx="1" data-i18n-title="sizeMedium" title="中"><span class="size-dot size-dot-md"></span></button>
        <button type="button" class="size-preset-btn" data-preset-idx="2" data-i18n-title="sizeLarge" title="粗"><span class="size-dot size-dot-lg"></span></button>
      </div>
      <div class="slider-wrap">
        <span data-i18n="width">粗細</span>
        <input type="range" id="shapeStrokeWidth" min="1" max="32" value="4" />
        <span id="shapeStrokeWidthVal">4</span>
      </div>
      <div id="shapeRadiusWrap" class="slider-wrap hidden">
        <span data-i18n="radius">圓角</span>
        <input type="range" id="shapeRadius" min="4" max="60" value="18" />
        <span id="shapeRadiusVal">18</span>
      </div>
      <button type="button" id="btnShapeDashed" class="style-preview-btn" data-i18n="dashed">虛線</button>
      <button type="button" id="btnShapeShadow" class="style-preview-btn active" data-i18n="shadow">陰影</button>
      <button type="button" id="btnShapeSpotlight" class="style-preview-btn" title="將框線之外的畫面調暗（聚光燈）">
        ${renderIcon('highlight', 16)}<span data-i18n="spotlight">聚光燈</span>
      </button>
      <div id="spotlightOpacityWrap" class="slider-wrap hidden">
        <span data-i18n="spotlightOpacity">暗度</span>
        <input type="range" id="spotlightOpacity" min="25" max="85" value="55" />
        <span id="spotlightOpacityVal">55%</span>
      </div>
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
      <div class="size-presets" data-preset-target="text">
        <button type="button" class="size-preset-btn" data-preset-idx="0" data-i18n-title="sizeSmall" title="細"><span class="size-dot size-dot-sm"></span></button>
        <button type="button" class="size-preset-btn active" data-preset-idx="1" data-i18n-title="sizeMedium" title="中"><span class="size-dot size-dot-md"></span></button>
        <button type="button" class="size-preset-btn" data-preset-idx="2" data-i18n-title="sizeLarge" title="粗"><span class="size-dot size-dot-lg"></span></button>
      </div>
      <div class="slider-wrap">
        <span data-i18n="size">大小</span>
        <input type="range" id="fontSize" min="12" max="240" value="28" />
        <span id="fontSizeVal">28</span>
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
      <div class="size-presets" data-preset-target="step">
        <button type="button" class="size-preset-btn" data-preset-idx="0" data-i18n-title="sizeSmall" title="細"><span class="size-dot size-dot-sm"></span></button>
        <button type="button" class="size-preset-btn active" data-preset-idx="1" data-i18n-title="sizeMedium" title="中"><span class="size-dot size-dot-md"></span></button>
        <button type="button" class="size-preset-btn" data-preset-idx="2" data-i18n-title="sizeLarge" title="粗"><span class="size-dot size-dot-lg"></span></button>
      </div>
      <div class="slider-wrap">
        <span data-i18n="size">大小</span>
        <input type="range" id="stepSize" min="16" max="160" value="32" />
        <span id="stepSizeVal">32</span>
      </div>
    </div>

    <div id="emojiOptions" class="group hidden" style="border-right:none; gap:6px; position:relative;">
      <button type="button" class="emoji-item active" data-emoji="✅">✅</button>
      <button type="button" class="emoji-item" data-emoji="✔" style="color:#22c55e; font-weight:700;">✔</button>
      <button type="button" class="emoji-item" data-emoji="⭕">⭕</button>
      <button type="button" class="emoji-item" data-emoji="❎">❎</button>
      <button type="button" class="emoji-item" data-emoji="❌">❌</button>
      <button type="button" class="emoji-item" data-emoji="😀">😀</button>
      <button type="button" class="emoji-item" data-emoji="😄">😄</button>
      <button type="button" class="emoji-item" data-emoji="😂">😂</button>
      <button type="button" class="emoji-item" data-emoji="😍">😍</button>
      <button type="button" class="emoji-item" data-emoji="🤔">🤔</button>
      <button type="button" class="emoji-item" data-emoji="👍">👍</button>
      <button type="button" class="emoji-item" data-emoji="⚠️">⚠️</button>
      <button type="button" class="emoji-item" data-emoji="⭐">⭐</button>
      <button type="button" class="emoji-item" data-emoji="🔥">🔥</button>
      <div class="dropdown-wrap">
        <button type="button" id="btnMoreEmoji" class="style-preview-btn" data-i18n-title="moreEmojiTitle" title="更多表情符號">${renderIcon('add', 16)}</button>
        <div id="emojiPopover" class="emoji-popover hidden">
          <div class="emoji-grid" id="moreEmojiGrid"></div>
        </div>
      </div>
      <div class="size-presets" data-preset-target="emoji" style="margin-left:6px;">
        <button type="button" class="size-preset-btn" data-preset-idx="0" data-i18n-title="sizeSmall" title="細"><span class="size-dot size-dot-sm"></span></button>
        <button type="button" class="size-preset-btn active" data-preset-idx="1" data-i18n-title="sizeMedium" title="中"><span class="size-dot size-dot-md"></span></button>
        <button type="button" class="size-preset-btn" data-preset-idx="2" data-i18n-title="sizeLarge" title="粗"><span class="size-dot size-dot-lg"></span></button>
      </div>
      <div class="slider-wrap">
        <span data-i18n="size">大小</span>
        <input type="range" id="emojiSize" min="24" max="120" value="44" />
        <span id="emojiSizeVal">44</span>
      </div>
    </div>

    <div id="penOptions" class="group hidden" style="border-right:none; gap:8px;">
      <button type="button" class="style-preview-btn active" data-pen-mode="pen">${renderIcon('draw', 16)}<span data-i18n="penNormal">一般畫筆</span></button>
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
      <span id="highlighterHint" class="hidden" style="font-size:12px; color:#facc15;" data-i18n="highlighterHint">按住 Shift 可畫直線</span>
    </div>

    <div id="maskOptions" class="group hidden" style="border-right:none; gap:8px;">
      <button type="button" class="style-preview-btn active" data-mask-type="mosaic">${renderIcon('grid_on', 16)}<span data-i18n="maskMosaic">馬賽克</span></button>
      <button type="button" class="style-preview-btn" data-mask-type="blur">${renderIcon('blur_on', 16)}<span data-i18n="maskBlur">模糊</span></button>
      <div style="width:1px; height:18px; background:var(--border); margin:0 2px;"></div>
      <button type="button" class="style-preview-btn active" data-mask-shape="rect">${renderIcon('rectangle', 16)}<span data-i18n="maskRect">方形</span></button>
      <button type="button" class="style-preview-btn" data-mask-shape="ellipse">${renderIcon('circle', 16)}<span data-i18n="maskEllipse">圓形</span></button>
      <div class="slider-wrap">
        <span data-i18n="strength">強度</span>
        <input type="range" id="maskStrength" min="6" max="32" value="14" />
        <span id="maskStrengthVal">14</span>
      </div>
    </div>

    <div id="imageOptions" class="group hidden" style="border-right:none; gap:8px;">
      <button type="button" id="btnCropRect" class="style-preview-btn">${renderIcon('crop', 16)}<span data-i18n="cropRect">矩形裁切</span></button>
      <button type="button" id="btnCropFree" class="style-preview-btn">${renderIcon('lasso_select', 16)}<span data-i18n="cropFree">不規則裁切</span></button>
      <button type="button" id="btnCropReset" class="style-preview-btn">${renderIcon('restart_alt', 16)}<span data-i18n="cropReset">還原原圖</span></button>
      <div style="width:1px; height:18px; background:var(--border); margin:0 2px;"></div>
      <button type="button" id="btnImgRotateLeft" class="style-preview-btn">${renderIcon('rotate_left', 16)}<span data-i18n="rotateLeft">左轉 90°</span></button>
      <button type="button" id="btnImgRotateRight" class="style-preview-btn">${renderIcon('rotate_right', 16)}<span data-i18n="rotateRight">右轉 90°</span></button>
      <span id="cropModeHint" class="hidden" style="color:#60a5fa; font-size:12px; font-weight:700;" data-i18n="cropModeHint">請在圖片上拖曳圈選裁切範圍</span>
    </div>

    <div id="bgCropOptions" class="group hidden" style="border-right:none; gap:8px; flex-wrap:wrap;">
      <button type="button" id="btnBgCropRect" class="style-preview-btn active">${renderIcon('crop', 16)}<span data-i18n="bgCropRect">矩形</span></button>
      <button type="button" id="btnBgCropFree" class="style-preview-btn">${renderIcon('lasso_select', 16)}<span data-i18n="bgCropFree">不規則</span></button>
      <div id="bgCropRatios" class="group" style="border-right:1px solid var(--border); padding-right:8px; gap:4px;">
        <button type="button" class="style-preview-btn active" data-ratio="free" style="font-size:12px; padding:3px 8px;" data-i18n="ratioFree">自訂</button>
        <button type="button" class="style-preview-btn" data-ratio="1:1" style="font-size:12px; padding:3px 8px;">1:1</button>
        <button type="button" class="style-preview-btn" data-ratio="4:3" style="font-size:12px; padding:3px 8px;">4:3</button>
        <button type="button" class="style-preview-btn" data-ratio="3:4" style="font-size:12px; padding:3px 8px;">3:4</button>
        <button type="button" class="style-preview-btn" data-ratio="16:9" style="font-size:12px; padding:3px 8px;">16:9</button>
        <button type="button" class="style-preview-btn" data-ratio="9:16" style="font-size:12px; padding:3px 8px;">9:16</button>
      </div>
      <button type="button" id="btnBgCropApply" class="primary" style="padding:4px 10px; font-size:12px;">${renderIcon('check', 16)}<span data-i18n="applyCrop">套用裁切</span></button>
      <button type="button" id="btnBgCropCancel" class="style-preview-btn" style="font-size:12px; padding:4px 8px;" data-i18n="cancel">取消</button>
      <button type="button" id="btnBgCropReset" class="style-preview-btn hidden" style="font-size:12px; padding:4px 8px;">${renderIcon('restart_alt', 15)}<span data-i18n="cropReset">還原原圖</span></button>
      <div style="width:1px; height:18px; background:var(--border); margin:0 2px;"></div>
      <button type="button" id="btnRotateLeft" class="style-preview-btn" style="font-size:12px; padding:4px 8px;">${renderIcon('rotate_left', 16)}<span data-i18n="rotateLeft">左轉 90°</span></button>
      <button type="button" id="btnRotateRight" class="style-preview-btn" style="font-size:12px; padding:4px 8px;">${renderIcon('rotate_right', 16)}<span data-i18n="rotateRight">右轉 90°</span></button>
      <button type="button" id="btnAddBorder" class="style-preview-btn" data-i18n-title="addBorderTitle" title="四週延伸白邊（方便在圖片外圍寫字標註）" style="font-size:12px; padding:4px 8px;">${renderIcon('add', 16)}<span data-i18n="addBorder">加白邊</span></button>
    </div>

    <div class="hint" id="hintText">可拖曳圖片或 .goodshot 到此，或按 Ctrl+V 貼上截圖</div>
  </div>

  <div class="canvas-wrap" id="canvasWrap">
    <div id="freehandCropBar" class="freehand-crop-bar hidden" role="toolbar">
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
        <span id="paperPreviewDims" style="font-size:11px; color:var(--muted);">920 × 520 px</span>
      </div>
      <div class="modal-row">
        <span data-i18n="paperPatternLabel">紙張樣式</span>
        <div class="modal-grid" id="paperPatternGroup" style="grid-template-columns:repeat(4, 1fr);">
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
          <button type="button" class="paper-pattern-card" data-pattern="transparent">
            <svg class="paper-thumb" viewBox="0 0 64 44">
              <rect width="64" height="44" fill="#1e293b"/>
              <path d="M0 0h16v11H0zm32 0h16v11H32zM16 11h16v11H16zm32 0h16v11H48zM0 22h16v11H0zm32 0h16v11H32zM16 33h16v11H16zm32 0h16v11H48z" fill="#334155"/>
            </svg>
            <span data-i18n="paperTransparent">透明（簽名）</span>
          </button>
        </div>
      </div>
      <div class="modal-row">
        <span data-i18n="paperSizeLabel">畫紙尺寸</span>
        <select id="paperSizeSelect" class="ui-select">
          <option value="920x520">預設畫布 (920 × 520)</option>
          <option value="750x1200" data-i18n="paperSizeMobile">手機直向 (750 × 1200)</option>
          <option value="600x260">簽名板 (600 × 260)</option>
          <option value="794x1123">A4 直式計算紙 (794 × 1123)</option>
          <option value="1123x794">A4 橫式計算紙 (1123 × 794)</option>
          <option value="1280x720">寬螢幕 16:9 (1280 × 720)</option>
        </select>
      </div>
      <div class="modal-row">
        <span data-i18n="paperBgSpacingLabel">紙張底色 & 格距</span>
        <div style="display:flex; gap:8px; align-items:center;">
          <select id="paperBgSelect" class="ui-select" style="flex:1;">
            <option value="#ffffff">純白 (#FFFFFF)</option>
            <option value="#fefce8">護眼米黃 (#FEFCE8)</option>
          </select>
          <select id="paperSpacingSelect" class="ui-select">
            <option value="20">細格 (20px)</option>
            <option value="28" selected>標準 (28px)</option>
            <option value="36">大格 (36px)</option>
          </select>
        </div>
      </div>
      <div class="modal-actions">
        <button type="button" id="btnPaperCancel" class="style-preview-btn" data-i18n="cancel">取消</button>
        <button type="button" id="btnPaperConfirm" class="primary" data-i18n="paperCreate">建立畫紙</button>
      </div>
    </div>
  </div>

  <!-- 操作說明 Modal -->
  <div id="helpModal" class="modal-backdrop hidden">
    <div class="modal-card" style="max-width:500px;">
      <h3 class="modal-title" data-i18n="helpModalTitle">GoodShot 操作說明與快捷鍵</h3>
      <div class="modal-row" style="gap:4px;">
        <strong style="color:var(--text);" data-i18n="helpQuickStartTitle">快速上手</strong>
        <span data-i18n="helpQuickStart1"></span>
        <span data-i18n="helpQuickStart2"></span>
        <span data-i18n="helpQuickStart3"></span>
      </div>
      <div class="modal-row">
        <strong style="color:var(--text);" data-i18n="helpShortcutsTitle">常用快捷鍵</strong>
        <div class="shortcut-grid">
          <div class="shortcut-item"><span>Select / Move</span><span class="kbd">V</span></div>
          <div class="shortcut-item"><span>Lasso</span><span class="kbd">Q</span></div>
          <div class="shortcut-item"><span>Arrow</span><span class="kbd">A</span></div>
          <div class="shortcut-item"><span>Rect / Circle / Line</span><span class="kbd">R / O / L</span></div>
          <div class="shortcut-item"><span>Text / Step / Pen</span><span class="kbd">T / N / P</span></div>
          <div class="shortcut-item"><span>Mask / Eraser</span><span class="kbd">M / E</span></div>
          <div class="shortcut-item"><span>Undo / Redo</span><span class="kbd">Ctrl+Z / Y</span></div>
          <div class="shortcut-item"><span>Duplicate / Layer</span><span class="kbd">Ctrl+D / ] [</span></div>
          <div class="shortcut-item"><span>Pan Canvas</span><span class="kbd">Space + Drag</span></div>
          <div class="shortcut-item"><span>Zoom</span><span class="kbd">Ctrl + Wheel</span></div>
        </div>
        <span style="font-size:11px; margin-top:4px;" data-i18n="helpShortcutsTip"></span>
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
  <div id="toast" class="toast hidden"></div>
`;
}
