export type ToolType =
  | 'select'
  | 'lasso'
  | 'arrow'
  | 'text'
  | 'step'
  | 'emoji'
  | 'pen'
  | 'mask'
  | 'eraser';

export type ArrowStyle = 'tapered' | 'rounded';
export type TextStyle = 'capsule' | 'outline';
export type StepStyle = 'circle' | 'circled';
export type MaskType = 'mosaic' | 'blur';
export type MaskShape = 'rect' | 'ellipse';
export type PenMode = 'pen' | 'highlighter';
export type BgCropMode = 'rect' | 'free';
export type ImageCropMode = 'rect' | 'free' | null;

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
  color: string;
  style: ArrowStyle;
  width: number;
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
}

export interface PenObject {
  id: string;
  type: 'pen';
  color: string;
  isHighlighter: boolean;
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
}
