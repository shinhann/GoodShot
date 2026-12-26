import './styles/main.css';
import type {
  AnnotationObject,
  ArrowStyle,
  BgCropMode,
  Bounds,
  ImageCropMode,
  ImageObject,
  MaskShape,
  MaskType,
  PaperPattern,
  PenMode,
  Point,
  ShapeKind,
  StepStyle,
  TextStyle,
  ToolType
} from './types/editor';
import { getContrastStroke, getContrastText, uid } from './core/colors';
import { fitBgCropBoxToRatio, hitTestBgCrop, parseCropRatio } from './core/CropManager';
import { buildExportCanvas, exportCanvasAsPdf, exportCanvasDataUrl } from './core/Exporter';
import { HistoryManager } from './core/HistoryManager';
import { getGroupBounds, getObjectBounds, hitTest, hitTestSelectedUI } from './core/HitTest';
import {
  bringForward,
  bringToFront,
  duplicateAnnotation,
  sendBackward,
  sendToBack
} from './core/LayerManager';
import { createPaperImage, renderPaperToCanvas } from './core/PaperGenerator';
import {
  deserializeProject,
  loadAutoDraft,
  saveAutoDraft,
  serializeProject,
  type GoodShotProjectFile
} from './core/ProjectStorage';
import { isEmbedMode, listenEmbedLoad, sendEmbedSave } from './core/EmbedBridge';
import { renderScene } from './core/Renderer';
import {
  computePinchZoomScroll,
  computeSizePresets,
  downscaleImageIfNeeded,
  getScreenUiScale,
  type SizePresets
} from './core/ViewportMath';
import { createTranslator, getSavedLocale, saveLocale } from './i18n';
import { ensureLocaleFontsLoaded, getLocaleFonts, loadCanvasFont } from './i18n/fonts';
import { LOCALE_LABELS, type Locale, type TranslationKey } from './i18n/locales';
import { renderIcon } from './ui/icons';
import { captureScreenToImage, isScreenCaptureSupported } from './core/ScreenCapture';
import { isWebcamSupported, openWebcamCaptureModal } from './core/WebcamCapture';
import { createStartScreen } from './ui/StartScreen';
import { createMobileHud } from './ui/MobileHud';
import { createTrashZone } from './ui/TrashZone';
import { createObjectContextMenu } from './ui/ObjectContextMenu';

let currentLocale: Locale = getSavedLocale();
let t = createTranslator(currentLocale);

const app = document.getElementById('app');
if (!app) throw new Error('Missing #app container');

app.innerHTML = `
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

// DOM References
const canvas = document.getElementById('canvas') as HTMLCanvasElement;
const ctx = canvas.getContext('2d')!;
const canvasWrap = document.getElementById('canvasWrap') as HTMLDivElement;
const textOverlay = document.getElementById('textOverlay') as HTMLTextAreaElement;
const toast = document.getElementById('toast') as HTMLDivElement;

const btnUpload = document.getElementById('btnUpload') as HTMLButtonElement;
const fileInput = document.getElementById('fileInput') as HTMLInputElement;
const btnNewPaper = document.getElementById('btnNewPaper') as HTMLButtonElement;
const btnWebcam = document.getElementById('btnWebcam') as HTMLButtonElement;
const btnScreenCapture = document.getElementById('btnScreenCapture') as HTMLButtonElement;
const btnBgCrop = document.getElementById('btnBgCrop') as HTMLButtonElement;
const btnRotateLeft = document.getElementById('btnRotateLeft') as HTMLButtonElement;
const btnRotateRight = document.getElementById('btnRotateRight') as HTMLButtonElement;
const btnAddBorder = document.getElementById('btnAddBorder') as HTMLButtonElement;
const toolButtons = document.querySelectorAll<HTMLButtonElement>('#toolButtons button[data-tool]');
const btnInsertImage = document.getElementById('btnInsertImage') as HTMLButtonElement;
const insertImageInput = document.getElementById('insertImageInput') as HTMLInputElement;

const colorSwatches = document.querySelectorAll<HTMLElement>('.swatch');
const btnMoreColors = document.getElementById('btnMoreColors') as HTMLButtonElement;
const colorPopover = document.getElementById('colorPopover') as HTMLDivElement;
const colorPicker = document.getElementById('colorPicker') as HTMLInputElement;
const customColorWrap = document.getElementById('customColorWrap') as HTMLLabelElement;
const btnUndo = document.getElementById('btnUndo') as HTMLButtonElement;
const btnRedo = document.getElementById('btnRedo') as HTMLButtonElement;
const btnDelete = document.getElementById('btnDelete') as HTMLButtonElement;
const btnZoomOut = document.getElementById('btnZoomOut') as HTMLButtonElement;
const btnZoomLabel = document.getElementById('btnZoomLabel') as HTMLButtonElement;
const zoomLabelText = document.getElementById('zoomLabelText') as HTMLSpanElement;
const btnZoomIn = document.getElementById('btnZoomIn') as HTMLButtonElement;
const canvasStage = document.querySelector('.canvas-stage') as HTMLDivElement;
const btnShare = document.getElementById('btnShare') as HTMLButtonElement;
const shareMenu = document.getElementById('shareMenu') as HTMLDivElement;
const btnCopyImage = document.getElementById('btnCopyImage') as HTMLButtonElement;
const btnDownloadPng = document.getElementById('btnDownloadPng') as HTMLButtonElement;
const btnDownloadJpg = document.getElementById('btnDownloadJpg') as HTMLButtonElement;
const btnDownloadWebp = document.getElementById('btnDownloadWebp') as HTMLButtonElement;
const btnDownloadPdf = document.getElementById('btnDownloadPdf') as HTMLButtonElement;
const btnSaveProject = document.getElementById('btnSaveProject') as HTMLButtonElement;
const btnHelp = document.getElementById('btnHelp') as HTMLButtonElement;
const helpModal = document.getElementById('helpModal') as HTMLDivElement;
const btnHelpClose = document.getElementById('btnHelpClose') as HTMLButtonElement;
const localeSelect = document.getElementById('localeSelect') as HTMLSelectElement;
const btnCopyBase64 = document.getElementById('btnCopyBase64') as HTMLButtonElement;
const btnClear = document.getElementById('btnClear') as HTMLButtonElement;

const layerOptions = document.getElementById('layerOptions') as HTMLDivElement;
const btnLayerTop = document.getElementById('btnLayerTop') as HTMLButtonElement;
const btnLayerUp = document.getElementById('btnLayerUp') as HTMLButtonElement;
const btnLayerDown = document.getElementById('btnLayerDown') as HTMLButtonElement;
const btnLayerDuplicate = document.getElementById('btnLayerDuplicate') as HTMLButtonElement;
const btnLayerBottom = document.getElementById('btnLayerBottom') as HTMLButtonElement;

const arrowOptions = document.getElementById('arrowOptions') as HTMLDivElement;
const arrowStyleButtons = document.querySelectorAll<HTMLButtonElement>('#arrowOptions .style-preview-btn[data-arrow-style]');
const arrowPreviewTapered = document.getElementById('arrowPreviewTapered') as unknown as SVGSVGElement;
const arrowPreviewRounded = document.getElementById('arrowPreviewRounded') as unknown as SVGSVGElement;
const arrowWidthInput = document.getElementById('arrowWidth') as HTMLInputElement;
const arrowWidthVal = document.getElementById('arrowWidthVal') as HTMLSpanElement;
const btnArrowShadow = document.getElementById('btnArrowShadow') as HTMLButtonElement;

const shapeOptions = document.getElementById('shapeOptions') as HTMLDivElement;
const shapeKindButtons = document.querySelectorAll<HTMLButtonElement>('#shapeOptions .style-preview-btn[data-shape-kind]');
const shapeStrokeWidthInput = document.getElementById('shapeStrokeWidth') as HTMLInputElement;
const shapeStrokeWidthVal = document.getElementById('shapeStrokeWidthVal') as HTMLSpanElement;
const shapeRadiusWrap = document.getElementById('shapeRadiusWrap') as HTMLDivElement;
const shapeRadiusInput = document.getElementById('shapeRadius') as HTMLInputElement;
const shapeRadiusVal = document.getElementById('shapeRadiusVal') as HTMLSpanElement;
const btnShapeDashed = document.getElementById('btnShapeDashed') as HTMLButtonElement;
const btnShapeShadow = document.getElementById('btnShapeShadow') as HTMLButtonElement;
const btnShapeSpotlight = document.getElementById('btnShapeSpotlight') as HTMLButtonElement;
const spotlightOpacityWrap = document.getElementById('spotlightOpacityWrap') as HTMLDivElement;
const spotlightOpacityInput = document.getElementById('spotlightOpacity') as HTMLInputElement;
const spotlightOpacityVal = document.getElementById('spotlightOpacityVal') as HTMLSpanElement;

const textOptions = document.getElementById('textOptions') as HTMLDivElement;
const textStyleButtons = document.querySelectorAll<HTMLButtonElement>('#textOptions .style-preview-btn[data-text-style]');
const textPreviewCapsule = document.getElementById('textPreviewCapsule') as HTMLSpanElement;
const textPreviewOutline = document.getElementById('textPreviewOutline') as HTMLSpanElement;
const fontFamilySelect = document.getElementById('fontFamilySelect') as HTMLSelectElement;
const fontSizeInput = document.getElementById('fontSize') as HTMLInputElement;
const fontSizeVal = document.getElementById('fontSizeVal') as HTMLSpanElement;
const btnTextShadow = document.getElementById('btnTextShadow') as HTMLButtonElement;

const stepOptions = document.getElementById('stepOptions') as HTMLDivElement;
const stepStyleButtons = document.querySelectorAll<HTMLButtonElement>('#stepOptions .style-preview-btn');
const stepPreviewCircle = document.getElementById('stepPreviewCircle') as HTMLSpanElement;
const stepPreviewCircled = document.getElementById('stepPreviewCircled') as HTMLSpanElement;
const stepNextNumInput = document.getElementById('stepNextNum') as HTMLInputElement;
const stepSizeInput = document.getElementById('stepSize') as HTMLInputElement;
const stepSizeVal = document.getElementById('stepSizeVal') as HTMLSpanElement;

const emojiOptions = document.getElementById('emojiOptions') as HTMLDivElement;
const emojiButtons = document.querySelectorAll<HTMLButtonElement>('#emojiOptions .emoji-item');
const btnMoreEmoji = document.getElementById('btnMoreEmoji') as HTMLButtonElement;
const emojiPopover = document.getElementById('emojiPopover') as HTMLDivElement;
const moreEmojiGrid = document.getElementById('moreEmojiGrid') as HTMLDivElement;
const emojiSizeInput = document.getElementById('emojiSize') as HTMLInputElement;
const emojiSizeVal = document.getElementById('emojiSizeVal') as HTMLSpanElement;

const penOptions = document.getElementById('penOptions') as HTMLDivElement;
const penModeButtons = document.querySelectorAll<HTMLButtonElement>('#penOptions .style-preview-btn');
const penWidthInput = document.getElementById('penWidth') as HTMLInputElement;
const penWidthVal = document.getElementById('penWidthVal') as HTMLSpanElement;
const highlighterHint = document.getElementById('highlighterHint') as HTMLSpanElement;

const maskOptions = document.getElementById('maskOptions') as HTMLDivElement;
const maskTypeButtons = document.querySelectorAll<HTMLButtonElement>('#maskOptions .style-preview-btn[data-mask-type]');
const maskShapeButtons = document.querySelectorAll<HTMLButtonElement>('#maskOptions .style-preview-btn[data-mask-shape]');
const maskStrengthInput = document.getElementById('maskStrength') as HTMLInputElement;
const maskStrengthVal = document.getElementById('maskStrengthVal') as HTMLSpanElement;

const imageOptions = document.getElementById('imageOptions') as HTMLDivElement;
const btnCropRect = document.getElementById('btnCropRect') as HTMLButtonElement;
const btnCropFree = document.getElementById('btnCropFree') as HTMLButtonElement;
const btnCropReset = document.getElementById('btnCropReset') as HTMLButtonElement;
const btnImgRotateLeft = document.getElementById('btnImgRotateLeft') as HTMLButtonElement;
const btnImgRotateRight = document.getElementById('btnImgRotateRight') as HTMLButtonElement;
const cropModeHint = document.getElementById('cropModeHint') as HTMLSpanElement;

const bgCropOptions = document.getElementById('bgCropOptions') as HTMLDivElement;
const btnBgCropRect = document.getElementById('btnBgCropRect') as HTMLButtonElement;
const btnBgCropFree = document.getElementById('btnBgCropFree') as HTMLButtonElement;
const bgCropRatios = document.getElementById('bgCropRatios') as HTMLDivElement;
const bgCropRatioButtons = document.querySelectorAll<HTMLButtonElement>('#bgCropRatios .style-preview-btn');
const btnBgCropApply = document.getElementById('btnBgCropApply') as HTMLButtonElement;
const btnBgCropCancel = document.getElementById('btnBgCropCancel') as HTMLButtonElement;
const btnBgCropReset = document.getElementById('btnBgCropReset') as HTMLButtonElement;

const paperModal = document.getElementById('paperModal') as HTMLDivElement;
const paperPatternButtons = document.querySelectorAll<HTMLButtonElement>('#paperPatternGroup button');
const paperSizeSelect = document.getElementById('paperSizeSelect') as HTMLSelectElement;
const paperBgSelect = document.getElementById('paperBgSelect') as HTMLSelectElement;
const paperSpacingSelect = document.getElementById('paperSpacingSelect') as HTMLSelectElement;
const btnPaperCancel = document.getElementById('btnPaperCancel') as HTMLButtonElement;
const btnPaperConfirm = document.getElementById('btnPaperConfirm') as HTMLButtonElement;

const draftBanner = document.getElementById('draftBanner') as HTMLDivElement;
const btnRestoreDraft = document.getElementById('btnRestoreDraft') as HTMLButtonElement;
const btnDismissDraft = document.getElementById('btnDismissDraft') as HTMLButtonElement;

// State
let currentTool: ToolType = 'select';
let currentColor = '#ef4444';
let currentArrowStyle: ArrowStyle = 'tapered';
let currentArrowShadow = true;
let currentShapeKind: ShapeKind = 'rect';
let currentShapeDashed = false;
let currentShapeShadow = true;
let currentShapeSpotlight = false;
let currentTextStyle: TextStyle = 'capsule';
let currentTextShadow = true;
let currentFontFamily = getLocaleFonts(currentLocale)[0].value;
let currentStepStyle: StepStyle = 'circle';
let currentEmoji = '✅';
let currentMaskType: MaskType = 'mosaic';
let currentMaskShape: MaskShape = 'rect';
let currentPenMode: PenMode = 'pen';
let selectedPaperPattern: PaperPattern = 'grid';

let bgImage: HTMLImageElement | null = null;
let origBgImage: HTMLImageElement | null = null;
let paperMode = false;
let objects: AnnotationObject[] = [];
const historyManager = new HistoryManager(40);
let selectedId: string | null = null;
let selectedIds: string[] = [];
let clipboardObj: AnnotationObject | null = null;
let pendingDraft: GoodShotProjectFile | null = null;
let draftTimer: number | undefined;

let imageCropMode: ImageCropMode = null;
let isCroppingImage = false;
let cropRectStart: Point | null = null;
let cropRectCurrent: Point | null = null;
let cropPoints: Point[] = [];

let isBgCropping = false;
let bgCropMode: BgCropMode = 'rect';
let bgCropRatio = 'free';
let bgCropBox: Bounds = { x: 0, y: 0, w: 0, h: 0 };
let bgCropDragHandle: string | null = null;
let bgCropDragStart: Point | null = null;
let bgCropBoxOrig: Bounds | null = null;
let bgCropFreePoints: Point[] = [];
let isDrawingBgCropFree = false;

let isDrawing = false;
let isDragging = false;
let dragMode: string | null = null;
let dragStart: Point | null = null;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let dragOrig: any = null;
let activeObj: AnnotationObject | null = null;
let lassoPoints: Point[] = [];
let editingTextId: string | null = null;
let toastTimer: number | undefined;

const isCoarsePointer = typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches;
let currentPresets: SizePresets = computeSizePresets(920, 520);

function getUiScale(): number {
  return getScreenUiScale(getCurrentRenderedScale(), isCoarsePointer);
}

function getHitScale(): number {
  return getUiScale();
}

function applyCanvasPresets(w: number, h: number): void {
  currentPresets = computeSizePresets(w, h);
  fontSizeInput.max = String(Math.max(240, currentPresets.text[2] * 3));
  fontSizeInput.value = String(currentPresets.text[1]);
  fontSizeVal.textContent = fontSizeInput.value;

  arrowWidthInput.max = String(Math.max(60, currentPresets.arrow[2] * 2));
  arrowWidthInput.value = String(currentPresets.arrow[1]);
  arrowWidthVal.textContent = arrowWidthInput.value;

  shapeStrokeWidthInput.max = String(Math.max(32, currentPresets.shape[2] * 2));
  shapeStrokeWidthInput.value = String(currentPresets.shape[1]);
  shapeStrokeWidthVal.textContent = shapeStrokeWidthInput.value;

  stepSizeInput.max = String(Math.max(160, currentPresets.step[2] * 2));
  stepSizeInput.value = String(currentPresets.step[1]);
  stepSizeVal.textContent = stepSizeInput.value;

  emojiSizeInput.max = String(Math.max(160, currentPresets.emoji[2] * 2));
  emojiSizeInput.value = String(currentPresets.emoji[1]);
  emojiSizeVal.textContent = emojiSizeInput.value;

  if (currentPenMode === 'highlighter') {
    penWidthInput.max = String(Math.max(48, currentPresets.highlighter[2] * 2));
    penWidthInput.value = String(currentPresets.highlighter[1]);
  } else {
    penWidthInput.max = String(Math.max(24, currentPresets.pen[2] * 2));
    penWidthInput.value = String(currentPresets.pen[1]);
  }
  penWidthVal.textContent = penWidthInput.value;
}

let zoomScale: number | null = null;
const ZOOM_STEPS = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 2, 3];
let isPinching = false;
let pinchMode: 'canvas' | 'object' = 'canvas';
let pinchStartDist = 0;
let pinchStartAngle = 0;
let pinchStartScale = 1;
let pinchLastMid = { x: 0, y: 0 };
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let pinchObjOrig: any = null;

function getTouchDist(touches: TouchList): number {
  const dx = touches[0].clientX - touches[1].clientX;
  const dy = touches[0].clientY - touches[1].clientY;
  return Math.hypot(dx, dy);
}

function getTouchMid(touches: TouchList): Point {
  return {
    x: (touches[0].clientX + touches[1].clientX) / 2,
    y: (touches[0].clientY + touches[1].clientY) / 2
  };
}

function getTouchAngle(touches: TouchList): number {
  return Math.atan2(touches[1].clientY - touches[0].clientY, touches[1].clientX - touches[0].clientX);
}

function applyZoom(): void {
  if (zoomScale === null) {
    canvas.classList.remove('zoomed');
    canvasStage.classList.remove('zoomed');
    canvas.style.width = '';
    canvas.style.height = '';
    zoomLabelText.textContent = '符合視窗';
  } else {
    canvas.classList.add('zoomed');
    canvasStage.classList.add('zoomed');
    canvas.style.width = `${Math.round(canvas.width * zoomScale)}px`;
    canvas.style.height = `${Math.round(canvas.height * zoomScale)}px`;
    zoomLabelText.textContent = `${Math.round(zoomScale * 100)}%`;
  }
}

function getCurrentRenderedScale(): number {
  const rect = canvas.getBoundingClientRect();
  return canvas.width > 0 ? rect.width / canvas.width : 1;
}

function showToast(msg: string): void {
  toast.textContent = msg;
  toast.classList.remove('hidden');
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.add('hidden'), 2000);
}

function scheduleAutoDraft(): void {
  window.clearTimeout(draftTimer);
  draftTimer = window.setTimeout(() => {
    const data = serializeProject({
      canvasWidth: canvas.width,
      canvasHeight: canvas.height,
      paperMode,
      bgImage,
      origBgImage,
      objects
    });
    saveAutoDraft(data).catch(() => {});
  }, 600);
}

function updateHistoryButtons(): void {
  btnUndo.disabled = !historyManager.canUndo;
  btnRedo.disabled = !historyManager.canRedo;
  mobileHud?.setHistoryState(historyManager.canUndo, historyManager.canRedo);
}

function saveHistory(): void {
  historyManager.push({
    objects,
    bgImage,
    canvasWidth: canvas.width,
    canvasHeight: canvas.height,
    paperMode
  });
  updateHistoryButtons();
  scheduleAutoDraft();
}

function restoreUndo(): void {
  const prev = historyManager.undo({
    objects,
    bgImage,
    canvasWidth: canvas.width,
    canvasHeight: canvas.height,
    paperMode
  });
  if (!prev) return;
  objects = prev.objects;
  bgImage = prev.bgImage;
  paperMode = prev.paperMode;
  canvas.width = prev.canvasWidth;
  canvas.height = prev.canvasHeight;
  selectedId = null;
  selectedIds = [];
  updateHistoryButtons();
  applyZoom();
  updateSubbar();
  render();
  scheduleAutoDraft();
  showToast('已復原');
}

function restoreRedo(): void {
  const next = historyManager.redo({
    objects,
    bgImage,
    canvasWidth: canvas.width,
    canvasHeight: canvas.height,
    paperMode
  });
  if (!next) return;
  objects = next.objects;
  bgImage = next.bgImage;
  paperMode = next.paperMode;
  canvas.width = next.canvasWidth;
  canvas.height = next.canvasHeight;
  selectedId = null;
  selectedIds = [];
  updateHistoryButtons();
  applyZoom();
  updateSubbar();
  render();
  scheduleAutoDraft();
  showToast('已重做');
}

function getMousePos(e: PointerEvent | MouseEvent): Point {
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;
  return {
    x: (e.clientX - rect.left) * scaleX,
    y: (e.clientY - rect.top) * scaleY
  };
}

function shouldShowDeleteHandle(): boolean {
  return window.innerWidth >= 768;
}

function render(targetCtx: CanvasRenderingContext2D = ctx, includeSelection = true): void {
  canvas.classList.toggle('signature-paper', paperMode && !bgImage);
  renderScene(
    targetCtx,
    {
      bgImage,
      uiScale: includeSelection ? getUiScale() : 1,
      showDeleteHandle: shouldShowDeleteHandle(),
      objects,
      activeObj,
      selectedId,
      selectedIds,
      currentTool,
      lassoPoints,
      isCroppingImage,
      imageCropMode,
      cropRectStart,
      cropRectCurrent,
      cropPoints,
      isBgCropping,
      bgCropMode,
      bgCropBox,
      bgCropFreePoints
    },
    includeSelection
  );
}

function updatePreviews(): void {
  const stroke = getContrastStroke(currentColor);
  const textCol = getContrastText(currentColor);

  arrowPreviewTapered.innerHTML = `
    <path d="M4 9 Q4 7.5 6 7.5 L28 6 L28 2.5 L41 9 L28 15.5 L28 12 L6 10.5 Q4 10.5 4 9 Z"
      fill="${currentColor}" stroke="${stroke}" stroke-width="1.4" stroke-linejoin="round" />
  `;
  arrowPreviewRounded.innerHTML = `
    <path d="M5 9 L37 9 M28 3 L38 9 L28 15"
      fill="none" stroke="${stroke}" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M5 9 L37 9 M28 3 L38 9 L28 15"
      fill="none" stroke="${currentColor}" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>
  `;

  stepPreviewCircle.style.background = currentColor;
  stepPreviewCircle.style.color = textCol;
  stepPreviewCircle.style.border = `1.5px solid ${stroke}`;
  stepPreviewCircled.style.color = currentColor;
  stepPreviewCircled.style.textShadow = `0 0 2px ${stroke}`;

  textPreviewCapsule.style.background = currentColor;
  textPreviewCapsule.style.color = textCol;
  textPreviewCapsule.style.border = `1.5px solid ${stroke}`;
  textPreviewCapsule.style.fontFamily = currentFontFamily;

  textPreviewOutline.style.color = currentColor;
  textPreviewOutline.style.textShadow = `-1px -1px 0 ${stroke}, 1px -1px 0 ${stroke}, -1px 1px 0 ${stroke}, 1px 1px 0 ${stroke}`;
  textPreviewOutline.style.fontFamily = currentFontFamily;
}

function setTool(tool: ToolType): void {
  if (isBgCropping) {
    isBgCropping = false;
    btnBgCrop.classList.remove('active');
  }
  if (editingTextId) closeTextEditor(true);
  currentTool = tool;
  imageCropMode = null;
  toolButtons.forEach((btn) => btn.classList.toggle('active', btn.dataset.tool === tool));
  if (tool !== 'select' && tool !== 'lasso') {
    selectedId = null;
    selectedIds = [];
  }
  emojiPopover.classList.add('hidden');
  mobileHud?.setActiveTool(tool);
  updateSubbar();
  render();
}

function updateSubbar(): void {
  const sel = objects.find((o) => o.id === selectedId);
  btnDelete.disabled = !selectedId && selectedIds.length === 0;

  layerOptions.classList.toggle('hidden', !sel || isBgCropping);
  arrowOptions.classList.add('hidden');
  shapeOptions.classList.add('hidden');
  textOptions.classList.add('hidden');
  stepOptions.classList.add('hidden');
  emojiOptions.classList.add('hidden');
  penOptions.classList.add('hidden');
  maskOptions.classList.add('hidden');
  imageOptions.classList.add('hidden');
  bgCropOptions.classList.add('hidden');

  if (!sel || sel.type !== 'image') imageCropMode = null;

  if (isBgCropping) {
    bgCropOptions.classList.remove('hidden');
    btnBgCropRect.classList.toggle('active', bgCropMode === 'rect');
    btnBgCropFree.classList.toggle('active', bgCropMode === 'free');
    bgCropRatios.classList.toggle('hidden', bgCropMode !== 'rect');
    bgCropRatioButtons.forEach((b) => b.classList.toggle('active', b.dataset.ratio === bgCropRatio));
    btnBgCropReset.classList.toggle('hidden', !origBgImage || origBgImage === bgImage);
    return;
  }

  if (currentTool === 'arrow' || (sel && sel.type === 'arrow')) {
    arrowOptions.classList.remove('hidden');
    const st = sel && sel.type === 'arrow' ? sel.style : currentArrowStyle;
    arrowStyleButtons.forEach((b) => b.classList.toggle('active', b.dataset.arrowStyle === st));
    const sh = sel && sel.type === 'arrow' ? sel.shadow !== false : currentArrowShadow;
    btnArrowShadow.classList.toggle('active', sh);
    if (sel && sel.type === 'arrow') {
      arrowWidthInput.value = String(sel.width ?? 8);
      arrowWidthVal.textContent = String(sel.width ?? 8);
    }
  } else if (currentTool === 'shape' || (sel && sel.type === 'shape')) {
    shapeOptions.classList.remove('hidden');
    const sk = sel && sel.type === 'shape' ? sel.shape : currentShapeKind;
    shapeKindButtons.forEach((b) => b.classList.toggle('active', b.dataset.shapeKind === sk));
    shapeRadiusWrap.classList.toggle('hidden', sk !== 'roundRect');
    const dashed = sel && sel.type === 'shape' ? sel.dashed : currentShapeDashed;
    const shadow = sel && sel.type === 'shape' ? sel.shadow : currentShapeShadow;
    const spotlight = sel && sel.type === 'shape' ? sel.spotlight : currentShapeSpotlight;
    btnShapeDashed.classList.toggle('active', dashed);
    btnShapeShadow.classList.toggle('active', shadow);
    btnShapeSpotlight.classList.toggle('hidden', sk === 'line');
    btnShapeSpotlight.classList.toggle('active', spotlight);
    spotlightOpacityWrap.classList.toggle('hidden', sk === 'line' || !spotlight);
    if (sel && sel.type === 'shape') {
      shapeStrokeWidthInput.value = String(sel.strokeWidth);
      shapeStrokeWidthVal.textContent = String(sel.strokeWidth);
      shapeRadiusInput.value = String(sel.borderRadius || 18);
      shapeRadiusVal.textContent = String(sel.borderRadius || 18);
      const op = Math.round((sel.spotlightOpacity || 0.55) * 100);
      spotlightOpacityInput.value = String(op);
      spotlightOpacityVal.textContent = `${op}%`;
    }
  } else if (currentTool === 'text' || (sel && sel.type === 'text')) {
    textOptions.classList.remove('hidden');
    const st = sel && sel.type === 'text' ? sel.style : currentTextStyle;
    textStyleButtons.forEach((b) => b.classList.toggle('active', b.dataset.textStyle === st));
    btnTextShadow.classList.toggle('active', sel && sel.type === 'text' ? sel.shadow !== false : currentTextShadow);
    if (sel && sel.type === 'text') {
      fontSizeInput.value = String(sel.fontSize);
      fontSizeVal.textContent = String(sel.fontSize);
      fontFamilySelect.value = sel.fontFamily || currentFontFamily;
    } else {
      fontFamilySelect.value = currentFontFamily;
    }
  } else if (currentTool === 'step' || (sel && sel.type === 'step')) {
    stepOptions.classList.remove('hidden');
    const st = sel && sel.type === 'step' ? sel.style : currentStepStyle;
    stepStyleButtons.forEach((b) => b.classList.toggle('active', b.dataset.stepStyle === st));
    if (sel && sel.type === 'step') {
      stepSizeInput.value = String(sel.size);
      stepSizeVal.textContent = String(sel.size);
    }
  } else if (currentTool === 'emoji' || (sel && sel.type === 'emoji')) {
    emojiOptions.classList.remove('hidden');
    if (sel && sel.type === 'emoji') {
      emojiSizeInput.value = String(Math.round(sel.size));
      emojiSizeVal.textContent = String(Math.round(sel.size));
    }
  } else if (currentTool === 'pen') {
    penOptions.classList.remove('hidden');
    penModeButtons.forEach((b) => b.classList.toggle('active', b.dataset.penMode === currentPenMode));
    highlighterHint.classList.toggle('hidden', currentPenMode !== 'highlighter');
    if (currentPenMode === 'highlighter') {
      penWidthInput.min = '12';
      penWidthInput.max = '48';
      if (Number(penWidthInput.value) < 12) {
        penWidthInput.value = '22';
        penWidthVal.textContent = '22';
      }
    } else {
      penWidthInput.min = '2';
      penWidthInput.max = '24';
      if (Number(penWidthInput.value) > 24) {
        penWidthInput.value = '6';
        penWidthVal.textContent = '6';
      }
    }
  } else if (currentTool === 'mask' || (sel && (sel.type === 'mosaic' || sel.type === 'blur'))) {
    maskOptions.classList.remove('hidden');
    const mt = sel && (sel.type === 'mosaic' || sel.type === 'blur') ? sel.type : currentMaskType;
    const sh = sel && (sel.type === 'mosaic' || sel.type === 'blur') ? sel.shape || 'rect' : currentMaskShape;
    maskTypeButtons.forEach((b) => b.classList.toggle('active', b.dataset.maskType === mt));
    maskShapeButtons.forEach((b) => b.classList.toggle('active', b.dataset.maskShape === sh));
    if (sel && (sel.type === 'mosaic' || sel.type === 'blur')) {
      maskStrengthInput.value = String(sel.strength || 14);
      maskStrengthVal.textContent = String(sel.strength || 14);
    }
  } else if (sel && sel.type === 'image') {
    imageOptions.classList.remove('hidden');
    btnCropRect.classList.toggle('active', imageCropMode === 'rect');
    btnCropFree.classList.toggle('active', imageCropMode === 'free');
    btnCropReset.classList.toggle('hidden', !sel.origImg || sel.origImg === sel.img);
    cropModeHint.classList.toggle('hidden', !imageCropMode);
  }
  updatePreviews();
  syncMobileStrip();
}

function openTextEditor(obj: AnnotationObject & { type: 'text' }): void {
  editingTextId = obj.id;
  const rect = canvas.getBoundingClientRect();
  const scaleX = rect.width / canvas.width;
  const scaleY = rect.height / canvas.height;
  textOverlay.value = obj.text || '';
  const maxLeft = Math.max(8, rect.width - 170);
  const maxTop = Math.max(8, rect.height - 54);
  const clampedLeft = Math.max(8, Math.min(maxLeft, obj.x * scaleX));
  const clampedTop = Math.max(8, Math.min(maxTop, obj.y * scaleY));
  textOverlay.style.left = `${clampedLeft}px`;
  textOverlay.style.top = `${clampedTop}px`;
  textOverlay.style.fontSize = `${Math.max(16, obj.fontSize * scaleY)}px`;
  textOverlay.style.fontFamily = obj.fontFamily || currentFontFamily;
  textOverlay.classList.remove('hidden');
  textOverlay.focus();
}

function closeTextEditor(commit: boolean): void {
  if (!editingTextId) return;
  const obj = objects.find((o) => o.id === editingTextId);
  if (obj && obj.type === 'text') {
    if (commit && textOverlay.value.trim()) {
      obj.text = textOverlay.value;
    } else if (!obj.text) {
      objects = objects.filter((o) => o.id !== editingTextId);
      if (selectedId === editingTextId) selectedId = null;
    }
  }
  editingTextId = null;
  textOverlay.classList.add('hidden');
  updateSubbar();
  render();
  scheduleAutoDraft();
}

textOverlay.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    closeTextEditor(true);
  } else if (e.key === 'Escape') {
    e.preventDefault();
    closeTextEditor(false);
  }
});
textOverlay.addEventListener('blur', () => closeTextEditor(true));

canvas.addEventListener('pointerdown', (e) => {
  objContextMenu?.hide();
  if (!isBgCropping && !imageCropMode) {
    document.body.classList.remove('mobile-subbar-open');
  }
  mobileHud?.closePopovers();
  if (editingTextId) {
    closeTextEditor(true);
    return;
  }
  const pos = getMousePos(e);

  if (isBgCropping) {
    if (bgCropMode === 'rect') {
      const hit = hitTestBgCrop(bgCropBox, pos);
      if (hit) {
        bgCropDragHandle = hit.id;
        bgCropDragStart = pos;
        bgCropBoxOrig = { ...bgCropBox };
      }
    } else {
      isDrawingBgCropFree = true;
      bgCropFreePoints = [pos];
      render();
    }
    return;
  }

  if (imageCropMode && selectedId) {
    isCroppingImage = true;
    if (imageCropMode === 'rect') {
      cropRectStart = pos;
      cropRectCurrent = pos;
    } else {
      cropPoints = [pos];
    }
    render();
    return;
  }

  if (currentTool !== 'eraser' && currentTool !== 'pen') {
    const ui = hitTestSelectedUI(
      objects,
      selectedId,
      selectedIds,
      pos,
      getHitScale(),
      shouldShowDeleteHandle()
    );
    if (ui) {
      if (ui.mode === 'group-delete') {
        saveHistory();
        objects = objects.filter((o) => !selectedIds.includes(o.id));
        selectedId = null;
        selectedIds = [];
        updateSubbar();
        render();
        return;
      }
      if (ui.mode === 'group-move' || ui.mode === 'group-resize') {
        saveHistory();
        isDragging = true;
        dragMode = ui.mode;
        dragStart = pos;
        if (ui.mode === 'group-move') trashZone.show();
        const gb = getGroupBounds(objects, selectedIds);
        dragOrig = {
          groupBounds: gb,
          items: selectedIds
            .map((id) => {
              const o = objects.find((item) => item.id === id);
              if (!o) return null;
              if (o.type === 'pen') return { ...o, points: o.points.map((p) => ({ ...p })) };
              return { ...o };
            })
            .filter(Boolean)
        };
        return;
      }
      if (currentTool !== 'lasso' && ui.obj) {
        if (ui.mode === 'delete') {
          saveHistory();
          objects = objects.filter((o) => o.id !== ui.obj!.id);
          selectedId = null;
          selectedIds = selectedIds.filter((id) => id !== ui.obj!.id);
          updateSubbar();
          render();
          return;
        }
        saveHistory();
        isDragging = true;
        dragMode = ui.mode;
        dragStart = pos;
        dragOrig = { ...ui.obj };
        return;
      }
    }
  }

  if (currentTool === 'select') {
    const hit = hitTest(objects, pos, getHitScale());
    if (hit) {
      if (checkDoubleTap(hit.obj, pos, e)) return;
      selectedId = hit.obj.id;
      selectedIds = [hit.obj.id];
      isDragging = true;
      dragMode = 'move';
      dragStart = pos;
      dragOrig = hit.obj.type === 'pen' ? { ...hit.obj, points: hit.obj.points.map((p) => ({ ...p })) } : { ...hit.obj };
      saveHistory();
      trashZone.show();
      startLongPress(e.clientX, e.clientY, hit.obj);
    } else {
      lastTapId = null;
      selectedId = null;
      selectedIds = [];
      if (
        zoomScale !== null ||
        canvasWrap.scrollWidth > canvasWrap.clientWidth ||
        canvasWrap.scrollHeight > canvasWrap.clientHeight
      ) {
        isPanningCanvas = true;
        panStartClient = { x: e.clientX, y: e.clientY };
        panStartScroll = { left: canvasWrap.scrollLeft, top: canvasWrap.scrollTop };
        canvasWrap.classList.add('panning-active');
      }
    }
    updateSubbar();
    render();
    return;
  }

  if (currentTool === 'lasso') {
    isDrawing = true;
    lassoPoints = [pos, pos];
    return;
  }

  if (currentTool === 'eraser') {
    const hit = hitTest(objects, pos, getHitScale());
    if (hit) {
      saveHistory();
      objects = objects.filter((o) => o.id !== hit.obj.id);
      if (selectedId === hit.obj.id) selectedId = null;
      updateSubbar();
      render();
    }
    return;
  }

  if (['arrow', 'shape', 'text', 'step', 'emoji'].includes(currentTool)) {
    const hit = hitTest(objects, pos, getHitScale());
    if (hit) {
      if (checkDoubleTap(hit.obj, pos, e)) return;
      selectedId = hit.obj.id;
      selectedIds = [hit.obj.id];
      isDragging = true;
      dragMode = 'move';
      dragStart = pos;
      dragOrig = hit.obj.type === 'pen' ? { ...hit.obj, points: hit.obj.points.map((p) => ({ ...p })) } : { ...hit.obj };
      saveHistory();
      trashZone.show();
      startLongPress(e.clientX, e.clientY, hit.obj);
      updateSubbar();
      render();
      return;
    }
  }

  if (currentTool === 'text') {
    e.preventDefault();
    saveHistory();
    const obj: AnnotationObject = {
      id: uid(),
      type: 'text',
      x: pos.x,
      y: pos.y,
      text: '',
      color: currentColor,
      fontSize: Number(fontSizeInput.value),
      style: currentTextStyle,
      fontFamily: currentFontFamily,
      shadow: currentTextShadow
    };
    objects.push(obj);
    selectedId = obj.id;
    updateSubbar();
    render();
    openTextEditor(obj);
    return;
  }

  if (currentTool === 'step') {
    saveHistory();
    const num = Number(stepNextNumInput.value) || 1;
    const obj: AnnotationObject = {
      id: uid(),
      type: 'step',
      x: pos.x,
      y: pos.y,
      num,
      color: currentColor,
      size: Number(stepSizeInput.value),
      style: currentStepStyle
    };
    objects.push(obj);
    selectedId = obj.id;
    stepNextNumInput.value = String(num + 1);
    updateSubbar();
    render();
    return;
  }

  if (currentTool === 'emoji') {
    saveHistory();
    const obj: AnnotationObject = {
      id: uid(),
      type: 'emoji',
      x: pos.x,
      y: pos.y,
      emoji: currentEmoji,
      size: Number(emojiSizeInput.value)
    };
    objects.push(obj);
    selectedId = obj.id;
    updateSubbar();
    render();
    return;
  }

  if (currentTool === 'arrow') {
    isDrawing = true;
    mobileHud?.setDrawingActive(true);
    activeObj = {
      id: uid(),
      type: 'arrow',
      x1: pos.x,
      y1: pos.y,
      x2: pos.x,
      y2: pos.y,
      color: currentColor,
      style: currentArrowStyle,
      width: Number(arrowWidthInput.value),
      shadow: currentArrowShadow
    };
    return;
  }

  if (currentTool === 'shape') {
    isDrawing = true;
    activeObj = {
      id: uid(),
      type: 'shape',
      shape: currentShapeKind,
      x: pos.x,
      y: pos.y,
      w: 0,
      h: 0,
      color: currentColor,
      strokeWidth: Number(shapeStrokeWidthInput.value),
      dashed: currentShapeDashed,
      borderRadius: Number(shapeRadiusInput.value),
      shadow: currentShapeShadow,
      spotlight: currentShapeKind !== 'line' && currentShapeSpotlight,
      spotlightOpacity: Number(spotlightOpacityInput.value) / 100
    };
    return;
  }

  if (currentTool === 'pen') {
    isDrawing = true;
    const isHL = currentPenMode === 'highlighter';
    const hasHwPressure = !isHL && e.pointerType === 'pen' && e.pressure > 0;
    const initP = hasHwPressure ? e.pressure : 0.55;
    activeObj = {
      id: uid(),
      type: 'pen',
      color: currentColor,
      isHighlighter: isHL,
      width: Number(penWidthInput.value),
      points: [{ x: pos.x, y: pos.y, p: initP, t: performance.now() }]
    };
    return;
  }

  if (currentTool === 'mask') {
    isDrawing = true;
    activeObj = {
      id: uid(),
      type: currentMaskType,
      x: pos.x,
      y: pos.y,
      w: 0,
      h: 0,
      shape: currentMaskShape,
      strength: Number(maskStrengthInput.value)
    };
  }
});

canvas.addEventListener('pointermove', (e) => {
  const pos = getMousePos(e);

  if (isBgCropping) {
    if (bgCropMode === 'free') {
      canvas.style.cursor = 'crosshair';
      if (isDrawingBgCropFree) {
        bgCropFreePoints.push(pos);
        render();
      }
      return;
    }
    if (!bgCropDragHandle || !bgCropDragStart || !bgCropBoxOrig) {
      const hit = hitTestBgCrop(bgCropBox, pos);
      canvas.style.cursor = hit ? hit.cursor : 'default';
      return;
    }
    const dx = pos.x - bgCropDragStart.x;
    const dy = pos.y - bgCropDragStart.y;
    const o = bgCropBoxOrig;
    const cw = canvas.width;
    const ch = canvas.height;
    const minS = 40;
    const ratio = parseCropRatio(bgCropRatio);

    if (bgCropDragHandle === 'move') {
      bgCropBox.x = Math.max(0, Math.min(cw - o.w, o.x + dx));
      bgCropBox.y = Math.max(0, Math.min(ch - o.h, o.y + dy));
    } else {
      let x1 = o.x;
      let y1 = o.y;
      let x2 = o.x + o.w;
      let y2 = o.y + o.h;
      if (bgCropDragHandle.includes('l')) x1 = Math.max(0, Math.min(x2 - minS, o.x + dx));
      if (bgCropDragHandle.includes('r')) x2 = Math.min(cw, Math.max(x1 + minS, o.x + o.w + dx));
      if (bgCropDragHandle.includes('t')) y1 = Math.max(0, Math.min(y2 - minS, o.y + dy));
      if (bgCropDragHandle.includes('b')) y2 = Math.min(ch, Math.max(y1 + minS, o.y + o.h + dy));
      if (ratio) {
        let nw = x2 - x1;
        let nh = y2 - y1;
        if (bgCropDragHandle === 't' || bgCropDragHandle === 'b') {
          nw = nh * ratio;
          const cx = (x1 + x2) / 2;
          x1 = cx - nw / 2;
          x2 = cx + nw / 2;
        } else {
          nh = nw / ratio;
          if (bgCropDragHandle.includes('t')) y1 = y2 - nh;
          else y2 = y1 + nh;
        }
        if (x1 < 0) {
          x1 = 0;
          x2 = Math.min(cw, x1 + nw);
          nh = (x2 - x1) / ratio;
          y2 = y1 + nh;
        }
        if (x2 > cw) {
          x2 = cw;
          x1 = Math.max(0, x2 - nw);
          nh = (x2 - x1) / ratio;
          y2 = y1 + nh;
        }
        if (y1 < 0) {
          y1 = 0;
          y2 = Math.min(ch, y1 + nh);
          nw = (y2 - y1) * ratio;
          x2 = x1 + nw;
        }
        if (y2 > ch) {
          y2 = ch;
          y1 = Math.max(0, y2 - nh);
          nw = (y2 - y1) * ratio;
          x2 = x1 + nw;
        }
      }
      bgCropBox = { x: x1, y: y1, w: x2 - x1, h: y2 - y1 };
    }
    render();
    return;
  }

  if (isCroppingImage) {
    if (imageCropMode === 'rect') cropRectCurrent = pos;
    else cropPoints.push(pos);
    render();
    return;
  }

  if (!isDragging && !isDrawing && currentTool !== 'eraser') {
    const ui = hitTestSelectedUI(
      objects,
      selectedId,
      selectedIds,
      pos,
      getHitScale(),
      shouldShowDeleteHandle()
    );
    if (ui && (currentTool !== 'lasso' || ui.mode.startsWith('group-'))) {
      canvas.style.cursor = ui.cursor;
    } else if (
      currentTool !== 'lasso' &&
      ['select', 'arrow', 'text', 'step', 'emoji'].includes(currentTool) &&
      hitTest(objects, pos)
    ) {
      canvas.style.cursor = 'move';
    } else {
      canvas.style.cursor = currentTool === 'select' ? 'default' : 'crosshair';
    }
  }

  if (
    isDragging &&
    (dragMode === 'group-move' || dragMode === 'group-resize') &&
    dragOrig &&
    dragOrig.items &&
    dragStart
  ) {
    const dx = pos.x - dragStart.x;
    const dy = pos.y - dragStart.y;
    const gb = dragOrig.groupBounds as Bounds | null;
    if (dragMode === 'group-move') {
      for (const orig of dragOrig.items) {
        const obj = objects.find((o) => o.id === orig.id);
        if (!obj) continue;
        if (obj.type === 'arrow') {
          obj.x1 = orig.x1 + dx;
          obj.y1 = orig.y1 + dy;
          obj.x2 = orig.x2 + dx;
          obj.y2 = orig.y2 + dy;
          if (orig.cx !== undefined && orig.cy !== undefined) {
            obj.cx = orig.cx + dx;
            obj.cy = orig.cy + dy;
          }
        } else if (obj.type === 'pen' && orig.points) {
          obj.points = orig.points.map((p: Point) => ({ ...p, x: p.x + dx, y: p.y + dy }));
        } else if (obj.type !== 'pen') {
          obj.x = orig.x + dx;
          obj.y = orig.y + dy;
        }
      }
    } else if (dragMode === 'group-resize' && gb) {
      const sx = (gb.w + dx) / Math.max(10, gb.w);
      const sy = (gb.h + dy) / Math.max(10, gb.h);
      const scale = Math.max(0.2, Math.min(5, Math.max(sx, sy)));
      const ox = gb.x;
      const oy = gb.y;
      for (const orig of dragOrig.items) {
        const obj = objects.find((o) => o.id === orig.id);
        if (!obj) continue;
        if (obj.type === 'arrow') {
          obj.x1 = ox + (orig.x1 - ox) * scale;
          obj.y1 = oy + (orig.y1 - oy) * scale;
          obj.x2 = ox + (orig.x2 - ox) * scale;
          obj.y2 = oy + (orig.y2 - oy) * scale;
          if (orig.cx !== undefined && orig.cy !== undefined) {
            obj.cx = ox + (orig.cx - ox) * scale;
            obj.cy = oy + (orig.cy - oy) * scale;
          }
          if (orig.width !== undefined) obj.width = Math.max(1, orig.width * scale);
        } else if (obj.type === 'pen' && orig.points) {
          obj.points = orig.points.map((p: Point) => ({
            ...p,
            x: ox + (p.x - ox) * scale,
            y: oy + (p.y - oy) * scale
          }));
          if (orig.width !== undefined) obj.width = Math.max(1, orig.width * scale);
        } else if (obj.type === 'text') {
          obj.x = ox + (orig.x - ox) * scale;
          obj.y = oy + (orig.y - oy) * scale;
          obj.fontSize = Math.max(10, Math.round(orig.fontSize * scale));
        } else if (obj.type === 'step' || obj.type === 'emoji') {
          obj.x = ox + (orig.x - ox) * scale;
          obj.y = oy + (orig.y - oy) * scale;
          obj.size = Math.max(16, orig.size * scale);
        } else if (obj.type === 'image' || obj.type === 'mosaic' || obj.type === 'blur' || obj.type === 'shape') {
          obj.x = ox + (orig.x - ox) * scale;
          obj.y = oy + (orig.y - oy) * scale;
          obj.w = orig.w * scale;
          obj.h = orig.h * scale;
        }
      }
    }
    render();
    return;
  }

  if (isDragging && selectedId && dragStart && dragOrig) {
    const obj = objects.find((o) => o.id === selectedId);
    if (!obj) return;
    const dx = pos.x - dragStart.x;
    const dy = pos.y - dragStart.y;
    if (obj.type === 'arrow') {
      if (dragMode === 'move') {
        obj.x1 = dragOrig.x1 + dx;
        obj.y1 = dragOrig.y1 + dy;
        obj.x2 = dragOrig.x2 + dx;
        obj.y2 = dragOrig.y2 + dy;
        if (dragOrig.cx !== undefined && dragOrig.cy !== undefined) {
          obj.cx = dragOrig.cx + dx;
          obj.cy = dragOrig.cy + dy;
        }
      } else if (dragMode === 'start') {
        obj.x1 = pos.x;
        obj.y1 = pos.y;
      } else if (dragMode === 'end') {
        obj.x2 = pos.x;
        obj.y2 = pos.y;
      } else if (dragMode === 'curve') {
        obj.cx = 2 * pos.x - 0.5 * (obj.x1 + obj.x2);
        obj.cy = 2 * pos.y - 0.5 * (obj.y1 + obj.y2);
      }
    } else if (obj.type === 'shape' && dragMode === 'line-start') {
      obj.x = pos.x;
      obj.y = pos.y;
      obj.w = dragOrig.x + dragOrig.w - pos.x;
      obj.h = dragOrig.y + dragOrig.h - pos.y;
    } else if (obj.type === 'shape' && dragMode === 'line-end') {
      obj.w = pos.x - obj.x;
      obj.h = pos.y - obj.y;
    } else if (dragMode === 'resize-shape' && obj.type === 'shape') {
      const bx = dragOrig.w < 0 ? dragOrig.x + dragOrig.w : dragOrig.x;
      const by = dragOrig.h < 0 ? dragOrig.y + dragOrig.h : dragOrig.y;
      obj.x = bx;
      obj.y = by;
      obj.w = Math.max(12, pos.x - bx);
      obj.h = Math.max(12, pos.y - by);
    } else if (dragMode === 'resize-emoji' && obj.type === 'emoji') {
      obj.size = Math.max(20, Math.min(180, dragOrig.size + (dx + dy) * 0.8));
      emojiSizeInput.value = String(Math.round(obj.size));
      emojiSizeVal.textContent = String(Math.round(obj.size));
    } else if (dragMode === 'resize-step' && obj.type === 'step') {
      obj.size = Math.max(16, Math.min(160, dragOrig.size + (dx + dy) * 0.8));
      stepSizeInput.value = String(Math.round(obj.size));
      stepSizeVal.textContent = String(Math.round(obj.size));
    } else if (dragMode === 'resize-image' && obj.type === 'image') {
      const ratio = dragOrig.w / dragOrig.h;
      const rot = obj.rotation || 0;
      let localDx = dx;
      if (rot) {
        const cx = dragOrig.x + dragOrig.w / 2;
        const cy = dragOrig.y + dragOrig.h / 2;
        const cos = Math.cos(-rot);
        const sin = Math.sin(-rot);
        const startLocalX = (dragStart.x - cx) * cos - (dragStart.y - cy) * sin;
        const curLocalX = (pos.x - cx) * cos - (pos.y - cy) * sin;
        localDx = curLocalX - startLocalX;
      }
      const nw = Math.max(24, dragOrig.w + localDx);
      obj.w = nw;
      obj.h = nw / ratio;
    } else if (dragMode === 'rotate-image' && obj.type === 'image') {
      const cx = dragOrig.x + dragOrig.w / 2;
      const cy = dragOrig.y + dragOrig.h / 2;
      const startAng = Math.atan2(dragStart.y - cy, dragStart.x - cx);
      const curAng = Math.atan2(pos.y - cy, pos.x - cx);
      let newRot = (dragOrig.rotation || 0) + (curAng - startAng);
      const snapStep = Math.PI / 2;
      const nearest = Math.round(newRot / snapStep) * snapStep;
      if (Math.abs(newRot - nearest) < (5 * Math.PI) / 180) {
        newRot = nearest;
      }
      obj.rotation = newRot;
    } else if (dragMode === 'resize-text' && obj.type === 'text') {
      obj.fontSize = Math.max(12, Math.round(dragOrig.fontSize + dy * 0.4));
      fontSizeInput.value = String(obj.fontSize);
      fontSizeVal.textContent = String(obj.fontSize);
    } else if ((dragMode === 'resize-mosaic' || dragMode === 'resize-blur') && (obj.type === 'mosaic' || obj.type === 'blur')) {
      const bx = dragOrig.w < 0 ? dragOrig.x + dragOrig.w : dragOrig.x;
      const by = dragOrig.h < 0 ? dragOrig.y + dragOrig.h : dragOrig.y;
      obj.x = bx;
      obj.y = by;
      obj.w = Math.max(16, pos.x - bx);
      obj.h = Math.max(16, pos.y - by);
    } else if (dragMode === 'move') {
      if (obj.type === 'pen') {
        obj.points = dragOrig.points.map((p: Point) => ({ ...p, x: p.x + dx, y: p.y + dy }));
      } else {
        obj.x = dragOrig.x + dx;
        obj.y = dragOrig.y + dy;
      }
    }
    render();
    return;
  }

  if (isDrawing) {
    if (currentTool === 'lasso') {
      lassoPoints[1] = pos;
    } else if (activeObj) {
      if (activeObj.type === 'arrow') {
        activeObj.x2 = pos.x;
        activeObj.y2 = pos.y;
      } else if (activeObj.type === 'shape') {
        let dx = pos.x - activeObj.x;
        let dy = pos.y - activeObj.y;
        if (e.shiftKey) {
          if (activeObj.shape === 'line') {
            const ang = Math.atan2(dy, dx);
            const snapped = Math.round(ang / (Math.PI / 4)) * (Math.PI / 4);
            const len = Math.hypot(dx, dy);
            dx = Math.cos(snapped) * len;
            dy = Math.sin(snapped) * len;
          } else {
            const size = Math.max(Math.abs(dx), Math.abs(dy));
            dx = dx < 0 ? -size : size;
            dy = dy < 0 ? -size : size;
          }
        }
        activeObj.w = dx;
        activeObj.h = dy;
      } else if (activeObj.type === 'pen') {
        const pts = activeObj.points;
        const prev = pts[pts.length - 1];
        const now = performance.now();
        if (activeObj.isHighlighter) {
          if (e.shiftKey && pts.length >= 1) {
            const start = pts[0];
            const dx = Math.abs(pos.x - start.x);
            const dy = Math.abs(pos.y - start.y);
            const linePt = dx >= dy ? { x: pos.x, y: start.y } : { x: start.x, y: pos.y };
            activeObj.points = [start, linePt];
          } else {
            pts.push({ x: pos.x, y: pos.y });
          }
        } else {
          const dt = Math.max(1, now - (prev.t || now));
          const dist = Math.hypot(pos.x - prev.x, pos.y - prev.y);
          let p: number;
          if (e.pointerType === 'pen' && e.pressure > 0) {
            p = Math.max(0.08, Math.min(1, e.pressure));
          } else {
            const velocity = dist / dt;
            const targetP = Math.max(0.18, Math.min(0.95, 0.92 - velocity * 0.42));
            p = (prev.p ?? 0.55) * 0.65 + targetP * 0.35;
          }
          pts.push({ x: pos.x, y: pos.y, p, t: now });
        }
      } else if (activeObj.type === 'mosaic' || activeObj.type === 'blur') {
        activeObj.w = pos.x - activeObj.x;
        activeObj.h = pos.y - activeObj.y;
      }
    }
    render();
  }
});

window.addEventListener('pointerup', () => {
  mobileHud?.setDrawingActive(false);
  if (isBgCropping) {
    bgCropDragHandle = null;
    isDrawingBgCropFree = false;
    return;
  }
  if (isCroppingImage && selectedId) {
    isCroppingImage = false;
    applyImageCrop();
    return;
  }
  if (isDragging) {
    const shouldTrash =
      (dragMode === 'move' || dragMode === 'group-move') && trashZone.isArmed();
    if (shouldTrash) {
      const idsToDelete =
        dragMode === 'group-move' && selectedIds.length
          ? selectedIds
          : selectedId
            ? [selectedId]
            : [];
      if (idsToDelete.length) {
        objects = objects.filter((o) => !idsToDelete.includes(o.id));
        selectedId = null;
        selectedIds = [];
        trashZone.playConfettiBurst();
        updateSubbar();
        render();
      }
    }
    trashZone.hide();
    isDragging = false;
    dragMode = null;
    dragOrig = null;
    scheduleAutoDraft();
    return;
  }
  if (isDrawing) {
    isDrawing = false;
    if (currentTool === 'lasso' && lassoPoints.length >= 2) {
      const p0 = lassoPoints[0];
      const p1 = lassoPoints[lassoPoints.length - 1];
      const rx1 = Math.min(p0.x, p1.x);
      const ry1 = Math.min(p0.y, p1.y);
      const rx2 = Math.max(p0.x, p1.x);
      const ry2 = Math.max(p0.y, p1.y);
      if (rx2 - rx1 > 6 && ry2 - ry1 > 6) {
        selectedIds = objects
          .filter((o) => {
            const b = getObjectBounds(o);
            return b.x < rx2 && b.x + b.w > rx1 && b.y < ry2 && b.y + b.h > ry1;
          })
          .map((o) => o.id);
        selectedId = selectedIds.length === 1 ? selectedIds[0] : null;
      }
      lassoPoints = [];
      updateSubbar();
      render();
      return;
    }
    if (activeObj) {
      const valid =
        (activeObj.type === 'arrow' && Math.hypot(activeObj.x2 - activeObj.x1, activeObj.y2 - activeObj.y1) > 10) ||
        (activeObj.type === 'shape' &&
          (activeObj.shape === 'line'
            ? Math.hypot(activeObj.w, activeObj.h) > 8
            : Math.abs(activeObj.w) > 8 && Math.abs(activeObj.h) > 8)) ||
        (activeObj.type === 'pen' && activeObj.points.length > 1) ||
        ((activeObj.type === 'mosaic' || activeObj.type === 'blur') &&
          Math.abs(activeObj.w) > 8 &&
          Math.abs(activeObj.h) > 8);
      if (valid) {
        saveHistory();
        objects.push(activeObj);
        if (activeObj.type !== 'pen') {
          selectedId = activeObj.id;
          selectedIds = [activeObj.id];
        }
      } else if (selectedId || selectedIds.length) {
        selectedId = null;
        selectedIds = [];
      }
      activeObj = null;
      updateSubbar();
      render();
    }
  }
});

let lastTapId: string | null = null;
let lastTapTime = 0;
let lastTapPos: Point = { x: 0, y: 0 };

function checkDoubleTap(obj: AnnotationObject, pos: Point, e: PointerEvent): boolean {
  const now = performance.now();
  const maxDist = 28 * getHitScale();
  if (
    lastTapId === obj.id &&
    now - lastTapTime < 360 &&
    Math.hypot(pos.x - lastTapPos.x, pos.y - lastTapPos.y) <= maxDist
  ) {
    lastTapId = null;
    e.preventDefault();
    selectedId = obj.id;
    selectedIds = [obj.id];
    isDragging = false;
    if (obj.type === 'text') {
      openTextEditor(obj);
    } else if (obj.type === 'step') {
      const nextStr = window.prompt(t('nextNum'), String(obj.num));
      const parsed = nextStr ? parseInt(nextStr, 10) : NaN;
      if (!Number.isNaN(parsed) && parsed >= 1 && parsed <= 99) {
        saveHistory();
        obj.num = parsed;
      }
      updateSubbar();
      render();
    } else if (obj.type === 'emoji') {
      updateSubbar();
      render();
      if (window.innerWidth < 768) {
        mobileHud?.openEmojiTray();
      } else {
        emojiPopover.classList.remove('hidden');
      }
    } else {
      updateSubbar();
      render();
      if (window.innerWidth < 768) {
        document.body.classList.add('mobile-subbar-open');
      }
    }
    return true;
  }
  lastTapId = obj.id;
  lastTapTime = now;
  lastTapPos = pos;
  return false;
}

function applyImageCrop(): void {
  const sel = objects.find((o): o is ImageObject => o.id === selectedId && o.type === 'image');
  if (!sel || !sel.img) return;
  const sxRatio = sel.img.naturalWidth / sel.w;
  const syRatio = sel.img.naturalHeight / sel.h;
  let cx = 0;
  let cy = 0;
  let cw = 0;
  let ch = 0;

  if (imageCropMode === 'rect' && cropRectStart && cropRectCurrent) {
    cx = Math.max(sel.x, Math.min(cropRectStart.x, cropRectCurrent.x));
    cy = Math.max(sel.y, Math.min(cropRectStart.y, cropRectCurrent.y));
    const x2 = Math.min(sel.x + sel.w, Math.max(cropRectStart.x, cropRectCurrent.x));
    const y2 = Math.min(sel.y + sel.h, Math.max(cropRectStart.y, cropRectCurrent.y));
    cw = x2 - cx;
    ch = y2 - cy;
  } else if (imageCropMode === 'free' && cropPoints.length > 2) {
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    cropPoints.forEach((p) => {
      minX = Math.min(minX, p.x);
      minY = Math.min(minY, p.y);
      maxX = Math.max(maxX, p.x);
      maxY = Math.max(maxY, p.y);
    });
    cx = Math.max(sel.x, minX);
    cy = Math.max(sel.y, minY);
    cw = Math.min(sel.x + sel.w, maxX) - cx;
    ch = Math.min(sel.y + sel.h, maxY) - cy;
  }
  if (cw < 10 || ch < 10) {
    cropPoints = [];
    render();
    return;
  }

  const off = document.createElement('canvas');
  off.width = Math.round(cw * sxRatio);
  off.height = Math.round(ch * syRatio);
  const octx = off.getContext('2d')!;
  octx.save();
  if (imageCropMode === 'free') {
    octx.beginPath();
    octx.moveTo((cropPoints[0].x - cx) * sxRatio, (cropPoints[0].y - cy) * syRatio);
    for (let i = 1; i < cropPoints.length; i++) {
      octx.lineTo((cropPoints[i].x - cx) * sxRatio, (cropPoints[i].y - cy) * syRatio);
    }
    octx.closePath();
    octx.clip();
  }
  octx.drawImage(
    sel.img,
    (cx - sel.x) * sxRatio,
    (cy - sel.y) * syRatio,
    cw * sxRatio,
    ch * syRatio,
    0,
    0,
    off.width,
    off.height
  );
  octx.restore();

  const newImg = new Image();
  newImg.onload = () => {
    saveHistory();
    sel.img = newImg;
    sel.x = cx;
    sel.y = cy;
    sel.w = cw;
    sel.h = ch;
    imageCropMode = null;
    cropPoints = [];
    updateSubbar();
    render();
    showToast('圖片裁切完成');
  };
  newImg.src = off.toDataURL('image/png');
}

function getExportCanvas(): HTMLCanvasElement {
  return buildExportCanvas(
    canvas.width,
    canvas.height,
    {
      bgImage,
      objects,
      activeObj: null,
      selectedId: null,
      selectedIds: [],
      currentTool,
      lassoPoints: [],
      isCroppingImage: false,
      imageCropMode: null,
      cropRectStart: null,
      cropRectCurrent: null,
      cropPoints: [],
      isBgCropping: false,
      bgCropMode,
      bgCropBox,
      bgCropFreePoints: []
    },
    paperMode && bgImage === null
  );
}

// Layer Ordering
function applyLayerOrder(action: 'top' | 'up' | 'down' | 'bottom'): void {
  if (!selectedId) return;
  saveHistory();
  if (action === 'top') objects = bringToFront(objects, selectedId);
  else if (action === 'up') objects = bringForward(objects, selectedId);
  else if (action === 'down') objects = sendBackward(objects, selectedId);
  else objects = sendToBack(objects, selectedId);
  render();
}
btnLayerTop.addEventListener('click', () => applyLayerOrder('top'));
btnLayerUp.addEventListener('click', () => applyLayerOrder('up'));
btnLayerDown.addEventListener('click', () => applyLayerOrder('down'));
btnLayerBottom.addEventListener('click', () => applyLayerOrder('bottom'));

function duplicateSelectedObject(): void {
  const sel = objects.find((o) => o.id === selectedId);
  if (!sel) return;
  saveHistory();
  const copy = duplicateAnnotation(sel, 24);
  objects.push(copy);
  selectedId = copy.id;
  selectedIds = [copy.id];
  updateSubbar();
  render();
}

btnLayerDuplicate.addEventListener('click', duplicateSelectedObject);

// Toolbar & Subbar Bindings
toolButtons.forEach((b) => b.addEventListener('click', () => setTool(b.dataset.tool as ToolType)));

btnMoreColors.addEventListener('click', (e) => {
  e.stopPropagation();
  colorPopover.classList.toggle('hidden');
});
colorPopover.addEventListener('click', (e) => e.stopPropagation());

function selectColor(color: string): void {
  currentColor = color;
  colorPicker.value = currentColor;
  let inTopSwatches = false;
  colorSwatches.forEach((s) => {
    const match = s.dataset.color === currentColor;
    s.classList.toggle('active', match);
    if (match && !colorPopover.contains(s)) inTopSwatches = true;
  });
  const inMoreSwatches = Array.from(colorSwatches).some(
    (s) => s.dataset.color === currentColor && colorPopover.contains(s)
  );
  btnMoreColors.classList.toggle('active', !inTopSwatches && inMoreSwatches);
  if (inTopSwatches || inMoreSwatches) {
    customColorWrap.classList.remove('active');
    customColorWrap.style.background = 'transparent';
    customColorWrap.style.color = '';
  } else {
    customColorWrap.classList.add('active');
    customColorWrap.style.background = currentColor;
    customColorWrap.style.color = getContrastText(currentColor);
    btnMoreColors.classList.add('active');
  }
  const sel = objects.find((o) => o.id === selectedId);
  if (sel && 'color' in sel) {
    saveHistory();
    sel.color = currentColor;
    render();
  }
  updatePreviews();
  mobileHud?.setColor(currentColor);
}

colorSwatches.forEach((sw) =>
  sw.addEventListener('click', () => {
    selectColor(sw.dataset.color || '#ef4444');
    colorPopover.classList.add('hidden');
  })
);

colorPicker.addEventListener('input', () => {
  currentColor = colorPicker.value;
  colorSwatches.forEach((s) => s.classList.remove('active'));
  customColorWrap.classList.add('active');
  customColorWrap.style.background = currentColor;
  customColorWrap.style.color = getContrastText(currentColor);
  btnMoreColors.classList.add('active');
  const sel = objects.find((o) => o.id === selectedId);
  if (sel && 'color' in sel) {
    sel.color = currentColor;
    render();
  }
  updatePreviews();
  mobileHud?.setColor(currentColor);
});

arrowStyleButtons.forEach((b) =>
  b.addEventListener('click', () => {
    currentArrowStyle = b.dataset.arrowStyle as ArrowStyle;
    const sel = objects.find((o) => o.id === selectedId && o.type === 'arrow');
    if (sel && sel.type === 'arrow') {
      saveHistory();
      sel.style = currentArrowStyle;
      render();
    }
    updateSubbar();
  })
);

arrowWidthInput.addEventListener('input', () => {
  arrowWidthVal.textContent = arrowWidthInput.value;
  const sel = objects.find((o) => o.id === selectedId && o.type === 'arrow');
  if (sel && sel.type === 'arrow') {
    sel.width = Number(arrowWidthInput.value);
    render();
  }
});

btnArrowShadow.addEventListener('click', () => {
  currentArrowShadow = !currentArrowShadow;
  const sel = objects.find((o) => o.id === selectedId && o.type === 'arrow');
  if (sel && sel.type === 'arrow') {
    saveHistory();
    sel.shadow = sel.shadow === false;
    render();
  }
  updateSubbar();
});

// Shape option listeners
shapeKindButtons.forEach((b) =>
  b.addEventListener('click', () => {
    currentShapeKind = b.dataset.shapeKind as ShapeKind;
    const sel = objects.find((o) => o.id === selectedId && o.type === 'shape');
    if (sel && sel.type === 'shape') {
      saveHistory();
      sel.shape = currentShapeKind;
      if (sel.shape === 'line') sel.spotlight = false;
      render();
    }
    updateSubbar();
  })
);
shapeStrokeWidthInput.addEventListener('input', () => {
  shapeStrokeWidthVal.textContent = shapeStrokeWidthInput.value;
  const sel = objects.find((o) => o.id === selectedId && o.type === 'shape');
  if (sel && sel.type === 'shape') {
    sel.strokeWidth = Number(shapeStrokeWidthInput.value);
    render();
  }
});
shapeRadiusInput.addEventListener('input', () => {
  shapeRadiusVal.textContent = shapeRadiusInput.value;
  const sel = objects.find((o) => o.id === selectedId && o.type === 'shape');
  if (sel && sel.type === 'shape') {
    sel.borderRadius = Number(shapeRadiusInput.value);
    render();
  }
});
btnShapeDashed.addEventListener('click', () => {
  currentShapeDashed = !currentShapeDashed;
  const sel = objects.find((o) => o.id === selectedId && o.type === 'shape');
  if (sel && sel.type === 'shape') {
    saveHistory();
    sel.dashed = !sel.dashed;
    render();
  }
  updateSubbar();
});
btnShapeShadow.addEventListener('click', () => {
  currentShapeShadow = !currentShapeShadow;
  const sel = objects.find((o) => o.id === selectedId && o.type === 'shape');
  if (sel && sel.type === 'shape') {
    saveHistory();
    sel.shadow = !sel.shadow;
    render();
  }
  updateSubbar();
});
btnShapeSpotlight.addEventListener('click', () => {
  currentShapeSpotlight = !currentShapeSpotlight;
  const sel = objects.find((o) => o.id === selectedId && o.type === 'shape');
  if (sel && sel.type === 'shape' && sel.shape !== 'line') {
    saveHistory();
    sel.spotlight = !sel.spotlight;
    render();
  }
  updateSubbar();
});
spotlightOpacityInput.addEventListener('input', () => {
  spotlightOpacityVal.textContent = `${spotlightOpacityInput.value}%`;
  const sel = objects.find((o) => o.id === selectedId && o.type === 'shape');
  if (sel && sel.type === 'shape') {
    sel.spotlightOpacity = Number(spotlightOpacityInput.value) / 100;
    render();
  }
});

textStyleButtons.forEach((b) =>
  b.addEventListener('click', () => {
    currentTextStyle = b.dataset.textStyle as TextStyle;
    const sel = objects.find((o) => o.id === selectedId && o.type === 'text');
    if (sel && sel.type === 'text') {
      saveHistory();
      sel.style = currentTextStyle;
      render();
    }
    updateSubbar();
  })
);
btnTextShadow.addEventListener('click', () => {
  currentTextShadow = !currentTextShadow;
  const sel = objects.find((o) => o.id === selectedId && o.type === 'text');
  if (sel && sel.type === 'text') {
    saveHistory();
    sel.shadow = sel.shadow === false;
    render();
  }
  updateSubbar();
});

fontFamilySelect.addEventListener('change', () => {
  currentFontFamily = fontFamilySelect.value;
  const sel = objects.find((o) => o.id === selectedId && o.type === 'text');
  if (sel && sel.type === 'text') {
    saveHistory();
    sel.fontFamily = currentFontFamily;
    render();
  }
  updatePreviews();
  loadCanvasFont(currentFontFamily, Number(fontSizeInput.value), () => {
    render();
    updatePreviews();
  });
});

fontSizeInput.addEventListener('input', () => {
  fontSizeVal.textContent = fontSizeInput.value;
  const sel = objects.find((o) => o.id === selectedId && o.type === 'text');
  if (sel && sel.type === 'text') {
    sel.fontSize = Number(fontSizeInput.value);
    render();
  }
});

stepStyleButtons.forEach((b) =>
  b.addEventListener('click', () => {
    currentStepStyle = b.dataset.stepStyle as StepStyle;
    const sel = objects.find((o) => o.id === selectedId && o.type === 'step');
    if (sel && sel.type === 'step') {
      saveHistory();
      sel.style = currentStepStyle;
      render();
    }
    updateSubbar();
  })
);

stepSizeInput.addEventListener('input', () => {
  stepSizeVal.textContent = stepSizeInput.value;
  const sel = objects.find((o) => o.id === selectedId && o.type === 'step');
  if (sel && sel.type === 'step') {
    sel.size = Number(stepSizeInput.value);
    render();
  }
});

emojiButtons.forEach((b) =>
  b.addEventListener('click', () => {
    currentEmoji = b.dataset.emoji || '✅';
    emojiButtons.forEach((x) => x.classList.toggle('active', x === b));
  })
);

const EXTRA_EMOJIS = [
  '✅', '✔', '⭕', '❎', '❌', '❓', '❗',
  '😀', '😄', '😂', '😍', '🤔', '😅', '😎',
  '👍', '👎', '👏', '🙏', '💪', '👀', '💡',
  '⚠️', '🚫', '⭐', '🔥', '❤️', '📌', '🎉'
];
EXTRA_EMOJIS.forEach((em) => {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'emoji-item';
  btn.textContent = em;
  if (em === '✔') btn.style.color = '#22c55e';
  btn.addEventListener('click', () => {
    currentEmoji = em;
    emojiPopover.classList.add('hidden');
    setTool('emoji');
  });
  moreEmojiGrid.appendChild(btn);
});

btnMoreEmoji.addEventListener('click', (e) => {
  e.stopPropagation();
  emojiPopover.classList.toggle('hidden');
});
emojiSizeInput.addEventListener('input', () => {
  emojiSizeVal.textContent = emojiSizeInput.value;
  const sel = objects.find((o) => o.id === selectedId && o.type === 'emoji');
  if (sel && sel.type === 'emoji') {
    sel.size = Number(emojiSizeInput.value);
    render();
  }
});

penModeButtons.forEach((b) =>
  b.addEventListener('click', () => {
    currentPenMode = b.dataset.penMode as PenMode;
    if (currentPenMode === 'highlighter') {
      penWidthInput.min = '12';
      penWidthInput.max = '48';
      penWidthInput.value = '22';
      penWidthVal.textContent = '22';
    } else {
      penWidthInput.min = '2';
      penWidthInput.max = '24';
      penWidthInput.value = '6';
      penWidthVal.textContent = '6';
    }
    updateSubbar();
  })
);
penWidthInput.addEventListener('input', () => {
  penWidthVal.textContent = penWidthInput.value;
});

maskTypeButtons.forEach((b) =>
  b.addEventListener('click', () => {
    currentMaskType = b.dataset.maskType as MaskType;
    const sel = objects.find((o) => o.id === selectedId && (o.type === 'mosaic' || o.type === 'blur'));
    if (sel && (sel.type === 'mosaic' || sel.type === 'blur')) {
      saveHistory();
      sel.type = currentMaskType;
      render();
    }
    updateSubbar();
  })
);

maskShapeButtons.forEach((b) =>
  b.addEventListener('click', () => {
    currentMaskShape = b.dataset.maskShape as MaskShape;
    const sel = objects.find((o) => o.id === selectedId && (o.type === 'mosaic' || o.type === 'blur'));
    if (sel && (sel.type === 'mosaic' || sel.type === 'blur')) {
      saveHistory();
      sel.shape = currentMaskShape;
      render();
    }
    updateSubbar();
  })
);

maskStrengthInput.addEventListener('input', () => {
  maskStrengthVal.textContent = maskStrengthInput.value;
  const sel = objects.find((o) => o.id === selectedId && (o.type === 'mosaic' || o.type === 'blur'));
  if (sel && (sel.type === 'mosaic' || sel.type === 'blur')) {
    sel.strength = Number(maskStrengthInput.value);
    render();
  }
});

btnCropRect.addEventListener('click', () => {
  imageCropMode = 'rect';
  updateSubbar();
});
btnCropFree.addEventListener('click', () => {
  imageCropMode = 'free';
  updateSubbar();
});
btnCropReset.addEventListener('click', () => {
  const sel = objects.find((o): o is ImageObject => o.id === selectedId && o.type === 'image');
  if (sel && sel.origImg) {
    saveHistory();
    sel.img = sel.origImg;
    const r = sel.origImg.naturalWidth / sel.origImg.naturalHeight;
    sel.h = sel.w / r;
    imageCropMode = null;
    updateSubbar();
    render();
    showToast('已還原貼圖原圖');
  }
});
btnImgRotateLeft.addEventListener('click', () => {
  const sel = objects.find((o): o is ImageObject => o.id === selectedId && o.type === 'image');
  if (!sel) return;
  saveHistory();
  sel.rotation = (sel.rotation || 0) - Math.PI / 2;
  render();
  showToast('已將圖片向左旋轉 90°');
});
btnImgRotateRight.addEventListener('click', () => {
  const sel = objects.find((o): o is ImageObject => o.id === selectedId && o.type === 'image');
  if (!sel) return;
  saveHistory();
  sel.rotation = (sel.rotation || 0) + Math.PI / 2;
  render();
  showToast('已將圖片向右旋轉 90°');
});

// Paper Modal & Live Preview
const paperPreviewCanvas = document.getElementById('paperPreviewCanvas') as HTMLCanvasElement;
const paperPreviewDims = document.getElementById('paperPreviewDims') as HTMLSpanElement;

function updatePaperPreview(): void {
  const [wStr, hStr] = paperSizeSelect.value.split('x');
  const width = Number(wStr) || 920;
  const height = Number(hStr) || 520;
  const bgColor = paperBgSelect.value;
  const spacing = Number(paperSpacingSelect.value) || 28;

  document.querySelectorAll<SVGRectElement>('.paper-thumb-bg').forEach((r) => {
    r.setAttribute('fill', bgColor);
  });

  const fullOff = renderPaperToCanvas({
    pattern: selectedPaperPattern,
    bgColor,
    spacing,
    width,
    height
  });

  paperBgSelect.disabled = selectedPaperPattern === 'transparent';
  paperSpacingSelect.disabled = selectedPaperPattern === 'transparent' || selectedPaperPattern === 'blank';
  paperPreviewCanvas.classList.toggle('transparent-preview', selectedPaperPattern === 'transparent');

  const maxW = 300;
  const maxH = 155;
  const scale = Math.min(maxW / width, maxH / height);
  paperPreviewCanvas.width = Math.round(width * scale);
  paperPreviewCanvas.height = Math.round(height * scale);
  const pctx = paperPreviewCanvas.getContext('2d');
  if (pctx) {
    pctx.clearRect(0, 0, paperPreviewCanvas.width, paperPreviewCanvas.height);
    if (selectedPaperPattern !== 'transparent') {
      pctx.drawImage(fullOff, 0, 0, paperPreviewCanvas.width, paperPreviewCanvas.height);
    }
  }
  paperPreviewDims.textContent = `${width} × ${height} px`;
}

btnNewPaper.addEventListener('click', () => {
  if (window.innerWidth < 768 && window.innerHeight > window.innerWidth) {
    paperSizeSelect.value = '750x1200';
  }
  paperModal.classList.remove('hidden');
  updatePaperPreview();
});
btnPaperCancel.addEventListener('click', () => {
  paperModal.classList.add('hidden');
});
paperPatternButtons.forEach((b) =>
  b.addEventListener('click', () => {
    selectedPaperPattern = b.dataset.pattern as PaperPattern;
    paperPatternButtons.forEach((x) => x.classList.toggle('active', x === b));
    updatePaperPreview();
  })
);
paperSizeSelect.addEventListener('change', updatePaperPreview);
paperBgSelect.addEventListener('change', updatePaperPreview);
paperSpacingSelect.addEventListener('change', updatePaperPreview);
btnPaperConfirm.addEventListener('click', async () => {
  const [wStr, hStr] = paperSizeSelect.value.split('x');
  const width = Number(wStr) || 920;
  const height = Number(hStr) || 520;
  const bgColor = paperBgSelect.value;
  const spacing = Number(paperSpacingSelect.value) || 28;
  const img = await createPaperImage({
    pattern: selectedPaperPattern,
    bgColor,
    spacing,
    width,
    height
  });
  bgImage = img;
  origBgImage = img;
  paperMode = true;
  isBgCropping = false;
  btnBgCrop.classList.remove('active');
  canvas.width = width;
  canvas.height = height;
  applyCanvasPresets(width, height);
  objects = [];
  historyManager.clear();
  selectedId = null;
  selectedIds = [];
  updateHistoryButtons();
  zoomScale = null;
  applyZoom();
  updateSubbar();
  render();
  scheduleAutoDraft();
  paperModal.classList.add('hidden');
  if (selectedPaperPattern === 'transparent') {
    selectColor('#111827');
    setTool('pen');
  }
  showToast('已建立空白計算紙（Ctrl+V 可貼上題目截圖）');
});

function addWhiteBorder(): void {
  if (!bgImage) return;
  const pad = Math.max(60, Math.min(120, Math.round(Math.min(canvas.width, canvas.height) * 0.1)));
  const nw = canvas.width + pad * 2;
  const nh = canvas.height + pad * 2;
  const off = document.createElement('canvas');
  off.width = nw;
  off.height = nh;
  const octx = off.getContext('2d');
  if (!octx) return;
  octx.fillStyle = '#ffffff';
  octx.fillRect(0, 0, nw, nh);
  octx.drawImage(bgImage, pad, pad, canvas.width, canvas.height);
  const newImg = new Image();
  newImg.onload = () => {
    saveHistory();
    bgImage = newImg;
    canvas.width = nw;
    canvas.height = nh;
    objects.forEach((o) => {
      if (o.type === 'arrow') {
        o.x1 += pad; o.y1 += pad; o.x2 += pad; o.y2 += pad;
        if (o.cx !== undefined && o.cy !== undefined) {
          o.cx += pad; o.cy += pad;
        }
      } else if (o.type === 'pen') {
        o.points.forEach((p) => { p.x += pad; p.y += pad; });
      } else {
        o.x += pad; o.y += pad;
      }
    });
    if (isBgCropping) {
      bgCropBox = fitBgCropBoxToRatio(bgCropRatio, nw, nh);
    }
    applyZoom();
    updateSubbar();
    render();
    showToast(t('toastBorderAdded'));
  };
  newImg.src = off.toDataURL('image/png');
}

btnAddBorder.addEventListener('click', addWhiteBorder);

// Background Crop & Rotate
btnBgCrop.addEventListener('click', () => {
  if (!bgImage) return;
  isBgCropping = !isBgCropping;
  btnBgCrop.classList.toggle('active', isBgCropping);
  if (isBgCropping) {
    selectedId = null;
    selectedIds = [];
    bgCropFreePoints = [];
    bgCropBox = fitBgCropBoxToRatio(bgCropRatio, canvas.width, canvas.height);
    if (window.innerWidth < 768) {
      document.body.classList.add('mobile-subbar-open');
    }
  } else {
    document.body.classList.remove('mobile-subbar-open');
  }
  updateSubbar();
  render();
});

document.querySelector('.subbar')?.addEventListener('click', (e) => {
  if (window.innerWidth >= 768) return;
  const btn = (e.target as HTMLElement).closest('button');
  if (!btn) return;
  if (btn.id === 'btnLayerUp' || btn.id === 'btnLayerDown') return;
  if (isBgCropping && btn.id !== 'btnBgCropApply' && btn.id !== 'btnBgCropCancel') return;
  document.body.classList.remove('mobile-subbar-open');
});
btnBgCropRect.addEventListener('click', () => {
  bgCropMode = 'rect';
  bgCropFreePoints = [];
  bgCropBox = fitBgCropBoxToRatio(bgCropRatio, canvas.width, canvas.height);
  updateSubbar();
  render();
});
btnBgCropFree.addEventListener('click', () => {
  bgCropMode = 'free';
  bgCropFreePoints = [];
  updateSubbar();
  render();
});
bgCropRatioButtons.forEach((b) =>
  b.addEventListener('click', () => {
    bgCropRatio = b.dataset.ratio || 'free';
    bgCropBox = fitBgCropBoxToRatio(bgCropRatio, canvas.width, canvas.height);
    updateSubbar();
    render();
  })
);
btnBgCropCancel.addEventListener('click', () => {
  isBgCropping = false;
  bgCropFreePoints = [];
  btnBgCrop.classList.remove('active');
  updateSubbar();
  render();
});
btnBgCropReset.addEventListener('click', () => {
  if (!origBgImage) return;
  saveHistory();
  bgImage = origBgImage;
  canvas.width = origBgImage.width;
  canvas.height = origBgImage.height;
  bgCropBox = fitBgCropBoxToRatio(bgCropRatio, canvas.width, canvas.height);
  applyZoom();
  updateSubbar();
  render();
  showToast('已還原底圖原圖');
});
btnBgCropApply.addEventListener('click', () => {
  if (!bgImage) return;
  let cx = 0;
  let cy = 0;
  let cw = 0;
  let ch = 0;
  if (bgCropMode === 'rect') {
    cx = Math.round(bgCropBox.x);
    cy = Math.round(bgCropBox.y);
    cw = Math.round(bgCropBox.w);
    ch = Math.round(bgCropBox.h);
  } else if (bgCropMode === 'free' && bgCropFreePoints.length > 2) {
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    bgCropFreePoints.forEach((p) => {
      minX = Math.min(minX, p.x);
      minY = Math.min(minY, p.y);
      maxX = Math.max(maxX, p.x);
      maxY = Math.max(maxY, p.y);
    });
    cx = Math.max(0, Math.floor(minX));
    cy = Math.max(0, Math.floor(minY));
    cw = Math.min(canvas.width - cx, Math.ceil(maxX - cx));
    ch = Math.min(canvas.height - cy, Math.ceil(maxY - cy));
  } else {
    showToast('請先圈選裁切範圍');
    return;
  }

  if (cw < 20 || ch < 20) {
    showToast('裁切範圍太小');
    return;
  }
  const off = document.createElement('canvas');
  off.width = cw;
  off.height = ch;
  const octx = off.getContext('2d')!;
  octx.save();
  if (bgCropMode === 'free') {
    octx.beginPath();
    octx.moveTo(bgCropFreePoints[0].x - cx, bgCropFreePoints[0].y - cy);
    for (let i = 1; i < bgCropFreePoints.length; i++) {
      octx.lineTo(bgCropFreePoints[i].x - cx, bgCropFreePoints[i].y - cy);
    }
    octx.closePath();
    octx.clip();
  }
  octx.drawImage(bgImage, cx, cy, cw, ch, 0, 0, cw, ch);
  octx.restore();

  const newImg = new Image();
  newImg.onload = () => {
    saveHistory();
    bgImage = newImg;
    canvas.width = cw;
    canvas.height = ch;
    objects.forEach((o) => {
      if (o.type === 'arrow') {
        o.x1 -= cx;
        o.y1 -= cy;
        o.x2 -= cx;
        o.y2 -= cy;
      } else if (o.type === 'pen') {
        o.points = o.points.map((p) => ({ ...p, x: p.x - cx, y: p.y - cy }));
      } else {
        o.x -= cx;
        o.y -= cy;
      }
    });
    isBgCropping = false;
    bgCropFreePoints = [];
    btnBgCrop.classList.remove('active');
    applyZoom();
    updateSubbar();
    render();
    showToast('底圖裁切完成');
  };
  newImg.src = off.toDataURL('image/png');
});

function rotateBgImage(dir: -1 | 1): void {
  if (!bgImage) return;
  if (editingTextId) closeTextEditor(true);

  const oldW = canvas.width;
  const oldH = canvas.height;
  const newW = oldH;
  const newH = oldW;

  const off = document.createElement('canvas');
  off.width = newW;
  off.height = newH;
  const octx = off.getContext('2d')!;
  octx.translate(newW / 2, newH / 2);
  octx.rotate((dir * Math.PI) / 2);
  octx.drawImage(bgImage, -oldW / 2, -oldH / 2, oldW, oldH);

  const newImg = new Image();
  newImg.onload = () => {
    saveHistory();
    bgImage = newImg;
    canvas.width = newW;
    canvas.height = newH;

    objects.forEach((o) => {
      if (o.type === 'arrow') {
        if (dir === 1) {
          const nx1 = oldH - o.y1;
          const ny1 = o.x1;
          const nx2 = oldH - o.y2;
          const ny2 = o.x2;
          o.x1 = nx1;
          o.y1 = ny1;
          o.x2 = nx2;
          o.y2 = ny2;
          if (o.cx !== undefined && o.cy !== undefined) {
            const ncx = oldH - o.cy;
            const ncy = o.cx;
            o.cx = ncx;
            o.cy = ncy;
          }
        } else {
          const nx1 = o.y1;
          const ny1 = oldW - o.x1;
          const nx2 = o.y2;
          const ny2 = oldW - o.x2;
          o.x1 = nx1;
          o.y1 = ny1;
          o.x2 = nx2;
          o.y2 = ny2;
          if (o.cx !== undefined && o.cy !== undefined) {
            const ncx = o.cy;
            const ncy = oldW - o.cx;
            o.cx = ncx;
            o.cy = ncy;
          }
        }
      } else if (o.type === 'pen') {
        o.points = o.points.map((p) =>
          dir === 1 ? { ...p, x: oldH - p.y, y: p.x } : { ...p, x: p.y, y: oldW - p.x }
        );
      } else if (o.type === 'mosaic' || o.type === 'blur' || o.type === 'image' || o.type === 'shape') {
        if (o.type === 'shape' && o.shape === 'line') {
          const x1 = o.x;
          const y1 = o.y;
          const x2 = o.x + o.w;
          const y2 = o.y + o.h;
          const nx1 = dir === 1 ? oldH - y1 : y1;
          const ny1 = dir === 1 ? x1 : oldW - x1;
          const nx2 = dir === 1 ? oldH - y2 : y2;
          const ny2 = dir === 1 ? x2 : oldW - x2;
          o.x = nx1;
          o.y = ny1;
          o.w = nx2 - nx1;
          o.h = ny2 - ny1;
        } else {
          const x = o.w < 0 ? o.x + o.w : o.x;
          const y = o.h < 0 ? o.y + o.h : o.y;
          const w = Math.abs(o.w);
          const h = Math.abs(o.h);
          if (dir === 1) {
            o.x = oldH - (y + h);
            o.y = x;
          } else {
            o.x = y;
            o.y = oldW - (x + w);
          }
          o.w = h;
          o.h = w;
        }
      } else {
        if (dir === 1) {
          const nx = oldH - o.y;
          const ny = o.x;
          o.x = nx;
          o.y = ny;
        } else {
          const nx = o.y;
          const ny = oldW - o.x;
          o.x = nx;
          o.y = ny;
        }
      }
    });

    if (isBgCropping) {
      bgCropFreePoints = [];
      bgCropBox = fitBgCropBoxToRatio(bgCropRatio, canvas.width, canvas.height);
    }

    applyZoom();
    updateSubbar();
    render();
    showToast(dir === 1 ? '已向右旋轉 90°' : '已向左旋轉 90°');
  };
  newImg.src = off.toDataURL('image/png');
}

btnRotateLeft.addEventListener('click', () => rotateBgImage(-1));
btnRotateRight.addEventListener('click', () => rotateBgImage(1));

btnUndo.addEventListener('click', restoreUndo);
btnRedo.addEventListener('click', restoreRedo);

btnZoomOut.addEventListener('click', () => {
  const cur = zoomScale === null ? getCurrentRenderedScale() : zoomScale;
  const next = [...ZOOM_STEPS].reverse().find((s) => s < cur - 0.02);
  zoomScale = next || ZOOM_STEPS[0];
  applyZoom();
});
btnZoomIn.addEventListener('click', () => {
  const cur = zoomScale === null ? getCurrentRenderedScale() : zoomScale;
  const next = ZOOM_STEPS.find((s) => s > cur + 0.02);
  zoomScale = next || ZOOM_STEPS[ZOOM_STEPS.length - 1];
  applyZoom();
});
btnZoomLabel.addEventListener('click', () => {
  zoomScale = zoomScale === null ? 1 : null;
  applyZoom();
});

canvasWrap.addEventListener(
  'touchstart',
  (e) => {
    if (e.touches.length === 2) {
      isPinching = true;
      isDrawing = false;
      isDragging = false;
      isPanningCanvas = false;
      activeObj = null;
      pinchStartDist = getTouchDist(e.touches);
      pinchStartAngle = getTouchAngle(e.touches);
      pinchLastMid = getTouchMid(e.touches);
      const sel = selectedId ? objects.find((o) => o.id === selectedId) : null;
      if (sel) {
        pinchMode = 'object';
        saveHistory();
        pinchObjOrig =
          sel.type === 'pen'
            ? { ...sel, points: sel.points.map((p) => ({ ...p })) }
            : { ...sel };
      } else {
        pinchMode = 'canvas';
        pinchObjOrig = null;
        pinchStartScale = zoomScale === null ? getCurrentRenderedScale() : zoomScale;
      }
      render();
    }
  },
  { passive: true }
);
canvasWrap.addEventListener(
  'touchmove',
  (e) => {
    if (!isPinching || e.touches.length !== 2) return;
    e.preventDefault();
    const dist = getTouchDist(e.touches);
    if (pinchStartDist <= 10) return;
    const ratio = dist / pinchStartDist;

    if (pinchMode === 'object' && pinchObjOrig && selectedId) {
      const sel = objects.find((o) => o.id === selectedId);
      if (!sel) return;
      const angle = getTouchAngle(e.touches);
      const dAngle = angle - pinchStartAngle;
      if (sel.type === 'text' && pinchObjOrig.type === 'text') {
        sel.fontSize = Math.max(12, Math.min(360, Math.round(pinchObjOrig.fontSize * ratio)));
      } else if ((sel.type === 'step' || sel.type === 'emoji') && pinchObjOrig.size) {
        sel.size = Math.max(16, Math.min(240, Math.round(pinchObjOrig.size * ratio)));
      } else if (sel.type === 'image' && pinchObjOrig.type === 'image') {
        const cx = pinchObjOrig.x + pinchObjOrig.w / 2;
        const cy = pinchObjOrig.y + pinchObjOrig.h / 2;
        sel.w = Math.max(24, pinchObjOrig.w * ratio);
        sel.h = Math.max(24, pinchObjOrig.h * ratio);
        sel.x = cx - sel.w / 2;
        sel.y = cy - sel.h / 2;
        sel.rotation = (pinchObjOrig.rotation || 0) + dAngle;
      } else if ((sel.type === 'shape' || sel.type === 'mosaic' || sel.type === 'blur') && pinchObjOrig.w !== undefined) {
        const cx = pinchObjOrig.x + pinchObjOrig.w / 2;
        const cy = pinchObjOrig.y + pinchObjOrig.h / 2;
        sel.w = pinchObjOrig.w * ratio;
        sel.h = pinchObjOrig.h * ratio;
        sel.x = cx - sel.w / 2;
        sel.y = cy - sel.h / 2;
      } else if (sel.type === 'arrow' && pinchObjOrig.type === 'arrow') {
        const cx = (pinchObjOrig.x1 + pinchObjOrig.x2) / 2;
        const cy = (pinchObjOrig.y1 + pinchObjOrig.y2) / 2;
        sel.x1 = cx + (pinchObjOrig.x1 - cx) * ratio;
        sel.y1 = cy + (pinchObjOrig.y1 - cy) * ratio;
        sel.x2 = cx + (pinchObjOrig.x2 - cx) * ratio;
        sel.y2 = cy + (pinchObjOrig.y2 - cy) * ratio;
      } else if (sel.type === 'pen' && pinchObjOrig.type === 'pen' && pinchObjOrig.points.length) {
        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
        pinchObjOrig.points.forEach((p: Point) => {
          minX = Math.min(minX, p.x); minY = Math.min(minY, p.y);
          maxX = Math.max(maxX, p.x); maxY = Math.max(maxY, p.y);
        });
        const cx = (minX + maxX) / 2;
        const cy = (minY + maxY) / 2;
        sel.points = pinchObjOrig.points.map((p: Point) => ({
          ...p,
          x: cx + (p.x - cx) * ratio,
          y: cy + (p.y - cy) * ratio
        }));
      }
      render();
      return;
    }

    const oldScale = getCurrentRenderedScale();
    const newScale = Math.max(0.25, Math.min(4, pinchStartScale * ratio));
    const wrapRect = canvasWrap.getBoundingClientRect();
    const mid = getTouchMid(e.touches);
    zoomScale = newScale;
    applyZoom();
    const scroll = computePinchZoomScroll({
      oldScale,
      newScale,
      oldScrollLeft: canvasWrap.scrollLeft,
      oldScrollTop: canvasWrap.scrollTop,
      focalOffsetX: mid.x - wrapRect.left,
      focalOffsetY: mid.y - wrapRect.top,
      panDx: mid.x - pinchLastMid.x,
      panDy: mid.y - pinchLastMid.y
    });
    canvasWrap.scrollLeft = scroll.scrollLeft;
    canvasWrap.scrollTop = scroll.scrollTop;
    pinchLastMid = mid;
  },
  { passive: false }
);
canvasWrap.addEventListener('touchend', (e) => {
  if (e.touches.length < 2) {
    isPinching = false;
    pinchObjOrig = null;
  }
});

btnDelete.addEventListener('click', () => {
  const ids = selectedIds.length ? selectedIds : selectedId ? [selectedId] : [];
  if (!ids.length) return;
  saveHistory();
  objects = objects.filter((o) => !ids.includes(o.id));
  selectedId = null;
  selectedIds = [];
  updateSubbar();
  render();
});

function triggerDownload(dataUrl: string, filename: string): void {
  const a = document.createElement('a');
  a.download = filename;
  a.href = dataUrl;
  a.click();
}

btnDownloadPng.addEventListener('click', () => {
  const out = getExportCanvas();
  triggerDownload(exportCanvasDataUrl(out, 'png'), `goodshot_${Date.now()}.png`);
  shareMenu.classList.add('hidden');
  showToast('已下載 PNG');
});
btnDownloadJpg.addEventListener('click', () => {
  const out = getExportCanvas();
  triggerDownload(exportCanvasDataUrl(out, 'jpeg', 0.92), `goodshot_${Date.now()}.jpg`);
  shareMenu.classList.add('hidden');
  showToast('已下載 JPG');
});
btnDownloadWebp.addEventListener('click', () => {
  const out = getExportCanvas();
  triggerDownload(exportCanvasDataUrl(out, 'webp', 0.92), `goodshot_${Date.now()}.webp`);
  shareMenu.classList.add('hidden');
  showToast('已下載 WebP');
});
btnDownloadPdf.addEventListener('click', async () => {
  shareMenu.classList.add('hidden');
  showToast('正在產生 PDF...');
  const out = getExportCanvas();
  await exportCanvasAsPdf(out, `goodshot_${Date.now()}.pdf`);
  showToast('已下載 PDF');
});

btnSaveProject.addEventListener('click', () => {
  shareMenu.classList.add('hidden');
  const project = serializeProject({
    canvasWidth: canvas.width,
    canvasHeight: canvas.height,
    paperMode,
    bgImage,
    origBgImage,
    objects
  });
  const blob = new Blob([JSON.stringify(project)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  triggerDownload(url, `goodshot_${Date.now()}.goodshot`);
  URL.revokeObjectURL(url);
  showToast('已儲存專案檔 (.goodshot)');
});

btnShare.addEventListener('click', (e) => {
  e.stopPropagation();
  shareMenu.classList.toggle('hidden');
});

btnCopyImage.addEventListener('click', () => {
  shareMenu.classList.add('hidden');
  const out = getExportCanvas();
  out.toBlob(async (blob) => {
    if (!blob) {
      showToast('產生圖片失敗');
      return;
    }
    try {
      if (navigator.clipboard && window.ClipboardItem) {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
        showToast('已複製圖片到剪貼簿，可直接貼上！');
      } else {
        showToast('目前瀏覽器不支援直接複製圖片，請改用下載 PNG');
      }
    } catch {
      showToast('複製圖片失敗（請確認瀏覽器權限或使用 HTTPS 環境）');
    }
  }, 'image/png');
});

btnCopyBase64.addEventListener('click', () => {
  const out = getExportCanvas();
  const ta = document.createElement('textarea');
  ta.value = out.toDataURL('image/png');
  document.body.appendChild(ta);
  ta.select();
  try {
    document.execCommand('copy');
    showToast('已複製 Base64');
  } catch {
    showToast('複製失敗');
  }
  document.body.removeChild(ta);
  shareMenu.classList.add('hidden');
});

btnClear.addEventListener('click', () => {
  if (!objects.length) return;
  saveHistory();
  objects = [];
  selectedId = null;
  selectedIds = [];
  updateSubbar();
  render();
  showToast('已清空所有標註');
});

document.addEventListener('click', () => {
  shareMenu.classList.add('hidden');
  emojiPopover.classList.add('hidden');
  colorPopover.classList.add('hidden');
});

async function loadProjectJson(project: GoodShotProjectFile): Promise<void> {
  const restored = await deserializeProject(project);
  bgImage = restored.bgImage;
  origBgImage = restored.origBgImage;
  paperMode = restored.paperMode;
  canvas.width = restored.canvasWidth;
  canvas.height = restored.canvasHeight;
  objects = restored.objects;
  historyManager.clear();
  selectedId = null;
  selectedIds = [];
  updateHistoryButtons();
  zoomScale = null;
  applyZoom();
  updateSubbar();
  render();
  showToast('已載入專案檔，可繼續編輯！');
}

function loadBgOrProjectFile(file: File | undefined): void {
  if (!file) return;
  if (file.name.endsWith('.goodshot') || file.type === 'application/json') {
    const reader = new FileReader();
    reader.onload = async (ev) => {
      try {
        const json = JSON.parse(ev.target?.result as string) as GoodShotProjectFile;
        await loadProjectJson(json);
      } catch {
        showToast('無法讀取 .goodshot 專案檔');
      }
    };
    reader.readAsText(file);
    return;
  }
  if (!file.type.startsWith('image/')) return;
  const reader = new FileReader();
  reader.onload = (ev) => {
    const img = new Image();
    img.onload = async () => {
      const { img: finalImg } = await downscaleImageIfNeeded(img, 2400);
      bgImage = finalImg;
      origBgImage = finalImg;
      paperMode = false;
      isBgCropping = false;
      btnBgCrop.classList.remove('active');
      canvas.width = finalImg.width;
      canvas.height = finalImg.height;
      applyCanvasPresets(finalImg.width, finalImg.height);
      objects = [];
      historyManager.clear();
      selectedId = null;
      selectedIds = [];
      updateHistoryButtons();
      zoomScale = null;
      applyZoom();
      updateSubbar();
      render();
      startScreen?.hide();
      scheduleAutoDraft();
      showToast('圖片已載入');
    };
    img.src = ev.target?.result as string;
  };
  reader.readAsDataURL(file);
}

function insertStickerFile(file: File | undefined): void {
  if (!file || !file.type.startsWith('image/')) return;
  const reader = new FileReader();
  reader.onload = (ev) => {
    const img = new Image();
    img.onload = () => {
      saveHistory();
      const maxW = Math.min(paperMode ? canvas.width * 0.75 : 260, canvas.width * 0.75);
      const ratio = img.naturalWidth / img.naturalHeight;
      const w = img.naturalWidth > maxW ? maxW : img.naturalWidth;
      const h = w / ratio;
      const obj: ImageObject = {
        id: uid(),
        type: 'image',
        img,
        origImg: img,
        x: (canvas.width - w) / 2,
        y: paperMode ? 24 : (canvas.height - h) / 2,
        w,
        h,
        rotation: 0
      };
      objects.push(obj);
      selectedId = obj.id;
      selectedIds = [obj.id];
      setTool('select');
      showToast(paperMode ? '已貼上題目截圖，下方可直接計算！' : '已插入圖片');
    };
    img.src = ev.target?.result as string;
  };
  reader.readAsDataURL(file);
}

btnUpload.addEventListener('click', () => fileInput.click());
fileInput.addEventListener('change', () => {
  loadBgOrProjectFile(fileInput.files?.[0]);
  fileInput.value = '';
});
btnInsertImage.addEventListener('click', () => insertImageInput.click());
insertImageInput.addEventListener('change', () => {
  insertStickerFile(insertImageInput.files?.[0]);
  insertImageInput.value = '';
});

canvasWrap.addEventListener('dragover', (e) => e.preventDefault());
canvasWrap.addEventListener('drop', (e) => {
  e.preventDefault();
  if (e.dataTransfer?.files.length) loadBgOrProjectFile(e.dataTransfer.files[0]);
});

window.addEventListener('paste', (e) => {
  if (editingTextId) return;
  const items = e.clipboardData?.items;
  if (items) {
    for (const item of items) {
      if (item.type.includes('image')) {
        const f = item.getAsFile();
        if (f) {
          // On blank/grid/dot paper mode, paste screenshot as movable sticker object so paper stays intact
          if (paperMode) insertStickerFile(f);
          else loadBgOrProjectFile(f);
        }
        return;
      }
    }
  }
  if (clipboardObj) {
    saveHistory();
    const copy = duplicateAnnotation(clipboardObj, 24);
    objects.push(copy);
    selectedId = copy.id;
    selectedIds = [copy.id];
    clipboardObj = copy;
    updateSubbar();
    render();
    showToast('已貼上物件');
  }
});

let isSpaceDown = false;
let isPanningCanvas = false;
let panStartClient = { x: 0, y: 0 };
let panStartScroll = { left: 0, top: 0 };

function applyTranslations(): void {
  document.documentElement.lang = currentLocale;
  document.querySelectorAll<HTMLElement>('[data-i18n]').forEach((el) => {
    const key = el.dataset.i18n as TranslationKey;
    if (key) el.textContent = t(key);
  });
  document.querySelectorAll<HTMLElement>('[data-i18n-title]').forEach((el) => {
    const key = el.dataset.i18nTitle as TranslationKey;
    if (key) el.title = t(key);
  });
  const titleMap: Array<[string, TranslationKey]> = [
    ['btnUpload', 'uploadTitle'],
    ['btnNewPaper', 'newPaperTitle'],
    ['btnWebcam', 'webcamTitle'],
    ['btnBgCrop', 'bgCropTitle'],
    ['btnUndo', 'undo'],
    ['btnRedo', 'redo'],
    ['btnDelete', 'deleteObj'],
    ['btnZoomOut', 'zoomOut'],
    ['btnZoomIn', 'zoomIn'],
    ['btnZoomLabel', 'zoomToggle'],
    ['btnLayerTop', 'layerTop'],
    ['btnLayerUp', 'layerUp'],
    ['btnLayerDown', 'layerDown'],
    ['btnLayerBottom', 'layerBottom']
  ];
  for (const [id, key] of titleMap) {
    const el = document.getElementById(id);
    if (el) el.title = t(key);
  }
  const toolTitleMap: Record<string, TranslationKey> = {
    select: 'toolSelect',
    lasso: 'toolLasso',
    arrow: 'toolArrow',
    shape: 'toolShape',
    text: 'toolText',
    step: 'toolStep',
    emoji: 'toolEmoji',
    pen: 'toolPen',
    mask: 'toolMask',
    eraser: 'toolEraser'
  };
  toolButtons.forEach((b) => {
    const k = toolTitleMap[b.dataset.tool || ''];
    if (k) b.title = t(k);
  });
  const hint = document.getElementById('hintText');
  if (hint) hint.textContent = t('hintDefault');
  if (zoomScale === null) zoomLabelText.textContent = t('zoomFit');
  startScreen?.updateTranslations(t);
  mobileHud?.updateTranslations(t);
  objContextMenu?.updateTranslations(t);
  populateFontSelect(currentLocale);
  ensureLocaleFontsLoaded(currentLocale, () => {
    render();
    updatePreviews();
  });
}

function populateFontSelect(locale: Locale): void {
  const fonts = getLocaleFonts(locale);
  const prev = fontFamilySelect.value;
  fontFamilySelect.innerHTML = fonts
    .map((f) => `<option value='${f.value}' style='font-family:${f.value}'>${f.label}</option>`)
    .join('');
  if (fonts.some((f) => f.value === prev)) {
    fontFamilySelect.value = prev;
  } else {
    fontFamilySelect.value = fonts[0].value;
    currentFontFamily = fonts[0].value;
  }
}

localeSelect.value = currentLocale;
localeSelect.addEventListener('change', () => {
  currentLocale = localeSelect.value as Locale;
  saveLocale(currentLocale);
  t = createTranslator(currentLocale);
  applyTranslations();
  showToast(LOCALE_LABELS[currentLocale]);
});
localeSelect.addEventListener('click', (e) => e.stopPropagation());

btnHelp.addEventListener('click', () => {
  helpModal.classList.remove('hidden');
});
btnHelpClose.addEventListener('click', () => {
  helpModal.classList.add('hidden');
});
helpModal.addEventListener('click', (e) => {
  if (e.target === helpModal) helpModal.classList.add('hidden');
});

canvasWrap.addEventListener('pointerdown', (e) => {
  if (isSpaceDown) {
    isPanningCanvas = true;
    panStartClient = { x: e.clientX, y: e.clientY };
    panStartScroll = { left: canvasWrap.scrollLeft, top: canvasWrap.scrollTop };
    canvasWrap.classList.add('panning-active');
    e.preventDefault();
    e.stopPropagation();
  }
}, true);

window.addEventListener('pointermove', (e) => {
  if (isPanningCanvas) {
    canvasWrap.scrollLeft = panStartScroll.left - (e.clientX - panStartClient.x);
    canvasWrap.scrollTop = panStartScroll.top - (e.clientY - panStartClient.y);
  }
});

window.addEventListener('pointerup', () => {
  if (isPanningCanvas) {
    isPanningCanvas = false;
    canvasWrap.classList.remove('panning-active');
  }
});

canvasWrap.addEventListener(
  'wheel',
  (e) => {
    if (!e.ctrlKey && !e.metaKey) return;
    e.preventDefault();
    const cur = zoomScale === null ? getCurrentRenderedScale() : zoomScale;
    const factor = e.deltaY < 0 ? 1.12 : 0.88;
    zoomScale = Math.max(0.25, Math.min(4, cur * factor));
    applyZoom();
  },
  { passive: false }
);

window.addEventListener('keydown', (e) => {
  if (editingTextId) return;
  if (e.code === 'Space' && !isSpaceDown) {
    isSpaceDown = true;
    canvasWrap.classList.add('panning');
    e.preventDefault();
    return;
  }
  const ctrl = e.ctrlKey || e.metaKey;
  const key = e.key.toLowerCase();
  if (!ctrl && !e.altKey) {
    if (key === 'v') { setTool('select'); return; }
    if (key === 'q') { setTool('lasso'); return; }
    if (key === 'a') { setTool('arrow'); return; }
    if (key === 'r') { currentShapeKind = 'rect'; setTool('shape'); return; }
    if (key === 'o') { currentShapeKind = 'ellipse'; setTool('shape'); return; }
    if (key === 'l') { currentShapeKind = 'line'; setTool('shape'); return; }
    if (key === 't') { setTool('text'); return; }
    if (key === 'n') { setTool('step'); return; }
    if (key === 'p') { setTool('pen'); return; }
    if (key === 'm') { setTool('mask'); return; }
    if (key === 'e') { setTool('eraser'); return; }
  }
  if (ctrl && key === 'z') {
    e.preventDefault();
    if (e.shiftKey) restoreRedo();
    else restoreUndo();
  } else if (ctrl && key === 'y') {
    e.preventDefault();
    restoreRedo();
  } else if (ctrl && key === 'c') {
    if (selectedId) {
      const sel = objects.find((o) => o.id === selectedId);
      if (sel) {
        clipboardObj = sel;
        showToast('已複製選取物件');
      }
    } else {
      e.preventDefault();
      btnCopyImage.click();
    }
  } else if (ctrl && key === 'd' && selectedId) {
    e.preventDefault();
    const sel = objects.find((o) => o.id === selectedId);
    if (sel) {
      saveHistory();
      const copy = duplicateAnnotation(sel, 24);
      objects.push(copy);
      selectedId = copy.id;
      selectedIds = [copy.id];
      updateSubbar();
      render();
      showToast('已複製物件');
    }
  } else if (ctrl && e.key === ']' && selectedId) {
    e.preventDefault();
    applyLayerOrder('up');
  } else if (ctrl && e.key === '[' && selectedId) {
    e.preventDefault();
    applyLayerOrder('down');
  } else if ((e.key === 'Delete' || e.key === 'Backspace') && (selectedId || selectedIds.length)) {
    e.preventDefault();
    btnDelete.click();
  }
});

window.addEventListener('keyup', (e) => {
  if (e.code === 'Space') {
    isSpaceDown = false;
    isPanningCanvas = false;
    canvasWrap.classList.remove('panning', 'panning-active');
  }
});

btnRestoreDraft.addEventListener('click', async () => {
  if (!pendingDraft) return;
  try {
    await loadProjectJson(pendingDraft);
  } catch {
    showToast('草稿恢復失敗');
  }
  pendingDraft = null;
  draftBanner.classList.add('hidden');
});
btnDismissDraft.addEventListener('click', () => {
  pendingDraft = null;
  draftBanner.classList.add('hidden');
});

function initDemo(): void {
  const off = document.createElement('canvas');
  off.width = 920;
  off.height = 520;
  const octx = off.getContext('2d')!;
  const g = octx.createLinearGradient(0, 0, off.width, off.height);
  g.addColorStop(0, '#f8fafc');
  g.addColorStop(1, '#e2e8f0');
  octx.fillStyle = g;
  octx.fillRect(0, 0, off.width, off.height);
  octx.fillStyle = '#1e293b';
  octx.fillRect(60, 60, 800, 44);
  octx.fillStyle = '#fff';
  octx.fillRect(60, 104, 800, 356);
  octx.fillStyle = '#cbd5e1';
  octx.font = 'bold 15px sans-serif';
  octx.fillText('示範畫布（可上傳圖片、開啟空白方格計算紙，或按 Ctrl+V 貼上截圖）', 84, 87);
  octx.fillStyle = '#334155';
  octx.font = 'bold 24px sans-serif';
  octx.fillText('GoodShot 圖片標註與計算紙編輯器', 96, 165);
  octx.fillStyle = '#64748b';
  octx.font = '16px sans-serif';
  octx.fillText('新功能：矩形/圓角/圓/直線＋聚光燈、方格/點點計算紙、.goodshot 專案檔、PNG/JPG/WebP/PDF 匯出！', 96, 205);

  const img = new Image();
  img.onload = () => {
    bgImage = img;
    origBgImage = img;
    paperMode = false;
    canvas.width = img.width;
    canvas.height = img.height;
    applyCanvasPresets(img.width, img.height);
    zoomScale = null;
    applyZoom();
    updateSubbar();
    render();
  };
  img.src = off.toDataURL('image/png');

  loadAutoDraft()
    .then((draft) => {
      if (draft && draft.objects.length > 0) {
        pendingDraft = draft;
        draftBanner.classList.remove('hidden');
        startScreen?.setDraftVisible(true);
      }
    })
    .catch(() => {});
}

const btnEmbedSave = document.getElementById('btnEmbedSave') as HTMLButtonElement;
const startScreenHost = document.getElementById('startScreenHost') as HTMLDivElement;
const mobileHudHost = document.getElementById('mobileHudHost') as HTMLDivElement;
const trashZoneHost = document.getElementById('trashZoneHost') as HTMLDivElement;
const trashZone = createTrashZone(trashZoneHost);
const objContextMenuHost = document.getElementById('objContextMenuHost') as HTMLDivElement;
const objContextMenu = createObjectContextMenu(
  objContextMenuHost,
  {
    onDuplicate: duplicateSelectedObject,
    onLayer: (dir) => applyLayerOrder(dir),
    onOpenSettings: () => {
      updateSubbar();
      if (window.innerWidth < 768) {
        document.body.classList.add('mobile-subbar-open');
      }
    },
    onDelete: () => btnDelete.click()
  },
  t
);

let longPressTimer: number | null = null;
let longPressStart: { x: number; y: number } | null = null;

function cancelLongPress(): void {
  if (longPressTimer !== null) {
    window.clearTimeout(longPressTimer);
    longPressTimer = null;
  }
  longPressStart = null;
}

function startLongPress(clientX: number, clientY: number, obj: AnnotationObject): void {
  cancelLongPress();
  longPressStart = { x: clientX, y: clientY };
  longPressTimer = window.setTimeout(() => {
    longPressTimer = null;
    longPressStart = null;
    isDragging = false;
    dragMode = null;
    dragOrig = null;
    trashZone.hide();
    selectedId = obj.id;
    selectedIds = [obj.id];
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(15);
    }
    updateSubbar();
    render();
    objContextMenu.show(clientX, clientY);
  }, 420);
}

canvas.addEventListener('contextmenu', (e) => {
  const pos = getMousePos(e);
  const hit = hitTest(objects, pos, getHitScale());
  if (!hit) return;
  e.preventDefault();
  cancelLongPress();
  selectedId = hit.obj.id;
  selectedIds = [hit.obj.id];
  updateSubbar();
  render();
  objContextMenu.show(e.clientX, e.clientY);
});

document.addEventListener('pointerdown', (e) => {
  if (!objContextMenuHost.contains(e.target as Node)) {
    objContextMenu.hide();
  }
});

window.addEventListener('pointermove', (e) => {
  if (longPressStart) {
    if (Math.hypot(e.clientX - longPressStart.x, e.clientY - longPressStart.y) > 8) {
      cancelLongPress();
    }
  }
  if (isDragging && (dragMode === 'move' || dragMode === 'group-move')) {
    trashZone.updatePointer(e.clientX, e.clientY);
  }
});

window.addEventListener('pointerup', cancelLongPress);
window.addEventListener('pointercancel', cancelLongPress);

async function applyLoadedImage(img: HTMLImageElement, toastMsg: string): Promise<void> {
  const { img: finalImg } = await downscaleImageIfNeeded(img, 2400);
  bgImage = finalImg;
  origBgImage = finalImg;
  paperMode = false;
  isBgCropping = false;
  btnBgCrop.classList.remove('active');
  canvas.width = finalImg.width;
  canvas.height = finalImg.height;
  applyCanvasPresets(finalImg.width, finalImg.height);
  objects = [];
  historyManager.clear();
  selectedId = null;
  selectedIds = [];
  updateHistoryButtons();
  zoomScale = null;
  applyZoom();
  updateSubbar();
  render();
  startScreen?.hide();
  scheduleAutoDraft();
  showToast(toastMsg);
}

async function handleScreenCapture(): Promise<void> {
  try {
    const img = await captureScreenToImage();
    if (img) {
      await applyLoadedImage(img, t('toastScreenCaptured'));
    }
  } catch {
    showToast(t('toastScreenCaptureCanceled'));
  }
}

async function handleWebcamCapture(): Promise<void> {
  try {
    const img = await openWebcamCaptureModal(t);
    if (img) {
      await applyLoadedImage(img, t('toastImgLoaded'));
    }
  } catch {
    showToast(t('webcamError'));
  }
}

if (!isWebcamSupported()) {
  btnWebcam.classList.add('hidden');
} else {
  btnWebcam.addEventListener('click', handleWebcamCapture);
}

if (!isScreenCaptureSupported()) {
  btnScreenCapture.classList.add('hidden');
} else {
  btnScreenCapture.addEventListener('click', handleScreenCapture);
}

// S / M / L Size Preset Buttons
document.querySelectorAll<HTMLDivElement>('.size-presets').forEach((group) => {
  const target = group.dataset.presetTarget;
  const buttons = group.querySelectorAll<HTMLButtonElement>('.size-preset-btn');
  buttons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.presetIdx ?? 1);
      buttons.forEach((b) => b.classList.toggle('active', b === btn));
      let inputEl: HTMLInputElement | null = null;
      let val = 8;
      if (target === 'arrow') {
        inputEl = arrowWidthInput;
        val = currentPresets.arrow[idx];
      } else if (target === 'shape') {
        inputEl = shapeStrokeWidthInput;
        val = currentPresets.shape[idx];
      } else if (target === 'text') {
        inputEl = fontSizeInput;
        val = currentPresets.text[idx];
      } else if (target === 'step') {
        inputEl = stepSizeInput;
        val = currentPresets.step[idx];
      } else if (target === 'emoji') {
        inputEl = emojiSizeInput;
        val = currentPresets.emoji[idx];
      } else if (target === 'pen') {
        inputEl = penWidthInput;
        val =
          currentPenMode === 'highlighter'
            ? currentPresets.highlighter[idx]
            : currentPresets.pen[idx];
      }
      if (inputEl) {
        inputEl.value = String(val);
        inputEl.dispatchEvent(new Event('input'));
      }
    });
  });
});

async function handleMobileShare(): Promise<void> {
  if (isEmbedMode()) {
    btnEmbedSave.click();
    return;
  }
  const out = getExportCanvas();
  const blob = await new Promise<Blob | null>((resolve) => out.toBlob(resolve, 'image/png'));
  if (blob && typeof navigator !== 'undefined' && navigator.share && navigator.canShare) {
    const file = new File([blob], `goodshot_${Date.now()}.png`, { type: 'image/png' });
    if (navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: 'GoodShot' });
        return;
      } catch {
        // Fallback to export menu if user dismissed or share failed
      }
    }
  }
  shareMenu.classList.toggle('hidden');
}

const startScreen = createStartScreen(
  startScreenHost,
  {
    onUpload: () => fileInput.click(),
    onWebcam: handleWebcamCapture,
    onScreenCapture: handleScreenCapture,
    onQuickPaper: async (pattern) => {
      const isMobilePortrait = window.innerWidth < 768 && window.innerHeight > window.innerWidth;
      const width = isMobilePortrait ? 750 : 1200;
      const height = isMobilePortrait ? 1200 : 800;
      const img = await createPaperImage({
        pattern,
        bgColor: pattern === 'transparent' ? 'transparent' : '#ffffff',
        spacing: 28,
        width,
        height
      });
      bgImage = img;
      origBgImage = img;
      paperMode = true;
      isBgCropping = false;
      btnBgCrop.classList.remove('active');
      canvas.width = width;
      canvas.height = height;
      applyCanvasPresets(width, height);
      objects = [];
      historyManager.clear();
      selectedId = null;
      selectedIds = [];
      updateHistoryButtons();
      zoomScale = null;
      applyZoom();
      updateSubbar();
      render();
      scheduleAutoDraft();
      if (pattern === 'transparent') {
        selectColor('#111827');
        setTool('pen');
      }
      showToast(t('toastPaperCreated'));
    },
    onOpenPaperModal: () => btnNewPaper.click(),
    onDemo: () => {},
    onRestoreDraft: () => {
      startScreen.hide();
      btnRestoreDraft.click();
    }
  },
  t
);

const mobileHud = createMobileHud(
  mobileHudHost,
  {
    onUndo: restoreUndo,
    onRedo: restoreRedo,
    onOpenStart: () => startScreen.show(),
    onToggleTune: () => {
      document.body.classList.toggle('mobile-subbar-open');
    },
    onCloseSubbar: () => {
      document.body.classList.remove('mobile-subbar-open');
    },
    onSelectColor: (color) => {
      selectColor(color);
    },
    onSelectTool: (tool) => setTool(tool),
    onSelectEmoji: (em) => {
      currentEmoji = em;
      emojiButtons.forEach((x) => x.classList.toggle('active', x.dataset.emoji === em));
      const sel = objects.find((o) => o.id === selectedId && o.type === 'emoji');
      if (sel && sel.type === 'emoji') {
        saveHistory();
        sel.emoji = currentEmoji;
        render();
      }
      syncMobileStrip();
    },
    onInsertImage: () => btnInsertImage.click(),
    onCropBg: () => btnBgCrop.click(),
    onShare: handleMobileShare,
    onSelectPreset: (target, idx) => {
      const btn = document.querySelector<HTMLButtonElement>(
        `.size-presets[data-preset-target="${target}"] .size-preset-btn[data-preset-idx="${idx}"]`
      );
      if (btn) btn.click();
      syncMobileStrip();
    },
    onQuickAction: (action, val) => {
      if (action === 'penMode') {
        document.querySelector<HTMLButtonElement>(`#penOptions [data-pen-mode="${val}"]`)?.click();
      } else if (action === 'shapeKind') {
        document.querySelector<HTMLButtonElement>(`#shapeOptions [data-shape-kind="${val}"]`)?.click();
      } else if (action === 'maskType') {
        document.querySelector<HTMLButtonElement>(`#maskOptions [data-mask-type="${val}"]`)?.click();
      } else if (action === 'arrowStyle') {
        document.querySelector<HTMLButtonElement>(`#arrowOptions [data-arrow-style="${val}"]`)?.click();
      } else if (action === 'textStyle') {
        document.querySelector<HTMLButtonElement>(`#textOptions [data-text-style="${val}"]`)?.click();
      } else if (action === 'stepStyle') {
        document.querySelector<HTMLButtonElement>(`#stepOptions [data-step-style="${val}"]`)?.click();
      }
      syncMobileStrip();
    }
  },
  t
);

function syncMobileStrip(): void {
  const activePresetBtn = document.querySelector<HTMLButtonElement>(
    `.size-presets[data-preset-target="${currentTool}"] .size-preset-btn.active`
  );
  mobileHud?.updateStrip({
    tool: currentTool,
    penMode: currentPenMode,
    shapeKind: currentShapeKind,
    maskType: currentMaskType,
    arrowStyle: currentArrowStyle,
    textStyle: currentTextStyle,
    stepStyle: currentStepStyle,
    stepNum: Number(stepNextNumInput.value) || 1,
    emoji: currentEmoji,
    presetIdx: Number(activePresetBtn?.dataset.presetIdx ?? 1),
    hasSelection: Boolean(selectedId),
    isBgCropping
  });
}

syncMobileStrip();

if (isEmbedMode()) {
  btnEmbedSave.classList.remove('hidden');
  mobileHud.setEmbedMode(true);
  listenEmbedLoad((dataUrl) => {
    const img = new Image();
    img.onload = () => {
      bgImage = img;
      origBgImage = img;
      paperMode = false;
      canvas.width = img.width;
      canvas.height = img.height;
      objects = [];
      historyManager.clear();
      selectedId = null;
      selectedIds = [];
      updateHistoryButtons();
      zoomScale = null;
      applyZoom();
      updateSubbar();
      render();
      showToast('已載入外部圖片');
    };
    img.src = dataUrl;
  });
}

btnEmbedSave.addEventListener('click', () => {
  const out = getExportCanvas();
  const dataUrl = exportCanvasDataUrl(out, 'png');
  const sent = sendEmbedSave(dataUrl);
  showToast(sent ? '已回傳編輯後的圖片！' : '找不到外部主視窗（請由系統彈窗開啟）');
});

applyTranslations();
initDemo();
if (!isEmbedMode()) {
  startScreen.show();
}
