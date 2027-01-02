import type { AnnotationObject, EraserMode, ToolType } from '../types/editor';

export type SubbarPanel =
  | 'bgCrop'
  | 'arrow'
  | 'shape'
  | 'text'
  | 'step'
  | 'emoji'
  | 'pen'
  | 'mask'
  | 'eraser'
  | 'image'
  | null;

export type WidthTarget = 'pen' | 'arrow' | 'shape' | 'eraser' | null;

/**
 * Single source of truth for which subbar panel should be active.
 * Priority: background crop > selected object type > active tool.
 */
export function resolveSubbarPanel(
  currentTool: ToolType,
  sel: AnnotationObject | undefined,
  isBgCropping: boolean
): SubbarPanel {
  if (isBgCropping) return 'bgCrop';

  if (sel) {
    if (sel.type === 'mosaic' || sel.type === 'blur') return 'mask';
    return sel.type;
  }

  switch (currentTool) {
    case 'arrow':
    case 'shape':
    case 'text':
    case 'step':
    case 'emoji':
    case 'pen':
    case 'mask':
    case 'eraser':
      return currentTool;
    default:
      return null;
  }
}

/**
 * Whether the quick color swatch bar should be displayed for the active panel.
 */
export function panelNeedsColor(panel: SubbarPanel, isImageCropping: boolean): boolean {
  if (isImageCropping) return false;
  return (
    panel === 'arrow' ||
    panel === 'shape' ||
    panel === 'text' ||
    panel === 'step' ||
    panel === 'pen'
  );
}

/**
 * Which tool the mobile left-edge thickness slider should control for the active panel.
 */
export function panelWidthTarget(panel: SubbarPanel, eraserMode: EraserMode): WidthTarget {
  if (panel === 'pen' || panel === 'arrow' || panel === 'shape') return panel;
  if (panel === 'eraser' && eraserMode === 'partial') return 'eraser';
  return null;
}
