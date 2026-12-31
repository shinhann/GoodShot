import { renderIcon } from './icons';
import { isScreenCaptureSupported } from '../core/ScreenCapture';
import { isWebcamSupported } from '../core/WebcamCapture';
import type { PaperPattern } from '../types/editor';
import type { TranslationKey } from '../i18n/locales';

export interface StartScreenCallbacks {
  onUpload: () => void;
  onPasteClipboard: () => void;
  onWebcam: () => void;
  onScreenCapture: () => void;
  onQuickPaper: (pattern: PaperPattern) => void;
  onOpenPaperModal: () => void;
  onDemo: () => void;
  onRestoreDraft: () => void;
  onDismissDraft?: () => void;
  onInstallClick?: () => void;
}

export interface StartScreenController {
  show: () => void;
  hide: () => void;
  setDraftVisible: (visible: boolean) => void;
  setInstallHintVisible: (visible: boolean) => void;
  updateTranslations: (t: (key: TranslationKey) => string) => void;
}

export function createStartScreen(
  host: HTMLElement,
  callbacks: StartScreenCallbacks,
  t: (key: TranslationKey) => string
): StartScreenController {
  const canCapture = isScreenCaptureSupported();
  const isMobile =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(pointer: coarse)').matches &&
    window.innerWidth < 768;
  const showDesktopWebcam = !isMobile && isWebcamSupported();

  host.innerHTML = `
    <div id="startScreenOverlay" class="start-screen-overlay hidden" role="dialog" aria-modal="true">
      <div class="start-screen-card">
        <div class="start-screen-header">
          <div>
            <h1 class="start-screen-title">GoodShot</h1>
            <p class="start-screen-subtitle" data-ss-i18n="startSubtitle">${t('startSubtitle')}</p>
          </div>
          <div class="start-header-actions">
            <button type="button" id="ssBtnInstall" class="start-install-btn hidden" title="${t('pwaHintAction')}">
              ${renderIcon('download', 14)}
              <span data-ss-i18n="pwaHintAction">${t('pwaHintAction')}</span>
            </button>
            <button type="button" id="ssBtnClose" class="icon-btn" title="${t('close')}">${renderIcon('close')}</button>
          </div>
        </div>

        <div class="start-screen-body">
          <div class="start-privacy-badge" data-ss-i18n="startPrivacyBadge">${t('startPrivacyBadge')}</div>
          <div id="ssDraftBanner" class="start-draft-banner hidden">
            <span data-ss-i18n="draftFound">${t('draftFound')}</span>
            <div style="display:flex;align-items:center;gap:6px;flex-shrink:0;">
              <button type="button" id="ssBtnDismissDraft" class="style-preview-btn" data-ss-i18n="draftDismiss">${t('draftDismiss')}</button>
              <button type="button" id="ssBtnRestoreDraft" class="primary" data-ss-i18n="draftRestore">${t('draftRestore')}</button>
            </div>
          </div>

          <div class="start-primary-grid">
            <button type="button" id="ssBtnUpload" class="start-action-card primary-card">
              ${renderIcon(isMobile ? 'photo_camera' : 'folder_open', 32)}
              <span class="start-card-title" data-ss-i18n="${isMobile ? 'startUpload' : 'startUploadDesktop'}">${t(isMobile ? 'startUpload' : 'startUploadDesktop')}</span>
              <span class="start-card-desc" data-ss-i18n="${isMobile ? 'startUploadDesc' : 'startUploadDesktopDesc'}">${t(isMobile ? 'startUploadDesc' : 'startUploadDesktopDesc')}</span>
            </button>

            ${
              isMobile
                ? `<button type="button" id="ssBtnPaste" class="start-action-card">
                    ${renderIcon('content_paste', 32)}
                    <span class="start-card-title" data-ss-i18n="startPasteTitle">${t('startPasteTitle')}</span>
                    <span class="start-card-desc" data-ss-i18n="startPasteDesc">${t('startPasteDesc')}</span>
                  </button>`
                : ''
            }

            ${
              showDesktopWebcam
                ? `<button type="button" id="ssBtnWebcam" class="start-action-card">
                    ${renderIcon('photo_camera', 32)}
                    <span class="start-card-title" data-ss-i18n="webcamTitle">${t('webcamTitle')}</span>
                    <span class="start-card-desc" data-ss-i18n="webcamDesc">${t('webcamDesc')}</span>
                  </button>`
                : ''
            }

            ${
              canCapture && !isMobile
                ? `<button type="button" id="ssBtnCapture" class="start-action-card">
                    ${renderIcon('monitor_screenshot', 32)}
                    <span class="start-card-title" data-ss-i18n="startCapture">${t('startCapture')}</span>
                    <span class="start-card-desc" data-ss-i18n="startCaptureDesc">${t('startCaptureDesc')}</span>
                  </button>`
                : ''
            }
          </div>

          <div class="start-section-label" data-ss-i18n="startPaperSectionShort">${t('startPaperSectionShort')}</div>
          <div class="start-paper-grid start-paper-grid-3">
            <button type="button" class="start-paper-btn" data-ss-paper="grid">
              <span class="paper-thumb paper-thumb-grid"></span>
              <span data-ss-i18n="paperGrid">${t('paperGrid')}</span>
            </button>
            <button type="button" class="start-paper-btn" data-ss-paper="dot">
              <span class="paper-thumb paper-thumb-dot"></span>
              <span data-ss-i18n="paperDot">${t('paperDot')}</span>
            </button>
            <button type="button" class="start-paper-btn" data-ss-paper="blank">
              <span class="paper-thumb paper-thumb-blank"></span>
              <span data-ss-i18n="paperBlank">${t('paperBlank')}</span>
            </button>
          </div>

          <div class="start-screen-footer">
            <button type="button" id="ssBtnPaperMore" class="style-preview-btn">
              ${renderIcon('tune', 16)}
              <span data-ss-i18n="startMorePaper">${t('startMorePaper')}</span>
            </button>
            <a href="./intro.html" target="_blank" rel="noopener noreferrer" class="style-preview-btn intro-tour-link">
              ${renderIcon('highlight', 16)}
              <span data-ss-i18n="featureTour">${t('featureTour')}</span>
            </a>
            <button type="button" id="ssBtnDemo" class="style-preview-btn">
              <span data-ss-i18n="startDemo">${t('startDemo')}</span>
            </button>
          </div>
          <div class="start-tip" data-ss-i18n="startPasteTip">${t('startPasteTip')}</div>
        </div>
      </div>
    </div>
  `;

  const overlay = host.querySelector('#startScreenOverlay') as HTMLDivElement;
  const draftBanner = host.querySelector('#ssDraftBanner') as HTMLDivElement;
  const installBtn = host.querySelector('#ssBtnInstall') as HTMLButtonElement;

  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) {
      overlay.classList.add('hidden');
    }
  });
  host.querySelector('#ssBtnClose')?.addEventListener('click', () => {
    overlay.classList.add('hidden');
  });
  host.querySelector('#ssBtnUpload')?.addEventListener('click', () => {
    callbacks.onUpload();
  });
  host.querySelector('#ssBtnPaste')?.addEventListener('click', () => {
    callbacks.onPasteClipboard();
  });
  host.querySelector('#ssBtnWebcam')?.addEventListener('click', () => {
    callbacks.onWebcam();
  });
  host.querySelector('#ssBtnCapture')?.addEventListener('click', () => {
    callbacks.onScreenCapture();
  });
  host.querySelector('#ssBtnRestoreDraft')?.addEventListener('click', () => {
    callbacks.onRestoreDraft();
  });
  host.querySelector('#ssBtnDismissDraft')?.addEventListener('click', () => {
    draftBanner.classList.add('hidden');
    callbacks.onDismissDraft?.();
  });
  host.querySelector('#ssBtnPaperMore')?.addEventListener('click', () => {
    overlay.classList.add('hidden');
    callbacks.onOpenPaperModal();
  });
  host.querySelector('#ssBtnDemo')?.addEventListener('click', () => {
    overlay.classList.add('hidden');
    callbacks.onDemo();
  });
  installBtn?.addEventListener('click', () => {
    callbacks.onInstallClick?.();
  });
  host.querySelectorAll<HTMLButtonElement>('[data-ss-paper]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const pattern = btn.dataset.ssPaper as PaperPattern;
      overlay.classList.add('hidden');
      callbacks.onQuickPaper(pattern);
    });
  });

  return {
    show: () => overlay.classList.remove('hidden'),
    hide: () => overlay.classList.add('hidden'),
    setDraftVisible: (visible: boolean) => draftBanner.classList.toggle('hidden', !visible),
    setInstallHintVisible: (visible: boolean) => installBtn.classList.toggle('hidden', !visible),
    updateTranslations: (tr) => {
      host.querySelectorAll<HTMLElement>('[data-ss-i18n]').forEach((el) => {
        const key = el.dataset.ssI18n as TranslationKey;
        if (key) el.textContent = tr(key);
      });
      host.querySelectorAll<HTMLElement>('[data-ss-i18n-title]').forEach((el) => {
        const key = el.dataset.ssI18nTitle as TranslationKey;
        if (key) {
          const label = tr(key);
          el.title = label;
          el.setAttribute('aria-label', label);
        }
      });
    }
  };
}
