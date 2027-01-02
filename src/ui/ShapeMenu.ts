import type { ShapeKind } from '../types/editor';
import { renderIcon } from './icons';

export interface ShapeMenuDeps {
  onBeforeOpen: () => void;
  t: (key: string) => string;
}

export interface ShapeMenuController {
  close: () => void;
  syncKindTrigger: (kind: ShapeKind) => void;
}

const SHAPE_META: Record<string, { icon: Parameters<typeof renderIcon>[0]; labelKey: string }> = {
  roundRect: { icon: 'rounded_corner', labelKey: 'shapeRect' },
  rect: { icon: 'rounded_corner', labelKey: 'shapeRect' },
  ellipse: { icon: 'circle', labelKey: 'shapeEllipse' },
  line: { icon: 'horizontal_rule', labelKey: 'shapeLine' }
};

export function initShapeMenu(deps: ShapeMenuDeps): ShapeMenuController {
  const btnKind = document.getElementById('btnShapeKindMenu') as HTMLButtonElement | null;
  const menuKind = document.getElementById('shapeKindMenu') as HTMLDivElement | null;
  const kindIconWrap = document.getElementById('shapeKindTriggerIcon') as HTMLSpanElement | null;
  const kindLabel = document.getElementById('shapeKindTriggerLabel') as HTMLSpanElement | null;

  const btnStyle = document.getElementById('btnShapeStyleMenu') as HTMLButtonElement | null;
  const menuStyle = document.getElementById('shapeStyleMenu') as HTMLDivElement | null;

  function close(): void {
    menuKind?.classList.add('hidden');
    menuStyle?.classList.add('hidden');
    btnKind?.setAttribute('aria-expanded', 'false');
    btnStyle?.setAttribute('aria-expanded', 'false');
  }

  function syncKindTrigger(kind: ShapeKind): void {
    const meta = SHAPE_META[kind] ?? SHAPE_META.roundRect;
    if (kindIconWrap) kindIconWrap.innerHTML = renderIcon(meta.icon, 16);
    if (kindLabel) kindLabel.textContent = deps.t(meta.labelKey);
  }

  btnKind?.addEventListener('click', (e) => {
    e.stopPropagation();
    const willOpen = menuKind?.classList.contains('hidden');
    deps.onBeforeOpen();
    close();
    if (willOpen) {
      menuKind?.classList.remove('hidden');
      btnKind.setAttribute('aria-expanded', 'true');
    }
  });
  menuKind?.addEventListener('click', (e) => e.stopPropagation());

  btnStyle?.addEventListener('click', (e) => {
    e.stopPropagation();
    const willOpen = menuStyle?.classList.contains('hidden');
    deps.onBeforeOpen();
    close();
    if (willOpen) {
      menuStyle?.classList.remove('hidden');
      btnStyle.setAttribute('aria-expanded', 'true');
    }
  });
  menuStyle?.addEventListener('click', (e) => e.stopPropagation());

  // Close the shape-kind picker right after choosing a shape on desktop
  menuKind?.querySelectorAll<HTMLButtonElement>('[data-shape-kind]').forEach((btn) => {
    btn.addEventListener('click', () => {
      menuKind.classList.add('hidden');
      btnKind?.setAttribute('aria-expanded', 'false');
    });
  });

  return { close, syncKindTrigger };
}
