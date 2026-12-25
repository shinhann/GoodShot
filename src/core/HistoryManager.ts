import type { AnnotationObject, HistorySnapshot } from '../types/editor';

export function cloneObjects(objects: AnnotationObject[]): AnnotationObject[] {
  return objects.map((o) => {
    if (o.type === 'pen') {
      return { ...o, points: o.points.map((p) => ({ ...p })) };
    }
    return { ...o };
  });
}

export function cloneSnapshot(snap: HistorySnapshot): HistorySnapshot {
  return {
    objects: cloneObjects(snap.objects),
    bgImage: snap.bgImage,
    canvasWidth: snap.canvasWidth,
    canvasHeight: snap.canvasHeight,
    paperMode: snap.paperMode
  };
}

export class HistoryManager {
  private undoStack: HistorySnapshot[] = [];
  private redoStack: HistorySnapshot[] = [];
  private readonly maxEntries: number;

  constructor(maxEntries = 40) {
    this.maxEntries = maxEntries;
  }

  get canUndo(): boolean {
    return this.undoStack.length > 0;
  }

  get canRedo(): boolean {
    return this.redoStack.length > 0;
  }

  clear(): void {
    this.undoStack = [];
    this.redoStack = [];
  }

  push(snapshot: HistorySnapshot): void {
    this.undoStack.push(cloneSnapshot(snapshot));
    if (this.undoStack.length > this.maxEntries) {
      this.undoStack.shift();
    }
    this.redoStack = [];
  }

  undo(current: HistorySnapshot): HistorySnapshot | null {
    const prev = this.undoStack.pop();
    if (!prev) return null;
    this.redoStack.push(cloneSnapshot(current));
    return cloneSnapshot(prev);
  }

  redo(current: HistorySnapshot): HistorySnapshot | null {
    const next = this.redoStack.pop();
    if (!next) return null;
    this.undoStack.push(cloneSnapshot(current));
    return cloneSnapshot(next);
  }
}
