import { renderIcon } from './icons';
import type { TranslationKey } from '../i18n/locales';

export interface ObjectContextMenuCallbacks {
  onDuplicate: () => void;
  onCopyPng?: () => void;
  onExportPng?: () => void;
  onLayer: (dir: 'up' | 'down' | 'top') => void;
  onOpenSettings: () => void;
  onDelete: () => void;
}

export interface ObjectContextMenuController {
  show: (clientX: number, clientY: number, isMulti?: boolean) => void;
  hide: () => void;
  isOpen: () => boolean;
  updateTranslations: (t: (key: TranslationKey) => string) => void;
}

export function createObjectContextMenu(
  host: HTMLElement,
  callbacks: ObjectContextMenuCallbacks,
  t: (key: TranslationKey) => string
): ObjectContextMenuController {
  host.innerHTML = `
    <div id="objContextMenu" class="obj-context-menu hidden" role="menu">
      <button type="button" class="obj-ctx-btn" data-ctx="duplicate" role="menuitem">
        ${renderIcon('content_copy', 17)}
        <span data-ctx-i18n="duplicate">${t('duplicate')}</span>
      </button>
      <button type="button" class="obj-ctx-btn" data-ctx="copyPng" role="menuitem" title="${t('copyObjPng')}">
        ${renderIcon('sticker', 17)}
        <span data-ctx-i18n="copyObjPng">${t('copyObjPng')}</span>
      </button>
      <button type="button" class="obj-ctx-btn" data-ctx="exportPng" role="menuitem" title="${t('exportSelectionPng')}">
        ${renderIcon('download', 17)}
        <span data-ctx-i18n="exportObjPng">${t('exportObjPng')}</span>
      </button>
      <div class="obj-ctx-sep" data-ctx-group="single"></div>
      <div class="obj-ctx-layer-row" data-ctx-group="single">
        <span class="obj-ctx-row-label" data-ctx-i18n="layerOrder">${t('layerOrder')}</span>
        <div class="obj-ctx-icon-group">
          <button type="button" class="obj-ctx-icon-btn" data-ctx="up" role="menuitem" title="${t('layerUp')}" aria-label="${t('layerUp')}">
            ${renderIcon('arrow_upward', 16)}
          </button>
          <button type="button" class="obj-ctx-icon-btn" data-ctx="down" role="menuitem" title="${t('layerDown')}" aria-label="${t('layerDown')}">
            ${renderIcon('arrow_downward', 16)}
          </button>
          <button type="button" class="obj-ctx-icon-btn" data-ctx="top" role="menuitem" title="${t('layerTop')}" aria-label="${t('layerTop')}">
            ${renderIcon('vertical_align_top', 16)}
          </button>
        </div>
      </div>
      <button type="button" class="obj-ctx-btn" data-ctx="settings" role="menuitem">
        ${renderIcon('tune', 17)}
        <span data-ctx-i18n="mobTune">${t('mobTune')}</span>
      </button>
      <div class="obj-ctx-sep"></div>
      <button type="button" class="obj-ctx-btn danger" data-ctx="delete" role="menuitem">
        ${renderIcon('delete', 17)}
        <span data-ctx-i18n="deleteShort">${t('deleteShort')}</span>
      </button>
    </div>
  `;

  const menu = host.querySelector('#objContextMenu') as HTMLDivElement;

  const hide = () => {
    menu.classList.add('hidden');
  };

  const show = (clientX: number, clientY: number, isMulti = false) => {
    menu.querySelectorAll<HTMLElement>('[data-ctx-group="single"], [data-ctx="settings"]').forEach((el) => {
      el.classList.toggle('hidden', isMulti);
    });
    menu.classList.remove('hidden');
    const rect = menu.getBoundingClientRect();
    const mw = rect.width || 192;
    const mh = rect.height || 210;
    const margin = 10;
    const left = Math.max(margin, Math.min(window.innerWidth - mw - margin, clientX - mw / 2));
    const top = Math.max(margin, Math.min(window.innerHeight - mh - margin, clientY - mh - 14));
    menu.style.left = `${Math.round(left)}px`;
    menu.style.top = `${Math.round(top)}px`;
  };

  menu.addEventListener('pointerdown', (e) => e.stopPropagation());
  menu.addEventListener('click', (e) => e.stopPropagation());

  menu.querySelectorAll<HTMLButtonElement>('[data-ctx]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const action = btn.dataset.ctx;
      if (action === 'duplicate') {
        hide();
        callbacks.onDuplicate();
      } else if (action === 'copyPng') {
        hide();
        callbacks.onCopyPng?.();
      } else if (action === 'exportPng') {
        hide();
        callbacks.onExportPng?.();
      } else if (action === 'up' || action === 'down' || action === 'top') {
        callbacks.onLayer(action);
        if (action === 'top') hide();
      } else if (action === 'settings') {
        hide();
        callbacks.onOpenSettings();
      } else if (action === 'delete') {
        hide();
        callbacks.onDelete();
      }
    });
  });

  return {
    show,
    hide,
    isOpen: () => !menu.classList.contains('hidden'),
    updateTranslations: (tr) => {
      menu.querySelectorAll<HTMLElement>('[data-ctx-i18n]').forEach((el) => {
        const key = el.dataset.ctxI18n as TranslationKey;
        if (key) el.textContent = tr(key);
      });
    }
  };
}
