import type { AnnotationObject } from '../types/editor';
import { uid } from './colors';

export function bringToFront(objects: AnnotationObject[], id: string): AnnotationObject[] {
  const idx = objects.findIndex((o) => o.id === id);
  if (idx === -1 || idx === objects.length - 1) return objects;
  const copy = [...objects];
  const [item] = copy.splice(idx, 1);
  copy.push(item);
  return copy;
}

export function sendToBack(objects: AnnotationObject[], id: string): AnnotationObject[] {
  const idx = objects.findIndex((o) => o.id === id);
  if (idx <= 0) return objects;
  const copy = [...objects];
  const [item] = copy.splice(idx, 1);
  copy.unshift(item);
  return copy;
}

export function bringForward(objects: AnnotationObject[], id: string): AnnotationObject[] {
  const idx = objects.findIndex((o) => o.id === id);
  if (idx === -1 || idx === objects.length - 1) return objects;
  const copy = [...objects];
  [copy[idx], copy[idx + 1]] = [copy[idx + 1], copy[idx]];
  return copy;
}

export function sendBackward(objects: AnnotationObject[], id: string): AnnotationObject[] {
  const idx = objects.findIndex((o) => o.id === id);
  if (idx <= 0) return objects;
  const copy = [...objects];
  [copy[idx - 1], copy[idx]] = [copy[idx], copy[idx - 1]];
  return copy;
}

export function duplicateAnnotation(obj: AnnotationObject, offset = 24): AnnotationObject {
  if (obj.type === 'arrow') {
    return {
      ...obj,
      id: uid(),
      x1: obj.x1 + offset,
      y1: obj.y1 + offset,
      x2: obj.x2 + offset,
      y2: obj.y2 + offset
    };
  }
  if (obj.type === 'pen') {
    return {
      ...obj,
      id: uid(),
      points: obj.points.map((p) => ({ ...p, x: p.x + offset, y: p.y + offset }))
    };
  }
  return {
    ...obj,
    id: uid(),
    x: obj.x + offset,
    y: obj.y + offset
  };
}
