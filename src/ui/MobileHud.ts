import { renderIcon, type IconName } from './icons';
import type { ToolType } from '../types/editor';
import type { TranslationKey } from '../i18n/locales';

export interface MobileHudCallbacks {
  onUndo: () => void;
  onRedo: () => void;
  onOpenStart: () => void;
  onToggleTune: () => void;
  onCloseSubbar: () => void;
  onSelectColor: (color: string) => void;
  onSelectTool: (tool: ToolType) => void;
  onSelectEmoji: (emoji: string) => void;
  onInsertImage: () => void;
  onCropBg: () => void;
  onShare: () => void;
  onSelectPreset: (target: string, idx: number) => void;
  onQuickAction: (action: string, value: string) => void;
}

export interface MobileStripState {
  tool: ToolType;
  penMode: string;
  shapeKind: string;
  maskType: string;
  arrowStyle: string;
  textStyle: string;
  stepStyle: string;
  stepNum: number;
  emoji: string;
  presetIdx: number;
  hasSelection: boolean;
  isBgCropping: boolean;
}

export interface MobileHudController {
  setActiveTool: (tool: ToolType) => void;
  setColor: (color: string) => void;
  setHistoryState: (canUndo: boolean, canRedo: boolean) => void;
  setEmbedMode: (isEmbed: boolean) => void;
  setDrawingActive: (drawing: boolean) => void;
  openEmojiTray: () => void;
  updateStrip: (state: MobileStripState) => void;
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

const QUICK_EMOJIS = [
  '✅',
  '✔',
  '⭕',
  '❎',
  '❌',
  '😀',
  '😄',
  '😂',
  '😍',
  '🤔',
  '👍',
  '⚠️',
  '⭐',
  '🔥',
  '🎉',
  '❤️',
  '💯',
  '👏',
  '🙏',
  '💡',
  '📌',
  '🚀',
  '👀'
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
      <!-- Top-Left: Undo / Redo / New -->
      <div class="mob-top-left">
        <button type="button" id="mobBtnUndo" class="mob-pill-btn" title="${t('undo')}" disabled>${renderIcon('undo', 20)}</button>
        <button type="button" id="mobBtnRedo" class="mob-pill-btn" title="${t('redo')}" disabled>${renderIcon('redo', 20)}</button>
        <button type="button" id="mobBtnStart" class="mob-pill-btn" title="${t('mobNew')}">${renderIcon('note_add', 20)}</button>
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

      <!-- Right-Side Vertical Strip: Quick Styles + Size Dots + Advanced Tune -->
      <div id="mobRightStrip" class="mob-right-strip"></div>

      <!-- Second-Layer Horizontal Emoji Tray -->
      <div id="mobEmojiTray" class="mob-emoji-tray hidden">
        ${QUICK_EMOJIS.map(
          (em) =>
            `<button type="button" class="mob-emoji-btn ${em === '✅' ? 'active' : ''}" data-mob-emoji="${em}">${em}</button>`
        ).join('')}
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
  const colorBall = host.querySelector('#mobColorBall') as HTMLButtonElement;
  const colorDrawer = host.querySelector('#mobColorDrawer') as HTMLDivElement;
  const colorPicker = host.querySelector('#mobColorPicker') as HTMLInputElement;
  const rightStrip = host.querySelector('#mobRightStrip') as HTMLDivElement;
  const emojiTray = host.querySelector('#mobEmojiTray') as HTMLDivElement;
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
    emojiTray.classList.add('hidden');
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
    callbacks.onCloseSubbar();
    callbacks.onOpenStart();
  });

  colorBall.addEventListener('click', (e) => {
    e.stopPropagation();
    toolGrid.classList.add('hidden');
    emojiTray.classList.add('hidden');
    callbacks.onCloseSubbar();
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
    emojiTray.classList.add('hidden');
    callbacks.onCloseSubbar();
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
        if (item.tool === 'emoji') {
          emojiTray.classList.remove('hidden');
        } else {
          emojiTray.classList.add('hidden');
        }
      } else if (item.action === 'insertImage') {
        emojiTray.classList.add('hidden');
        callbacks.onInsertImage();
      } else if (item.action === 'cropBg') {
        emojiTray.classList.add('hidden');
        callbacks.onCropBg();
      }
    });
  });

  host.querySelectorAll<HTMLButtonElement>('[data-mob-emoji]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const em = btn.dataset.mobEmoji || '✅';
      emojiTray.classList.add('hidden');
      callbacks.onSelectEmoji(em);
    });
  });

  btnShare.addEventListener('click', (e) => {
    e.stopPropagation();
    closePopovers();
    callbacks.onCloseSubbar();
    callbacks.onShare();
  });

  document.addEventListener('click', () => closePopovers());

  function updateFabAppearance(state: MobileStripState): void {
    if (state.tool === 'emoji') {
      toolFabIcon.innerHTML = `<span class="mob-fab-emoji">${state.emoji || '✅'}</span>`;
      return;
    }
    if (state.tool === 'step') {
      const n = state.stepNum || 1;
      const txt =
        state.stepStyle === 'circled' && n >= 1 && n <= 20
          ? String.fromCharCode(0x245f + n)
          : String(n);
      toolFabIcon.innerHTML = `<span class="mob-fab-step">${txt}</span>`;
      return;
    }
    let icon: IconName = TOOL_TO_ICON[state.tool] || 'near_me';
    if (state.tool === 'pen') {
      icon = state.penMode === 'highlighter' ? 'border_color' : 'draw';
    } else if (state.tool === 'shape') {
      if (state.shapeKind === 'roundRect') icon = 'rounded_corner';
      else if (state.shapeKind === 'ellipse') icon = 'circle';
      else if (state.shapeKind === 'line') icon = 'horizontal_rule';
      else icon = 'rectangle';
    } else if (state.tool === 'mask') {
      icon = state.maskType === 'blur' ? 'blur_on' : 'grid_on';
    }
    toolFabIcon.innerHTML = renderIcon(icon, 24);
  }

  function updateStrip(state: MobileStripState): void {
    updateFabAppearance(state);

    emojiTray.querySelectorAll<HTMLButtonElement>('[data-mob-emoji]').forEach((b) => {
      b.classList.toggle('active', b.dataset.mobEmoji === state.emoji);
    });

    const parts: string[] = [];
    const btn = (action: string, val: string, icon: IconName, active: boolean, title: string) =>
      `<button type="button" class="mob-strip-btn ${active ? 'active' : ''}" data-strip-action="${action}" data-strip-val="${val}" title="${title}">${renderIcon(icon, 18)}</button>`;

    if (state.isBgCropping) {
      parts.push(
        `<button type="button" class="mob-strip-btn active" data-strip-tune="1" title="${t('mobTune')}">${renderIcon('tune', 18)}</button>`
      );
      rightStrip.innerHTML = parts.join('');
      bindStripEvents(state.tool);
      return;
    }

    if (state.tool === 'pen') {
      parts.push(btn('penMode', 'pen', 'draw', state.penMode === 'pen', t('penNormal')));
      parts.push(btn('penMode', 'highlighter', 'border_color', state.penMode === 'highlighter', t('penHighlighter')));
    } else if (state.tool === 'shape') {
      parts.push(btn('shapeKind', 'rect', 'rectangle', state.shapeKind === 'rect', t('shapeRect')));
      parts.push(btn('shapeKind', 'roundRect', 'rounded_corner', state.shapeKind === 'roundRect', t('shapeRoundRect')));
      parts.push(btn('shapeKind', 'ellipse', 'circle', state.shapeKind === 'ellipse', t('shapeEllipse')));
      parts.push(btn('shapeKind', 'line', 'horizontal_rule', state.shapeKind === 'line', t('shapeLine')));
    } else if (state.tool === 'mask') {
      parts.push(btn('maskType', 'mosaic', 'grid_on', state.maskType === 'mosaic', t('maskMosaic')));
      parts.push(btn('maskType', 'blur', 'blur_on', state.maskType === 'blur', t('maskBlur')));
    } else if (state.tool === 'arrow') {
      parts.push(btn('arrowStyle', 'tapered', 'north_east', state.arrowStyle === 'tapered', t('arrowTapered')));
      parts.push(btn('arrowStyle', 'rounded', 'arrow_upward', state.arrowStyle === 'rounded', t('arrowRounded')));
    } else if (state.tool === 'text') {
      parts.push(
        `<button type="button" class="mob-strip-btn ${state.textStyle === 'capsule' ? 'active' : ''}" data-strip-action="textStyle" data-strip-val="capsule" title="${t('textCapsule')}"><span class="mob-t-badge mob-t-capsule">T</span></button>`
      );
      parts.push(
        `<button type="button" class="mob-strip-btn ${state.textStyle === 'outline' ? 'active' : ''}" data-strip-action="textStyle" data-strip-val="outline" title="${t('textOutline')}"><span class="mob-t-badge mob-t-outline">T</span></button>`
      );
    } else if (state.tool === 'step') {
      parts.push(btn('stepStyle', 'circle', 'looks_one', state.stepStyle === 'circle', t('stepCircle')));
      parts.push(btn('stepStyle', 'circled', 'circle', state.stepStyle === 'circled', t('stepCircled')));
    }

    const hasSizeDots = ['pen', 'arrow', 'shape', 'text', 'step', 'emoji'].includes(state.tool);
    if (hasSizeDots) {
      if (parts.length > 0) parts.push('<div class="mob-strip-divider"></div>');
      const dots: Array<[number, string, string]> = [
        [0, 'size-dot-sm', t('sizeSmall')],
        [1, 'size-dot-md', t('sizeMedium')],
        [2, 'size-dot-lg', t('sizeLarge')]
      ];
      for (const [idx, cls, label] of dots) {
        parts.push(
          `<button type="button" class="mob-strip-btn ${state.presetIdx === idx ? 'active' : ''}" data-strip-preset="${idx}" title="${label}"><span class="size-dot ${cls}"></span></button>`
        );
      }
    }

    const hasAdvanced =
      ['shape', 'text', 'step', 'mask', 'arrow'].includes(state.tool) || state.hasSelection;
    if (hasAdvanced) {
      if (parts.length > 0) parts.push('<div class="mob-strip-divider"></div>');
      parts.push(
        `<button type="button" class="mob-strip-btn" data-strip-tune="1" title="${t('mobTune')}">${renderIcon('tune', 18)}</button>`
      );
    }

    rightStrip.innerHTML = parts.join('');
    bindStripEvents(state.tool);
  }

  function bindStripEvents(tool: ToolType): void {
    rightStrip.querySelectorAll<HTMLButtonElement>('[data-strip-action]').forEach((b) => {
      b.addEventListener('click', (e) => {
        e.stopPropagation();
        callbacks.onQuickAction(b.dataset.stripAction || '', b.dataset.stripVal || '');
      });
    });
    rightStrip.querySelectorAll<HTMLButtonElement>('[data-strip-preset]').forEach((b) => {
      b.addEventListener('click', (e) => {
        e.stopPropagation();
        callbacks.onSelectPreset(tool, Number(b.dataset.stripPreset ?? 1));
      });
    });
    rightStrip.querySelector('[data-strip-tune]')?.addEventListener('click', (e) => {
      e.stopPropagation();
      closePopovers();
      callbacks.onToggleTune();
    });
  }

  return {
    setActiveTool: (tool: ToolType) => {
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
    setDrawingActive: (drawing: boolean) => {
      rightStrip.classList.toggle('drawing-hidden', drawing);
      emojiTray.classList.toggle('drawing-hidden', drawing);
    },
    openEmojiTray: () => {
      closePopovers();
      emojiTray.classList.remove('hidden');
    },
    updateStrip,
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
