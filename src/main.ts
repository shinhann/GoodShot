import './styles/main.css';
import type {
  AnnotationObject,
  ArrowStyle,
  BgCropMode,
  Bounds,
  EraserMode,
  ImageCropMode,
  ImageObject,
  MaskShape,
  MaskType,
  PenMode,
  Point,
  ShapeFillMode,
  ShapeKind,
  StepStyle,
  TextStyle,
  ToolType
} from './types/editor';
import { getContrastStroke, getContrastText, uid } from './core/colors';
import { getObjectPenMode, penModeToBrush } from './core/Brushes';
import { fitBgCropBoxToRatio } from './core/CropManager';
import { buildDemoCanvas } from './core/DemoCanvas';
import { computeStickerMetrics, renderFreehandCroppedCanvas, SCISSORS_CURSOR } from './core/FreehandCrop';
import { buildExportCanvas, buildSelectedObjectsCanvas, exportCanvasDataUrl } from './core/Exporter';
import { HistoryManager } from './core/HistoryManager';
import {
  bringForward,
  bringToFront,
  duplicateAnnotation,
  sendBackward,
  sendToBack
} from './core/LayerManager';
import { createPaperImage } from './core/PaperGenerator';
import {
  computeFreeCropRect,
  computeWhiteBorderPad,
  rotateObjects90,
  shiftObjects
} from './core/BackgroundOps';
import { createChangeNotifier } from './core/EditorStore';
import { initCanvasController, type CanvasController } from './core/CanvasController';
import { initExportController, triggerDownload } from './core/ExportController';
import { initFileLoader } from './core/FileLoader';
import {
  clearAutoDraft,
  deserializeProject,
  loadAutoDraft,
  saveAutoDraft,
  serializeProject,
  type GoodShotProjectFile
} from './core/ProjectStorage';
import {
  createThumbnailDataUrl,
  isEmbedAutosaveEnabled,
  isEmbedMode,
  listenEmbedLoad,
  sendEmbedAutosave,
  sendEmbedReady,
  sendEmbedSave,
  type EmbedMeta
} from './core/EmbedBridge';
import { drawPen, renderScene } from './core/Renderer';
import {
  computeSizePresets,
  downscaleImageIfNeeded,
  getScreenUiScale,
  isMobileLayout,
  type SizePresets
} from './core/ViewportMath';
import { createTranslator, getSavedLocale, saveLocale } from './i18n';
import { ensureLocaleFontsLoaded, getLocaleFonts, loadCanvasFont } from './i18n/fonts';
import { LOCALE_LABELS, type Locale, type TranslationKey } from './i18n/locales';
import { captureScreenToImage, isScreenCaptureSupported } from './core/ScreenCapture';
import { isWebcamSupported, openWebcamCaptureModal } from './core/WebcamCapture';
import { createStartScreen } from './ui/StartScreen';
import { createMobileHud } from './ui/MobileHud';
import { createTrashZone } from './ui/TrashZone';
import { createObjectContextMenu } from './ui/ObjectContextMenu';
import { renderEditorTemplate } from './ui/EditorTemplate';
import { initHelpModal } from './ui/HelpModal';
import { initPaperModal } from './ui/PaperModal';
import { getRecentColors, PALETTE_36, recordRecentColor, resetRecentColors } from './core/ColorPalette';
import {
  canPromptInstall,
  initPwaInstall,
  isStandalonePwa,
  promptPwaInstall,
  subscribePwaInstall
} from './core/PwaInstall';

let currentLocale: Locale = getSavedLocale();
let t = createTranslator(currentLocale);

const app = document.getElementById('app');
if (!app) throw new Error('Missing #app container');

app.innerHTML = renderEditorTemplate();
const helpModal = initHelpModal(document.getElementById('btnHelp') as HTMLButtonElement | null);
initPwaInstall();

// DOM References
const canvas = document.getElementById('canvas') as HTMLCanvasElement;
const ctx = canvas.getContext('2d')!;
const canvasWrap = document.getElementById('canvasWrap') as HTMLDivElement;
const textOverlay = document.getElementById('textOverlay') as HTMLTextAreaElement;
const toast = document.getElementById('toast') as HTMLDivElement;

const btnNewPaper = document.getElementById('btnNewPaper') as HTMLButtonElement;
const btnWebcam = document.getElementById('btnWebcam') as HTMLButtonElement;
const btnScreenCapture = document.getElementById('btnScreenCapture') as HTMLButtonElement;
const btnBgCrop = document.getElementById('btnBgCrop') as HTMLButtonElement;
const btnRotateLeft = document.getElementById('btnRotateLeft') as HTMLButtonElement;
const btnRotateRight = document.getElementById('btnRotateRight') as HTMLButtonElement;
const btnAddBorder = document.getElementById('btnAddBorder') as HTMLButtonElement;
const toolButtons = document.querySelectorAll<HTMLButtonElement>('#toolButtons button[data-tool]');

const quickColorRow = document.getElementById('quickColorRow') as HTMLDivElement;
const palette36Grid = document.getElementById('palette36Grid') as HTMLDivElement;
const btnMoreColors = document.getElementById('btnMoreColors') as HTMLButtonElement;
const colorPopover = document.getElementById('colorPopover') as HTMLDivElement;
const colorPicker = document.getElementById('colorPicker') as HTMLInputElement;
const btnUndo = document.getElementById('btnUndo') as HTMLButtonElement;
const btnRedo = document.getElementById('btnRedo') as HTMLButtonElement;
const btnDelete = document.getElementById('btnDelete') as HTMLButtonElement;
const btnZoomOut = document.getElementById('btnZoomOut') as HTMLButtonElement;
const btnZoomLabel = document.getElementById('btnZoomLabel') as HTMLButtonElement;
const zoomLabelText = document.getElementById('zoomLabelText') as HTMLSpanElement;
const btnZoomIn = document.getElementById('btnZoomIn') as HTMLButtonElement;
const canvasStage = document.querySelector('.canvas-stage') as HTMLDivElement;
const localeSelect = document.getElementById('localeSelect') as HTMLSelectElement;
const btnClear = document.getElementById('btnClear') as HTMLButtonElement;

const layerOptions = document.getElementById('layerOptions') as HTMLDivElement;
const btnLayerOrder = document.getElementById('btnLayerOrder') as HTMLButtonElement | null;
const layerOrderMenu = document.getElementById('layerOrderMenu') as HTMLDivElement | null;
const btnLayerTop = document.getElementById('btnLayerTop') as HTMLButtonElement;
const btnLayerUp = document.getElementById('btnLayerUp') as HTMLButtonElement;
const btnLayerDown = document.getElementById('btnLayerDown') as HTMLButtonElement;
const btnLayerDuplicate = document.getElementById('btnLayerDuplicate') as HTMLButtonElement;
const btnLayerPngMenu = document.getElementById('btnLayerPngMenu') as HTMLButtonElement | null;
const layerPngMenu = document.getElementById('layerPngMenu') as HTMLDivElement | null;
const btnLayerCopyPng = document.getElementById('btnLayerCopyPng') as HTMLButtonElement | null;
const btnLayerExportPng = document.getElementById('btnLayerExportPng') as HTMLButtonElement;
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
const btnShapeFill = document.getElementById('btnShapeFill') as HTMLButtonElement;
const shapeFillLabel = document.getElementById('shapeFillLabel') as HTMLSpanElement;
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
const textOutlineWidthWrap = document.getElementById('textOutlineWidthWrap') as HTMLDivElement;
const textOutlineWidthInput = document.getElementById('textOutlineWidth') as HTMLInputElement;
const textOutlineWidthVal = document.getElementById('textOutlineWidthVal') as HTMLSpanElement;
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

const maskOptions = document.getElementById('maskOptions') as HTMLDivElement;
const maskTypeButtons = document.querySelectorAll<HTMLButtonElement>('#maskOptions .style-preview-btn[data-mask-type]');
const maskShapeButtons = document.querySelectorAll<HTMLButtonElement>('#maskOptions .style-preview-btn[data-mask-shape]');
const maskStrengthInput = document.getElementById('maskStrength') as HTMLInputElement;
const maskStrengthVal = document.getElementById('maskStrengthVal') as HTMLSpanElement;

const eraserOptions = document.getElementById('eraserOptions') as HTMLDivElement;
const eraserModeButtons = document.querySelectorAll<HTMLButtonElement>('#eraserOptions .style-preview-btn[data-eraser-mode]');
const eraserSizeWrap = document.getElementById('eraserSizeWrap') as HTMLDivElement;
const eraserSizeInput = document.getElementById('eraserSize') as HTMLInputElement;
const eraserSizeVal = document.getElementById('eraserSizeVal') as HTMLSpanElement;

const imageOptions = document.getElementById('imageOptions') as HTMLDivElement;
const btnCropRect = document.getElementById('btnCropRect') as HTMLButtonElement;
const btnCropFree = document.getElementById('btnCropFree') as HTMLButtonElement;
const btnImgBorder = document.getElementById('btnImgBorder') as HTMLButtonElement;
const btnImgShadow = document.getElementById('btnImgShadow') as HTMLButtonElement;
const btnCropReset = document.getElementById('btnCropReset') as HTMLButtonElement;
const btnImgRotateLeft = document.getElementById('btnImgRotateLeft') as HTMLButtonElement;
const btnImgRotateRight = document.getElementById('btnImgRotateRight') as HTMLButtonElement;

const bgCropOptions = document.getElementById('bgCropOptions') as HTMLDivElement;
const btnBgCropRect = document.getElementById('btnBgCropRect') as HTMLButtonElement;
const btnBgCropFree = document.getElementById('btnBgCropFree') as HTMLButtonElement;
const bgCropRatios = document.getElementById('bgCropRatios') as HTMLDivElement;
const bgCropRatioButtons = document.querySelectorAll<HTMLButtonElement>('#bgCropRatios .style-preview-btn');
const btnBgCropApply = document.getElementById('btnBgCropApply') as HTMLButtonElement;
const btnBgCropCancel = document.getElementById('btnBgCropCancel') as HTMLButtonElement;
const btnBgCropReset = document.getElementById('btnBgCropReset') as HTMLButtonElement;
const freehandCropBar = document.getElementById('freehandCropBar') as HTMLDivElement;
const btnFreehandBorder = document.getElementById('btnFreehandBorder') as HTMLButtonElement;
const btnFreehandShadow = document.getElementById('btnFreehandShadow') as HTMLButtonElement;
const btnFreehandRedraw = document.getElementById('btnFreehandRedraw') as HTMLButtonElement;
const btnFreehandCancel = document.getElementById('btnFreehandCancel') as HTMLButtonElement;

const draftBanner = document.getElementById('draftBanner') as HTMLDivElement;
const btnRestoreDraft = document.getElementById('btnRestoreDraft') as HTMLButtonElement;
const btnDismissDraft = document.getElementById('btnDismissDraft') as HTMLButtonElement;

// State
let currentTool: ToolType = 'arrow';
let currentColor = '#ef4444';
let currentArrowStyle: ArrowStyle = 'tapered';
const subbarEl = document.querySelector('.subbar') as HTMLDivElement;
const colorGroupEl = document.getElementById('colorGroup') as HTMLDivElement;
const btnHelpMenu = document.getElementById('btnHelpMenu') as HTMLButtonElement | null;
const helpMenuPopover = document.getElementById('helpMenuPopover') as HTMLDivElement | null;

let currentArrowShadow = true;
let currentShapeKind: ShapeKind = 'roundRect';
let deskSubbarDismissed = false;
let lastSelectedIdForSubbar: string | null = null;
let currentShapeDashed = false;
let currentShapeFillMode: ShapeFillMode = 'none';
let currentShapeShadow = true;
let isShowingDemo = false;
let currentShapeSpotlight = false;
let currentTextStyle: TextStyle = 'capsule';
let currentTextOutlineWidth = 4;
let currentTextShadow = true;
let currentFontFamily = getLocaleFonts(currentLocale)[0].value;
let currentStepStyle: StepStyle = 'circle';
let currentEmoji = '✅';
let currentMaskType: MaskType = 'mosaic';
let currentMaskShape: MaskShape = 'rect';
let currentPenMode: PenMode = 'pen';
let currentEraserMode: EraserMode = 'object';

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
let embedAutosaveTimer: number | undefined;
let embedDirty = false;
let embedReadyForAutosave = false;

let imageCropMode: ImageCropMode = null;
let cropRectStart: Point | null = null;
let cropRectCurrent: Point | null = null;
let cropPoints: Point[] = [];

let isBgCropping = false;
let prevZoomBeforeCrop: number | null = null;
let bgCropMode: BgCropMode = 'rect';
let bgCropRatio = 'free';
let bgCropBox: Bounds = { x: 0, y: 0, w: 0, h: 0 };
let bgCropFreePoints: Point[] = [];
let freehandWhiteBorder = true;
let freehandShadow = true;

let editingTextId: string | null = null;
let toastTimer: number | undefined;
let canvasController: CanvasController | null = null;

const isCoarsePointer = typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches;
let currentPresets: SizePresets = computeSizePresets(920, 520);

function getUiScale(): number {
  return getScreenUiScale(getCurrentRenderedScale(), isCoarsePointer);
}

function getHitScale(): number {
  return getUiScale();
}

function syncRangeInput(input: HTMLInputElement, label: HTMLSpanElement, val: number): void {
  const rounded = Math.round(val);
  if (rounded > Number(input.max)) {
    input.max = String(rounded);
  }
  input.value = String(rounded);
  label.textContent = String(rounded);
}

function getActivePenPresetIdx(): number {
  const activeBtn = document.querySelector<HTMLButtonElement>(
    '.size-presets[data-preset-target="pen"] .size-preset-btn.active'
  );
  const idx = Number(activeBtn?.dataset.presetIdx ?? 1);
  return idx === 0 || idx === 1 || idx === 2 ? idx : 1;
}

function applyPenModeRangeAndPreset(idx = getActivePenPresetIdx()): void {
  if (currentPenMode === 'highlighter') {
    penWidthInput.min = '10';
    penWidthInput.max = String(Math.max(64, currentPresets.highlighter[2] * 2));
    syncRangeInput(penWidthInput, penWidthVal, currentPresets.highlighter[idx]);
  } else {
    penWidthInput.min = '2';
    penWidthInput.max = String(Math.max(32, currentPresets.pen[2] * 2));
    syncRangeInput(penWidthInput, penWidthVal, currentPresets.pen[idx]);
  }
}

function applyCanvasPresets(w: number, h: number): void {
  currentPresets = computeSizePresets(w, h);
  fontSizeInput.max = String(Math.max(240, currentPresets.text[2] * 3));
  syncRangeInput(fontSizeInput, fontSizeVal, currentPresets.text[1]);

  arrowWidthInput.max = String(Math.max(48, currentPresets.arrow[2] * 2));
  syncRangeInput(arrowWidthInput, arrowWidthVal, currentPresets.arrow[1]);

  shapeStrokeWidthInput.max = String(Math.max(32, currentPresets.shape[2] * 2));
  syncRangeInput(shapeStrokeWidthInput, shapeStrokeWidthVal, currentPresets.shape[1]);

  stepSizeInput.max = String(Math.max(180, currentPresets.step[2] * 3));
  syncRangeInput(stepSizeInput, stepSizeVal, currentPresets.step[1]);

  emojiSizeInput.max = String(Math.max(200, currentPresets.emoji[2] * 3));
  syncRangeInput(emojiSizeInput, emojiSizeVal, currentPresets.emoji[1]);

  applyPenModeRangeAndPreset();
}

let zoomScale: number | null = null;
const ZOOM_STEPS = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 2, 3];

function applyZoom(): void {
  if (zoomScale === null) {
    canvas.classList.remove('zoomed');
    canvasStage.classList.remove('zoomed');
    canvas.style.width = '';
    canvas.style.height = '';
    zoomLabelText.textContent = t('zoomFit');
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
  toast.classList.remove('toast-interactive');
  toast.textContent = msg;
  toast.classList.remove('hidden');
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.add('hidden'), 2000);
}

function showTipOnce(tipId: string, msg: string): void {
  const key = `goodshot_tip_${tipId}`;
  try {
    if (localStorage.getItem(key) === '1') return;
    localStorage.setItem(key, '1');
  } catch {
    // Ignore storage quota / privacy mode errors
  }
  toast.innerHTML = '';
  const textSpan = document.createElement('span');
  textSpan.textContent = msg;
  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'toast-close';
  closeBtn.setAttribute('aria-label', t('close'));
  closeBtn.textContent = '×';
  closeBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    window.clearTimeout(toastTimer);
    toast.classList.add('hidden');
    toast.classList.remove('toast-interactive');
  });
  toast.appendChild(textSpan);
  toast.appendChild(closeBtn);
  toast.classList.add('toast-interactive');
  toast.classList.remove('hidden');
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    toast.classList.add('hidden');
    toast.classList.remove('toast-interactive');
  }, 4500);
}

function emitEmbedAutosave(): void {
  if (!isEmbedAutosaveEnabled() || !embedReadyForAutosave || !embedDirty) return;
  embedDirty = false;
  const out = getExportCanvas();
  const dataUrl = exportCanvasDataUrl(out, 'png');
  const thumbnailDataUrl = createThumbnailDataUrl(out, 480, 0.8);
  const project = serializeProject({
    canvasWidth: canvas.width,
    canvasHeight: canvas.height,
    paperMode,
    bgImage,
    origBgImage,
    objects
  });
  sendEmbedAutosave(dataUrl, {
    thumbnailDataUrl,
    project,
    meta: currentEmbedMeta
  });
}

function persistDraftNow(): void {
  const data = serializeProject({
    canvasWidth: canvas.width,
    canvasHeight: canvas.height,
    paperMode,
    bgImage,
    origBgImage,
    objects
  });
  saveAutoDraft(data).catch(() => {});
}

function scheduleAutoDraft(): void {
  window.clearTimeout(draftTimer);
  draftTimer = window.setTimeout(persistDraftNow, 600);

  if (isEmbedAutosaveEnabled() && embedReadyForAutosave) {
    embedDirty = true;
    window.clearTimeout(embedAutosaveTimer);
    embedAutosaveTimer = window.setTimeout(emitEmbedAutosave, 4000);
  }
}

function flushAutoDraft(): void {
  if (!draftTimer) return;
  window.clearTimeout(draftTimer);
  draftTimer = undefined;
  persistDraftNow();
}

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') flushAutoDraft();
});
window.addEventListener('pagehide', flushAutoDraft);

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
  showToast(t('toastUndo'));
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
  showToast(t('toastRedo'));
}

function shouldShowDeleteHandle(): boolean {
  return !isMobileLayout();
}

let penStaticCacheCanvas: HTMLCanvasElement | null = null;
let penStaticCacheId: string | null = null;

function render(targetCtx: CanvasRenderingContext2D = ctx, includeSelection = true): void {
  canvas.classList.toggle('signature-paper', paperMode && !bgImage);
  const transient = canvasController?.getTransientState() ?? {
    activeObj: null,
    lassoPoints: [],
    isCroppingImage: false,
    freehandPointerPos: null,
    freehandPointerDown: false,
    freehandSnapped: false,
    eraserCursorPos: null,
    groupFrame: null
  };
  const eraserCursor =
    includeSelection && currentTool === 'eraser' && transient.eraserCursorPos
      ? {
          x: transient.eraserCursorPos.x,
          y: transient.eraserCursorPos.y,
          radius:
            currentEraserMode === 'partial'
              ? Math.max(6, (Number(eraserSizeInput.value) || 22) / 2)
              : Math.max(12, 14 * getHitScale()),
          mode: currentEraserMode
        }
      : null;

  const sceneState = {
    bgImage,
    uiScale: includeSelection ? getUiScale() : 1,
    showDeleteHandle: shouldShowDeleteHandle(),
    objects,
    activeObj: transient.activeObj,
    selectedId,
    selectedIds,
    groupFrame: transient.groupFrame,
    currentTool,
    lassoPoints: transient.lassoPoints,
    isCroppingImage: transient.isCroppingImage,
    imageCropMode,
    cropRectStart,
    cropRectCurrent,
    cropPoints,
    isBgCropping,
    bgCropMode,
    bgCropBox,
    bgCropFreePoints,
    freehandPointerPos: transient.freehandPointerPos,
    freehandPointerDown: transient.freehandPointerDown,
    freehandSnapped: transient.freehandSnapped,
    eraserCursor
  };

  if (
    targetCtx === ctx &&
    includeSelection &&
    transient.activeObj?.type === 'pen' &&
    !transient.isCroppingImage &&
    !isBgCropping &&
    canvas.width > 0 &&
    canvas.height > 0
  ) {
    if (
      !penStaticCacheCanvas ||
      penStaticCacheCanvas.width !== canvas.width ||
      penStaticCacheCanvas.height !== canvas.height ||
      penStaticCacheId !== transient.activeObj.id
    ) {
      if (!penStaticCacheCanvas) {
        penStaticCacheCanvas = document.createElement('canvas');
      }
      if (
        penStaticCacheCanvas.width !== canvas.width ||
        penStaticCacheCanvas.height !== canvas.height
      ) {
        penStaticCacheCanvas.width = canvas.width;
        penStaticCacheCanvas.height = canvas.height;
      }
      const cacheCtx = penStaticCacheCanvas.getContext('2d');
      if (cacheCtx) {
        renderScene(cacheCtx, { ...sceneState, activeObj: null }, true);
        penStaticCacheId = transient.activeObj.id;
      }
    }
    if (penStaticCacheCanvas && penStaticCacheId === transient.activeObj.id) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(penStaticCacheCanvas, 0, 0);
      drawPen(ctx, transient.activeObj);
      return;
    }
  } else {
    penStaticCacheId = null;
  }

  renderScene(targetCtx, sceneState, includeSelection);
}

function updatePreviews(): void {
  const stroke = getContrastStroke(currentColor);
  const textCol = getContrastText(currentColor);

  arrowPreviewTapered.innerHTML = `
    <path d="M4 9 Q4 8 5.2 8 L29.5 6 L25.5 2 L41 9 L25.5 16 L29.5 12 L5.2 10 Q4 10 4 9 Z"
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
  stepPreviewCircle.style.border = `2px solid ${stroke}`;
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

function syncDesktopSubbarVisibility(hasContent: boolean): void {
  subbarEl.classList.toggle('desk-subbar-empty', !hasContent);
  subbarEl.classList.toggle('desk-subbar-hidden', deskSubbarDismissed && !isBgCropping);
}

function setTool(tool: ToolType): void {
  const isSameTool = currentTool === tool && !isBgCropping;
  if (isBgCropping) {
    isBgCropping = false;
    btnBgCrop.classList.remove('active');
  }
  if (editingTextId) closeTextEditor(true);
  if (isSameTool && !isMobileLayout()) {
    deskSubbarDismissed = !deskSubbarDismissed;
  } else {
    deskSubbarDismissed = false;
  }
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
  const hasAnySelection = Boolean(selectedId || selectedIds.length > 0);
  btnDelete.disabled = !hasAnySelection;
  btnDelete.classList.toggle('hidden', !hasAnySelection);

  if (!sel || sel.type !== 'image') imageCropMode = null;

  const isFreehandActive =
    (isBgCropping && bgCropMode === 'free') || (imageCropMode === 'free' && sel?.type === 'image');
  const isImageCropping = Boolean(imageCropMode && sel?.type === 'image');

  document.body.classList.toggle('bg-cropping', isBgCropping);
  document.body.classList.toggle('image-cropping', isImageCropping);
  document.body.classList.toggle('crop-freehand', isFreehandActive);

  if (selectedId !== lastSelectedIdForSubbar) {
    if (selectedId) deskSubbarDismissed = false;
    layerOrderMenu?.classList.add('hidden');
    layerPngMenu?.classList.add('hidden');
    lastSelectedIdForSubbar = selectedId;
  }
  if (!sel || isBgCropping || isImageCropping) {
    layerOrderMenu?.classList.add('hidden');
    layerPngMenu?.classList.add('hidden');
  }

  layerOptions.classList.toggle('hidden', !sel || isBgCropping || isImageCropping);
  arrowOptions.classList.add('hidden');
  shapeOptions.classList.add('hidden');
  textOptions.classList.add('hidden');
  stepOptions.classList.add('hidden');
  emojiOptions.classList.add('hidden');
  penOptions.classList.add('hidden');
  maskOptions.classList.add('hidden');
  eraserOptions.classList.add('hidden');
  imageOptions.classList.add('hidden');
  bgCropOptions.classList.add('hidden');

  const needsColor =
    !isBgCropping &&
    !isImageCropping &&
    (['arrow', 'shape', 'text', 'step', 'pen'].includes(currentTool) ||
      Boolean(sel && 'color' in sel));
  colorGroupEl.classList.toggle('hidden', !needsColor);

  const hasSubbarContent =
    isBgCropping ||
    Boolean(sel) ||
    ['arrow', 'shape', 'text', 'step', 'emoji', 'pen', 'mask', 'eraser'].includes(currentTool);
  syncDesktopSubbarVisibility(hasSubbarContent);

  if (isBgCropping) {
    bgCropOptions.classList.remove('hidden');
    btnBgCropRect.classList.toggle('active', bgCropMode === 'rect');
    btnBgCropFree.classList.toggle('active', bgCropMode === 'free');
    bgCropRatios.classList.toggle('hidden', bgCropMode !== 'rect');
    bgCropRatioButtons.forEach((b) => b.classList.toggle('active', b.dataset.ratio === bgCropRatio));
    btnBgCropReset.classList.toggle('hidden', !origBgImage || origBgImage === bgImage);
    freehandCropBar.classList.toggle('hidden', !isFreehandActive);
    btnFreehandBorder.classList.toggle('active', freehandWhiteBorder);
    btnFreehandBorder.setAttribute('aria-pressed', String(freehandWhiteBorder));
    btnFreehandShadow.classList.toggle('active', freehandShadow);
    btnFreehandShadow.setAttribute('aria-pressed', String(freehandShadow));
    btnFreehandRedraw.classList.toggle('hidden', bgCropFreePoints.length === 0);
    return;
  }

  if (currentTool === 'arrow' || (sel && sel.type === 'arrow')) {
    arrowOptions.classList.remove('hidden');
    const st = sel && sel.type === 'arrow' ? sel.style : currentArrowStyle;
    arrowStyleButtons.forEach((b) => b.classList.toggle('active', b.dataset.arrowStyle === st));
    const sh = sel && sel.type === 'arrow' ? sel.shadow !== false : currentArrowShadow;
    btnArrowShadow.classList.toggle('active', sh);
    if (sel && sel.type === 'arrow') {
      syncRangeInput(arrowWidthInput, arrowWidthVal, sel.width ?? 8);
    }
  } else if (currentTool === 'shape' || (sel && sel.type === 'shape')) {
    shapeOptions.classList.remove('hidden');
    const sk = sel && sel.type === 'shape' ? sel.shape : currentShapeKind;
    shapeKindButtons.forEach((b) => {
      const targetKind = b.dataset.shapeKind;
      const isActive =
        targetKind === sk || (targetKind === 'roundRect' && sk === 'rect');
      b.classList.toggle('active', isActive);
    });
    shapeRadiusWrap.classList.toggle('hidden', sk === 'line');
    const dashed = sel && sel.type === 'shape' ? sel.dashed : currentShapeDashed;
    const fillMode: ShapeFillMode = sel && sel.type === 'shape' ? (sel.fillMode ?? 'none') : currentShapeFillMode;
    const shadow = sel && sel.type === 'shape' ? sel.shadow : currentShapeShadow;
    const spotlight = sel && sel.type === 'shape' ? sel.spotlight : currentShapeSpotlight;
    btnShapeDashed.classList.toggle('active', dashed);
    btnShapeFill.classList.toggle('hidden', sk === 'line');
    btnShapeFill.classList.toggle('active', fillMode !== 'none');
    shapeFillLabel.textContent =
      fillMode === 'solid' ? t('fillSolid') : fillMode === 'soft' ? t('fillSoft') : t('fillNone');
    btnShapeShadow.classList.toggle('active', shadow);
    btnShapeSpotlight.classList.toggle('hidden', sk === 'line');
    btnShapeSpotlight.classList.toggle('active', spotlight);
    spotlightOpacityWrap.classList.toggle('hidden', sk === 'line' || !spotlight);
    if (sel && sel.type === 'shape') {
      syncRangeInput(shapeStrokeWidthInput, shapeStrokeWidthVal, sel.strokeWidth);
      const rVal = sel.shape === 'rect' ? 0 : (sel.borderRadius ?? 18);
      shapeRadiusInput.value = String(rVal);
      shapeRadiusVal.textContent = String(rVal);
      const op = Math.round((sel.spotlightOpacity || 0.55) * 100);
      spotlightOpacityInput.value = String(op);
      spotlightOpacityVal.textContent = `${op}%`;
    }
  } else if (currentTool === 'text' || (sel && sel.type === 'text')) {
    textOptions.classList.remove('hidden');
    const st = sel && sel.type === 'text' ? sel.style : currentTextStyle;
    textStyleButtons.forEach((b) => b.classList.toggle('active', b.dataset.textStyle === st));
    textOutlineWidthWrap.classList.toggle('hidden', st !== 'outline');
    const ow =
      sel && sel.type === 'text' && sel.outlineWidth !== undefined
        ? sel.outlineWidth
        : currentTextOutlineWidth;
    textOutlineWidthInput.value = String(ow);
    textOutlineWidthVal.textContent = String(ow);
    btnTextShadow.classList.toggle('active', sel && sel.type === 'text' ? sel.shadow !== false : currentTextShadow);
    if (sel && sel.type === 'text') {
      syncRangeInput(fontSizeInput, fontSizeVal, sel.fontSize);
      fontFamilySelect.value = sel.fontFamily || currentFontFamily;
    } else {
      fontFamilySelect.value = currentFontFamily;
    }
  } else if (currentTool === 'step' || (sel && sel.type === 'step')) {
    stepOptions.classList.remove('hidden');
    const st = sel && sel.type === 'step' ? sel.style : currentStepStyle;
    stepStyleButtons.forEach((b) => b.classList.toggle('active', b.dataset.stepStyle === st));
    if (sel && sel.type === 'step') {
      syncRangeInput(stepSizeInput, stepSizeVal, sel.size);
    }
  } else if (currentTool === 'emoji' || (sel && sel.type === 'emoji')) {
    emojiOptions.classList.remove('hidden');
    if (sel && sel.type === 'emoji') {
      syncRangeInput(emojiSizeInput, emojiSizeVal, sel.size);
    }
  } else if (currentTool === 'pen' || (sel && sel.type === 'pen')) {
    penOptions.classList.remove('hidden');
    const pm = sel && sel.type === 'pen' ? getObjectPenMode(sel) : currentPenMode;
    penModeButtons.forEach((b) => b.classList.toggle('active', b.dataset.penMode === pm));
    if (pm === 'highlighter') {
      penWidthInput.min = '10';
      penWidthInput.max = String(Math.max(64, currentPresets.highlighter[2] * 2));
      if (sel && sel.type === 'pen') {
        syncRangeInput(penWidthInput, penWidthVal, sel.width);
      } else if (Number(penWidthInput.value) < 10) {
        syncRangeInput(penWidthInput, penWidthVal, currentPresets.highlighter[getActivePenPresetIdx()]);
      }
    } else {
      penWidthInput.min = '2';
      penWidthInput.max = String(Math.max(32, currentPresets.pen[2] * 2));
      if (sel && sel.type === 'pen') {
        syncRangeInput(penWidthInput, penWidthVal, sel.width);
      }
    }
  } else if (currentTool === 'mask' || (sel && (sel.type === 'mosaic' || sel.type === 'blur'))) {
    maskOptions.classList.remove('hidden');
    const mt = sel && (sel.type === 'mosaic' || sel.type === 'blur') ? sel.type : currentMaskType;
    const sh = sel && (sel.type === 'mosaic' || sel.type === 'blur') ? sel.shape || 'rect' : currentMaskShape;
    maskTypeButtons.forEach((b) => b.classList.toggle('active', b.dataset.maskType === mt));
    maskShapeButtons.forEach((b) => b.classList.toggle('active', b.dataset.maskShape === sh));
    if (sel && (sel.type === 'mosaic' || sel.type === 'blur')) {
      maskStrengthInput.value = String(sel.strength || 20);
      maskStrengthVal.textContent = String(sel.strength || 20);
    }
  } else if (currentTool === 'eraser') {
    eraserOptions.classList.remove('hidden');
    eraserModeButtons.forEach((b) => b.classList.toggle('active', b.dataset.eraserMode === currentEraserMode));
    eraserSizeWrap.classList.toggle('hidden', currentEraserMode !== 'partial');
  } else if (sel && sel.type === 'image') {
    imageOptions.classList.remove('hidden');
    btnCropRect.classList.toggle('active', imageCropMode === 'rect');
    btnCropFree.classList.toggle('active', imageCropMode === 'free');
    const hasMask = Boolean(sel.cropMask);
    btnImgBorder.classList.toggle('hidden', !hasMask);
    btnImgBorder.classList.toggle('active', Boolean(sel.whiteBorder));
    btnImgBorder.setAttribute('aria-pressed', String(Boolean(sel.whiteBorder)));
    btnImgShadow.classList.toggle('hidden', !hasMask);
    btnImgShadow.classList.toggle('active', Boolean(sel.shadow));
    btnImgShadow.setAttribute('aria-pressed', String(Boolean(sel.shadow)));
    btnCropReset.classList.toggle('hidden', !sel.origImg || sel.origImg === sel.img);
  }
  const freehandPtsCount =
    isBgCropping && bgCropMode === 'free'
      ? bgCropFreePoints.length
      : imageCropMode === 'free'
        ? cropPoints.length
        : 0;
  freehandCropBar.classList.toggle('hidden', !isFreehandActive);
  btnFreehandBorder.classList.toggle('active', freehandWhiteBorder);
  btnFreehandBorder.setAttribute('aria-pressed', String(freehandWhiteBorder));
  btnFreehandShadow.classList.toggle('active', freehandShadow);
  btnFreehandShadow.setAttribute('aria-pressed', String(freehandShadow));
  btnFreehandRedraw.classList.toggle('hidden', freehandPtsCount === 0);
  updatePreviews();
  syncMobileStrip();
}

function autoResizeTextOverlay(): void {
  const rect = canvas.getBoundingClientRect();
  const maxWidth = Math.max(180, Math.min(560, rect.width - 16, window.innerWidth - 24));
  const maxHeight = Math.max(120, Math.min(360, window.innerHeight * 0.45));
  textOverlay.style.width = 'auto';
  textOverlay.style.height = 'auto';
  const lines = (textOverlay.value || ' ').split('\n');
  const longestLen = lines.reduce((m, l) => Math.max(m, l.length), 0);
  const fs = parseFloat(textOverlay.style.fontSize) || 18;
  const estWidth = Math.max(180, Math.min(maxWidth, longestLen * fs * 1.08 + 36));
  textOverlay.style.width = `${Math.round(estWidth)}px`;
  const targetHeight = Math.max(44, Math.min(maxHeight, textOverlay.scrollHeight + 4));
  textOverlay.style.height = `${Math.round(targetHeight)}px`;
  const curLeft = parseFloat(textOverlay.style.left) || 8;
  const curTop = parseFloat(textOverlay.style.top) || 8;
  const clampedLeft = Math.max(8, Math.min(Math.max(8, rect.width - estWidth - 8), curLeft));
  const clampedTop = Math.max(8, Math.min(Math.max(8, rect.height - targetHeight - 8), curTop));
  textOverlay.style.left = `${Math.round(clampedLeft)}px`;
  textOverlay.style.top = `${Math.round(clampedTop)}px`;
}

function openTextEditor(obj: AnnotationObject & { type: 'text' }): void {
  editingTextId = obj.id;
  const rect = canvas.getBoundingClientRect();
  const scaleX = rect.width / canvas.width;
  const scaleY = rect.height / canvas.height;
  textOverlay.value = obj.text || '';
  const maxLeft = Math.max(8, rect.width - 188);
  const maxTop = Math.max(8, rect.height - 54);
  const clampedLeft = Math.max(8, Math.min(maxLeft, obj.x * scaleX));
  const clampedTop = Math.max(8, Math.min(maxTop, obj.y * scaleY));
  textOverlay.style.left = `${clampedLeft}px`;
  textOverlay.style.top = `${clampedTop}px`;
  textOverlay.style.fontSize = `${Math.max(16, obj.fontSize * scaleY)}px`;
  textOverlay.style.fontFamily = obj.fontFamily || currentFontFamily;
  textOverlay.classList.remove('hidden');
  autoResizeTextOverlay();
  document.body.classList.add('mobile-text-editing');
  mobileHud?.closePopovers();
  document.body.classList.remove('mobile-subbar-open');
  textOverlay.focus();
}

textOverlay.addEventListener('input', autoResizeTextOverlay);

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
  document.body.classList.remove('mobile-text-editing');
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
    if (textOverlay.value.trim().length > 0 && !window.confirm(t('confirmDiscardText'))) {
      return;
    }
    closeTextEditor(false);
  }
});
textOverlay.addEventListener('blur', () => closeTextEditor(true));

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

  const outW = Math.max(1, Math.round(cw * sxRatio));
  const outH = Math.max(1, Math.round(ch * syRatio));
  let croppedDataUrl = '';
  let padX = 0;
  let padY = 0;
  let nextCropMask: ImageObject['cropMask'] = undefined;
  const usedBorder = imageCropMode === 'free' ? freehandWhiteBorder : false;
  const usedShadow = imageCropMode === 'free' ? freehandShadow : false;

  if (imageCropMode === 'free') {
    const localPoints = cropPoints.map((p) => ({
      x: (p.x - cx) * sxRatio,
      y: (p.y - cy) * syRatio
    }));
    const sx = (cx - sel.x) * sxRatio;
    const sy = (cy - sel.y) * syRatio;
    const sw = cw * sxRatio;
    const sh = ch * syRatio;
    nextCropMask = { sx, sy, sw, sh, outW, outH, localPoints };
    const { canvas: croppedCanvas, pad } = renderFreehandCroppedCanvas({
      sourceImg: sel.img,
      sx,
      sy,
      sw,
      sh,
      outW,
      outH,
      localPoints,
      options: { whiteBorder: usedBorder, shadow: usedShadow }
    });
    padX = pad / sxRatio;
    padY = pad / syRatio;
    croppedDataUrl = croppedCanvas.toDataURL('image/png');
  } else {
    const off = document.createElement('canvas');
    off.width = outW;
    off.height = outH;
    const octx = off.getContext('2d')!;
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
    croppedDataUrl = off.toDataURL('image/png');
  }

  const newImg = new Image();
  newImg.onload = () => {
    saveHistory();
    sel.img = newImg;
    sel.x = cx - padX;
    sel.y = cy - padY;
    sel.w = cw + padX * 2;
    sel.h = ch + padY * 2;
    sel.cropMask = nextCropMask;
    sel.whiteBorder = nextCropMask ? usedBorder : false;
    sel.shadow = nextCropMask ? usedShadow : false;
    imageCropMode = null;
    cropPoints = [];
    updateSubbar();
    render();
    showToast(t('toastImgCropDone'));
  };
  newImg.src = croppedDataUrl;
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
btnLayerOrder?.addEventListener('click', (e) => {
  e.stopPropagation();
  layerOrderMenu?.classList.toggle('hidden');
});
layerOrderMenu?.addEventListener('click', (e) => e.stopPropagation());
btnLayerTop.addEventListener('click', () => {
  applyLayerOrder('top');
  layerOrderMenu?.classList.add('hidden');
  layerPngMenu?.classList.add('hidden');
});
btnLayerUp.addEventListener('click', () => applyLayerOrder('up'));
btnLayerDown.addEventListener('click', () => applyLayerOrder('down'));
btnLayerBottom.addEventListener('click', () => {
  applyLayerOrder('bottom');
  layerOrderMenu?.classList.add('hidden');
  layerPngMenu?.classList.add('hidden');
});

function duplicateSelectedObject(): void {
  if (selectedIds.length > 1) {
    const copies = objects
      .filter((o) => selectedIds.includes(o.id))
      .map((o) => duplicateAnnotation(o, 24));
    if (!copies.length) return;
    saveHistory();
    objects.push(...copies);
    selectedId = null;
    selectedIds = copies.map((c) => c.id);
    updateSubbar();
    render();
    showToast(t('toastObjDuplicated'));
    return;
  }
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

function getSelectedExportCanvas(): HTMLCanvasElement | null {
  const ids = selectedIds.length ? selectedIds : selectedId ? [selectedId] : [];
  if (!ids.length) return null;
  const selObjs = objects.filter((o) => ids.includes(o.id));
  return buildSelectedObjectsCanvas(selObjs, 16);
}

function exportSelectedObjectPng(): void {
  const out = getSelectedExportCanvas();
  if (!out) return;
  triggerDownload(exportCanvasDataUrl(out, 'png'), `goodshot_sticker_${Date.now()}.png`);
  showToast(t('toastDlPng'));
}

async function copySelectedObjectPng(): Promise<void> {
  const out = getSelectedExportCanvas();
  if (!out) return;
  try {
    if (!navigator.clipboard || typeof ClipboardItem === 'undefined') {
      throw new Error('ClipboardItem unsupported');
    }
    const blob = await new Promise<Blob>((resolve, reject) => {
      out.toBlob((b) => (b ? resolve(b) : reject(new Error('toBlob failed'))), 'image/png');
    });
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
    showToast(t('toastObjPngCopied'));
  } catch {
    showToast(t('toastObjPngCopyFailed'));
  }
}

btnLayerDuplicate.addEventListener('click', duplicateSelectedObject);
btnLayerPngMenu?.addEventListener('click', (e) => {
  e.stopPropagation();
  layerOrderMenu?.classList.add('hidden');
  layerPngMenu?.classList.toggle('hidden');
});
layerPngMenu?.addEventListener('click', (e) => e.stopPropagation());
btnLayerCopyPng?.addEventListener('click', () => {
  layerPngMenu?.classList.add('hidden');
  void copySelectedObjectPng();
});
btnLayerExportPng.addEventListener('click', () => {
  layerPngMenu?.classList.add('hidden');
  exportSelectedObjectPng();
});

// Toolbar & Subbar Bindings
toolButtons.forEach((b) => b.addEventListener('click', () => setTool(b.dataset.tool as ToolType)));

btnMoreColors.addEventListener('click', (e) => {
  e.stopPropagation();
  colorPopover.classList.toggle('hidden');
});
colorPopover.addEventListener('click', (e) => e.stopPropagation());

function syncSwatchActiveState(): void {
  const cur = currentColor.toLowerCase();
  document.querySelectorAll<HTMLElement>('#quickColorRow .swatch, #palette36Grid .swatch').forEach((s) => {
    s.classList.toggle('active', (s.dataset.color || '').toLowerCase() === cur);
  });
}

function renderQuickColorRow(colors: string[]): void {
  quickColorRow.innerHTML = colors
    .map(
      (c) =>
        `<div class="swatch" data-color="${c}" style="background:${c}" title="${c}"></div>`
    )
    .join('');
  quickColorRow.querySelectorAll<HTMLElement>('.swatch').forEach((sw) => {
    sw.addEventListener('click', () => {
      selectColor(sw.dataset.color || '#ef4444');
      colorPopover.classList.add('hidden');
    });
  });
  syncSwatchActiveState();
}

function renderPalette36Grid(): void {
  palette36Grid.innerHTML = PALETTE_36.map(
    (c) => `<div class="swatch" data-color="${c}" style="background:${c}" title="${c}"></div>`
  ).join('');
  palette36Grid.querySelectorAll<HTMLElement>('.swatch').forEach((sw) => {
    sw.addEventListener('click', () => {
      selectColor(sw.dataset.color || '#ef4444');
      colorPopover.classList.add('hidden');
    });
  });
  syncSwatchActiveState();
}

renderQuickColorRow(getRecentColors());
renderPalette36Grid();

let colorPickerHistorySaved = false;

function selectColor(color: string, commit = true): void {
  currentColor = color;
  colorPicker.value = currentColor;
  if (commit) {
    renderQuickColorRow(recordRecentColor(currentColor));
  } else {
    syncSwatchActiveState();
  }
  const sel = objects.find((o) => o.id === selectedId);
  if (sel && 'color' in sel) {
    if (commit) {
      if (!colorPickerHistorySaved && sel.color !== currentColor) saveHistory();
      colorPickerHistorySaved = false;
    } else if (!colorPickerHistorySaved && sel.color !== currentColor) {
      saveHistory();
      colorPickerHistorySaved = true;
    }
    sel.color = currentColor;
    render();
  } else if (commit) {
    colorPickerHistorySaved = false;
  }
  updatePreviews();
  mobileHud?.setColor(currentColor);
}

colorPicker.addEventListener('input', () => {
  selectColor(colorPicker.value, false);
});
colorPicker.addEventListener('change', () => {
  selectColor(colorPicker.value, true);
});
document.getElementById('btnResetPalette')?.addEventListener('click', () => {
  renderQuickColorRow(resetRecentColors());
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
    const r = Number(shapeRadiusInput.value);
    if (sel.shape === 'rect' && r > 0) sel.shape = 'roundRect';
    sel.borderRadius = r;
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
btnShapeFill.addEventListener('click', () => {
  const order: ShapeFillMode[] = ['none', 'soft', 'solid'];
  const sel = objects.find((o) => o.id === selectedId && o.type === 'shape');
  const cur: ShapeFillMode = sel && sel.type === 'shape' ? (sel.fillMode ?? 'none') : currentShapeFillMode;
  const next = order[(order.indexOf(cur) + 1) % order.length];
  currentShapeFillMode = next;
  if (sel && sel.type === 'shape' && sel.shape !== 'line') {
    saveHistory();
    sel.fillMode = next;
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
textOutlineWidthInput.addEventListener('input', () => {
  const val = Number(textOutlineWidthInput.value);
  currentTextOutlineWidth = val;
  textOutlineWidthVal.textContent = String(val);
  const sel = objects.find((o) => o.id === selectedId && o.type === 'text');
  if (sel && sel.type === 'text') {
    sel.outlineWidth = val;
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

const emojiPopoverBackdrop = document.getElementById('emojiPopoverBackdrop') as HTMLDivElement | null;
const btnEmojiPopoverClose = document.getElementById('btnEmojiPopoverClose') as HTMLButtonElement | null;
let emojiPickerLoaded = false;

function closeEmojiPopover(): void {
  emojiPopover.classList.add('hidden');
  emojiPopoverBackdrop?.classList.add('hidden');
}

function applyPickedEmoji(em: string): void {
  currentEmoji = em;
  emojiButtons.forEach((x) => x.classList.toggle('active', x.dataset.emoji === em));
  const sel = objects.find((o) => o.id === selectedId && o.type === 'emoji');
  if (sel && sel.type === 'emoji') {
    saveHistory();
    sel.emoji = em;
    render();
  }
  closeEmojiPopover();
  if (currentTool !== 'emoji') {
    setTool('emoji');
  } else {
    syncMobileStrip();
  }
}

async function openEmojiPicker(): Promise<void> {
  emojiPopover.classList.remove('hidden');
  if (isMobileLayout()) {
    emojiPopoverBackdrop?.classList.remove('hidden');
  }
  if (!emojiPickerLoaded) {
    emojiPickerLoaded = true;
    await import('emoji-picker-element');
    const picker = document.createElement('emoji-picker');
    picker.classList.add('goodshot-emoji-picker');
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches) {
      picker.classList.add('light');
    } else {
      picker.classList.add('dark');
    }
    picker.addEventListener('emoji-click', (ev: Event) => {
      const detail = (ev as CustomEvent<{ unicode?: string }>).detail;
      if (detail?.unicode) applyPickedEmoji(detail.unicode);
    });
    moreEmojiGrid.innerHTML = '';
    moreEmojiGrid.appendChild(picker);
  }
}

emojiPopover.addEventListener('click', (e) => e.stopPropagation());
emojiPopoverBackdrop?.addEventListener('click', closeEmojiPopover);
btnEmojiPopoverClose?.addEventListener('click', closeEmojiPopover);

btnMoreEmoji.addEventListener('click', (e) => {
  e.stopPropagation();
  if (emojiPopover.classList.contains('hidden')) {
    void openEmojiPicker();
  } else {
    closeEmojiPopover();
  }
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
    const sel = objects.find((o) => o.id === selectedId && o.type === 'pen');
    if (sel && sel.type === 'pen') {
      saveHistory();
      sel.isHighlighter = currentPenMode === 'highlighter';
      sel.brush = penModeToBrush(currentPenMode);
      if (sel.isHighlighter && sel.width < 10) {
        sel.width = currentPresets.highlighter[getActivePenPresetIdx()];
      }
      render();
    } else {
      applyPenModeRangeAndPreset();
    }
    if (currentPenMode === 'highlighter') {
      showTipOnce('highlighter_shift', t('highlighterHint'));
    }
    updateSubbar();
  })
);
penWidthInput.addEventListener('input', () => {
  penWidthVal.textContent = penWidthInput.value;
  const sel = objects.find((o) => o.id === selectedId && o.type === 'pen');
  if (sel && sel.type === 'pen') {
    sel.width = Number(penWidthInput.value);
    render();
  }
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

eraserModeButtons.forEach((b) =>
  b.addEventListener('click', () => {
    currentEraserMode = (b.dataset.eraserMode as EraserMode) || 'object';
    updateSubbar();
  })
);
eraserSizeInput.addEventListener('input', () => {
  eraserSizeVal.textContent = eraserSizeInput.value;
});

btnCropRect.addEventListener('click', () => {
  imageCropMode = 'rect';
  showTipOnce('image_crop_drag', t('cropModeHint'));
  updateSubbar();
});
btnCropFree.addEventListener('click', () => {
  imageCropMode = 'free';
  cropPoints = [];
  canvasController?.resetFreehandState();
  canvas.style.cursor = SCISSORS_CURSOR;
  if (isMobileLayout()) {
    document.body.classList.remove('mobile-subbar-open');
  }
  showTipOnce('image_crop_drag', t('cropModeHint'));
  updateSubbar();
  render();
});
function rebakeSelectedImageSticker(nextBorder: boolean, nextShadow: boolean): void {
  const sel = objects.find((o): o is ImageObject => o.id === selectedId && o.type === 'image');
  if (!sel || !sel.cropMask || !sel.origImg) return;
  const mask = sel.cropMask;
  const prevMetrics = computeStickerMetrics(mask.outW, mask.outH, {
    whiteBorder: Boolean(sel.whiteBorder),
    shadow: Boolean(sel.shadow)
  });
  const scaleX = sel.w / prevMetrics.totalW;
  const scaleY = sel.h / prevMetrics.totalH;
  const baseX = sel.x + prevMetrics.pad * scaleX;
  const baseY = sel.y + prevMetrics.pad * scaleY;

  const { canvas: nextCanvas, pad, totalW, totalH } = renderFreehandCroppedCanvas({
    sourceImg: sel.origImg,
    sx: mask.sx,
    sy: mask.sy,
    sw: mask.sw,
    sh: mask.sh,
    outW: mask.outW,
    outH: mask.outH,
    localPoints: mask.localPoints,
    options: { whiteBorder: nextBorder, shadow: nextShadow }
  });

  const newImg = new Image();
  newImg.onload = () => {
    saveHistory();
    sel.img = newImg;
    sel.whiteBorder = nextBorder;
    sel.shadow = nextShadow;
    sel.x = baseX - pad * scaleX;
    sel.y = baseY - pad * scaleY;
    sel.w = totalW * scaleX;
    sel.h = totalH * scaleY;
    updateSubbar();
    render();
  };
  newImg.src = nextCanvas.toDataURL('image/png');
}

btnImgBorder.addEventListener('click', () => {
  const sel = objects.find((o): o is ImageObject => o.id === selectedId && o.type === 'image');
  if (!sel?.cropMask) return;
  rebakeSelectedImageSticker(!sel.whiteBorder, Boolean(sel.shadow));
});

btnImgShadow.addEventListener('click', () => {
  const sel = objects.find((o): o is ImageObject => o.id === selectedId && o.type === 'image');
  if (!sel?.cropMask) return;
  rebakeSelectedImageSticker(Boolean(sel.whiteBorder), !sel.shadow);
});

btnCropReset.addEventListener('click', () => {
  const sel = objects.find((o): o is ImageObject => o.id === selectedId && o.type === 'image');
  if (sel && sel.origImg) {
    saveHistory();
    sel.img = sel.origImg;
    sel.cropMask = undefined;
    sel.whiteBorder = false;
    sel.shadow = false;
    const r = sel.origImg.naturalWidth / sel.origImg.naturalHeight;
    sel.h = sel.w / r;
    imageCropMode = null;
    updateSubbar();
    render();
    showToast(t('toastStickerReset'));
  }
});
btnImgRotateLeft.addEventListener('click', () => {
  const sel = objects.find((o): o is ImageObject => o.id === selectedId && o.type === 'image');
  if (!sel) return;
  saveHistory();
  sel.rotation = (sel.rotation || 0) - Math.PI / 2;
  render();
  showToast(t('toastImgRotLeft'));
});
btnImgRotateRight.addEventListener('click', () => {
  const sel = objects.find((o): o is ImageObject => o.id === selectedId && o.type === 'image');
  if (!sel) return;
  saveHistory();
  sel.rotation = (sel.rotation || 0) + Math.PI / 2;
  render();
  showToast(t('toastImgRotRight'));
});

// Paper Modal & Live Preview
const notifyChange = createChangeNotifier({
  render,
  updateSubbar,
  syncMobileStrip,
  scheduleAutoDraft,
  applyZoom
});

const paperModalController = initPaperModal({
  onCreatePaper: ({ img, width, height }) => {
    if (objects.length > 0 && !isShowingDemo && !window.confirm(t('confirmReplaceCanvas'))) {
      return;
    }
    bgImage = img;
    origBgImage = img;
    paperMode = true;
    isShowingDemo = false;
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
    currentPenMode = 'pen';
    applyPenModeRangeAndPreset();
    selectColor('#111827');
    setTool('pen');
    notifyChange({ zoom: true, subbar: true, render: true, draft: true });
    showToast(t('toastPaperCreatedBlack'));
  }
});
btnNewPaper.addEventListener('click', paperModalController.open);

function addWhiteBorder(): void {
  if (!bgImage) return;
  const pad = computeWhiteBorderPad(canvas.width, canvas.height);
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
    shiftObjects(objects, pad, pad);
    if (isBgCropping) {
      bgCropBox = fitBgCropBoxToRatio(bgCropRatio, nw, nh);
    }
    notifyChange({ zoom: true, subbar: true, render: true });
    showToast(t('toastBorderAdded'));
  };
  newImg.src = off.toDataURL('image/png');
}

btnAddBorder.addEventListener('click', addWhiteBorder);

let bgCropSnapshot: {
  bgImage: HTMLImageElement | null;
  origBgImage: HTMLImageElement | null;
  width: number;
  height: number;
  objects: AnnotationObject[];
} | null = null;

function cloneObjectsShallow(list: AnnotationObject[]): AnnotationObject[] {
  return list.map((o) =>
    o.type === 'pen' ? { ...o, points: o.points.map((p) => ({ ...p })) } : { ...o }
  );
}

function restoreBgCropSnapshot(): void {
  if (bgCropSnapshot) {
    bgImage = bgCropSnapshot.bgImage;
    origBgImage = bgCropSnapshot.origBgImage;
    canvas.width = bgCropSnapshot.width;
    canvas.height = bgCropSnapshot.height;
    objects = bgCropSnapshot.objects;
    bgCropSnapshot = null;
  }
  bgCropRatio = 'free';
}

// Background Crop & Rotate
btnBgCrop.addEventListener('click', () => {
  if (!bgImage) return;
  isBgCropping = !isBgCropping;
  btnBgCrop.classList.toggle('active', isBgCropping);
  if (isBgCropping) {
    bgCropSnapshot = {
      bgImage,
      origBgImage,
      width: canvas.width,
      height: canvas.height,
      objects: cloneObjectsShallow(objects)
    };
    prevZoomBeforeCrop = zoomScale;
    zoomScale = null;
    applyZoom();
    selectedId = null;
    selectedIds = [];
    bgCropFreePoints = [];
    bgCropBox = fitBgCropBoxToRatio(bgCropRatio, canvas.width, canvas.height);
    if (isMobileLayout()) {
      document.body.classList.add('mobile-subbar-open');
    }
  } else {
    canvasController?.resetFreehandState();
    restoreBgCropSnapshot();
    bgCropFreePoints = [];
    zoomScale = prevZoomBeforeCrop;
    applyZoom();
    document.body.classList.remove('mobile-subbar-open');
  }
  updateSubbar();
  render();
});

subbarEl.addEventListener('click', (e) => {
  if (!isMobileLayout()) return;
  const btn = (e.target as HTMLElement).closest('button');
  if (!btn) return;
  if (
    btn.id === 'btnLayerOrder' ||
    btn.id === 'btnLayerPngMenu' ||
    btn.id === 'btnLayerUp' ||
    btn.id === 'btnLayerDown'
  ) {
    return;
  }
  if (isBgCropping && btn.id !== 'btnBgCropApply' && btn.id !== 'btnBgCropCancel') return;
  document.body.classList.remove('mobile-subbar-open');
});

bgCropRatios.addEventListener(
  'wheel',
  (e) => {
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
      e.preventDefault();
      bgCropRatios.scrollLeft += e.deltaY;
    }
  },
  { passive: false }
);

const btnAddSourceMenu = document.getElementById('btnAddSourceMenu') as HTMLButtonElement | null;
const addSourceMenu = document.getElementById('addSourceMenu') as HTMLDivElement | null;
const btnDeskMore = document.getElementById('btnDeskMore') as HTMLButtonElement | null;
const deskMoreMenu = document.getElementById('deskMoreMenu') as HTMLDivElement | null;
const btnQuickCopyImg = document.getElementById('btnQuickCopyImg') as HTMLButtonElement | null;
const btnDeskMoreHelp = document.getElementById('btnDeskMoreHelp') as HTMLButtonElement | null;

const closeDeskTopMenus = (includeShare = false) => {
  addSourceMenu?.classList.add('hidden');
  btnAddSourceMenu?.setAttribute('aria-expanded', 'false');
  deskMoreMenu?.classList.add('hidden');
  btnDeskMore?.setAttribute('aria-expanded', 'false');
  if (includeShare) exportController.closeShareMenu();
};

btnAddSourceMenu?.addEventListener('click', (e) => {
  e.stopPropagation();
  const willOpen = addSourceMenu?.classList.contains('hidden') ?? false;
  closeDeskTopMenus(true);
  addSourceMenu?.classList.toggle('hidden', !willOpen);
  btnAddSourceMenu.setAttribute('aria-expanded', String(willOpen));
});
addSourceMenu?.addEventListener('click', (e) => {
  e.stopPropagation();
  const target = e.target as HTMLElement;
  if (target.closest('button')) closeDeskTopMenus();
});

btnDeskMore?.addEventListener('click', (e) => {
  e.stopPropagation();
  const willOpen = deskMoreMenu?.classList.contains('hidden') ?? false;
  closeDeskTopMenus(true);
  deskMoreMenu?.classList.toggle('hidden', !willOpen);
  btnDeskMore.setAttribute('aria-expanded', String(willOpen));
});
deskMoreMenu?.addEventListener('click', (e) => {
  e.stopPropagation();
  const target = e.target as HTMLElement;
  if (target.closest('button, a')) closeDeskTopMenus();
});

document.getElementById('btnShare')?.addEventListener('click', () => {
  closeDeskTopMenus(false);
});

btnQuickCopyImg?.addEventListener('click', () => {
  closeDeskTopMenus(true);
  exportController.copyImage();
});

btnDeskMoreHelp?.addEventListener('click', () => {
  closeDeskTopMenus(true);
  document.getElementById('btnHelp')?.click();
});

window.addEventListener('click', () => closeDeskTopMenus(false));
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeDeskTopMenus(true);
});

btnHelpMenu?.addEventListener('click', (e) => {
  e.stopPropagation();
  helpMenuPopover?.classList.toggle('hidden');
});
helpMenuPopover?.addEventListener('click', (e) => e.stopPropagation());
document.getElementById('btnHelp')?.addEventListener('click', () => {
  helpMenuPopover?.classList.add('hidden');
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
  canvasController?.resetFreehandState();
  canvas.style.cursor = SCISSORS_CURSOR;
  if (isMobileLayout()) {
    document.body.classList.remove('mobile-subbar-open');
  }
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
function cancelFreehandCrop(): void {
  canvasController?.resetFreehandState();
  if (isBgCropping && bgCropMode === 'free') {
    isBgCropping = false;
    restoreBgCropSnapshot();
    bgCropFreePoints = [];
    btnBgCrop.classList.remove('active');
    zoomScale = prevZoomBeforeCrop;
    applyZoom();
  }
  if (imageCropMode === 'free') {
    imageCropMode = null;
    cropPoints = [];
  }
  document.body.classList.remove('mobile-subbar-open');
  updateSubbar();
  render();
}

btnFreehandBorder.addEventListener('click', () => {
  freehandWhiteBorder = !freehandWhiteBorder;
  updateSubbar();
});

btnFreehandShadow.addEventListener('click', () => {
  freehandShadow = !freehandShadow;
  updateSubbar();
});

btnFreehandRedraw.addEventListener('click', () => {
  canvasController?.resetFreehandState();
  if (isBgCropping && bgCropMode === 'free') {
    bgCropFreePoints = [];
  } else if (imageCropMode === 'free') {
    cropPoints = [];
  }
  updateSubbar();
  render();
});

btnFreehandCancel.addEventListener('click', cancelFreehandCrop);

btnBgCropCancel.addEventListener('click', () => {
  canvasController?.resetFreehandState();
  isBgCropping = false;
  restoreBgCropSnapshot();
  bgCropFreePoints = [];
  btnBgCrop.classList.remove('active');
  zoomScale = prevZoomBeforeCrop;
  applyZoom();
  document.body.classList.remove('mobile-subbar-open');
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
  showToast(t('toastBgReset'));
});
function applyBgCrop(): void {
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
  } else if (bgCropMode === 'free') {
    const freeRect = computeFreeCropRect(bgCropFreePoints, canvas.width, canvas.height);
    if (!freeRect) {
      showToast(t('toastCropSelectFirst'));
      return;
    }
    ({ cx, cy, cw, ch } = freeRect);
  } else {
    showToast(t('toastCropSelectFirst'));
    return;
  }

  if (cw < 20 || ch < 20) {
    showToast(t('toastCropTooSmall'));
    return;
  }

  let croppedDataUrl = '';
  let finalW = cw;
  let finalH = ch;
  let pad = 0;

  if (bgCropMode === 'free') {
    const localPoints = bgCropFreePoints.map((p) => ({ x: p.x - cx, y: p.y - cy }));
    const res = renderFreehandCroppedCanvas({
      sourceImg: bgImage,
      sx: cx,
      sy: cy,
      sw: cw,
      sh: ch,
      outW: cw,
      outH: ch,
      localPoints,
      options: { whiteBorder: freehandWhiteBorder, shadow: freehandShadow }
    });
    pad = res.pad;
    finalW = res.totalW;
    finalH = res.totalH;
    croppedDataUrl = res.canvas.toDataURL('image/png');
  } else {
    const off = document.createElement('canvas');
    off.width = cw;
    off.height = ch;
    const octx = off.getContext('2d')!;
    octx.drawImage(bgImage, cx, cy, cw, ch, 0, 0, cw, ch);
    croppedDataUrl = off.toDataURL('image/png');
  }

  const newImg = new Image();
  newImg.onload = () => {
    saveHistory();
    bgImage = newImg;
    canvas.width = finalW;
    canvas.height = finalH;
    applyCanvasPresets(finalW, finalH);
    shiftObjects(objects, -cx + pad, -cy + pad);
    canvasController?.resetFreehandState();
    isBgCropping = false;
    bgCropSnapshot = null;
    bgCropRatio = 'free';
    bgCropFreePoints = [];
    btnBgCrop.classList.remove('active');
    notifyChange({ zoom: true, subbar: true, render: true });
    showToast(t('toastBgCropDone'));
  };
  newImg.src = croppedDataUrl;
}

btnBgCropApply.addEventListener('click', applyBgCrop);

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

    rotateObjects90(objects, oldW, oldH, dir);

    if (isBgCropping) {
      bgCropFreePoints = [];
      bgCropBox = fitBgCropBoxToRatio(bgCropRatio, canvas.width, canvas.height);
    }

    notifyChange({ zoom: true, subbar: true, render: true });
    showToast(t(dir === 1 ? 'toastRotRight' : 'toastRotLeft'));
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

const exportController = initExportController({
  getExportCanvas,
  getSelectedExportCanvas,
  getProjectSnapshot: () => ({
    canvasWidth: canvas.width,
    canvasHeight: canvas.height,
    paperMode,
    bgImage,
    origBgImage,
    objects
  }),
  isEmbedMode,
  onEmbedSave: () => btnEmbedSave.click(),
  t: (k) => t(k),
  showToast
});

btnClear.addEventListener('click', () => {
  if (!objects.length) return;
  if (!window.confirm(t('confirmClearAll'))) return;
  saveHistory();
  objects = [];
  selectedId = null;
  selectedIds = [];
  updateSubbar();
  render();
  showToast(t('toastCleared'));
});

document.addEventListener('click', () => {
  exportController.closeShareMenu();
  closeEmojiPopover();
  colorPopover.classList.add('hidden');
  helpMenuPopover?.classList.add('hidden');
  layerOrderMenu?.classList.add('hidden');
  layerPngMenu?.classList.add('hidden');
});

const fileLoader = initFileLoader({
  canvasWrap,
  isPaperMode: () => paperMode,
  hasActiveBackground: () => Boolean(bgImage && !isShowingDemo),
  isEditingText: () => Boolean(editingTextId),
  applyRestoredProject: (restored) => {
    bgImage = restored.bgImage;
    origBgImage = restored.origBgImage;
    paperMode = restored.paperMode;
    isShowingDemo = false;
    canvas.width = restored.canvasWidth;
    canvas.height = restored.canvasHeight;
    objects = restored.objects;
    historyManager.clear();
    selectedId = null;
    selectedIds = [];
    updateHistoryButtons();
    zoomScale = null;
    notifyChange({ zoom: true, subbar: true, render: true });
  },
  applyLoadedBackground: (finalImg) => {
    if (objects.length > 0 && !isShowingDemo && !window.confirm(t('confirmReplaceCanvas'))) {
      return;
    }
    bgImage = finalImg;
    origBgImage = finalImg;
    paperMode = false;
    isShowingDemo = false;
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
    setTool('arrow');
    notifyChange({ zoom: true, subbar: true, render: true, draft: true });
    startScreen?.hide();
    showToast(t('toastImgLoaded'));
  },
  insertImageObject: (img) => {
    saveHistory();
    const maxW = paperMode
      ? canvas.width * 0.75
      : Math.max(180, Math.min(canvas.width * 0.35, canvas.width * 0.75));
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
    showToast(t(paperMode ? 'toastQuestionPasted' : 'toastStickerInserted'));
  },
  onPasteAnnotation: () => {
    if (!clipboardObj) return;
    saveHistory();
    const copy = duplicateAnnotation(clipboardObj, 24);
    objects.push(copy);
    selectedId = copy.id;
    selectedIds = [copy.id];
    clipboardObj = copy;
    notifyChange({ subbar: true, render: true });
    showToast(t('toastObjPasted'));
  },
  t: (k) => t(k),
  showToast
});

let isSpaceDown = false;

function applyTranslations(): void {
  document.documentElement.lang = currentLocale;
  document.querySelectorAll<HTMLElement>('[data-i18n]').forEach((el) => {
    const key = el.dataset.i18n as TranslationKey;
    if (key) el.textContent = t(key);
  });
  document.querySelectorAll<HTMLElement>('[data-i18n-html]').forEach((el) => {
    const key = el.dataset.i18nHtml as TranslationKey;
    if (key) el.innerHTML = t(key);
  });
  document.querySelectorAll<HTMLElement>('[data-i18n-title]').forEach((el) => {
    const key = el.dataset.i18nTitle as TranslationKey;
    if (key) el.title = t(key);
  });
  const feedbackLink = document.getElementById('aboutFeedbackLink') as HTMLAnchorElement | null;
  if (feedbackLink) {
    const subj = encodeURIComponent(t('mailSubject'));
    const body = encodeURIComponent(t('mailBody'));
    feedbackLink.href = `mailto:shinhann@shinhann.com?subject=${subj}&body=${body}`;
  }
  const btnAboutShare = document.getElementById('btnAboutShare') as HTMLButtonElement | null;
  if (btnAboutShare && !btnAboutShare.dataset.bound) {
    btnAboutShare.dataset.bound = '1';
    btnAboutShare.addEventListener('click', async () => {
      const text = t('aboutShareText');
      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        try {
          await navigator.share({ title: 'GoodShot', text });
          return;
        } catch (err) {
          if (err instanceof DOMException && err.name === 'AbortError') return;
          // Fall through to clipboard copy on desktop/unsupported share target
        }
      }
      try {
        await navigator.clipboard.writeText(text);
        showToast(t('toastShareCopied'));
      } catch {
        showToast(t('toastShareFailed'));
      }
    });
  }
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
  updateSubbar();
  populateFontSelect(currentLocale);
  ensureLocaleFontsLoaded(currentLocale, () => {
    render();
    updatePreviews();
  });
  if (isShowingDemo && objects.length === 0) {
    renderDemoCanvas();
  }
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
  if (e.key === 'Escape' && (isBgCropping || imageCropMode)) {
    e.preventDefault();
    if (isBgCropping && bgCropMode === 'free') {
      cancelFreehandCrop();
    } else if (isBgCropping) {
      btnBgCropCancel.click();
    } else {
      canvasController?.resetFreehandState();
      imageCropMode = null;
      cropPoints = [];
      updateSubbar();
      render();
    }
    return;
  }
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
    if (key === 'r') { currentShapeKind = 'roundRect'; setTool('shape'); return; }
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
        showToast(t('toastObjDuplicated'));
      }
    } else {
      e.preventDefault();
      exportController.copyImage();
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
      showToast(t('toastObjDuplicated'));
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
    canvasController?.stopPanning();
    canvasWrap.classList.remove('panning', 'panning-active');
  }
});

btnRestoreDraft.addEventListener('click', async () => {
  if (!pendingDraft) return;
  try {
    await fileLoader.loadProjectJson(pendingDraft);
  } catch {
    showToast(t('toastDraftFailed'));
  }
  pendingDraft = null;
  draftBanner.classList.add('hidden');
});
btnDismissDraft.addEventListener('click', () => {
  pendingDraft = null;
  draftBanner.classList.add('hidden');
  startScreen?.setDraftVisible(false);
  clearAutoDraft().catch(() => {});
});

function renderWelcomeCanvas(): void {
  const isPortrait = isMobileLayout() && window.innerHeight > window.innerWidth;
  const w = isPortrait ? 720 : 960;
  const h = isPortrait ? 960 : 580;
  const off = document.createElement('canvas');
  off.width = w;
  off.height = h;
  const octx = off.getContext('2d');
  if (!octx) return;

  const isLight =
    typeof document !== 'undefined' && document.documentElement.classList.contains('light-theme');
  octx.fillStyle = isLight ? '#f4f6fa' : '#0f172a';
  octx.fillRect(0, 0, w, h);

  // Subtle dashed welcome frame
  octx.save();
  octx.strokeStyle = isLight ? 'rgba(15, 23, 42, 0.14)' : 'rgba(148, 163, 184, 0.25)';
  octx.lineWidth = 2;
  octx.setLineDash([10, 8]);
  octx.beginPath();
  octx.roundRect(40, 40, w - 80, h - 80, 24);
  octx.stroke();
  octx.restore();

  const applyWelcome = (logoImg?: HTMLImageElement) => {
    const cx = w / 2;
    const cy = h / 2 - 22;
    if (logoImg) {
      const logoSize = isPortrait ? 116 : 124;
      octx.drawImage(logoImg, cx - logoSize / 2, cy - logoSize / 2 - 26, logoSize, logoSize);
    }
    octx.fillStyle = isLight ? '#0f172a' : '#f1f5f9';
    octx.font = '700 32px Inter, "Segoe UI", "Noto Sans TC", system-ui, sans-serif';
    octx.textAlign = 'center';
    octx.fillText('GoodShot', cx, cy + 68);

    octx.fillStyle = isLight ? '#475569' : '#94a3b8';
    octx.font = '500 18px Inter, "Segoe UI", "Noto Sans TC", system-ui, sans-serif';
    octx.fillText(t('startPasteTip'), cx, cy + 108);

    const img = new Image();
    img.onload = () => {
      if (bgImage && !isShowingDemo) return;
      isShowingDemo = true;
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
  };

  const logo = new Image();
  logo.onload = () => applyWelcome(logo);
  logo.onerror = () => applyWelcome(undefined);
  logo.src = './icon.svg';
}

function renderDemoCanvas(): void {
  const isPortrait = isMobileLayout() && window.innerHeight > window.innerWidth;
  const off = buildDemoCanvas((k) => t(k), isPortrait);
  const img = new Image();
  img.onload = () => {
    isShowingDemo = true;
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
}

function initDemo(): void {
  renderWelcomeCanvas();

  // Never nag with stale local drafts when opened via extension / external embed
  if (isEmbedMode()) return;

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
    onCopyPng: () => {
      void copySelectedObjectPng();
    },
    onExportPng: exportSelectedObjectPng,
    onLayer: (dir) => applyLayerOrder(dir),
    onOpenSettings: () => {
      updateSubbar();
      if (isMobileLayout()) {
        document.body.classList.add('mobile-subbar-open');
      }
    },
    onDelete: () => btnDelete.click()
  },
  t
);

canvasController = initCanvasController({
  canvas,
  canvasWrap,
  emojiPopover,
  objContextMenuHost,
  fontSizeInput,
  fontSizeVal,
  arrowWidthInput,
  arrowWidthVal,
  shapeStrokeWidthInput,
  shapeStrokeWidthVal,
  shapeRadiusInput,
  spotlightOpacityInput,
  stepNextNumInput,
  stepSizeInput,
  stepSizeVal,
  emojiSizeInput,
  emojiSizeVal,
  penWidthInput,
  penWidthVal,
  maskStrengthInput,

  getObjects: () => objects,
  setObjects: (next) => {
    objects = next;
  },
  getSelectedId: () => selectedId,
  setSelectedId: (id) => {
    selectedId = id;
  },
  getSelectedIds: () => selectedIds,
  setSelectedIds: (ids) => {
    selectedIds = ids;
  },

  getCurrentTool: () => currentTool,
  getCurrentColor: () => currentColor,
  getCurrentArrowStyle: () => currentArrowStyle,
  getCurrentArrowShadow: () => currentArrowShadow,
  getCurrentShapeKind: () => currentShapeKind,
  getCurrentShapeDashed: () => currentShapeDashed,
  getCurrentShapeFillMode: () => currentShapeFillMode,
  getCurrentShapeShadow: () => currentShapeShadow,
  getCurrentShapeSpotlight: () => currentShapeSpotlight,
  getCurrentTextStyle: () => currentTextStyle,
  getCurrentFontFamily: () => currentFontFamily,
  getCurrentTextOutlineWidth: () => currentTextOutlineWidth,
  getCurrentTextShadow: () => currentTextShadow,
  getCurrentStepStyle: () => currentStepStyle,
  getCurrentEmoji: () => currentEmoji,
  getCurrentPenMode: () => currentPenMode,
  getCurrentEraserMode: () => currentEraserMode,
  getCurrentEraserSize: () => Number(eraserSizeInput.value) || 22,
  getCurrentMaskType: () => currentMaskType,
  getCurrentMaskShape: () => currentMaskShape,

  getEditingTextId: () => editingTextId,
  getIsBgCropping: () => isBgCropping,
  getBgCropMode: () => bgCropMode,
  getBgCropRatio: () => bgCropRatio,
  getBgCropBox: () => bgCropBox,
  setBgCropBox: (box) => {
    bgCropBox = box;
  },
  getBgCropFreePoints: () => bgCropFreePoints,
  setBgCropFreePoints: (pts) => {
    bgCropFreePoints = pts;
  },

  getImageCropMode: () => imageCropMode,
  setCropRectStart: (pt) => {
    cropRectStart = pt;
  },
  setCropRectCurrent: (pt) => {
    cropRectCurrent = pt;
  },
  getCropPoints: () => cropPoints,
  setCropPoints: (pts) => {
    cropPoints = pts;
  },

  getZoomScale: () => zoomScale,
  setZoomScale: (scale) => {
    zoomScale = scale;
  },
  getIsSpaceDown: () => isSpaceDown,
  getCurrentRenderedScale,
  getHitScale,
  shouldShowDeleteHandle,
  getTranslator: () => t,

  openTextEditor,
  closeTextEditor,
  saveHistory,
  updateSubbar,
  render,
  scheduleAutoDraft,
  applyZoom,
  applyBgCrop,
  applyImageCrop,

  trashZone,
  objContextMenu,
  getMobileHud: () => mobileHud
});

async function applyLoadedImage(img: HTMLImageElement, toastMsg: string): Promise<void> {
  const { img: finalImg } = await downscaleImageIfNeeded(img, 2400);
  bgImage = finalImg;
  origBgImage = finalImg;
  paperMode = false;
  isShowingDemo = false;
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
  setTool('arrow');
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
      if (!isBgCropping) {
        bgCropMode = 'rect';
        bgCropRatio = 'free';
        btnBgCrop.click();
      }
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

// S / M / L Size Preset Buttons (Pen & Highlighter)
document.querySelectorAll<HTMLDivElement>('.size-presets').forEach((group) => {
  const target = group.dataset.presetTarget;
  const buttons = group.querySelectorAll<HTMLButtonElement>('.size-preset-btn');
  buttons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.presetIdx ?? 1) as 0 | 1 | 2;
      buttons.forEach((b) => b.classList.toggle('active', b === btn));
      if (target === 'pen') {
        applyPenModeRangeAndPreset(idx);
        penWidthInput.dispatchEvent(new Event('input'));
      }
    });
  });
});

async function handleMobileShare(): Promise<void> {
  await exportController.handleMobileShare();
}

const mobMoreBackdrop = document.getElementById('mobMoreBackdrop') as HTMLDivElement | null;
const mobMoreSheet = document.getElementById('mobMoreSheet') as HTMLDivElement | null;
const mobLocaleSelect = document.getElementById('mobLocaleSelect') as HTMLSelectElement | null;

function openMobMoreSheet(): void {
  mobMoreBackdrop?.classList.remove('hidden');
  mobMoreSheet?.classList.remove('hidden');
  if (mobLocaleSelect) mobLocaleSelect.value = currentLocale;
}

function closeMobMoreSheet(): void {
  mobMoreBackdrop?.classList.add('hidden');
  mobMoreSheet?.classList.add('hidden');
}

mobMoreBackdrop?.addEventListener('click', closeMobMoreSheet);
document.getElementById('btnMobMoreClose')?.addEventListener('click', closeMobMoreSheet);
mobMoreSheet?.addEventListener('click', (e) => e.stopPropagation());
document.getElementById('btnMobZoomFit')?.addEventListener('click', () => {
  zoomScale = null;
  applyZoom();
  closeMobMoreSheet();
  showToast(t('toastZoomFit'));
});
document.getElementById('btnMobZoom100')?.addEventListener('click', () => {
  zoomScale = 1;
  applyZoom();
  closeMobMoreSheet();
  showToast(t('toastZoom100'));
});
document.getElementById('btnMobClearAll')?.addEventListener('click', () => {
  closeMobMoreSheet();
  btnClear.click();
});
document.getElementById('btnMobHelp')?.addEventListener('click', () => {
  closeMobMoreSheet();
  document.getElementById('btnHelp')?.click();
});
mobLocaleSelect?.addEventListener('change', () => {
  localeSelect.value = mobLocaleSelect.value;
  localeSelect.dispatchEvent(new Event('change'));
});

document.getElementById('btnMobCropCancel')?.addEventListener('click', () => {
  if (isBgCropping && bgCropMode === 'free') {
    cancelFreehandCrop();
  } else {
    btnBgCropCancel.click();
  }
});
document.getElementById('btnMobCropReset')?.addEventListener('click', () => {
  btnBgCropReset.click();
});
document.getElementById('btnMobCropFit')?.addEventListener('click', () => {
  zoomScale = null;
  applyZoom();
});
document.getElementById('btnMobCropApply')?.addEventListener('click', () => {
  btnBgCropApply.click();
});

const startScreen = createStartScreen(
  startScreenHost,
  {
    onUpload: () => fileLoader.openUpload(),
    onPasteClipboard: async () => {
      try {
        if (navigator.clipboard && typeof navigator.clipboard.read === 'function') {
          let timeoutId: number | undefined;
          const timeoutPromise = new Promise<never>((_, reject) => {
            timeoutId = window.setTimeout(() => reject(new Error('CLIPBOARD_TIMEOUT')), 4000);
          });
          let items: ClipboardItems;
          try {
            items = await Promise.race([navigator.clipboard.read(), timeoutPromise]);
          } finally {
            window.clearTimeout(timeoutId);
          }
          for (const item of items) {
            const imgType = item.types.find((tp) => tp.startsWith('image/'));
            if (imgType) {
              const blob = await item.getType(imgType);
              const file = new File([blob], `pasted_${Date.now()}.png`, { type: imgType });
              fileLoader.loadBgOrProjectFile(file);
              startScreen.hide();
              return;
            }
          }
          showToast(t('toastClipboardEmpty'));
        } else {
          showToast(t('toastClipboardUnsupported'));
        }
      } catch (err) {
        if (err instanceof Error && err.message === 'CLIPBOARD_TIMEOUT') {
          showToast(t('toastClipboardTimeout'));
        } else {
          showToast(t('toastClipboardFailed'));
        }
      }
    },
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
      isShowingDemo = false;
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
      currentPenMode = 'pen';
      applyPenModeRangeAndPreset();
      selectColor('#111827');
      setTool('pen');
      applyZoom();
      updateSubbar();
      render();
      scheduleAutoDraft();
      showToast(t('toastPaperCreatedBlack'));
    },
    onOpenPaperModal: () => btnNewPaper.click(),
    onDemo: () => renderDemoCanvas(),
    onRestoreDraft: () => {
      startScreen.hide();
      btnRestoreDraft.click();
    },
    onDismissDraft: () => {
      btnDismissDraft.click();
    },
    onInstallClick: async () => {
      if (canPromptInstall()) {
        const result = await promptPwaInstall();
        if (result === 'accepted') {
          showToast(t('toastPwaInstalled'));
          return;
        }
        if (result === 'dismissed') return;
      }
      helpModal.open('install');
    }
  },
  t
);

const btnHelpPwaInstall = document.getElementById('btnHelpPwaInstall') as HTMLButtonElement | null;
const pwaInstalledBanner = document.getElementById('pwaInstalledBanner') as HTMLDivElement | null;
const syncPwaInstallUi = () => {
  startScreen.setInstallHintVisible(!isStandalonePwa());
  btnHelpPwaInstall?.classList.toggle('hidden', !canPromptInstall());
  pwaInstalledBanner?.classList.toggle('hidden', !isStandalonePwa());
};
btnHelpPwaInstall?.addEventListener('click', async () => {
  const result = await promptPwaInstall();
  if (result === 'accepted') {
    showToast(t('toastPwaInstalled'));
  }
});
subscribePwaInstall(syncPwaInstallUi);
syncPwaInstallUi();

const mobileHud = createMobileHud(
  mobileHudHost,
  {
    onUndo: restoreUndo,
    onRedo: restoreRedo,
    onOpenStart: () => startScreen.show(),
    onOpenMore: openMobMoreSheet,
    onToggleTune: () => {
      document.body.classList.toggle('mobile-subbar-open');
    },
    onCloseSubbar: () => {
      document.body.classList.remove('mobile-subbar-open');
    },
    onSelectColor: (color, commit = true) => {
      selectColor(color, commit);
    },
    onResetPalette: () => {
      renderQuickColorRow(resetRecentColors());
    },
    onSelectTool: (tool) => setTool(tool),
    onSelectEmoji: (em) => {
      applyPickedEmoji(em);
    },
    onOpenEmojiPicker: () => {
      void openEmojiPicker();
    },
    onInsertImage: () => fileLoader.openInsertImage(),
    onCropBg: () => btnBgCrop.click(),
    onShare: handleMobileShare,
    onDeleteSelection: () => btnDelete.click(),
    onDuplicateSelection: duplicateSelectedObject,
    onLayerOrder: (dir) => applyLayerOrder(dir),
    onWidthChange: (target, value, commit) => {
      if (target === 'pen') {
        const sel = objects.find((o) => o.id === selectedId && o.type === 'pen');
        if (sel && sel.type === 'pen' && commit) saveHistory();
        penWidthInput.value = String(value);
        penWidthVal.textContent = String(value);
        penWidthInput.dispatchEvent(new Event('input'));
      } else if (target === 'arrow') {
        const sel = objects.find((o) => o.id === selectedId && o.type === 'arrow');
        if (sel && sel.type === 'arrow' && commit) saveHistory();
        arrowWidthInput.value = String(value);
        arrowWidthVal.textContent = String(value);
        arrowWidthInput.dispatchEvent(new Event('input'));
      } else if (target === 'shape') {
        const sel = objects.find((o) => o.id === selectedId && o.type === 'shape');
        if (sel && sel.type === 'shape' && commit) saveHistory();
        shapeStrokeWidthInput.value = String(value);
        shapeStrokeWidthVal.textContent = String(value);
        shapeStrokeWidthInput.dispatchEvent(new Event('input'));
      } else if (target === 'eraser') {
        eraserSizeInput.value = String(value);
        eraserSizeVal.textContent = String(value);
      }
      if (commit) syncMobileStrip();
    }
  },
  t
);

function getMobileSummaryText(): string {
  const sel = objects.find((o) => o.id === selectedId);
  if (currentTool === 'pen' || sel?.type === 'pen') {
    const pm = sel?.type === 'pen' ? getObjectPenMode(sel) : currentPenMode;
    const label =
      pm === 'highlighter'
        ? t('summaryPenHighlighter')
        : pm === 'fountain'
          ? t('summaryPenFountain')
          : pm === 'pencil'
            ? t('summaryPenPencil')
            : t('summaryPenNormal');
    return `${label}・${penWidthInput.value}px`;
  }
  if (currentTool === 'arrow' || sel?.type === 'arrow') {
    const st = sel?.type === 'arrow' ? sel.style : currentArrowStyle;
    const label = st === 'rounded' ? t('arrowRounded') : t('arrowTapered');
    return `${label}・${arrowWidthInput.value}px`;
  }
  if (currentTool === 'shape' || sel?.type === 'shape') {
    const sk = sel?.type === 'shape' ? sel.shape : currentShapeKind;
    const label = sk === 'ellipse' ? t('summaryShapeEllipse') : sk === 'line' ? t('summaryShapeLine') : t('summaryShapeRect');
    return `${label}・${shapeStrokeWidthInput.value}px`;
  }
  if (currentTool === 'text' || sel?.type === 'text') {
    const st = sel?.type === 'text' ? sel.style : currentTextStyle;
    return `${st === 'outline' ? t('summaryTextOutline') : t('summaryTextCapsule')}・${fontSizeInput.value}`;
  }
  if (currentTool === 'step' || sel?.type === 'step') {
    const st = sel?.type === 'step' ? sel.style : currentStepStyle;
    return `${st === 'circled' ? t('summaryStepCircled') : t('summaryStepCircle')}・${stepSizeInput.value}`;
  }
  if (currentTool === 'mask' || sel?.type === 'mosaic' || sel?.type === 'blur') {
    const mt = sel?.type === 'mosaic' || sel?.type === 'blur' ? sel.type : currentMaskType;
    return `${mt === 'blur' ? t('maskBlur') : t('maskMosaic')}・${maskStrengthInput.value}`;
  }
  if (currentTool === 'emoji' || sel?.type === 'emoji') {
    return `${emojiSizeInput.value}px`;
  }
  if (currentTool === 'eraser') {
    return currentEraserMode === 'partial'
      ? `${t('eraserPartial')}・${eraserSizeInput.value}px`
      : t('eraserObject');
  }
  return t('summarySettings');
}

function syncMobileStrip(): void {
  const sel = objects.find((o) => o.id === selectedId);
  let widthTarget: 'pen' | 'arrow' | 'shape' | 'eraser' | null = null;
  let widthValue = 6;
  let widthMin = 2;
  let widthMax = 32;

  if (currentTool === 'pen' || sel?.type === 'pen') {
    widthTarget = 'pen';
    widthValue = Number(penWidthInput.value) || 6;
    widthMin = Number(penWidthInput.min) || 2;
    widthMax = Number(penWidthInput.max) || 32;
  } else if (currentTool === 'arrow' || sel?.type === 'arrow') {
    widthTarget = 'arrow';
    widthValue = Number(arrowWidthInput.value) || 8;
    widthMin = Number(arrowWidthInput.min) || 1;
    widthMax = Number(arrowWidthInput.max) || 48;
  } else if (currentTool === 'shape' || sel?.type === 'shape') {
    widthTarget = 'shape';
    widthValue = Number(shapeStrokeWidthInput.value) || 4;
    widthMin = Number(shapeStrokeWidthInput.min) || 1;
    widthMax = Number(shapeStrokeWidthInput.max) || 32;
  } else if (currentTool === 'eraser' && currentEraserMode === 'partial') {
    widthTarget = 'eraser';
    widthValue = Number(eraserSizeInput.value) || 22;
    widthMin = Number(eraserSizeInput.min) || 8;
    widthMax = Number(eraserSizeInput.max) || 64;
  }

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
    color: currentColor,
    widthTarget,
    widthValue,
    widthMin,
    widthMax,
    renderedScale: getCurrentRenderedScale(),
    summaryText: getMobileSummaryText(),
    hasSelection: Boolean(selectedId),
    selectionType: sel?.type ?? null,
    isBgCropping
  });
}

syncMobileStrip();

let currentEmbedMeta: EmbedMeta | undefined;

function loadEmbedDataUrl(dataUrl: string): void {
  const img = new Image();
  img.onload = () => {
    bgImage = img;
    origBgImage = img;
    paperMode = false;
    isShowingDemo = false;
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
    showToast(t('toastExternalLoaded'));
  };
  img.src = dataUrl;
}

if (isEmbedMode()) {
  const hideSave = new URLSearchParams(window.location.search).get('hideSave') === '1';
  document.body.classList.add('embed-mode');
  if (!hideSave) {
    btnEmbedSave.classList.remove('hidden');
    mobileHud.setEmbedMode(true);
  }
  document.getElementById('helpChromeExtCard')?.classList.add('hidden');
  document.getElementById('aboutChromeExtLink')?.classList.add('hidden');
  listenEmbedLoad(async ({ dataUrl, project, meta }) => {
    currentEmbedMeta = meta;
    if (project) {
      try {
        const restored = await deserializeProject(project);
        bgImage = restored.bgImage;
        origBgImage = restored.origBgImage;
        paperMode = restored.paperMode;
        isShowingDemo = false;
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
        embedReadyForAutosave = true;
        embedDirty = false;
        showToast(t('toastExternalLoaded'));
        return;
      } catch {
        // Fall back to flat dataUrl when project payload fails to restore
      }
    }
    if (dataUrl) {
      loadEmbedDataUrl(dataUrl);
      embedReadyForAutosave = true;
      embedDirty = false;
    }
  });
  sendEmbedReady();
}

btnEmbedSave.addEventListener('click', () => {
  window.clearTimeout(embedAutosaveTimer);
  embedDirty = false;
  const out = getExportCanvas();
  const dataUrl = exportCanvasDataUrl(out, 'png');
  const thumbnailDataUrl = createThumbnailDataUrl(out, 480, 0.8);
  const project = serializeProject({
    canvasWidth: canvas.width,
    canvasHeight: canvas.height,
    paperMode,
    bgImage,
    origBgImage,
    objects
  });
  const sent = sendEmbedSave(dataUrl, {
    thumbnailDataUrl,
    project,
    meta: currentEmbedMeta
  });
  showToast(t(sent ? 'toastEmbedSent' : 'toastEmbedMissing'));
});

function playSplashOnce(): void {
  const splash = document.getElementById('splashScreen');
  if (!splash) return;
  const reducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  let seen = false;
  try {
    seen = sessionStorage.getItem('goodshot_splash_seen') === '1';
  } catch {
    seen = false;
  }
  if (isEmbedMode() || reducedMotion || seen) {
    splash.remove();
    return;
  }
  try {
    sessionStorage.setItem('goodshot_splash_seen', '1');
  } catch {
    // Ignore storage errors in restricted browsing modes
  }
  splash.classList.remove('hidden');
  window.setTimeout(() => {
    splash.classList.add('fade-out');
    window.setTimeout(() => splash.remove(), 380);
  }, 1550);
}

applyTranslations();
initDemo();
if (!isEmbedMode()) {
  startScreen.show();
}
playSplashOnce();
