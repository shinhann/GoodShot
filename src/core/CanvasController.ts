import type {
  AnnotationObject,
  ArrowStyle,
  BgCropMode,
  Bounds,
  EraserMode,
  ImageCropMode,
  MaskShape,
  MaskType,
  PenMode,
  Point,
  ShapeFillMode,
  ShapeKind,
  StepStyle,
  TextStyle,
  ToolType
} from '../types/editor';
import type { TranslationKey } from '../i18n/locales';
import { uid } from './colors';
import { penModeToBrush } from './Brushes';
import { erasePenStrokesAt } from './StrokeEraser';
import { hitTestBgCrop, parseCropRatio } from './CropManager';
import {
  FREEHAND_MIN_PATH_LEN,
  FREEHAND_SNAP_RADIUS,
  SCISSORS_CURSOR,
  isPointNearStart,
  shouldCloseFreehandPath
} from './FreehandCrop';
import { getGroupBounds, getObjectBounds, hitTest, hitTestSelectedUI, rotatePoint } from './HitTest';
import { isMobileLayout } from './ViewportMath';
import type { createMobileHud } from '../ui/MobileHud';
import type { createObjectContextMenu } from '../ui/ObjectContextMenu';
import type { createTrashZone } from '../ui/TrashZone';

export interface CanvasTransientState {
  activeObj: AnnotationObject | null;
  lassoPoints: Point[];
  isCroppingImage: boolean;
  freehandPointerPos: Point | null;
  freehandPointerDown: boolean;
  freehandSnapped: boolean;
  eraserCursorPos: Point | null;
  groupFrame: { bounds: Bounds; angle: number } | null;
}

export interface CanvasControllerDeps {
  canvas: HTMLCanvasElement;
  canvasWrap: HTMLDivElement;
  emojiPopover: HTMLDivElement;
  objContextMenuHost: HTMLDivElement;
  fontSizeInput: HTMLInputElement;
  fontSizeVal: HTMLSpanElement;
  arrowWidthInput: HTMLInputElement;
  arrowWidthVal: HTMLSpanElement;
  shapeStrokeWidthInput: HTMLInputElement;
  shapeStrokeWidthVal: HTMLSpanElement;
  shapeRadiusInput: HTMLInputElement;
  spotlightOpacityInput: HTMLInputElement;
  stepNextNumInput: HTMLInputElement;
  stepSizeInput: HTMLInputElement;
  stepSizeVal: HTMLSpanElement;
  emojiSizeInput: HTMLInputElement;
  emojiSizeVal: HTMLSpanElement;
  penWidthInput: HTMLInputElement;
  penWidthVal: HTMLSpanElement;
  maskStrengthInput: HTMLInputElement;

  getObjects: () => AnnotationObject[];
  setObjects: (next: AnnotationObject[]) => void;
  getSelectedId: () => string | null;
  setSelectedId: (id: string | null) => void;
  getSelectedIds: () => string[];
  setSelectedIds: (ids: string[]) => void;

  getCurrentTool: () => ToolType;
  getCurrentColor: () => string;
  getCurrentArrowStyle: () => ArrowStyle;
  getCurrentArrowShadow: () => boolean;
  getCurrentShapeKind: () => ShapeKind;
  getCurrentShapeDashed: () => boolean;
  getCurrentShapeShadow: () => boolean;
  getCurrentShapeFillMode: () => ShapeFillMode;
  getCurrentShapeSpotlight: () => boolean;
  getCurrentTextStyle: () => TextStyle;
  getCurrentFontFamily: () => string;
  getCurrentTextOutlineWidth: () => number;
  getCurrentTextShadow: () => boolean;
  getCurrentStepStyle: () => StepStyle;
  getCurrentEmoji: () => string;
  getCurrentPenMode: () => PenMode;
  getCurrentEraserMode: () => EraserMode;
  getCurrentEraserSize: () => number;
  getCurrentMaskType: () => MaskType;
  getCurrentMaskShape: () => MaskShape;

  getEditingTextId: () => string | null;
  getIsBgCropping: () => boolean;
  getBgCropMode: () => BgCropMode;
  getBgCropRatio: () => string;
  getBgCropBox: () => Bounds;
  setBgCropBox: (box: Bounds) => void;
  getBgCropFreePoints: () => Point[];
  setBgCropFreePoints: (pts: Point[]) => void;

  getImageCropMode: () => ImageCropMode;
  setCropRectStart: (pt: Point | null) => void;
  setCropRectCurrent: (pt: Point | null) => void;
  getCropPoints: () => Point[];
  setCropPoints: (pts: Point[]) => void;

  getZoomScale: () => number | null;
  setZoomScale: (scale: number | null) => void;
  getIsSpaceDown: () => boolean;
  getCurrentRenderedScale: () => number;
  getHitScale: () => number;
  shouldShowDeleteHandle: () => boolean;
  getTranslator: () => (key: TranslationKey) => string;

  openTextEditor: (obj: AnnotationObject & { type: 'text' }) => void;
  closeTextEditor: (commit: boolean) => void;
  saveHistory: () => void;
  updateSubbar: () => void;
  render: () => void;
  scheduleAutoDraft: () => void;
  applyZoom: () => void;
  applyBgCrop: () => void;
  applyImageCrop: () => void;

  trashZone: ReturnType<typeof createTrashZone>;
  objContextMenu: ReturnType<typeof createObjectContextMenu>;
  getMobileHud: () => ReturnType<typeof createMobileHud> | null;
}

export interface CanvasController {
  getTransientState: () => CanvasTransientState;
  resetFreehandState: () => void;
  stopPanning: () => void;
  cancelLongPress: () => void;
}

const MAX_OBJ_SIZE = 2400;

function syncSliderValue(input: HTMLInputElement, label: HTMLSpanElement, val: number): void {
  const rounded = Math.round(val);
  if (rounded > Number(input.max)) {
    input.max = String(rounded);
  }
  input.value = String(rounded);
  label.textContent = String(rounded);
}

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
  return Math.atan2(
    touches[1].clientY - touches[0].clientY,
    touches[1].clientX - touches[0].clientX
  );
}

export function initCanvasController(deps: CanvasControllerDeps): CanvasController {
  const { canvas, canvasWrap, emojiPopover, objContextMenuHost } = deps;

  let isDrawing = false;
  let isDragging = false;
  let isErasingPartial = false;
  let hasSavedEraseHistory = false;
  let eraserCursorPos: Point | null = null;
  let dragMode: string | null = null;
  let dragStart: Point | null = null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let dragOrig: any = null;
  let activeObj: AnnotationObject | null = null;
  let lassoPoints: Point[] = [];
  let groupFrame: { bounds: Bounds; angle: number; key: string } | null = null;
  const getSelectionKey = (ids: string[]): string => [...ids].sort().join(',');
  const getActiveGroupFrame = (): { bounds: Bounds; angle: number } | null => {
    const ids = deps.getSelectedIds();
    if (!groupFrame || ids.length <= 1 || groupFrame.key !== getSelectionKey(ids)) {
      groupFrame = null;
      return null;
    }
    return { bounds: groupFrame.bounds, angle: groupFrame.angle };
  };

  let isCroppingImage = false;
  let bgCropDragHandle: string | null = null;
  let bgCropDragStart: Point | null = null;
  let bgCropBoxOrig: Bounds | null = null;
  let isDrawingBgCropFree = false;
  let freehandPointerPos: Point | null = null;
  let freehandPointerDown = false;
  let freehandSnapped = false;

  function resetFreehandState(): void {
    isDrawingBgCropFree = false;
    isCroppingImage = false;
    freehandPointerPos = null;
    freehandPointerDown = false;
    freehandSnapped = false;
  }

  function getFreehandThresholds(): { snapR: number; minLen: number } {
    const s = Math.max(0.75, deps.getHitScale());
    return { snapR: FREEHAND_SNAP_RADIUS * s, minLen: FREEHAND_MIN_PATH_LEN * s };
  }

  let isPinching = false;
  let penRenderRaf = 0;
  const schedulePenRender = (): void => {
    if (penRenderRaf) return;
    penRenderRaf = window.requestAnimationFrame(() => {
      penRenderRaf = 0;
      deps.render();
    });
  };
  const cancelPenRender = (): void => {
    if (!penRenderRaf) return;
    window.cancelAnimationFrame(penRenderRaf);
    penRenderRaf = 0;
  };
  let pinchMode: 'canvas' | 'object' = 'canvas';
  let pinchStartDist = 0;
  let pinchStartAngle = 0;
  let pinchStartScale = 1;
  let pinchLastMid = { x: 0, y: 0 };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let pinchObjOrig: any = null;

  let isPanningCanvas = false;
  let panStartClient = { x: 0, y: 0 };
  let panStartScroll = { left: 0, top: 0 };

  let lastTapId: string | null = null;
  let lastTapTime = 0;
  let lastTapPos: Point = { x: 0, y: 0 };

  let longPressTimer: number | null = null;
  let longPressStart: { x: number; y: number } | null = null;

  function getMousePos(e: PointerEvent | MouseEvent): Point {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY
    };
  }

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
      deps.trashZone.hide();
      deps.setSelectedId(obj.id);
      deps.setSelectedIds([obj.id]);
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(15);
      }
      deps.updateSubbar();
      deps.render();
      deps.objContextMenu.show(clientX, clientY);
    }, 420);
  }

  function checkDoubleTap(obj: AnnotationObject, pos: Point, e: PointerEvent): boolean {
    const now = performance.now();
    const maxDist = 28 * deps.getHitScale();
    if (
      lastTapId === obj.id &&
      now - lastTapTime < 360 &&
      Math.hypot(pos.x - lastTapPos.x, pos.y - lastTapPos.y) <= maxDist
    ) {
      lastTapId = null;
      e.preventDefault();
      deps.setSelectedId(obj.id);
      deps.setSelectedIds([obj.id]);
      isDragging = false;
      if (obj.type === 'text') {
        deps.openTextEditor(obj);
      } else if (obj.type === 'step') {
        const nextStr = window.prompt(deps.getTranslator()('nextNum'), String(obj.num));
        const parsed = nextStr ? parseInt(nextStr, 10) : NaN;
        if (!Number.isNaN(parsed) && parsed >= 1 && parsed <= 99) {
          deps.saveHistory();
          obj.num = parsed;
        }
        deps.updateSubbar();
        deps.render();
      } else if (obj.type === 'emoji') {
        deps.updateSubbar();
        deps.render();
        if (isMobileLayout()) {
          deps.getMobileHud()?.openEmojiTray();
        } else {
          emojiPopover.classList.remove('hidden');
        }
      } else {
        deps.updateSubbar();
        deps.render();
        if (isMobileLayout()) {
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

  canvas.addEventListener('pointerdown', (e) => {
    if (e.button === 2) return;
    deps.objContextMenu.hide();
    const isBgCropping = deps.getIsBgCropping();
    const imageCropMode = deps.getImageCropMode();
    if (!isBgCropping && !imageCropMode) {
      document.body.classList.remove('mobile-subbar-open');
    }
    deps.getMobileHud()?.closePopovers();
    if (deps.getEditingTextId()) {
      deps.closeTextEditor(true);
      return;
    }
    const pos = getMousePos(e);

    if (isBgCropping) {
      if (deps.getBgCropMode() === 'rect') {
        const bgCropBox = deps.getBgCropBox();
        const hit = hitTestBgCrop(bgCropBox, pos, deps.getHitScale());
        if (hit) {
          bgCropDragHandle = hit.id;
          bgCropDragStart = pos;
          bgCropBoxOrig = { ...bgCropBox };
        }
      } else {
        isDrawingBgCropFree = true;
        freehandPointerDown = true;
        freehandPointerPos = pos;
        const pts = deps.getBgCropFreePoints();
        if (pts.length === 0) {
          deps.setBgCropFreePoints([pos]);
        } else {
          pts.push(pos);
        }
        const { snapR, minLen } = getFreehandThresholds();
        freehandSnapped = isPointNearStart(deps.getBgCropFreePoints(), pos, snapR, minLen);
        deps.updateSubbar();
        deps.render();
      }
      return;
    }

    const selectedId = deps.getSelectedId();
    if (imageCropMode && selectedId) {
      isCroppingImage = true;
      if (imageCropMode === 'rect') {
        deps.setCropRectStart(pos);
        deps.setCropRectCurrent(pos);
      } else {
        freehandPointerDown = true;
        freehandPointerPos = pos;
        const pts = deps.getCropPoints();
        if (pts.length === 0) {
          deps.setCropPoints([pos]);
        } else {
          pts.push(pos);
        }
        const { snapR, minLen } = getFreehandThresholds();
        freehandSnapped = isPointNearStart(deps.getCropPoints(), pos, snapR, minLen);
        deps.updateSubbar();
      }
      deps.render();
      return;
    }

    const currentTool = deps.getCurrentTool();
    const objects = deps.getObjects();
    const selectedIds = deps.getSelectedIds();

    if (currentTool !== 'eraser' && currentTool !== 'pen') {
      const ui = hitTestSelectedUI(
        objects,
        selectedId,
        selectedIds,
        pos,
        deps.getHitScale(),
        deps.shouldShowDeleteHandle(),
        getActiveGroupFrame()
      );
      if (ui) {
        if (ui.mode === 'group-delete') {
          deps.saveHistory();
          deps.setObjects(objects.filter((o) => !selectedIds.includes(o.id)));
          deps.setSelectedId(null);
          deps.setSelectedIds([]);
          deps.updateSubbar();
          deps.render();
          return;
        }
        if (ui.mode === 'group-move' || ui.mode === 'group-resize' || ui.mode === 'group-rotate') {
          deps.saveHistory();
          isDragging = true;
          dragMode = ui.mode;
          dragStart = pos;
          if (ui.mode === 'group-move') deps.trashZone.show();
          const activeFrame = getActiveGroupFrame();
          const gb = activeFrame ? activeFrame.bounds : getGroupBounds(objects, selectedIds);
          if (ui.mode === 'group-resize') {
            groupFrame = null;
          }
          dragOrig = {
            groupBounds: gb ? { ...gb } : null,
            groupFrame: activeFrame ? { bounds: { ...activeFrame.bounds }, angle: activeFrame.angle } : null,
            groupKey: getSelectionKey(selectedIds),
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
        if (ui.obj) {
          if (ui.mode === 'delete') {
            deps.saveHistory();
            deps.setObjects(objects.filter((o) => o.id !== ui.obj!.id));
            deps.setSelectedId(null);
            deps.setSelectedIds(selectedIds.filter((id) => id !== ui.obj!.id));
            deps.updateSubbar();
            deps.render();
            return;
          }
          deps.saveHistory();
          isDragging = true;
          dragMode = ui.mode;
          dragStart = pos;
          dragOrig = { ...ui.obj };
          return;
        }
      }
    }

    if (currentTool === 'select') {
      const hit = hitTest(objects, pos, deps.getHitScale());
      if (hit) {
        if (checkDoubleTap(hit.obj, pos, e)) return;
        deps.setSelectedId(hit.obj.id);
        deps.setSelectedIds([hit.obj.id]);
        isDragging = true;
        dragMode = 'move';
        dragStart = pos;
        dragOrig =
          hit.obj.type === 'pen'
            ? { ...hit.obj, points: hit.obj.points.map((p) => ({ ...p })) }
            : { ...hit.obj };
        deps.saveHistory();
        deps.trashZone.show();
        startLongPress(e.clientX, e.clientY, hit.obj);
      } else {
        lastTapId = null;
        deps.setSelectedId(null);
        deps.setSelectedIds([]);
        if (
          deps.getZoomScale() !== null ||
          canvasWrap.scrollWidth > canvasWrap.clientWidth ||
          canvasWrap.scrollHeight > canvasWrap.clientHeight
        ) {
          isPanningCanvas = true;
          panStartClient = { x: e.clientX, y: e.clientY };
          panStartScroll = { left: canvasWrap.scrollLeft, top: canvasWrap.scrollTop };
          canvasWrap.classList.add('panning-active');
        }
      }
      deps.updateSubbar();
      deps.render();
      return;
    }

    if (currentTool === 'lasso') {
      if (selectedId) {
        const selObj = objects.find((o) => o.id === selectedId);
        const hitSel = selObj ? hitTest([selObj], pos, deps.getHitScale()) : null;
        if (hitSel) {
          if (checkDoubleTap(hitSel.obj, pos, e)) return;
          isDragging = true;
          dragMode = 'move';
          dragStart = pos;
          dragOrig =
            hitSel.obj.type === 'pen'
              ? { ...hitSel.obj, points: hitSel.obj.points.map((p) => ({ ...p })) }
              : { ...hitSel.obj };
          deps.saveHistory();
          deps.trashZone.show();
          startLongPress(e.clientX, e.clientY, hitSel.obj);
          deps.updateSubbar();
          deps.render();
          return;
        }
      }
      isDrawing = true;
      lassoPoints = [pos, pos];
      return;
    }

    if (currentTool === 'eraser') {
      eraserCursorPos = pos;
      if (deps.getCurrentEraserMode() === 'partial') {
        isErasingPartial = true;
        hasSavedEraseHistory = false;
        const radius = Math.max(6, deps.getCurrentEraserSize() / 2);
        const res = erasePenStrokesAt(objects, pos.x, pos.y, radius);
        if (res.changed) {
          deps.saveHistory();
          hasSavedEraseHistory = true;
          deps.setObjects(res.objects);
          deps.setSelectedId(null);
          deps.setSelectedIds([]);
          deps.updateSubbar();
        }
        deps.render();
        return;
      }
      const hit = hitTest(objects, pos, deps.getHitScale());
      if (hit) {
        deps.saveHistory();
        deps.setObjects(objects.filter((o) => o.id !== hit.obj.id));
        if (selectedId === hit.obj.id) deps.setSelectedId(null);
        deps.updateSubbar();
      }
      deps.render();
      return;
    }

    if (['arrow', 'shape', 'text', 'step', 'emoji'].includes(currentTool)) {
      const hit = hitTest(objects, pos, deps.getHitScale(), { ignorePen: true });
      if (hit) {
        if (checkDoubleTap(hit.obj, pos, e)) return;
        deps.setSelectedId(hit.obj.id);
        deps.setSelectedIds([hit.obj.id]);
        isDragging = true;
        dragMode = 'move';
        dragStart = pos;
        dragOrig =
          hit.obj.type === 'pen'
            ? { ...hit.obj, points: hit.obj.points.map((p) => ({ ...p })) }
            : { ...hit.obj };
        deps.saveHistory();
        deps.trashZone.show();
        startLongPress(e.clientX, e.clientY, hit.obj);
        deps.updateSubbar();
        deps.render();
        return;
      }
    }

    const currentColor = deps.getCurrentColor();

    if (currentTool === 'text') {
      e.preventDefault();
      deps.saveHistory();
      const obj: AnnotationObject = {
        id: uid(),
        type: 'text',
        x: pos.x,
        y: pos.y,
        text: '',
        color: currentColor,
        fontSize: Number(deps.fontSizeInput.value),
        style: deps.getCurrentTextStyle(),
        fontFamily: deps.getCurrentFontFamily(),
        outlineWidth: deps.getCurrentTextOutlineWidth(),
        shadow: deps.getCurrentTextShadow()
      };
      objects.push(obj);
      deps.setSelectedId(obj.id);
      deps.updateSubbar();
      deps.render();
      deps.openTextEditor(obj);
      return;
    }

    if (currentTool === 'step') {
      deps.saveHistory();
      const num = Number(deps.stepNextNumInput.value) || 1;
      const obj: AnnotationObject = {
        id: uid(),
        type: 'step',
        x: pos.x,
        y: pos.y,
        num,
        color: currentColor,
        size: Number(deps.stepSizeInput.value),
        style: deps.getCurrentStepStyle()
      };
      objects.push(obj);
      deps.setSelectedId(obj.id);
      deps.stepNextNumInput.value = String(num + 1);
      deps.updateSubbar();
      deps.render();
      return;
    }

    if (currentTool === 'emoji') {
      deps.saveHistory();
      const obj: AnnotationObject = {
        id: uid(),
        type: 'emoji',
        x: pos.x,
        y: pos.y,
        emoji: deps.getCurrentEmoji(),
        size: Number(deps.emojiSizeInput.value)
      };
      objects.push(obj);
      deps.setSelectedId(obj.id);
      deps.updateSubbar();
      deps.render();
      return;
    }

    if (currentTool === 'arrow') {
      isDrawing = true;
      deps.getMobileHud()?.setDrawingActive(true);
      activeObj = {
        id: uid(),
        type: 'arrow',
        x1: pos.x,
        y1: pos.y,
        x2: pos.x,
        y2: pos.y,
        color: currentColor,
        style: deps.getCurrentArrowStyle(),
        width: Number(deps.arrowWidthInput.value),
        shadow: deps.getCurrentArrowShadow()
      };
      return;
    }

    if (currentTool === 'shape') {
      isDrawing = true;
      const shapeKind = deps.getCurrentShapeKind();
      activeObj = {
        id: uid(),
        type: 'shape',
        shape: shapeKind,
        x: pos.x,
        y: pos.y,
        w: 0,
        h: 0,
        color: currentColor,
        strokeWidth: Number(deps.shapeStrokeWidthInput.value),
        dashed: deps.getCurrentShapeDashed(),
        borderRadius: Number(deps.shapeRadiusInput.value),
        shadow: deps.getCurrentShapeShadow(),
        fillMode: shapeKind !== 'line' ? deps.getCurrentShapeFillMode() : 'none',
        spotlight: shapeKind !== 'line' && deps.getCurrentShapeSpotlight(),
        spotlightOpacity: Number(deps.spotlightOpacityInput.value) / 100
      };
      return;
    }

    if (currentTool === 'pen') {
      isDrawing = true;
      const penMode = deps.getCurrentPenMode();
      const isHL = penMode === 'highlighter';
      const hasHwPressure = e.pointerType === 'pen' && e.pressure > 0;
      const initP = hasHwPressure ? e.pressure : 0.55;
      activeObj = {
        id: uid(),
        type: 'pen',
        color: currentColor,
        isHighlighter: isHL,
        brush: penModeToBrush(penMode),
        width: Number(deps.penWidthInput.value),
        points: [{ x: pos.x, y: pos.y, p: initP, t: performance.now() }]
      };
      return;
    }

    if (currentTool === 'mask') {
      isDrawing = true;
      activeObj = {
        id: uid(),
        type: deps.getCurrentMaskType(),
        x: pos.x,
        y: pos.y,
        w: 0,
        h: 0,
        shape: deps.getCurrentMaskShape(),
        strength: Number(deps.maskStrengthInput.value)
      };
    }
  });

  canvas.addEventListener('pointermove', (e) => {
    const pos = getMousePos(e);

    if (deps.getIsBgCropping()) {
      if (deps.getBgCropMode() === 'free') {
        canvas.style.cursor = SCISSORS_CURSOR;
        if (isDrawingBgCropFree) {
          const pts = deps.getBgCropFreePoints();
          const last = pts[pts.length - 1];
          if (!last || Math.hypot(pos.x - last.x, pos.y - last.y) >= 1.5) {
            pts.push(pos);
          }
          freehandPointerPos = pos;
          const { snapR, minLen } = getFreehandThresholds();
          freehandSnapped = isPointNearStart(pts, pos, snapR, minLen);
          deps.render();
        }
        return;
      }
      if (!bgCropDragHandle || !bgCropDragStart || !bgCropBoxOrig) {
        const hit = hitTestBgCrop(deps.getBgCropBox(), pos, deps.getHitScale());
        canvas.style.cursor = hit ? hit.cursor : 'default';
        return;
      }
      const dx = pos.x - bgCropDragStart.x;
      const dy = pos.y - bgCropDragStart.y;
      const o = bgCropBoxOrig;
      const cw = canvas.width;
      const ch = canvas.height;
      const minS = 40;
      const ratio = parseCropRatio(deps.getBgCropRatio());
      const bgCropBox = deps.getBgCropBox();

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
        deps.setBgCropBox({ x: x1, y: y1, w: x2 - x1, h: y2 - y1 });
      }
      deps.render();
      return;
    }

    if (deps.getImageCropMode() === 'free' && !isCroppingImage) {
      canvas.style.cursor = SCISSORS_CURSOR;
      return;
    }

    if (isCroppingImage) {
      if (deps.getImageCropMode() === 'rect') {
        canvas.style.cursor = 'crosshair';
        deps.setCropRectCurrent(pos);
      } else {
        canvas.style.cursor = SCISSORS_CURSOR;
        const pts = deps.getCropPoints();
        const last = pts[pts.length - 1];
        if (!last || Math.hypot(pos.x - last.x, pos.y - last.y) >= 1.5) {
          pts.push(pos);
        }
        freehandPointerPos = pos;
        const { snapR, minLen } = getFreehandThresholds();
        freehandSnapped = isPointNearStart(pts, pos, snapR, minLen);
      }
      deps.render();
      return;
    }

    const objects = deps.getObjects();
    const selectedId = deps.getSelectedId();
    const selectedIds = deps.getSelectedIds();
    const currentTool = deps.getCurrentTool();

    if (currentTool === 'eraser') {
      eraserCursorPos = pos;
      if (e.pointerType === 'mouse' || e.pointerType === 'pen') {
        canvas.style.cursor = 'none';
      }
      if (isErasingPartial) {
        const radius = Math.max(6, deps.getCurrentEraserSize() / 2);
        const res = erasePenStrokesAt(objects, pos.x, pos.y, radius);
        if (res.changed) {
          if (!hasSavedEraseHistory) {
            deps.saveHistory();
            hasSavedEraseHistory = true;
          }
          deps.setObjects(res.objects);
          deps.setSelectedId(null);
          deps.setSelectedIds([]);
        }
      }
      deps.render();
      return;
    }

    if (!isDragging && !isDrawing) {
      const ui = hitTestSelectedUI(
        objects,
        selectedId,
        selectedIds,
        pos,
        deps.getHitScale(),
        deps.shouldShowDeleteHandle(),
        getActiveGroupFrame()
      );
      if (ui) {
        canvas.style.cursor = ui.cursor;
      } else if (
        currentTool === 'lasso' &&
        selectedId &&
        (() => {
          const selObj = objects.find((o) => o.id === selectedId);
          return Boolean(selObj && hitTest([selObj], pos, deps.getHitScale()));
        })()
      ) {
        canvas.style.cursor = 'move';
      } else if (currentTool === 'select' && hitTest(objects, pos, deps.getHitScale())) {
        canvas.style.cursor = 'move';
      } else if (
        ['arrow', 'shape', 'text', 'step', 'emoji'].includes(currentTool) &&
        hitTest(objects, pos, deps.getHitScale(), { ignorePen: true })
      ) {
        canvas.style.cursor = 'move';
      } else {
        canvas.style.cursor = currentTool === 'select' ? 'default' : 'crosshair';
      }
    }

    if (
      isDragging &&
      (dragMode === 'group-move' || dragMode === 'group-resize' || dragMode === 'group-rotate') &&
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
        if (dragOrig.groupFrame && dragOrig.groupKey) {
          groupFrame = {
            bounds: {
              ...dragOrig.groupFrame.bounds,
              x: dragOrig.groupFrame.bounds.x + dx,
              y: dragOrig.groupFrame.bounds.y + dy
            },
            angle: dragOrig.groupFrame.angle,
            key: dragOrig.groupKey
          };
        }
      } else if (dragMode === 'group-rotate' && gb) {
        const gcx = gb.x + gb.w / 2;
        const gcy = gb.y + gb.h / 2;
        const startAng = Math.atan2(dragStart.y - gcy, dragStart.x - gcx);
        const curAng = Math.atan2(pos.y - gcy, pos.x - gcx);
        let dAngle = curAng - startAng;
        const snapStep = Math.PI / 2;
        const nearest = Math.round(dAngle / snapStep) * snapStep;
        if (Math.abs(dAngle - nearest) < (5 * Math.PI) / 180) {
          dAngle = nearest;
        }
        const baseAngle = dragOrig.groupFrame ? dragOrig.groupFrame.angle : 0;
        if (dragOrig.groupKey) {
          groupFrame = {
            bounds: { ...gb },
            angle: baseAngle + dAngle,
            key: dragOrig.groupKey
          };
        }
        for (const orig of dragOrig.items) {
          const obj = objects.find((o) => o.id === orig.id);
          if (!obj) continue;
          if (obj.type === 'arrow') {
            const p1 = rotatePoint(orig.x1, orig.y1, gcx, gcy, dAngle);
            const p2 = rotatePoint(orig.x2, orig.y2, gcx, gcy, dAngle);
            obj.x1 = p1.x;
            obj.y1 = p1.y;
            obj.x2 = p2.x;
            obj.y2 = p2.y;
            if (orig.cx !== undefined && orig.cy !== undefined) {
              const pc = rotatePoint(orig.cx, orig.cy, gcx, gcy, dAngle);
              obj.cx = pc.x;
              obj.cy = pc.y;
            }
          } else if (obj.type === 'pen' && orig.points) {
            obj.points = orig.points.map((p: Point) => {
              const rp = rotatePoint(p.x, p.y, gcx, gcy, dAngle);
              return { ...p, x: rp.x, y: rp.y };
            });
          } else if (obj.type === 'shape' && orig.shape === 'line') {
            const p1 = rotatePoint(orig.x, orig.y, gcx, gcy, dAngle);
            const p2 = rotatePoint(orig.x + orig.w, orig.y + orig.h, gcx, gcy, dAngle);
            obj.x = p1.x;
            obj.y = p1.y;
            obj.w = p2.x - p1.x;
            obj.h = p2.y - p1.y;
          } else if (obj.type === 'shape' || obj.type === 'image') {
            const ox = orig.w < 0 ? orig.x + orig.w : orig.x;
            const oy = orig.h < 0 ? orig.y + orig.h : orig.y;
            const ow = Math.abs(orig.w);
            const oh = Math.abs(orig.h);
            const nc = rotatePoint(ox + ow / 2, oy + oh / 2, gcx, gcy, dAngle);
            obj.x = nc.x - ow / 2;
            obj.y = nc.y - oh / 2;
            obj.w = ow;
            obj.h = oh;
            obj.rotation = (orig.rotation || 0) + dAngle;
          } else if (obj.type === 'text') {
            const tw = orig._w || 80;
            const th = orig._h || 36;
            const nc = rotatePoint(orig.x + tw / 2, orig.y + th / 2, gcx, gcy, dAngle);
            obj.x = nc.x - tw / 2;
            obj.y = nc.y - th / 2;
            obj.rotation = (orig.rotation || 0) + dAngle;
          } else if (obj.type === 'emoji') {
            const nc = rotatePoint(orig.x, orig.y, gcx, gcy, dAngle);
            obj.x = nc.x;
            obj.y = nc.y;
            obj.rotation = (orig.rotation || 0) + dAngle;
          } else if (obj.type === 'step') {
            const nc = rotatePoint(orig.x, orig.y, gcx, gcy, dAngle);
            obj.x = nc.x;
            obj.y = nc.y;
          } else if (obj.type === 'mosaic' || obj.type === 'blur') {
            const ox = orig.w < 0 ? orig.x + orig.w : orig.x;
            const oy = orig.h < 0 ? orig.y + orig.h : orig.y;
            const ow = Math.abs(orig.w);
            const oh = Math.abs(orig.h);
            const nc = rotatePoint(ox + ow / 2, oy + oh / 2, gcx, gcy, dAngle);
            obj.x = nc.x - ow / 2;
            obj.y = nc.y - oh / 2;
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
      deps.render();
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
        const bw = Math.abs(dragOrig.w);
        const bh = Math.abs(dragOrig.h);
        const rot = obj.rotation || 0;
        if (rot) {
          const cx = bx + bw / 2;
          const cy = by + bh / 2;
          const cos = Math.cos(-rot);
          const sin = Math.sin(-rot);
          const startLocalX = (dragStart.x - cx) * cos - (dragStart.y - cy) * sin;
          const startLocalY = (dragStart.x - cx) * sin + (dragStart.y - cy) * cos;
          const curLocalX = (pos.x - cx) * cos - (pos.y - cy) * sin;
          const curLocalY = (pos.x - cx) * sin + (pos.y - cy) * cos;
          obj.x = bx;
          obj.y = by;
          obj.w = Math.max(12, bw + (curLocalX - startLocalX));
          obj.h = Math.max(12, bh + (curLocalY - startLocalY));
        } else {
          obj.x = bx;
          obj.y = by;
          obj.w = Math.max(12, pos.x - bx);
          obj.h = Math.max(12, pos.y - by);
        }
      } else if (dragMode === 'resize-emoji' && obj.type === 'emoji') {
        obj.size = Math.max(16, Math.min(MAX_OBJ_SIZE, dragOrig.size + (dx + dy) * 0.8));
        syncSliderValue(deps.emojiSizeInput, deps.emojiSizeVal, obj.size);
      } else if (dragMode === 'resize-step' && obj.type === 'step') {
        obj.size = Math.max(16, Math.min(MAX_OBJ_SIZE, dragOrig.size + (dx + dy) * 0.8));
        syncSliderValue(deps.stepSizeInput, deps.stepSizeVal, obj.size);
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
      } else if (
        (dragMode === 'rotate-obj' || dragMode === 'rotate-image') &&
        (obj.type === 'image' ||
          obj.type === 'text' ||
          obj.type === 'emoji' ||
          (obj.type === 'shape' && obj.shape !== 'line'))
      ) {
        const cx =
          obj.type === 'emoji'
            ? dragOrig.x
            : obj.type === 'text'
              ? dragOrig.x + (dragOrig._w || 80) / 2
              : obj.type === 'shape'
                ? (dragOrig.w < 0 ? dragOrig.x + dragOrig.w : dragOrig.x) + Math.abs(dragOrig.w) / 2
                : dragOrig.x + dragOrig.w / 2;
        const cy =
          obj.type === 'emoji'
            ? dragOrig.y
            : obj.type === 'text'
              ? dragOrig.y + (dragOrig._h || 36) / 2
              : obj.type === 'shape'
                ? (dragOrig.h < 0 ? dragOrig.y + dragOrig.h : dragOrig.y) + Math.abs(dragOrig.h) / 2
                : dragOrig.y + dragOrig.h / 2;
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
        obj.fontSize = Math.max(12, Math.min(MAX_OBJ_SIZE, Math.round(dragOrig.fontSize + dy * 0.4)));
        syncSliderValue(deps.fontSizeInput, deps.fontSizeVal, obj.fontSize);
      } else if (
        (dragMode === 'resize-mosaic' || dragMode === 'resize-blur') &&
        (obj.type === 'mosaic' || obj.type === 'blur')
      ) {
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
      deps.render();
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
            const p =
              e.pointerType === 'pen' && e.pressure > 0
                ? Math.max(0.1, Math.min(1, e.pressure))
                : (() => {
                    const dt = Math.max(1, now - (prev.t || now));
                    const dist = Math.hypot(pos.x - prev.x, pos.y - prev.y);
                    const velocity = dist / dt;
                    const targetP = Math.max(0.25, Math.min(0.9, 0.78 - velocity * 0.25));
                    return (prev.p ?? 0.55) * 0.75 + targetP * 0.25;
                  })();
            if (e.shiftKey && pts.length >= 1) {
              const start = pts[0];
              const dx = Math.abs(pos.x - start.x);
              const dy = Math.abs(pos.y - start.y);
              const linePt = dx >= dy ? { x: pos.x, y: start.y, p, t: now } : { x: start.x, y: pos.y, p, t: now };
              activeObj.points = [start, linePt];
            } else {
              pts.push({ x: pos.x, y: pos.y, p, t: now });
            }
          } else {
            const dt = Math.max(1, now - (prev.t || now));
            const dist = Math.hypot(pos.x - prev.x, pos.y - prev.y);
            let p: number;
            if (e.pointerType === 'pen' && e.pressure > 0) {
              p = Math.max(0.08, Math.min(1, e.pressure));
            } else {
              const velocity = dist / dt;
              const isFountain = activeObj.brush === 'fountain';
              const targetP = isFountain
                ? Math.max(0.1, Math.min(0.98, 0.96 - velocity * 0.55))
                : Math.max(0.18, Math.min(0.95, 0.92 - velocity * 0.42));
              const smooth = isFountain ? 0.55 : 0.65;
              p = (prev.p ?? 0.55) * smooth + targetP * (1 - smooth);
            }
            pts.push({ x: pos.x, y: pos.y, p, t: now });
          }
        } else if (activeObj.type === 'mosaic' || activeObj.type === 'blur') {
          activeObj.w = pos.x - activeObj.x;
          activeObj.h = pos.y - activeObj.y;
        }
      }
      if (activeObj?.type === 'pen') {
        schedulePenRender();
      } else {
        deps.render();
      }
    }
  });

  window.addEventListener('pointerup', (e) => {
    cancelPenRender();
    deps.getMobileHud()?.setDrawingActive(false);
    if (e.pointerType === 'touch' && eraserCursorPos) {
      eraserCursorPos = null;
      deps.render();
    }
    if (isErasingPartial) {
      isErasingPartial = false;
      if (hasSavedEraseHistory) {
        deps.scheduleAutoDraft();
        deps.updateSubbar();
      }
      hasSavedEraseHistory = false;
      deps.render();
      return;
    }
    if (deps.getIsBgCropping()) {
      bgCropDragHandle = null;
      if (deps.getBgCropMode() === 'free' && isDrawingBgCropFree) {
        isDrawingBgCropFree = false;
        freehandPointerDown = false;
        const pts = deps.getBgCropFreePoints();
        const { snapR, minLen } = getFreehandThresholds();
        const shouldClose =
          freehandSnapped ||
          (freehandPointerPos ? shouldCloseFreehandPath(pts, freehandPointerPos, snapR, minLen) : false);
        freehandPointerPos = null;
        freehandSnapped = false;
        if (shouldClose) {
          deps.applyBgCrop();
        } else {
          deps.updateSubbar();
          deps.render();
        }
      } else {
        isDrawingBgCropFree = false;
      }
      return;
    }
    const selectedId = deps.getSelectedId();
    if (isCroppingImage && selectedId) {
      isCroppingImage = false;
      if (deps.getImageCropMode() === 'free') {
        freehandPointerDown = false;
        const pts = deps.getCropPoints();
        const { snapR, minLen } = getFreehandThresholds();
        const shouldClose =
          freehandSnapped ||
          (freehandPointerPos ? shouldCloseFreehandPath(pts, freehandPointerPos, snapR, minLen) : false);
        freehandPointerPos = null;
        freehandSnapped = false;
        if (shouldClose) {
          deps.applyImageCrop();
        } else {
          deps.updateSubbar();
          deps.render();
        }
      } else {
        deps.applyImageCrop();
      }
      return;
    }
    const objects = deps.getObjects();
    const selectedIds = deps.getSelectedIds();

    if (isDragging) {
      const shouldTrash =
        (dragMode === 'move' || dragMode === 'group-move') && deps.trashZone.isArmed();
      if (shouldTrash) {
        const idsToDelete =
          dragMode === 'group-move' && selectedIds.length
            ? selectedIds
            : selectedId
              ? [selectedId]
              : [];
        if (idsToDelete.length) {
          deps.setObjects(objects.filter((o) => !idsToDelete.includes(o.id)));
          deps.setSelectedId(null);
          deps.setSelectedIds([]);
          deps.trashZone.playConfettiBurst();
          deps.updateSubbar();
          deps.render();
        }
      }
      deps.trashZone.hide();
      isDragging = false;
      dragMode = null;
      dragOrig = null;
      deps.scheduleAutoDraft();
      return;
    }

    if (isDrawing) {
      isDrawing = false;
      if (deps.getCurrentTool() === 'lasso' && lassoPoints.length >= 2) {
        const p0 = lassoPoints[0];
        const p1 = lassoPoints[lassoPoints.length - 1];
        const rx1 = Math.min(p0.x, p1.x);
        const ry1 = Math.min(p0.y, p1.y);
        const rx2 = Math.max(p0.x, p1.x);
        const ry2 = Math.max(p0.y, p1.y);
        if (rx2 - rx1 > 6 && ry2 - ry1 > 6) {
          const nextSelected = objects
            .filter((o) => {
              const b = getObjectBounds(o);
              return b.x < rx2 && b.x + b.w > rx1 && b.y < ry2 && b.y + b.h > ry1;
            })
            .map((o) => o.id);
          deps.setSelectedIds(nextSelected);
          deps.setSelectedId(nextSelected.length === 1 ? nextSelected[0] : null);
        } else {
          lastTapId = null;
          deps.setSelectedIds([]);
          deps.setSelectedId(null);
        }
        lassoPoints = [];
        deps.updateSubbar();
        deps.render();
        return;
      }
      if (activeObj) {
        const valid =
          (activeObj.type === 'arrow' &&
            Math.hypot(activeObj.x2 - activeObj.x1, activeObj.y2 - activeObj.y1) > 10) ||
          (activeObj.type === 'shape' &&
            (activeObj.shape === 'line'
              ? Math.hypot(activeObj.w, activeObj.h) > 8
              : Math.abs(activeObj.w) > 8 && Math.abs(activeObj.h) > 8)) ||
          (activeObj.type === 'pen' && activeObj.points.length > 1) ||
          ((activeObj.type === 'mosaic' || activeObj.type === 'blur') &&
            (Math.abs(activeObj.w) > 12 || Math.abs(activeObj.h) > 12));
        if (valid && (activeObj.type === 'mosaic' || activeObj.type === 'blur')) {
          const minSide = 24;
          let x = activeObj.w < 0 ? activeObj.x + activeObj.w : activeObj.x;
          let y = activeObj.h < 0 ? activeObj.y + activeObj.h : activeObj.y;
          let w = Math.abs(activeObj.w);
          let h = Math.abs(activeObj.h);
          if (w < minSide) {
            x -= (minSide - w) / 2;
            w = minSide;
          }
          if (h < minSide) {
            y -= (minSide - h) / 2;
            h = minSide;
          }
          activeObj.x = x;
          activeObj.y = y;
          activeObj.w = w;
          activeObj.h = h;
        }
        if (valid) {
          deps.saveHistory();
          objects.push(activeObj);
          if (activeObj.type !== 'pen') {
            deps.setSelectedId(activeObj.id);
            deps.setSelectedIds([activeObj.id]);
          }
        } else if (selectedId || selectedIds.length) {
          deps.setSelectedId(null);
          deps.setSelectedIds([]);
        }
        activeObj = null;
        deps.updateSubbar();
        deps.render();
      }
    }
  });

  canvasWrap.addEventListener(
    'touchstart',
    (e) => {
      if (e.touches.length === 2) {
        cancelPenRender();
        isPinching = true;
        isDrawing = false;
        isDragging = false;
        isPanningCanvas = false;
        activeObj = null;
        pinchStartDist = getTouchDist(e.touches);
        pinchStartAngle = getTouchAngle(e.touches);
        pinchLastMid = getTouchMid(e.touches);
        const selectedId = deps.getSelectedId();
        const sel = selectedId ? deps.getObjects().find((o) => o.id === selectedId) : null;
        if (sel) {
          pinchMode = 'object';
          deps.saveHistory();
          pinchObjOrig =
            sel.type === 'pen'
              ? { ...sel, points: sel.points.map((p) => ({ ...p })) }
              : { ...sel };
        } else {
          pinchMode = 'canvas';
          pinchObjOrig = null;
          const zoomScale = deps.getZoomScale();
          pinchStartScale = zoomScale === null ? deps.getCurrentRenderedScale() : zoomScale;
        }
        deps.render();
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
      const selectedId = deps.getSelectedId();

      if (pinchMode === 'object' && pinchObjOrig && selectedId) {
        const sel = deps.getObjects().find((o) => o.id === selectedId);
        if (!sel) return;
        const angle = getTouchAngle(e.touches);
        const dAngle = angle - pinchStartAngle;
        if (sel.type === 'text' && pinchObjOrig.type === 'text') {
          sel.fontSize = Math.max(12, Math.min(MAX_OBJ_SIZE, Math.round(pinchObjOrig.fontSize * ratio)));
          sel.rotation = (pinchObjOrig.rotation || 0) + dAngle;
          syncSliderValue(deps.fontSizeInput, deps.fontSizeVal, sel.fontSize);
        } else if (sel.type === 'step' && pinchObjOrig.size) {
          sel.size = Math.max(16, Math.min(MAX_OBJ_SIZE, Math.round(pinchObjOrig.size * ratio)));
          syncSliderValue(deps.stepSizeInput, deps.stepSizeVal, sel.size);
        } else if (sel.type === 'emoji' && pinchObjOrig.size) {
          sel.size = Math.max(16, Math.min(MAX_OBJ_SIZE, Math.round(pinchObjOrig.size * ratio)));
          sel.rotation = (pinchObjOrig.rotation || 0) + dAngle;
          syncSliderValue(deps.emojiSizeInput, deps.emojiSizeVal, sel.size);
        } else if (sel.type === 'image' && pinchObjOrig.type === 'image') {
          const cx = pinchObjOrig.x + pinchObjOrig.w / 2;
          const cy = pinchObjOrig.y + pinchObjOrig.h / 2;
          sel.w = Math.max(24, pinchObjOrig.w * ratio);
          sel.h = Math.max(24, pinchObjOrig.h * ratio);
          sel.x = cx - sel.w / 2;
          sel.y = cy - sel.h / 2;
          sel.rotation = (pinchObjOrig.rotation || 0) + dAngle;
        } else if (
          (sel.type === 'shape' || sel.type === 'mosaic' || sel.type === 'blur') &&
          pinchObjOrig.w !== undefined
        ) {
          const cx = pinchObjOrig.x + pinchObjOrig.w / 2;
          const cy = pinchObjOrig.y + pinchObjOrig.h / 2;
          sel.w = pinchObjOrig.w * ratio;
          sel.h = pinchObjOrig.h * ratio;
          sel.x = cx - sel.w / 2;
          sel.y = cy - sel.h / 2;
          if (sel.type === 'shape' && sel.shape !== 'line') {
            sel.rotation = (pinchObjOrig.rotation || 0) + dAngle;
          }
        } else if (sel.type === 'arrow' && pinchObjOrig.type === 'arrow') {
          const cx = (pinchObjOrig.x1 + pinchObjOrig.x2) / 2;
          const cy = (pinchObjOrig.y1 + pinchObjOrig.y2) / 2;
          sel.x1 = cx + (pinchObjOrig.x1 - cx) * ratio;
          sel.y1 = cy + (pinchObjOrig.y1 - cy) * ratio;
          sel.x2 = cx + (pinchObjOrig.x2 - cx) * ratio;
          sel.y2 = cy + (pinchObjOrig.y2 - cy) * ratio;
        } else if (sel.type === 'pen' && pinchObjOrig.type === 'pen' && pinchObjOrig.points.length) {
          let minX = Infinity,
            minY = Infinity,
            maxX = -Infinity,
            maxY = -Infinity;
          pinchObjOrig.points.forEach((p: Point) => {
            minX = Math.min(minX, p.x);
            minY = Math.min(minY, p.y);
            maxX = Math.max(maxX, p.x);
            maxY = Math.max(maxY, p.y);
          });
          const cx = (minX + maxX) / 2;
          const cy = (minY + maxY) / 2;
          sel.points = pinchObjOrig.points.map((p: Point) => ({
            ...p,
            x: cx + (p.x - cx) * ratio,
            y: cy + (p.y - cy) * ratio
          }));
        }
        deps.render();
        return;
      }

      const newScale = Math.max(0.25, Math.min(4, pinchStartScale * ratio));
      const mid = getTouchMid(e.touches);
      const oldCanvasRect = canvas.getBoundingClientRect();
      const normX = (pinchLastMid.x - oldCanvasRect.left) / Math.max(1, oldCanvasRect.width);
      const normY = (pinchLastMid.y - oldCanvasRect.top) / Math.max(1, oldCanvasRect.height);
      deps.setZoomScale(newScale);
      deps.applyZoom();
      const newCanvasRect = canvas.getBoundingClientRect();
      const pointScreenX = newCanvasRect.left + normX * newCanvasRect.width;
      const pointScreenY = newCanvasRect.top + normY * newCanvasRect.height;
      canvasWrap.scrollLeft = Math.max(0, canvasWrap.scrollLeft + (pointScreenX - mid.x));
      canvasWrap.scrollTop = Math.max(0, canvasWrap.scrollTop + (pointScreenY - mid.y));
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

  canvasWrap.addEventListener(
    'pointerdown',
    (e) => {
      if (deps.getIsSpaceDown()) {
        isPanningCanvas = true;
        panStartClient = { x: e.clientX, y: e.clientY };
        panStartScroll = { left: canvasWrap.scrollLeft, top: canvasWrap.scrollTop };
        canvasWrap.classList.add('panning-active');
        e.preventDefault();
        e.stopPropagation();
      }
    },
    true
  );

  window.addEventListener('pointermove', (e) => {
    if (isPanningCanvas) {
      canvasWrap.scrollLeft = panStartScroll.left - (e.clientX - panStartClient.x);
      canvasWrap.scrollTop = panStartScroll.top - (e.clientY - panStartClient.y);
    }
    if (longPressStart) {
      if (Math.hypot(e.clientX - longPressStart.x, e.clientY - longPressStart.y) > 8) {
        cancelLongPress();
      }
    }
    if (isDragging && (dragMode === 'move' || dragMode === 'group-move')) {
      deps.trashZone.updatePointer(e.clientX, e.clientY);
    }
  });

  window.addEventListener('pointerup', () => {
    cancelLongPress();
    if (isPanningCanvas) {
      isPanningCanvas = false;
      canvasWrap.classList.remove('panning-active');
    }
  });

  window.addEventListener('pointercancel', cancelLongPress);

  canvas.addEventListener('pointerleave', () => {
    if (eraserCursorPos) {
      eraserCursorPos = null;
      if (deps.getCurrentTool() === 'eraser') {
        deps.render();
      }
    }
  });

  canvas.addEventListener('contextmenu', (e) => {
    const pos = getMousePos(e);
    const objects = deps.getObjects();
    const selectedIds = deps.getSelectedIds();
    if (selectedIds.length > 1) {
      const gb = getGroupBounds(objects, selectedIds);
      if (gb && pos.x >= gb.x && pos.x <= gb.x + gb.w && pos.y >= gb.y && pos.y <= gb.y + gb.h) {
        e.preventDefault();
        cancelLongPress();
        deps.objContextMenu.show(e.clientX, e.clientY, true);
        return;
      }
    }
    const hit = hitTest(objects, pos, deps.getHitScale());
    if (!hit) return;
    e.preventDefault();
    cancelLongPress();
    deps.setSelectedId(hit.obj.id);
    deps.setSelectedIds([hit.obj.id]);
    deps.updateSubbar();
    deps.render();
    deps.objContextMenu.show(e.clientX, e.clientY, false);
  });

  document.addEventListener('pointerdown', (e) => {
    if (!objContextMenuHost.contains(e.target as Node)) {
      deps.objContextMenu.hide();
    }
  });

  return {
    getTransientState: () => ({
      activeObj,
      lassoPoints,
      isCroppingImage,
      freehandPointerPos,
      freehandPointerDown,
      freehandSnapped,
      eraserCursorPos,
      groupFrame: getActiveGroupFrame()
    }),
    resetFreehandState,
    stopPanning: () => {
      isPanningCanvas = false;
    },
    cancelLongPress
  };
}
