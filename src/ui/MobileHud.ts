import { renderIcon, type IconName } from './icons';
import type { ToolType } from '../types/editor';
import type { TranslationKey } from '../i18n/locales';

export interface MobileHudCallbacks {
  onUndo: () => void;
  onRedo: () => void;
  onOpenStart: () => void;
  onToggleTune: () => void;
  onSelectColor: (color: string) => void;
  onSelectTool: (tool: ToolType) => void;
  onInsertImage: () => void;
  onCropBg: () => void;
  onShare: () => void;
}

export interface MobileHudController {
  setActiveTool: (tool: ToolType) => void;
  setColor: (color: string) => void;
  setHistoryState: (canUndo: boolean, canRedo: boolean) => void;
  setEmbedMode: (isEmbed: boolean) => void;
  closePopovers: () => void;
  updateTranslations: (t: (key: TranslationKey) => string) => void;
}

const MOBILE_COLORS = [
  '#ef4444',
  '#f97316',
  '#facc15',
  '#22c55e',
  '#3b82f6',
  '#a855f7',
  '#ffffff',
  '#111827'
];

interface MobileToolItem {
  id: string;
  tool?: ToolType;
  action?: 'insertImage' | 'cropBg';
  icon: IconName;
  labelKey: TranslationKey;
}

const MOBILE_TOOLS: MobileToolItem[] = [
  { id: 'select', tool: 'select', icon: 'near_me', labelKey: 'mobSelect' },
  { id: 'arrow', tool: 'arrow', icon: 'north_east', labelKey: 'mobArrow' },
  { id: 'shape', tool: 'shape', icon: 'rectangle', labelKey: 'mobShape' },
  { id: 'text', tool: 'text', icon: 'title', labelKey: 'mobText' },
  { id: 'step', tool: 'step', icon: 'looks_one', labelKey: 'mobStep' },
  { id: 'pen', tool: 'pen', icon: 'draw', labelKey: 'mobPen' },
  { id: 'mask', tool: 'mask', icon: 'water_drop', labelKey: 'mobMask' },
  { id: 'emoji', tool: 'emoji', icon: 'mood', labelKey: 'mobEmoji' },
  { id: 'lasso', tool: 'lasso', icon: 'lasso_select', labelKey: 'mobLasso' },
  { id: 'insert', action: 'insertImage', icon: 'add_photo_alternate', labelKey: 'mobImage' },
  { id: 'crop', action: 'cropBg', icon: 'crop', labelKey: 'mobCrop' },
  { id: 'eraser', tool: 'eraser', icon: 'ink_eraser', labelKey: 'mobEraser' }
];

const TOOL_TO_ICON: Record<ToolType, IconName> = {
  select: 'near_me',
  lasso: 'lasso_select',
  arrow: 'north_east',
  shape: 'rectangle',
  text: 'title',
  step: 'looks_one',
  emoji: 'mood',
  pen: 'draw',
  mask: 'water_drop',
  eraser: 'ink_eraser'
};

export function createMobileHud(
  host: HTMLElement,
  callbacks: MobileHudCallbacks,
  t: (key: TranslationKey) => string
): MobileHudController {
  host.innerHTML = `
    <div class="mobile-hud" id="mobileHud">
      <!-- Top-Left: Undo / Redo / New / Tune -->
      <div class="mob-top-left">
        <button type="button" id="mobBtnUndo" class="mob-pill-btn" title="${t('undo')}" disabled>${renderIcon('undo', 20)}</button>
        <button type="button" id="mobBtnRedo" class="mob-pill-btn" title="${t('redo')}" disabled>${renderIcon('redo', 20)}</button>
        <button type="button" id="mobBtnStart" class="mob-pill-btn" title="${t('mobNew')}">${renderIcon('note_add', 20)}</button>
        <button type="button" id="mobBtnTune" class="mob-pill-btn" title="${t('mobTune')}">${renderIcon('tune', 20)}</button>
      </div>

      <!-- Top-Right: Color Ball + Vertical Swatches -->
      <div class="mob-top-right">
        <button type="button" id="mobColorBall" class="mob-color-ball" title="${t('mobColor')}" style="background:#ef4444;"></button>
        <div id="mobColorDrawer" class="mob-color-drawer hidden">
          ${MOBILE_COLORS.map(
            (c) => `<button type="button" class="mob-swatch" data-mob-color="${c}" style="background:${c};"></button>`
          ).join('')}
          <label class="mob-swatch mob-swatch-custom" title="${t('customColor')}">
            ${renderIcon('palette', 16)}
            <input type="color" id="mobColorPicker" value="#ef4444" />
          </label>
        </div>
      </div>

      <!-- Bottom-Center: Primary Share / Save Capsule -->
      <div class="mob-bottom-center">
        <button type="button" id="mobBtnShare" class="mob-share-capsule">
          <span id="mobShareIcon">${renderIcon('share', 20)}</span>
          <span id="mobShareLabel" data-mob-i18n="mobShare">${t('mobShare')}</span>
        </button>
      </div>

      <!-- Bottom-Right: Tool Circle + Expandable Grid -->
      <div class="mob-bottom-right">
        <div id="mobToolGrid" class="mob-tool-grid hidden">
          <div class="mob-tool-hint" id="mobToolHint" data-mob-i18n="mobToolHint">${t('mobToolHint')}</div>
          <div class="mob-tool-items">
            ${MOBILE_TOOLS.map(
              (item) => `
              <button type="button" class="mob-tool-cell ${item.tool === 'select' ? 'active' : ''}" data-mob-id="${item.id}">
                <span class="mob-tool-circle-icon">${renderIcon(item.icon, 22)}</span>
                <span class="mob-tool-label" data-mob-i18n="${item.labelKey}">${t(item.labelKey)}</span>
              </button>
            `
            ).join('')}
          </div>
        </div>
        <button type="button" id="mobToolFab" class="mob-tool-fab" title="${t('mobTools')}">
          <span id="mobToolFabIcon">${renderIcon('near_me', 24)}</span>
        </button>
      </div>
    </div>
  `;

  const btnUndo = host.querySelector('#mobBtnUndo') as HTMLButtonElement;
  const btnRedo = host.querySelector('#mobBtnRedo') as HTMLButtonElement;
  const btnStart = host.querySelector('#mobBtnStart') as HTMLButtonElement;
  const btnTune = host.querySelector('#mobBtnTune') as HTMLButtonElement;
  const colorBall = host.querySelector('#mobColorBall') as HTMLButtonElement;
  const colorDrawer = host.querySelector('#mobColorDrawer') as HTMLDivElement;
  const colorPicker = host.querySelector('#mobColorPicker') as HTMLInputElement;
  const btnShare = host.querySelector('#mobBtnShare') as HTMLButtonElement;
  const shareIcon = host.querySelector('#mobShareIcon') as HTMLSpanElement;
  const shareLabel = host.querySelector('#mobShareLabel') as HTMLSpanElement;
  const toolFab = host.querySelector('#mobToolFab') as HTMLButtonElement;
  const toolFabIcon = host.querySelector('#mobToolFabIcon') as HTMLSpanElement;
  const toolGrid = host.querySelector('#mobToolGrid') as HTMLDivElement;

  let isEmbed = false;

  const closePopovers = () => {
    colorDrawer.classList.add('hidden');
    toolGrid.classList.add('hidden');
  };

  btnUndo.addEventListener('click', (e) => {
    e.stopPropagation();
    callbacks.onUndo();
  });
  btnRedo.addEventListener('click', (e) => {
    e.stopPropagation();
    callbacks.onRedo();
  });
  btnStart.addEventListener('click', (e) => {
    e.stopPropagation();
    closePopovers();
    callbacks.onOpenStart();
  });
  btnTune.addEventListener('click', (e) => {
    e.stopPropagation();
    closePopovers();
    callbacks.onToggleTune();
  });

  colorBall.addEventListener('click', (e) => {
    e.stopPropagation();
    toolGrid.classList.add('hidden');
    colorDrawer.classList.toggle('hidden');
  });

  host.querySelectorAll<HTMLButtonElement>('[data-mob-color]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const c = btn.dataset.mobColor || '#ef4444';
      callbacks.onSelectColor(c);
      colorDrawer.classList.add('hidden');
    });
  });

  colorPicker.addEventListener('input', () => {
    callbacks.onSelectColor(colorPicker.value);
  });

  toolFab.addEventListener('click', (e) => {
    e.stopPropagation();
    colorDrawer.classList.add('hidden');
    toolGrid.classList.toggle('hidden');
  });

  host.querySelectorAll<HTMLButtonElement>('[data-mob-id]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const item = MOBILE_TOOLS.find((m) => m.id === btn.dataset.mobId);
      if (!item) return;
      toolGrid.classList.add('hidden');
      if (item.tool) {
        callbacks.onSelectTool(item.tool);
      } else if (item.action === 'insertImage') {
        callbacks.onInsertImage();
      } else if (item.action === 'cropBg') {
        callbacks.onCropBg();
      }
    });
  });

  btnShare.addEventListener('click', (e) => {
    e.stopPropagation();
    closePopovers();
    callbacks.onShare();
  });

  document.addEventListener('click', () => closePopovers());

  return {
    setActiveTool: (tool: ToolType) => {
      toolFabIcon.innerHTML = renderIcon(TOOL_TO_ICON[tool] || 'near_me', 24);
      host.querySelectorAll<HTMLButtonElement>('[data-mob-id]').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.mobId === tool);
      });
    },
    setColor: (color: string) => {
      colorBall.style.background = color;
      colorPicker.value = color;
      host.querySelectorAll<HTMLButtonElement>('[data-mob-color]').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.mobColor === color);
      });
    },
    setHistoryState: (canUndo: boolean, canRedo: boolean) => {
      btnUndo.disabled = !canUndo;
      btnRedo.disabled = !canRedo;
    },
    setEmbedMode: (embed: boolean) => {
      isEmbed = embed;
      shareIcon.innerHTML = renderIcon(embed ? 'check' : 'share', 20);
      shareLabel.dataset.mobI18n = embed ? 'mobEmbedSave' : 'mobShare';
    },
    closePopovers,
    updateTranslations: (tr) => {
      host.querySelectorAll<HTMLElement>('[data-mob-i18n]').forEach((el) => {
        const key = el.dataset.mobI18n as TranslationKey;
        if (key) el.textContent = tr(key);
      });
      shareLabel.textContent = tr(isEmbed ? 'mobEmbedSave' : 'mobShare');
    }
  };
}
