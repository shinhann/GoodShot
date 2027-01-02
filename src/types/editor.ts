export type ToolType =
  | 'select'
  | 'lasso'
  | 'arrow'
  | 'shape'
  | 'text'
  | 'step'
  | 'emoji'
  | 'pen'
  | 'mask'
  | 'eraser';

export type ArrowStyle = 'tapered' | 'rounded';
export type ShapeKind = 'rect' | 'roundRect' | 'ellipse' | 'line';
export type ShapeFillMode = 'none' | 'soft' | 'solid';
export type TextStyle = 'capsule' | 'outline';
export type StepStyle = 'circle' | 'circled';
export type MaskType = 'mosaic' | 'blur';
export type MaskShape = 'rect' | 'ellipse';
export type PenBrush = 'normal' | 'fountain' | 'pencil';
export type PenMode = 'pen' | 'fountain' | 'pencil' | 'highlighter';
export type EraserMode = 'object' | 'partial';
export type BgCropMode = 'rect' | 'free';
export type ImageCropMode = 'rect' | 'free' | null;
export type PaperPattern = 'blank' | 'grid' | 'dot' | 'transparent';

export interface PaperConfig {
  pattern: PaperPattern;
  bgColor: string;
  spacing: number;
  width: number;
  height: number;
}

export interface Point {
  x: number;
  y: number;
  p?: number;
  t?: number;
}

export interface Bounds {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface ArrowObject {
  id: string;
  type: 'arrow';
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  cx?: number;
  cy?: number;
  color: string;
  style: ArrowStyle;
  width: number;
  shadow?: boolean;
}

export interface ShapeObject {
  id: string;
  type: 'shape';
  shape: ShapeKind;
  x: number;
  y: number;
  w: number;
  h: number;
  color: string;
  strokeWidth: number;
  dashed: boolean;
  borderRadius: number;
  shadow: boolean;
  fillMode?: ShapeFillMode;
  spotlight: boolean;
  spotlightOpacity: number;
  rotation?: number;
}

export interface TextObject {
  id: string;
  type: 'text';
  x: number;
  y: number;
  text: string;
  color: string;
  fontSize: number;
  style: TextStyle;
  fontFamily: string;
  outlineWidth?: number;
  shadow?: boolean;
  rotation?: number;
  _w?: number;
  _h?: number;
}

export interface StepObject {
  id: string;
  type: 'step';
  x: number;
  y: number;
  num: number;
  color: string;
  size: number;
  style: StepStyle;
}

export interface EmojiObject {
  id: string;
  type: 'emoji';
  x: number;
  y: number;
  emoji: string;
  size: number;
  rotation?: number;
}

export interface ImageCropMask {
  sx: number;
  sy: number;
  sw: number;
  sh: number;
  outW: number;
  outH: number;
  localPoints: Point[];
}

export interface ImageObject {
  id: string;
  type: 'image';
  x: number;
  y: number;
  w: number;
  h: number;
  rotation: number;
  img: HTMLImageElement;
  origImg: HTMLImageElement;
  cropBaseImg?: HTMLImageElement;
  whiteBorder?: boolean;
  shadow?: boolean;
  cropMask?: ImageCropMask;
}

export interface PenObject {
  id: string;
  type: 'pen';
  color: string;
  isHighlighter: boolean;
  brush?: PenBrush;
  width: number;
  points: Point[];
}

export interface MaskObject {
  id: string;
  type: MaskType;
  x: number;
  y: number;
  w: number;
  h: number;
  shape: MaskShape;
  strength: number;
}

export type AnnotationObject =
  | ArrowObject
  | ShapeObject
  | TextObject
  | StepObject
  | EmojiObject
  | ImageObject
  | PenObject
  | MaskObject;

export interface HistorySnapshot {
  objects: AnnotationObject[];
  bgImage: HTMLImageElement | null;
  canvasWidth: number;
  canvasHeight: number;
  paperMode: boolean;
}
