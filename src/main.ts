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
  PenMode,
  Point,
  StepStyle,
  TextStyle,
  ToolType
} from './types/editor';
import { getContrastStroke, getContrastText, uid } from './core/colors';
import { fitBgCropBoxToRatio, hitTestBgCrop, parseCropRatio } from './core/CropManager';
import { buildExportCanvas } from './core/Exporter';
import { HistoryManager } from './core/HistoryManager';
import { getGroupBounds, getObjectBounds, hitTest, hitTestSelectedUI, pointInPolygon } from './core/HitTest';
import { renderScene } from './core/Renderer';
import { renderIcon } from './ui/icons';

const app = document.getElementById('app');
if (!app) throw new Error('Missing #app container');

app.innerHTML = `
  <div class="toolbar">
    <div class="group">
      <button id="btnUpload" class="icon-btn" title="上傳圖片">${renderIcon('upload')}</button>
      <input type="file" id="fileInput" accept="image/*" class="hidden" />
      <button id="btnBgCrop" class="icon-btn" title="調整底圖（裁切 / 旋轉）">${renderIcon('crop')}</button>
    </div>

    <div class="group" id="toolButtons">
      <button class="icon-btn active" data-tool="select" title="選取 / 移動">${renderIcon('near_me')}</button>
      <button class="icon-btn" data-tool="lasso" title="套索多選">${renderIcon('lasso_select')}</button>
      <button class="icon-btn" data-tool="arrow" title="箭頭">${renderIcon('north_east')}</button>
      <button class="icon-btn" data-tool="text" title="文字">${renderIcon('title')}</button>
      <button class="icon-btn" data-tool="step" title="號碼順序 (1, 2, 3... / ①②③)">${renderIcon('looks_one')}</button>
      <button class="icon-btn" data-tool="emoji" title="表情符號">${renderIcon('mood')}</button>
      <button id="btnInsertImage" class="icon-btn" title="插入圖片 / 貼圖">${renderIcon('add_photo_alternate')}</button>
      <input type="file" id="insertImageInput" accept="image/*" class="hidden" />
      <button class="icon-btn" data-tool="pen" title="畫筆">${renderIcon('draw')}</button>
      <button class="icon-btn" data-tool="mask" title="遮蔽（馬賽克 / 模糊）">${renderIcon('water_drop')}</button>
      <button class="icon-btn" data-tool="eraser" title="橡皮擦">${renderIcon('ink_eraser')}</button>
    </div>

    <div class="group" id="colorGroup">
      <div class="swatch active" data-color="#ef4444" style="background:#ef4444" title="紅色"></div>
      <div class="swatch" data-color="#f97316" style="background:#f97316" title="橘色"></div>
      <div class="swatch" data-color="#facc15" style="background:#facc15" title="黃色"></div>
      <div class="swatch" data-color="#22c55e" style="background:#22c55e" title="綠色"></div>
      <div class="swatch" data-color="#3b82f6" style="background:#3b82f6" title="藍色"></div>
      <div class="swatch" data-color="#a855f7" style="background:#a855f7" title="紫色"></div>
      <div class="swatch" data-color="#ffffff" style="background:#ffffff" title="白色"></div>
      <div class="swatch" data-color="#111827" style="background:#111827" title="黑色"></div>
      <label class="custom-color-wrap" id="customColorWrap" title="自訂顏色">
        ${renderIcon('add', 15)}
        <input type="color" id="colorPicker" value="#ef4444" title="自訂顏色" />
      </label>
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
      <div class="dropdown-wrap">
        <button id="btnShare" class="primary" title="分享與匯出">
          ${renderIcon('share', 18)}
          <span>分享</span>
        </button>
        <div id="shareMenu" class="dropdown-menu hidden">
          <button id="btnCopyImage" style="justify-content:flex-start;" title="直接複製圖片到剪貼簿">
            ${renderIcon('content_copy', 18)}
            <span>複製圖片</span>
          </button>
          <button id="btnDownload" style="justify-content:flex-start;" title="下載 PNG（超出邊界自動補白底）">
            ${renderIcon('download', 18)}
            <span>下載 PNG</span>
          </button>
          <button id="btnCopyBase64" style="justify-content:flex-start;">
            ${renderIcon('code', 18)}
            <span>複製 Base64</span>
          </button>
        </div>
      </div>
      <div class="dropdown-wrap">
        <button id="btnMore" class="icon-btn" title="更多操作">${renderIcon('more_vert')}</button>
        <div id="moreMenu" class="dropdown-menu hidden">
          <button id="btnClear" style="justify-content:flex-start; color:#f87171;">
            ${renderIcon('delete_sweep', 18)}
            <span>清空所有標註</span>
          </button>
        </div>
      </div>
    </div>
  </div>

  <div class="subbar">
    <div id="arrowOptions" class="group hidden" style="border-right:none; gap:8px;">
      <button type="button" class="style-preview-btn active" data-arrow-style="tapered">
        <svg id="arrowPreviewTapered" width="44" height="18" viewBox="0 0 44 18"></svg>
        <span>漸粗</span>
      </button>
      <button type="button" class="style-preview-btn" data-arrow-style="rounded">
        <svg id="arrowPreviewRounded" width="44" height="18" viewBox="0 0 44 18"></svg>
        <span>圓潤</span>
      </button>
      <div class="slider-wrap">
        <span>粗細</span>
        <input type="range" id="arrowWidth" min="1" max="60" value="8" />
        <span id="arrowWidthVal">8</span>
      </div>
    </div>

    <div id="textOptions" class="group hidden" style="border-right:none; gap:8px;">
      <button type="button" class="style-preview-btn active" data-text-style="capsule">
        <span id="textPreviewCapsule" style="display:inline-flex;align-items:center;padding:2px 8px;border-radius:999px;font-weight:700;font-size:12px;">Aa</span>
        <span>膠囊底色</span>
      </button>
      <button type="button" class="style-preview-btn" data-text-style="outline">
        <span id="textPreviewOutline" style="display:inline-flex;align-items:center;padding:2px 4px;font-weight:700;font-size:14px;">Aa</span>
        <span>描邊文字</span>
      </button>
      <div class="slider-wrap">
        <span>字型</span>
        <select id="fontFamilySelect" style="padding:3px 6px;border-radius:6px;border:1px solid var(--border);background:#1e293b;color:#fff;font-size:12px;outline:none;">
          <option value='"Noto Sans TC", "PingFang TC", "Microsoft JhengHei", sans-serif'>思源黑體 / 系統黑體</option>
          <option value='"Iansui", "DFKai-SB", "BiauKai", cursive'>芫荽體 / 標楷體</option>
          <option value='"Huninn", "Arial Rounded MT Bold", "Microsoft JhengHei", sans-serif'>粉圓體 / 圓體</option>
          <option value='"Noto Serif TC", "PMingLiU", "MingLiU", serif'>思源宋體 / 明體</option>
        </select>
      </div>
      <div class="slider-wrap">
        <span>大小</span>
        <input type="range" id="fontSize" min="12" max="240" value="28" />
        <span id="fontSizeVal">28</span>
      </div>
    </div>

    <div id="stepOptions" class="group hidden" style="border-right:none; gap:8px;">
      <button type="button" class="style-preview-btn active" data-step-style="circle">
        <span id="stepPreviewCircle" style="display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;border-radius:50%;font-weight:700;font-size:13px;">1</span>
        <span>實心圓</span>
      </button>
      <button type="button" class="style-preview-btn" data-step-style="circled">
        <span id="stepPreviewCircled" style="display:inline-flex;align-items:center;justify-content:center;font-weight:700;font-size:18px;">①</span>
        <span>帶圈符號</span>
      </button>
      <div class="slider-wrap">
        <span>下一個號碼</span>
        <input type="number" id="stepNextNum" min="1" max="99" value="1" />
      </div>
      <div class="slider-wrap">
        <span>大小</span>
        <input type="range" id="stepSize" min="20" max="64" value="32" />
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
        <button type="button" id="btnMoreEmoji" class="style-preview-btn" title="更多表情符號或插入圖片">
          ${renderIcon('add', 16)}
        </button>
        <div id="emojiPopover" class="emoji-popover hidden">
          <div class="emoji-grid" id="moreEmojiGrid"></div>
          <button type="button" id="btnPopoverInsertImg" class="style-preview-btn" style="width:100%; justify-content:center;">
            ${renderIcon('add_photo_alternate', 16)}
            <span>插入自訂圖片</span>
          </button>
        </div>
      </div>
      <div class="slider-wrap" style="margin-left:6px;">
        <span>大小</span>
        <input type="range" id="emojiSize" min="24" max="120" value="44" />
        <span id="emojiSizeVal">44</span>
      </div>
    </div>

    <div id="penOptions" class="group hidden" style="border-right:none; gap:8px;">
      <button type="button" class="style-preview-btn active" data-pen-mode="pen">
        ${renderIcon('draw', 16)}
        <span>一般畫筆</span>
      </button>
      <button type="button" class="style-preview-btn" data-pen-mode="highlighter">
        ${renderIcon('border_color', 16)}
        <span>螢光筆</span>
      </button>
      <div class="slider-wrap">
        <span>粗細</span>
        <input type="range" id="penWidth" min="2" max="24" value="6" />
        <span id="penWidthVal">6</span>
      </div>
      <span id="highlighterHint" class="hidden" style="font-size:12px; color:#facc15;">按住 Shift 可畫直線</span>
    </div>

    <div id="maskOptions" class="group hidden" style="border-right:none; gap:8px;">
      <button type="button" class="style-preview-btn active" data-mask-type="mosaic">
        ${renderIcon('grid_on', 16)}
        <span>馬賽克</span>
      </button>
      <button type="button" class="style-preview-btn" data-mask-type="blur">
        ${renderIcon('blur_on', 16)}
        <span>模糊</span>
      </button>
      <div style="width:1px; height:18px; background:var(--border); margin:0 2px;"></div>
      <button type="button" class="style-preview-btn active" data-mask-shape="rect">
        ${renderIcon('rectangle', 16)}
        <span>方形</span>
      </button>
      <button type="button" class="style-preview-btn" data-mask-shape="ellipse">
        ${renderIcon('circle', 16)}
        <span>圓形</span>
      </button>
      <div class="slider-wrap">
        <span>強度</span>
        <input type="range" id="maskStrength" min="6" max="32" value="14" />
        <span id="maskStrengthVal">14</span>
      </div>
    </div>

    <div id="imageOptions" class="group hidden" style="border-right:none; gap:8px;">
      <button type="button" id="btnCropRect" class="style-preview-btn" title="在圖片上拖曳矩形框選裁切">
        ${renderIcon('crop', 16)}
        <span>矩形裁切</span>
      </button>
      <button type="button" id="btnCropFree" class="style-preview-btn" title="在圖片上自由圈選不規則形狀裁切">
        ${renderIcon('lasso_select', 16)}
        <span>不規則裁切</span>
      </button>
      <button type="button" id="btnCropReset" class="style-preview-btn" title="還原為未裁切前的原圖">
        ${renderIcon('restart_alt', 16)}
        <span>還原原圖</span>
      </button>
      <div style="width:1px; height:18px; background:var(--border); margin:0 2px;"></div>
      <button type="button" id="btnImgRotateLeft" class="style-preview-btn" title="圖片向左旋轉 90°">
        ${renderIcon('rotate_left', 16)}
        <span>左轉 90°</span>
      </button>
      <button type="button" id="btnImgRotateRight" class="style-preview-btn" title="圖片向右旋轉 90°">
        ${renderIcon('rotate_right', 16)}
        <span>右轉 90°</span>
      </button>
      <span id="cropModeHint" class="hidden" style="color:#60a5fa; font-size:12px; font-weight:700;">請在圖片上拖曳圈選裁切範圍</span>
    </div>

    <div id="bgCropOptions" class="group hidden" style="border-right:none; gap:8px; flex-wrap:wrap;">
      <button type="button" id="btnBgCropRect" class="style-preview-btn active" title="矩形裁切（8 控制點）">
        ${renderIcon('crop', 16)}
        <span>矩形</span>
      </button>
      <button type="button" id="btnBgCropFree" class="style-preview-btn" title="不規則自由圈選裁切">
        ${renderIcon('lasso_select', 16)}
        <span>不規則</span>
      </button>
      <div id="bgCropRatios" class="group" style="border-right:1px solid var(--border); padding-right:8px; gap:4px;">
        <button type="button" class="style-preview-btn active" data-ratio="free" style="font-size:12px; padding:3px 8px;">自訂</button>
        <button type="button" class="style-preview-btn" data-ratio="1:1" style="font-size:12px; padding:3px 8px;">1:1</button>
        <button type="button" class="style-preview-btn" data-ratio="4:3" style="font-size:12px; padding:3px 8px;">4:3</button>
        <button type="button" class="style-preview-btn" data-ratio="3:4" style="font-size:12px; padding:3px 8px;">3:4</button>
        <button type="button" class="style-preview-btn" data-ratio="16:9" style="font-size:12px; padding:3px 8px;">16:9</button>
        <button type="button" class="style-preview-btn" data-ratio="9:16" style="font-size:12px; padding:3px 8px;">9:16</button>
      </div>
      <button type="button" id="btnBgCropApply" class="primary" style="padding:4px 10px; font-size:12px;">
        ${renderIcon('check', 16)}
        <span>套用裁切</span>
      </button>
      <button type="button" id="btnBgCropCancel" class="style-preview-btn" style="font-size:12px; padding:4px 8px;">取消</button>
      <button type="button" id="btnBgCropReset" class="style-preview-btn hidden" title="還原為未裁切前的原圖" style="font-size:12px; padding:4px 8px;">
        ${renderIcon('restart_alt', 15)}
        <span>還原原圖</span>
      </button>
      <div style="width:1px; height:18px; background:var(--border); margin:0 2px;"></div>
      <button type="button" id="btnRotateLeft" class="style-preview-btn" title="底圖向左旋轉 90°" style="font-size:12px; padding:4px 8px;">
        ${renderIcon('rotate_left', 16)}
        <span>左轉 90°</span>
      </button>
      <button type="button" id="btnRotateRight" class="style-preview-btn" title="底圖向右旋轉 90°" style="font-size:12px; padding:4px 8px;">
        ${renderIcon('rotate_right', 16)}
        <span>右轉 90°</span>
      </button>
    </div>

    <div class="hint" id="hintText">可拖曳圖片到此，或按 Ctrl+V 貼上截圖</div>
  </div>

  <div class="canvas-wrap" id="canvasWrap">
    <div class="canvas-stage">
      <canvas id="canvas"></canvas>
      <textarea id="textOverlay" class="hidden" rows="1"></textarea>
    </div>
  </div>

  <div id="toast" class="toast hidden"></div>
`;

const canvas = document.getElementById('canvas') as HTMLCanvasElement;
const ctx = canvas.getContext('2d')!;
const canvasWrap = document.getElementById('canvasWrap') as HTMLDivElement;
const textOverlay = document.getElementById('textOverlay') as HTMLTextAreaElement;
const toast = document.getElementById('toast') as HTMLDivElement;

const btnUpload = document.getElementById('btnUpload') as HTMLButtonElement;
const fileInput = document.getElementById('fileInput') as HTMLInputElement;
const btnBgCrop = document.getElementById('btnBgCrop') as HTMLButtonElement;
const btnRotateLeft = document.getElementById('btnRotateLeft') as HTMLButtonElement;
const btnRotateRight = document.getElementById('btnRotateRight') as HTMLButtonElement;
const toolButtons = document.querySelectorAll<HTMLButtonElement>('#toolButtons button[data-tool]');
const btnInsertImage = document.getElementById('btnInsertImage') as HTMLButtonElement;
const insertImageInput = document.getElementById('insertImageInput') as HTMLInputElement;

const colorSwatches = document.querySelectorAll<HTMLElement>('.swatch');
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
const btnDownload = document.getElementById('btnDownload') as HTMLButtonElement;
const btnMore = document.getElementById('btnMore') as HTMLButtonElement;
const moreMenu = document.getElementById('moreMenu') as HTMLDivElement;
const btnCopyBase64 = document.getElementById('btnCopyBase64') as HTMLButtonElement;
const btnClear = document.getElementById('btnClear') as HTMLButtonElement;

const arrowOptions = document.getElementById('arrowOptions') as HTMLDivElement;
const arrowStyleButtons = document.querySelectorAll<HTMLButtonElement>('#arrowOptions .style-preview-btn');
const arrowPreviewTapered = document.getElementById('arrowPreviewTapered') as unknown as SVGSVGElement;
const arrowPreviewRounded = document.getElementById('arrowPreviewRounded') as unknown as SVGSVGElement;
const arrowWidthInput = document.getElementById('arrowWidth') as HTMLInputElement;
const arrowWidthVal = document.getElementById('arrowWidthVal') as HTMLSpanElement;

const textOptions = document.getElementById('textOptions') as HTMLDivElement;
const textStyleButtons = document.querySelectorAll<HTMLButtonElement>('#textOptions .style-preview-btn');
const textPreviewCapsule = document.getElementById('textPreviewCapsule') as HTMLSpanElement;
const textPreviewOutline = document.getElementById('textPreviewOutline') as HTMLSpanElement;
const fontFamilySelect = document.getElementById('fontFamilySelect') as HTMLSelectElement;
const fontSizeInput = document.getElementById('fontSize') as HTMLInputElement;
const fontSizeVal = document.getElementById('fontSizeVal') as HTMLSpanElement;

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
const btnPopoverInsertImg = document.getElementById('btnPopoverInsertImg') as HTMLButtonElement;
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

// State
let currentTool: ToolType = 'select';
let currentColor = '#ef4444';
let currentArrowStyle: ArrowStyle = 'tapered';
let currentTextStyle: TextStyle = 'capsule';
let currentFontFamily = '"Noto Sans TC", "PingFang TC", "Microsoft JhengHei", sans-serif';
let currentStepStyle: StepStyle = 'circle';
let currentEmoji = '✅';
let currentMaskType: MaskType = 'mosaic';
let currentMaskShape: MaskShape = 'rect';
let currentPenMode: PenMode = 'pen';

let bgImage: HTMLImageElement | null = null;
let origBgImage: HTMLImageElement | null = null;
let objects: AnnotationObject[] = [];
const historyManager = new HistoryManager(40);
let selectedId: string | null = null;
let selectedIds: string[] = [];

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

let zoomScale: number | null = null;
const ZOOM_STEPS = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 2, 3];
let isPinching = false;
let pinchStartDist = 0;
let pinchStartScale = 1;

function getTouchDist(touches: TouchList): number {
  const dx = touches[0].clientX - touches[1].clientX;
  const dy = touches[0].clientY - touches[1].clientY;
  return Math.hypot(dx, dy);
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

function updateHistoryButtons(): void {
  btnUndo.disabled = !historyManager.canUndo;
  btnRedo.disabled = !historyManager.canRedo;
}

function saveHistory(): void {
  historyManager.push({
    objects,
    bgImage,
    canvasWidth: canvas.width,
    canvasHeight: canvas.height
  });
  updateHistoryButtons();
}

function restoreUndo(): void {
  const prev = historyManager.undo({
    objects,
    bgImage,
    canvasWidth: canvas.width,
    canvasHeight: canvas.height
  });
  if (!prev) return;
  objects = prev.objects;
  bgImage = prev.bgImage;
  canvas.width = prev.canvasWidth;
  canvas.height = prev.canvasHeight;
  selectedId = null;
  selectedIds = [];
  updateHistoryButtons();
  applyZoom();
  updateSubbar();
  render();
  showToast('已復原');
}

function restoreRedo(): void {
  const next = historyManager.redo({
    objects,
    bgImage,
    canvasWidth: canvas.width,
    canvasHeight: canvas.height
  });
  if (!next) return;
  objects = next.objects;
  bgImage = next.bgImage;
  canvas.width = next.canvasWidth;
  canvas.height = next.canvasHeight;
  selectedId = null;
  selectedIds = [];
  updateHistoryButtons();
  applyZoom();
  updateSubbar();
  render();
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

function render(targetCtx: CanvasRenderingContext2D = ctx, includeSelection = true): void {
  renderScene(
    targetCtx,
    {
      bgImage,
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
  updateSubbar();
  render();
}

function updateSubbar(): void {
  const sel = objects.find((o) => o.id === selectedId);
  btnDelete.disabled = !selectedId && selectedIds.length === 0;

  arrowOptions.classList.add('hidden');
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
    if (sel && sel.type === 'arrow') {
      const w = sel.width !== undefined ? sel.width : 8;
      arrowWidthInput.value = String(w);
      arrowWidthVal.textContent = String(w);
    }
  } else if (currentTool === 'text' || (sel && sel.type === 'text')) {
    textOptions.classList.remove('hidden');
    const st = sel && sel.type === 'text' ? sel.style : currentTextStyle;
    textStyleButtons.forEach((b) => b.classList.toggle('active', b.dataset.textStyle === st));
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
}

function openTextEditor(obj: AnnotationObject & { type: 'text' }): void {
  editingTextId = obj.id;
  const rect = canvas.getBoundingClientRect();
  const scaleX = rect.width / canvas.width;
  const scaleY = rect.height / canvas.height;
  textOverlay.value = obj.text || '';
  textOverlay.style.left = `${obj.x * scaleX}px`;
  textOverlay.style.top = `${obj.y * scaleY}px`;
  textOverlay.style.fontSize = `${Math.max(14, obj.fontSize * scaleY)}px`;
  textOverlay.style.fontFamily = obj.fontFamily || currentFontFamily;
  textOverlay.classList.remove('hidden');
  window.setTimeout(() => textOverlay.focus(), 20);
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
  if (editingTextId) return;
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

  if (currentTool !== 'eraser') {
    const ui = hitTestSelectedUI(objects, selectedId, selectedIds, pos);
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
    const hit = hitTest(objects, pos);
    if (hit) {
      selectedId = hit.obj.id;
      selectedIds = [hit.obj.id];
      isDragging = true;
      dragMode = 'move';
      dragStart = pos;
      dragOrig = hit.obj.type === 'pen' ? { ...hit.obj, points: hit.obj.points.map((p) => ({ ...p })) } : { ...hit.obj };
      saveHistory();
    } else {
      selectedId = null;
      selectedIds = [];
    }
    updateSubbar();
    render();
    return;
  }

  if (currentTool === 'lasso') {
    isDrawing = true;
    lassoPoints = [pos];
    return;
  }

  if (currentTool === 'eraser') {
    const hit = hitTest(objects, pos);
    if (hit) {
      saveHistory();
      objects = objects.filter((o) => o.id !== hit.obj.id);
      if (selectedId === hit.obj.id) selectedId = null;
      updateSubbar();
      render();
    }
    return;
  }

  if (['arrow', 'text', 'step', 'emoji'].includes(currentTool)) {
    const hit = hitTest(objects, pos);
    if (hit) {
      selectedId = hit.obj.id;
      selectedIds = [hit.obj.id];
      isDragging = true;
      dragMode = 'move';
      dragStart = pos;
      dragOrig = hit.obj.type === 'pen' ? { ...hit.obj, points: hit.obj.points.map((p) => ({ ...p })) } : { ...hit.obj };
      saveHistory();
      updateSubbar();
      render();
      return;
    }
  }

  if (currentTool === 'text') {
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
      fontFamily: currentFontFamily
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
    activeObj = {
      id: uid(),
      type: 'arrow',
      x1: pos.x,
      y1: pos.y,
      x2: pos.x,
      y2: pos.y,
      color: currentColor,
      style: currentArrowStyle,
      width: Number(arrowWidthInput.value)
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
    const ui = hitTestSelectedUI(objects, selectedId, selectedIds, pos);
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
        } else if (obj.type === 'image' || obj.type === 'mosaic' || obj.type === 'blur') {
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
      } else if (dragMode === 'start') {
        obj.x1 = pos.x;
        obj.y1 = pos.y;
      } else if (dragMode === 'end') {
        obj.x2 = pos.x;
        obj.y2 = pos.y;
      } else if (dragMode === 'resize-arrow') {
        const origW = dragOrig.width !== undefined ? dragOrig.width : 8;
        const nw = Math.max(1, Math.round(origW + (dx + dy) * 0.15));
        obj.width = nw;
        arrowWidthInput.value = String(Math.min(60, nw));
        arrowWidthVal.textContent = String(nw);
      }
    } else if (dragMode === 'resize-emoji' && obj.type === 'emoji') {
      obj.size = Math.max(20, Math.min(180, dragOrig.size + (dx + dy) * 0.8));
      emojiSizeInput.value = String(Math.round(obj.size));
      emojiSizeVal.textContent = String(Math.round(obj.size));
    } else if (dragMode === 'resize-image' && obj.type === 'image') {
      const ratio = dragOrig.w / dragOrig.h;
      const nw = Math.max(24, dragOrig.w + dx);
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
      lassoPoints.push(pos);
    } else if (activeObj) {
      if (activeObj.type === 'arrow') {
        activeObj.x2 = pos.x;
        activeObj.y2 = pos.y;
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
    isDragging = false;
    dragMode = null;
    dragOrig = null;
    return;
  }
  if (isDrawing) {
    isDrawing = false;
    if (currentTool === 'lasso' && lassoPoints.length > 2) {
      selectedIds = objects
        .filter((o) => {
          const b = getObjectBounds(o);
          return pointInPolygon({ x: b.x + b.w / 2, y: b.y + b.h / 2 }, lassoPoints);
        })
        .map((o) => o.id);
      selectedId = selectedIds.length === 1 ? selectedIds[0] : null;
      lassoPoints = [];
      updateSubbar();
      render();
      return;
    }
    if (activeObj) {
      const valid =
        (activeObj.type === 'arrow' && Math.hypot(activeObj.x2 - activeObj.x1, activeObj.y2 - activeObj.y1) > 10) ||
        (activeObj.type === 'pen' && activeObj.points.length > 1) ||
        ((activeObj.type === 'mosaic' || activeObj.type === 'blur') &&
          Math.abs(activeObj.w) > 8 &&
          Math.abs(activeObj.h) > 8);
      if (valid) {
        saveHistory();
        objects.push(activeObj);
        selectedId = activeObj.id;
        selectedIds = [activeObj.id];
      }
      activeObj = null;
      updateSubbar();
      render();
    }
  }
});

canvas.addEventListener('dblclick', (e) => {
  const hit = hitTest(objects, getMousePos(e));
  if (hit && hit.obj.type === 'text') {
    selectedId = hit.obj.id;
    openTextEditor(hit.obj);
  }
});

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
  return buildExportCanvas(canvas.width, canvas.height, {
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
  });
}

// Toolbar & Subbar Bindings
toolButtons.forEach((b) => b.addEventListener('click', () => setTool(b.dataset.tool as ToolType)));

colorSwatches.forEach((sw) =>
  sw.addEventListener('click', () => {
    currentColor = sw.dataset.color || '#ef4444';
    colorPicker.value = currentColor;
    colorSwatches.forEach((s) => s.classList.toggle('active', s === sw));
    customColorWrap.classList.remove('active');
    customColorWrap.style.background = 'transparent';
    customColorWrap.style.color = '';
    const sel = objects.find((o) => o.id === selectedId);
    if (sel && 'color' in sel) {
      saveHistory();
      sel.color = currentColor;
      render();
    }
    updatePreviews();
  })
);

colorPicker.addEventListener('input', () => {
  currentColor = colorPicker.value;
  colorSwatches.forEach((s) => s.classList.remove('active'));
  customColorWrap.classList.add('active');
  customColorWrap.style.background = currentColor;
  customColorWrap.style.color = getContrastText(currentColor);
  const sel = objects.find((o) => o.id === selectedId);
  if (sel && 'color' in sel) {
    sel.color = currentColor;
    render();
  }
  updatePreviews();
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

fontFamilySelect.addEventListener('change', () => {
  currentFontFamily = fontFamilySelect.value;
  const sel = objects.find((o) => o.id === selectedId && o.type === 'text');
  if (sel && sel.type === 'text') {
    saveHistory();
    sel.fontFamily = currentFontFamily;
    render();
  }
  updatePreviews();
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
btnPopoverInsertImg.addEventListener('click', () => {
  emojiPopover.classList.add('hidden');
  insertImageInput.click();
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

// Background Crop & Rotate (restored btnBgCrop click listener!)
btnBgCrop.addEventListener('click', () => {
  if (!bgImage) return;
  isBgCropping = !isBgCropping;
  btnBgCrop.classList.toggle('active', isBgCropping);
  if (isBgCropping) {
    selectedId = null;
    selectedIds = [];
    bgCropFreePoints = [];
    bgCropBox = fitBgCropBoxToRatio(bgCropRatio, canvas.width, canvas.height);
  }
  updateSubbar();
  render();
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
        } else {
          const nx1 = o.y1;
          const ny1 = oldW - o.x1;
          const nx2 = o.y2;
          const ny2 = oldW - o.x2;
          o.x1 = nx1;
          o.y1 = ny1;
          o.x2 = nx2;
          o.y2 = ny2;
        }
      } else if (o.type === 'pen') {
        o.points = o.points.map((p) =>
          dir === 1 ? { ...p, x: oldH - p.y, y: p.x } : { ...p, x: p.y, y: oldW - p.x }
        );
      } else if (o.type === 'mosaic' || o.type === 'blur' || o.type === 'image') {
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
      activeObj = null;
      pinchStartDist = getTouchDist(e.touches);
      pinchStartScale = zoomScale === null ? getCurrentRenderedScale() : zoomScale;
    }
  },
  { passive: true }
);
canvasWrap.addEventListener(
  'touchmove',
  (e) => {
    if (isPinching && e.touches.length === 2) {
      e.preventDefault();
      const dist = getTouchDist(e.touches);
      if (pinchStartDist > 10) {
        const ratio = dist / pinchStartDist;
        zoomScale = Math.max(0.25, Math.min(4, pinchStartScale * ratio));
        applyZoom();
      }
    }
  },
  { passive: false }
);
canvasWrap.addEventListener('touchend', (e) => {
  if (e.touches.length < 2) isPinching = false;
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

btnDownload.addEventListener('click', () => {
  const out = getExportCanvas();
  const a = document.createElement('a');
  a.download = `annotated_${Date.now()}.png`;
  a.href = out.toDataURL('image/png');
  a.click();
  shareMenu.classList.add('hidden');
  showToast('已下載 PNG');
});

btnShare.addEventListener('click', (e) => {
  e.stopPropagation();
  moreMenu.classList.add('hidden');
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

btnMore.addEventListener('click', (e) => {
  e.stopPropagation();
  shareMenu.classList.add('hidden');
  moreMenu.classList.toggle('hidden');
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
  moreMenu.classList.add('hidden');
});

btnClear.addEventListener('click', () => {
  if (!objects.length) return;
  saveHistory();
  objects = [];
  selectedId = null;
  selectedIds = [];
  moreMenu.classList.add('hidden');
  updateSubbar();
  render();
  showToast('已清空所有標註');
});

document.addEventListener('click', () => {
  shareMenu.classList.add('hidden');
  moreMenu.classList.add('hidden');
  emojiPopover.classList.add('hidden');
});

function loadBgFile(file: File | undefined): void {
  if (!file || !file.type.startsWith('image/')) return;
  const reader = new FileReader();
  reader.onload = (ev) => {
    const img = new Image();
    img.onload = () => {
      bgImage = img;
      origBgImage = img;
      isBgCropping = false;
      btnBgCrop.classList.remove('active');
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
      const maxW = Math.min(260, canvas.width * 0.4);
      const ratio = img.naturalWidth / img.naturalHeight;
      const w = img.naturalWidth > maxW ? maxW : img.naturalWidth;
      const h = w / ratio;
      const obj: ImageObject = {
        id: uid(),
        type: 'image',
        img,
        origImg: img,
        x: (canvas.width - w) / 2,
        y: (canvas.height - h) / 2,
        w,
        h,
        rotation: 0
      };
      objects.push(obj);
      selectedId = obj.id;
      selectedIds = [obj.id];
      setTool('select');
      showToast('已插入圖片');
    };
    img.src = ev.target?.result as string;
  };
  reader.readAsDataURL(file);
}

btnUpload.addEventListener('click', () => fileInput.click());
fileInput.addEventListener('change', () => {
  loadBgFile(fileInput.files?.[0]);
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
  if (e.dataTransfer?.files.length) loadBgFile(e.dataTransfer.files[0]);
});
window.addEventListener('paste', (e) => {
  const items = e.clipboardData?.items;
  if (!items) return;
  for (const item of items) {
    if (item.type.includes('image')) {
      const f = item.getAsFile();
      if (f) loadBgFile(f);
      break;
    }
  }
});
window.addEventListener('keydown', (e) => {
  if (editingTextId) return;
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
    e.preventDefault();
    if (e.shiftKey) restoreRedo();
    else restoreUndo();
  } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
    e.preventDefault();
    restoreRedo();
  }
  if ((e.key === 'Delete' || e.key === 'Backspace') && (selectedId || selectedIds.length)) {
    e.preventDefault();
    btnDelete.click();
  }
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
  octx.fillText('示範畫布（可上傳圖片、拖曳放入或按 Ctrl+V 貼上截圖）', 84, 87);
  octx.fillStyle = '#334155';
  octx.font = 'bold 24px sans-serif';
  octx.fillText('GoodShot 圖片標註與局部遮蔽編輯器', 96, 165);
  octx.fillStyle = '#64748b';
  octx.font = '16px sans-serif';
  octx.fillText('已完成核心引擎模組化：箭頭、號碼、文字、馬賽克/模糊、底圖與貼圖旋轉裁切！', 96, 205);

  const img = new Image();
  img.onload = () => {
    bgImage = img;
    origBgImage = img;
    canvas.width = img.width;
    canvas.height = img.height;
    zoomScale = null;
    applyZoom();
    updateSubbar();
    render();
  };
  img.src = off.toDataURL('image/png');
}

initDemo();
