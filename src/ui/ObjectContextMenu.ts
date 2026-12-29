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
      <button type="button" class="obj-ctx-btn" data-ctx="duplicate">
        ${renderIcon('content_copy', 18)}
        <span data-ctx-i18n="duplicate">${t('duplicate')}</span>
      </button>
      <button type="button" class="obj-ctx-btn" data-ctx="copyPng" title="${t('copyObjPng')}">
        ${renderIcon('sticker', 18)}
        <span data-ctx-i18n="copyObjPng">${t('copyObjPng')}</span>
      </button>
      <button type="button" class="obj-ctx-btn" data-ctx="exportPng" title="${t('exportSelectionPng')}">
        ${renderIcon('download', 18)}
        <span data-ctx-i18n="exportObjPng">${t('exportObjPng')}</span>
      </button>
      <button type="button" class="obj-ctx-btn" data-ctx="up" title="${t('layerUp')}">
        ${renderIcon('arrow_upward', 18)}
        <span data-ctx-i18n="layerUpShort">${t('layerUpShort')}</span>
      </button>
      <button type="button" class="obj-ctx-btn" data-ctx="down" title="${t('layerDown')}">
        ${renderIcon('arrow_downward', 18)}
        <span data-ctx-i18n="layerDownShort">${t('layerDownShort')}</span>
      </button>
      <button type="button" class="obj-ctx-btn" data-ctx="top" title="${t('layerTop')}">
        ${renderIcon('vertical_align_top', 18)}
        <span data-ctx-i18n="layerTop">${t('layerTop')}</span>
      </button>
      <button type="button" class="obj-ctx-btn" data-ctx="settings">
        ${renderIcon('tune', 18)}
        <span data-ctx-i18n="mobTune">${t('mobTune')}</span>
      </button>
      <button type="button" class="obj-ctx-btn danger" data-ctx="delete">
        ${renderIcon('delete', 18)}
        <span data-ctx-i18n="deleteShort">${t('deleteShort')}</span>
      </button>
    </div>
  `;

  const menu = host.querySelector('#objContextMenu') as HTMLDivElement;

  const hide = () => {
    menu.classList.add('hidden');
  };

  const show = (clientX: number, clientY: number, isMulti = false) => {
    menu.querySelectorAll<HTMLButtonElement>('[data-ctx="up"], [data-ctx="down"], [data-ctx="top"], [data-ctx="settings"]').forEach((b) => {
      b.classList.toggle('hidden', isMulti);
    });
    menu.classList.remove('hidden');
    const rect = menu.getBoundingClientRect();
    const mw = rect.width || 280;
    const mh = rect.height || 52;
    const margin = 10;
    const left = Math.max(margin, Math.min(window.innerWidth - mw - margin, clientX - mw / 2));
    const top = Math.max(margin, Math.min(window.innerHeight - mh - margin, clientY - mh - 18));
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
