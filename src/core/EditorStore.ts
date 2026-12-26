import type {
  ArrowStyle,
  MaskShape,
  MaskType,
  PaperPattern,
  PenMode,
  ShapeKind,
  StepStyle,
  TextStyle,
  ToolType
} from '../types/editor';

export interface EditorStyleState {
  tool: ToolType;
  color: string;
  arrowStyle: ArrowStyle;
  arrowShadow: boolean;
  shapeKind: ShapeKind;
  shapeDashed: boolean;
  shapeShadow: boolean;
  shapeSpotlight: boolean;
  textStyle: TextStyle;
  textShadow: boolean;
  fontFamily: string;
  stepStyle: StepStyle;
  emoji: string;
  maskType: MaskType;
  maskShape: MaskShape;
  penMode: PenMode;
  paperPattern: PaperPattern;
}

export interface ChangeNotifyOptions {
  render?: boolean;
  subbar?: boolean;
  strip?: boolean;
  draft?: boolean;
  zoom?: boolean;
}

export interface ChangeNotifierHandlers {
  render: () => void;
  updateSubbar: () => void;
  syncMobileStrip: () => void;
  scheduleAutoDraft: () => void;
  applyZoom: () => void;
}

/**
 * 建立集中式狀態變更通知器，避免各處遺漏重繪、子工具列或自動草稿同步。
 */
export function createChangeNotifier(handlers: ChangeNotifierHandlers) {
  return function notifyChange(opts: ChangeNotifyOptions = {}): void {
    const {
      render = true,
      subbar = true,
      strip = false,
      draft = false,
      zoom = false
    } = opts;
    if (zoom) handlers.applyZoom();
    if (subbar) handlers.updateSubbar();
    if (strip) handlers.syncMobileStrip();
    if (render) handlers.render();
    if (draft) handlers.scheduleAutoDraft();
  };
}
