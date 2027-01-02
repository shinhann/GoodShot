import { renderIcon, type IconName } from './icons';
import { getContrastStroke } from '../core/colors';
import { getRecentColors, PALETTE_36, resetRecentColors } from '../core/ColorPalette';
import type { ToolType } from '../types/editor';
import type { TranslationKey } from '../i18n/locales';

export type LayerDir = 'top' | 'up' | 'down' | 'bottom';

export interface MobileHudCallbacks {
  onUndo: () => void;
  onRedo: () => void;
  onOpenStart: () => void;
  onOpenMore: () => void;
  onToggleTune: () => void;
  onCloseSubbar: () => void;
  onSelectColor: (color: string, commit?: boolean) => void;
  onResetPalette?: () => void;
  onSelectTool: (tool: ToolType) => void;
  onSelectEmoji: (emoji: string) => void;
  onOpenEmojiPicker: () => void;
  onInsertImage: () => void;
  onCropBg: () => void;
  onShare: () => void;
  onDeleteSelection: () => void;
  onDuplicateSelection: () => void;
  onLayerOrder: (dir: LayerDir) => void;
  onWidthChange: (target: 'pen' | 'arrow' | 'shape' | 'eraser', value: number, commit: boolean) => void;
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
  color: string;
  widthTarget: 'pen' | 'arrow' | 'shape' | 'eraser' | null;
  widthValue: number;
  widthMin: number;
  widthMax: number;
  renderedScale: number;
  summaryText: string;
  hasSelection: boolean;
  selectionType: string | null;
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

const QUICK_EMOJIS = ['✅', '❌', '💯', '❤️', '🤣', '👍'];

interface MobileToolItem {
  id: string;
  tool?: ToolType;
  action?: 'insertImage';
  icon: IconName;
  labelKey: TranslationKey;
}

// Crop lives in the top bar [✂️], leaving 11 clean annotation tools here.
const MOBILE_TOOLS: MobileToolItem[] = [
  { id: 'select', tool: 'select', icon: 'near_me', labelKey: 'mobSelect' },
  { id: 'lasso', tool: 'lasso', icon: 'lasso_select', labelKey: 'mobLasso' },
  { id: 'pen', tool: 'pen', icon: 'draw', labelKey: 'mobPen' },
  { id: 'arrow', tool: 'arrow', icon: 'north_east', labelKey: 'mobArrow' },
  { id: 'shape', tool: 'shape', icon: 'rounded_corner', labelKey: 'mobShape' },
  { id: 'text', tool: 'text', icon: 'title', labelKey: 'mobText' },
  { id: 'step', tool: 'step', icon: 'looks_one', labelKey: 'mobStep' },
  { id: 'emoji', tool: 'emoji', icon: 'mood', labelKey: 'mobEmoji' },
  { id: 'insert', action: 'insertImage', icon: 'add_photo_alternate', labelKey: 'mobImage' },
  { id: 'mask', tool: 'mask', icon: 'water_drop', labelKey: 'mobMask' },
  { id: 'eraser', tool: 'eraser', icon: 'ink_eraser', labelKey: 'mobEraser' }
];

const TOOL_TO_ICON: Record<ToolType, IconName> = {
  select: 'near_me',
  lasso: 'lasso_select',
  arrow: 'north_east',
  shape: 'rounded_corner',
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
      <!-- Top Bar: Left (Add / Undo / Redo) + Right (Crop / Download / More) -->
      <div class="mob-top-left">
        <button type="button" id="mobBtnStart" class="mob-pill-btn" title="${t('mobNew')}">${renderIcon('add', 20)}</button>
        <button type="button" id="mobBtnUndo" class="mob-pill-btn" title="${t('undo')}" disabled>${renderIcon('undo', 20)}</button>
        <button type="button" id="mobBtnRedo" class="mob-pill-btn" title="${t('redo')}" disabled>${renderIcon('redo', 20)}</button>
      </div>

      <div class="mob-top-right">
        <button type="button" id="mobBtnCrop" class="mob-pill-btn" title="${t('bgCropTitle')}">${renderIcon('crop', 20)}</button>
        <button type="button" id="mobBtnShare" class="mob-share-top-btn" title="${t('shareTitle')}">
          <span id="mobShareIcon">${renderIcon('download', 19)}</span>
          <span id="mobShareLabel" class="hidden" data-mob-i18n="mobShare">${t('mobShare')}</span>
        </button>
        <button type="button" id="mobBtnMore" class="mob-pill-btn" title="${t('moreTitle')}">${renderIcon('more_vert', 20)}</button>
      </div>

      <!-- Left-Edge Tactile Thickness Slider (LINE / IG style) -->
      <div id="mobWidthSlider" class="mob-width-slider hidden" aria-label="${t('width')}">
        <div class="mob-width-track">
          <svg class="mob-width-wedge" viewBox="0 0 28 180" preserveAspectRatio="none">
            <path d="M4 2 L24 2 L16 176 Q14 179 12 176 Z" fill="currentColor" opacity="0.28" />
            <path d="M4 2 L24 2 L16 176 Q14 179 12 176 Z" fill="none" stroke="currentColor" stroke-width="1.4" opacity="0.55" />
          </svg>
          <div id="mobWidthThumb" class="mob-width-thumb"></div>
        </div>
      </div>

      <!-- Center-Screen Live 1:1 Stroke Width Preview Dot -->
      <div id="mobWidthPreview" class="mob-width-preview hidden">
        <div id="mobWidthPreviewDot" class="mob-width-preview-dot"></div>
        <span id="mobWidthPreviewVal" class="mob-width-preview-val">6px</span>
      </div>

      <!-- Second-Layer Horizontal Emoji Tray -->
      <div id="mobEmojiTray" class="mob-emoji-tray hidden">
        ${QUICK_EMOJIS.map(
          (em) =>
            `<button type="button" class="mob-emoji-btn ${em === '✅' ? 'active' : ''}" data-mob-emoji="${em}">${em}</button>`
        ).join('')}
        <button type="button" id="mobBtnMoreEmoji" class="mob-emoji-btn mob-emoji-more" title="${t('moreEmojiTitle')}">${renderIcon('add', 20)}</button>
      </div>

      <!-- Bottom-Left: Color Ball + 2-Layer Quick Row / Expandable 36-Color Drawer -->
      <div class="mob-bottom-left">
        <div id="mobColorDrawer" class="mob-color-drawer hidden">
          <div id="mobColorQuickBar" class="mob-color-quick-bar">
            <div id="mobRecentRow" class="mob-recent-row"></div>
            <button type="button" id="mobBtnExpandPalette" class="mob-swatch mob-swatch-more" title="${t('moreColors')}" aria-label="${t('moreColors')}">
              ${renderIcon('palette', 18)}
            </button>
          </div>
          <div id="mobPaletteExpanded" class="mob-palette-expanded hidden">
            <div class="palette-section-label" data-mob-i18n="paletteColors36">${t('paletteColors36')}</div>
            <div class="palette-36-grid">
              ${PALETTE_36.map(
                (c) => `<button type="button" class="mob-swatch" data-mob-color="${c}" style="background:${c};" aria-label="${c}"></button>`
              ).join('')}
            </div>
            <div class="palette-footer">
              <label class="palette-custom-btn" title="${t('customColor')}">
                ${renderIcon('palette', 15)}
                <span data-mob-i18n="customColor">${t('customColor')}</span>
                <input type="color" id="mobColorPicker" value="#ef4444" />
              </label>
              <button type="button" id="mobBtnResetPalette" class="palette-reset-btn" title="${t('paletteReset')}">
                ${renderIcon('restart_alt', 15)}
                <span data-mob-i18n="paletteReset">${t('paletteReset')}</span>
              </button>
            </div>
          </div>
        </div>
        <button type="button" id="mobColorBall" class="mob-color-ball" title="${t('mobColor')}" style="background:#ef4444;"></button>
      </div>

      <!-- Bottom-Center: Dynamic Summary / Selection Action Capsule -->
      <div class="mob-bottom-center">
        <div id="mobLayerMenu" class="mob-layer-menu hidden">
          <button type="button" data-mob-layer="top">${renderIcon('vertical_align_top', 16)}<span data-mob-i18n="layerTopShort">${t('layerTopShort')}</span></button>
          <button type="button" data-mob-layer="up">${renderIcon('arrow_upward', 16)}<span data-mob-i18n="layerUpMenu">${t('layerUpMenu')}</span></button>
          <button type="button" data-mob-layer="down">${renderIcon('arrow_downward', 16)}<span data-mob-i18n="layerDownMenu">${t('layerDownMenu')}</span></button>
          <button type="button" data-mob-layer="bottom">${renderIcon('vertical_align_bottom', 16)}<span data-mob-i18n="layerBottomShort">${t('layerBottomShort')}</span></button>
        </div>
        <div id="mobCenterCapsule" class="mob-center-capsule hidden"></div>
      </div>

      <!-- Bottom-Right: Tool Circle + Expandable 4x3 Grid -->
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

  const btnStart = host.querySelector('#mobBtnStart') as HTMLButtonElement;
  const btnUndo = host.querySelector('#mobBtnUndo') as HTMLButtonElement;
  const btnRedo = host.querySelector('#mobBtnRedo') as HTMLButtonElement;
  const btnCrop = host.querySelector('#mobBtnCrop') as HTMLButtonElement;
  const btnMore = host.querySelector('#mobBtnMore') as HTMLButtonElement;
  const btnShare = host.querySelector('#mobBtnShare') as HTMLButtonElement;
  const shareIcon = host.querySelector('#mobShareIcon') as HTMLSpanElement;
  const shareLabel = host.querySelector('#mobShareLabel') as HTMLSpanElement;

  const colorBall = host.querySelector('#mobColorBall') as HTMLButtonElement;
  const colorDrawer = host.querySelector('#mobColorDrawer') as HTMLDivElement;
  const colorPicker = host.querySelector('#mobColorPicker') as HTMLInputElement;
  const centerCapsule = host.querySelector('#mobCenterCapsule') as HTMLDivElement;
  const layerMenu = host.querySelector('#mobLayerMenu') as HTMLDivElement;
  const emojiTray = host.querySelector('#mobEmojiTray') as HTMLDivElement;
  const toolFab = host.querySelector('#mobToolFab') as HTMLButtonElement;
  const toolFabIcon = host.querySelector('#mobToolFabIcon') as HTMLSpanElement;
  const toolGrid = host.querySelector('#mobToolGrid') as HTMLDivElement;

  const widthSlider = host.querySelector('#mobWidthSlider') as HTMLDivElement;
  const widthThumb = host.querySelector('#mobWidthThumb') as HTMLDivElement;
  const widthPreview = host.querySelector('#mobWidthPreview') as HTMLDivElement;
  const widthPreviewDot = host.querySelector('#mobWidthPreviewDot') as HTMLDivElement;
  const widthPreviewVal = host.querySelector('#mobWidthPreviewVal') as HTMLSpanElement;

  let isEmbed = false;
  let lastState: MobileStripState | null = null;
  let isDraggingWidth = false;
  let currentT = t;
  let currentColor = '#ef4444';

  const mobRecentRow = host.querySelector('#mobRecentRow') as HTMLDivElement;
  const mobBtnExpandPalette = host.querySelector('#mobBtnExpandPalette') as HTMLButtonElement;
  const mobPaletteExpanded = host.querySelector('#mobPaletteExpanded') as HTMLDivElement;
  const mobBtnResetPalette = host.querySelector('#mobBtnResetPalette') as HTMLButtonElement;
  const mobCustomColorLabel = host.querySelector('.palette-custom-btn') as HTMLLabelElement | null;

  const collapsePalette = () => {
    colorDrawer.classList.remove('is-expanded');
    mobPaletteExpanded.classList.add('hidden');
    mobBtnExpandPalette.classList.remove('active');
  };

  const closePopovers = () => {
    colorDrawer.classList.add('hidden');
    collapsePalette();
    toolGrid.classList.add('hidden');
    emojiTray.classList.add('hidden');
    layerMenu.classList.add('hidden');
  };

  // Prevent clicks inside the drawer (especially the native <input type="color"> label/input)
  // from bubbling to the document click handler and immediately hiding the drawer before iOS/Android
  // can open the system color picker.
  colorDrawer.addEventListener('click', (e) => e.stopPropagation());

  btnStart.addEventListener('click', (e) => {
    e.stopPropagation();
    closePopovers();
    callbacks.onCloseSubbar();
    callbacks.onOpenStart();
  });
  btnUndo.addEventListener('click', (e) => {
    e.stopPropagation();
    callbacks.onUndo();
  });
  btnRedo.addEventListener('click', (e) => {
    e.stopPropagation();
    callbacks.onRedo();
  });
  btnCrop.addEventListener('click', (e) => {
    e.stopPropagation();
    closePopovers();
    callbacks.onCloseSubbar();
    callbacks.onCropBg();
  });
  btnMore.addEventListener('click', (e) => {
    e.stopPropagation();
    closePopovers();
    callbacks.onCloseSubbar();
    callbacks.onOpenMore();
  });
  btnShare.addEventListener('click', (e) => {
    e.stopPropagation();
    closePopovers();
    callbacks.onCloseSubbar();
    callbacks.onShare();
  });

  const renderMobRecent = () => {
    const recent = getRecentColors();
    const cur = currentColor.toLowerCase();
    mobRecentRow.innerHTML = recent
      .map(
        (c) => `<button type="button" class="mob-swatch${c.toLowerCase() === cur ? ' active' : ''}" data-mob-color="${c}" style="background:${c};" aria-label="${c}"></button>`
      )
      .join('');
    mobRecentRow.querySelectorAll<HTMLButtonElement>('[data-mob-color]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const c = btn.dataset.mobColor || '#ef4444';
        callbacks.onSelectColor(c, true);
        colorDrawer.classList.add('hidden');
        collapsePalette();
      });
    });
  };

  mobBtnExpandPalette.addEventListener('click', (e) => {
    e.stopPropagation();
    const willOpen = mobPaletteExpanded.classList.contains('hidden');
    mobPaletteExpanded.classList.toggle('hidden', !willOpen);
    colorDrawer.classList.toggle('is-expanded', willOpen);
    mobBtnExpandPalette.classList.toggle('active', willOpen);
  });

  mobBtnResetPalette.addEventListener('click', (e) => {
    e.stopPropagation();
    if (callbacks.onResetPalette) {
      callbacks.onResetPalette();
    } else {
      resetRecentColors();
    }
    renderMobRecent();
  });

  colorBall.addEventListener('click', (e) => {
    e.stopPropagation();
    toolGrid.classList.add('hidden');
    emojiTray.classList.add('hidden');
    layerMenu.classList.add('hidden');
    callbacks.onCloseSubbar();
    renderMobRecent();
    collapsePalette();
    colorDrawer.classList.toggle('hidden');
  });

  mobPaletteExpanded.querySelectorAll<HTMLButtonElement>('[data-mob-color]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const c = btn.dataset.mobColor || '#ef4444';
      callbacks.onSelectColor(c, true);
      colorDrawer.classList.add('hidden');
      collapsePalette();
    });
  });

  colorPicker.addEventListener('input', () => {
    callbacks.onSelectColor(colorPicker.value, false);
  });
  colorPicker.addEventListener('change', () => {
    callbacks.onSelectColor(colorPicker.value, true);
  });

  toolFab.addEventListener('click', (e) => {
    e.stopPropagation();
    colorDrawer.classList.add('hidden');
    emojiTray.classList.add('hidden');
    layerMenu.classList.add('hidden');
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

  host.querySelector('#mobBtnMoreEmoji')?.addEventListener('click', (e) => {
    e.stopPropagation();
    emojiTray.classList.add('hidden');
    callbacks.onOpenEmojiPicker();
  });

  layerMenu.querySelectorAll<HTMLButtonElement>('[data-mob-layer]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const dir = btn.dataset.mobLayer as LayerDir;
      callbacks.onLayerOrder(dir);
      if (dir === 'top' || dir === 'bottom') {
        layerMenu.classList.add('hidden');
      }
    });
  });

  document.addEventListener('click', () => closePopovers());

  // Left-edge LINE-style tactile width slider
  function syncWidthSliderVisual(state: MobileStripState): void {
    if (!state.widthTarget || state.isBgCropping) {
      widthSlider.classList.add('hidden');
      return;
    }
    widthSlider.classList.remove('hidden');
    const ratio =
      state.widthMax > state.widthMin
        ? Math.max(0, Math.min(1, (state.widthValue - state.widthMin) / (state.widthMax - state.widthMin)))
        : 0.5;
    // Top = max, Bottom = min
    const pct = (1 - ratio) * 100;
    widthThumb.style.top = `calc(${pct}% - 10px)`;
    widthThumb.style.background = state.color;
    widthThumb.style.borderColor = getContrastStroke(state.color);
  }

  function updateWidthPreview(val: number, state: MobileStripState): void {
    const renderedPx = Math.max(4, Math.min(140, val * Math.max(0.2, state.renderedScale)));
    widthPreviewDot.style.width = `${renderedPx}px`;
    widthPreviewDot.style.height = `${renderedPx}px`;
    widthPreviewDot.style.background = state.color;
    widthPreviewDot.style.opacity = state.widthTarget === 'pen' && state.penMode === 'highlighter' ? '0.45' : '1';
    widthPreviewDot.style.borderColor = getContrastStroke(state.color);
    widthPreviewVal.textContent = `${Math.round(val)}px`;
  }

  function applyWidthFromPointer(clientY: number, commit: boolean): void {
    if (!lastState || !lastState.widthTarget) return;
    const target = lastState.widthTarget;
    const track = widthSlider.querySelector('.mob-width-track') as HTMLElement;
    const rect = track.getBoundingClientRect();
    const norm = Math.max(0, Math.min(1, 1 - (clientY - rect.top) / Math.max(1, rect.height)));
    const nextVal = Math.round(lastState.widthMin + norm * (lastState.widthMax - lastState.widthMin));
    lastState = { ...lastState, widthValue: nextVal };
    syncWidthSliderVisual(lastState);
    updateWidthPreview(nextVal, lastState);
    callbacks.onWidthChange(target, nextVal, commit);
  }

  widthSlider.addEventListener('pointerdown', (e) => {
    if (!lastState?.widthTarget) return;
    e.stopPropagation();
    e.preventDefault();
    isDraggingWidth = true;
    closePopovers();
    callbacks.onCloseSubbar();
    widthSlider.classList.add('dragging');
    widthPreview.classList.remove('hidden');
    widthSlider.setPointerCapture(e.pointerId);
    applyWidthFromPointer(e.clientY, false);
  });

  widthSlider.addEventListener('pointermove', (e) => {
    if (!isDraggingWidth) return;
    e.stopPropagation();
    e.preventDefault();
    applyWidthFromPointer(e.clientY, false);
  });

  const endWidthDrag = (e: PointerEvent) => {
    if (!isDraggingWidth) return;
    isDraggingWidth = false;
    applyWidthFromPointer(e.clientY, true);
    widthSlider.classList.remove('dragging');
    widthPreview.classList.add('hidden');
    try {
      widthSlider.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore if already released
    }
  };
  widthSlider.addEventListener('pointerup', endWidthDrag);
  widthSlider.addEventListener('pointercancel', endWidthDrag);

  function updateFabAppearance(state: MobileStripState): void {
    if (state.tool === 'emoji') {
      const span = document.createElement('span');
      span.className = 'mob-fab-emoji';
      span.textContent = state.emoji || '✅';
      toolFabIcon.replaceChildren(span);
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
      if (state.penMode === 'highlighter') icon = 'border_color';
      else if (state.penMode === 'fountain') icon = 'fountain_pen';
      else if (state.penMode === 'pencil') icon = 'pencil';
      else icon = 'draw';
    } else if (state.tool === 'shape') {
      if (state.shapeKind === 'ellipse') icon = 'circle';
      else if (state.shapeKind === 'line') icon = 'horizontal_rule';
      else icon = 'rounded_corner';
    } else if (state.tool === 'mask') {
      icon = state.maskType === 'blur' ? 'blur_on' : 'grid_on';
    }
    toolFabIcon.innerHTML = renderIcon(icon, 24);
  }

  function updateCenterCapsule(state: MobileStripState): void {
    if (state.isBgCropping) {
      centerCapsule.classList.add('hidden');
      layerMenu.classList.add('hidden');
      return;
    }

    if (state.hasSelection) {
      centerCapsule.classList.remove('hidden');
      centerCapsule.innerHTML = `
        <button type="button" class="mob-cap-btn danger" data-cap-action="delete" title="${currentT('deleteShort')}">${renderIcon('delete', 18)}</button>
        <button type="button" class="mob-cap-btn" data-cap-action="duplicate" title="${currentT('duplicate')}">${renderIcon('content_copy', 16)}<span>${currentT('duplicate')}</span></button>
        <button type="button" class="mob-cap-btn" data-cap-action="layer" title="${currentT('layerOrderTitle')}">${renderIcon('layers', 16)}<span>${currentT('layerOrder')}</span></button>
        <button type="button" class="mob-cap-btn accent" data-cap-action="tune" title="${currentT('mobTune')}">${renderIcon('tune', 18)}</button>
      `;
      centerCapsule.querySelector('[data-cap-action="delete"]')?.addEventListener('click', (e) => {
        e.stopPropagation();
        layerMenu.classList.add('hidden');
        callbacks.onDeleteSelection();
      });
      centerCapsule.querySelector('[data-cap-action="duplicate"]')?.addEventListener('click', (e) => {
        e.stopPropagation();
        layerMenu.classList.add('hidden');
        callbacks.onDuplicateSelection();
      });
      centerCapsule.querySelector('[data-cap-action="layer"]')?.addEventListener('click', (e) => {
        e.stopPropagation();
        colorDrawer.classList.add('hidden');
        toolGrid.classList.add('hidden');
        callbacks.onCloseSubbar();
        layerMenu.classList.toggle('hidden');
      });
      centerCapsule.querySelector('[data-cap-action="tune"]')?.addEventListener('click', (e) => {
        e.stopPropagation();
        closePopovers();
        callbacks.onToggleTune();
      });
      return;
    }

    layerMenu.classList.add('hidden');

    if (state.tool === 'select' || state.tool === 'lasso') {
      centerCapsule.classList.add('hidden');
      centerCapsule.innerHTML = '';
      return;
    }

    centerCapsule.classList.remove('hidden');
    if (state.tool === 'emoji') {
      centerCapsule.innerHTML = `
        <button type="button" class="mob-cap-summary" data-cap-action="emoji">
          <span data-cap-emoji style="font-size:16px;"></span>
          <span data-cap-summary-text></span>
          ${renderIcon('tune', 15)}
        </button>
      `;
      const emSpan = centerCapsule.querySelector('[data-cap-emoji]');
      if (emSpan) emSpan.textContent = state.emoji || '✅';
      const txtSpan = centerCapsule.querySelector('[data-cap-summary-text]');
      if (txtSpan) txtSpan.textContent = state.summaryText;
      centerCapsule.querySelector('[data-cap-action="emoji"]')?.addEventListener('click', (e) => {
        e.stopPropagation();
        colorDrawer.classList.add('hidden');
        toolGrid.classList.add('hidden');
        callbacks.onCloseSubbar();
        emojiTray.classList.toggle('hidden');
      });
      return;
    }

    centerCapsule.innerHTML = `
      <button type="button" class="mob-cap-summary" data-cap-action="tune">
        ${renderIcon('tune', 16)}
        <span data-cap-summary-text></span>
      </button>
    `;
    const txtSpan = centerCapsule.querySelector('[data-cap-summary-text]');
    if (txtSpan) txtSpan.textContent = state.summaryText;
    centerCapsule.querySelector('[data-cap-action="tune"]')?.addEventListener('click', (e) => {
      e.stopPropagation();
      closePopovers();
      callbacks.onToggleTune();
    });
  }

  function updateStrip(state: MobileStripState): void {
    lastState = state;
    updateFabAppearance(state);
    updateCenterCapsule(state);
    if (!isDraggingWidth) {
      syncWidthSliderVisual(state);
    }
    emojiTray.querySelectorAll<HTMLButtonElement>('[data-mob-emoji]').forEach((b) => {
      b.classList.toggle('active', b.dataset.mobEmoji === state.emoji);
    });
  }

  return {
    setActiveTool: (tool: ToolType) => {
      host.querySelectorAll<HTMLButtonElement>('[data-mob-id]').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.mobId === tool);
      });
    },
    setColor: (color: string) => {
      currentColor = color;
      const cur = color.toLowerCase();
      colorBall.style.background = color;
      colorPicker.value = color;
      host.querySelectorAll<HTMLButtonElement>('[data-mob-color]').forEach((btn) => {
        btn.classList.toggle('active', (btn.dataset.mobColor || '').toLowerCase() === cur);
      });
      if (lastState) {
        lastState = { ...lastState, color };
        syncWidthSliderVisual(lastState);
      }
    },
    setHistoryState: (canUndo: boolean, canRedo: boolean) => {
      btnUndo.disabled = !canUndo;
      btnRedo.disabled = !canRedo;
    },
    setEmbedMode: (embed: boolean) => {
      isEmbed = embed;
      shareIcon.innerHTML = renderIcon(embed ? 'check' : 'download', embed ? 18 : 19);
      shareLabel.dataset.mobI18n = embed ? 'mobEmbedSave' : 'mobShare';
      shareLabel.classList.toggle('hidden', !embed);
      btnShare.classList.toggle('embed-mode', embed);
    },
    setDrawingActive: (drawing: boolean) => {
      host.classList.toggle('mob-drawing-active', drawing);
    },
    openEmojiTray: () => {
      closePopovers();
      emojiTray.classList.remove('hidden');
    },
    updateStrip,
    closePopovers,
    updateTranslations: (tr) => {
      currentT = tr;
      host.querySelectorAll<HTMLElement>('[data-mob-i18n]').forEach((el) => {
        const key = el.dataset.mobI18n as TranslationKey;
        if (key) el.textContent = tr(key);
      });
      mobBtnExpandPalette.title = tr('moreColors');
      mobBtnExpandPalette.setAttribute('aria-label', tr('moreColors'));
      if (mobCustomColorLabel) mobCustomColorLabel.title = tr('customColor');
      mobBtnResetPalette.title = tr('paletteReset');
      shareLabel.textContent = tr(isEmbed ? 'mobEmbedSave' : 'mobShare');
      if (lastState) updateCenterCapsule(lastState);
    }
  };
}
