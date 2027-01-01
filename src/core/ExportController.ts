import { exportCanvasAsPdf, exportCanvasBlob, type ExportImageFormat } from './Exporter';
import { compressProjectToBlob, serializeProject } from './ProjectStorage';
import { canUseNativeFileShare, isChromebook, isMobileLayout } from './ViewportMath';
import type { AnnotationObject } from '../types/editor';
import type { TranslationKey } from '../i18n/locales';

export interface ExportControllerDeps {
  getExportCanvas: () => HTMLCanvasElement;
  getSelectedExportCanvas?: () => HTMLCanvasElement | null;
  getProjectSnapshot: () => {
    canvasWidth: number;
    canvasHeight: number;
    paperMode: boolean;
    bgImage: HTMLImageElement | null;
    origBgImage: HTMLImageElement | null;
    objects: AnnotationObject[];
  };
  isEmbedMode: () => boolean;
  onEmbedSave: () => void;
  t: (key: TranslationKey) => string;
  showToast: (msg: string) => void;
}

function isIosDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  if (/iPhone|iPad|iPod/i.test(ua)) return true;
  // iPadOS 13+ may report Macintosh with multi-touch points
  return /Macintosh/i.test(ua) && (navigator.maxTouchPoints || 0) > 1;
}

export function triggerDownload(href: string, filename: string): void {
  const a = document.createElement('a');
  a.download = filename;
  a.href = href;
  a.rel = 'noopener';
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  triggerDownload(url, filename);
  // 延遲釋放 Blob URL，避免手機瀏覽器（iOS Safari / Android Chrome）尚未開始讀取就被撤銷
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

/**
 * 初始化匯出與分享控制器（PNG / JPG / WebP / PDF / 專案檔 / 剪貼簿 / Base64 / 原生分享）。
 */
export function initExportController(deps: ExportControllerDeps): {
  handleMobileShare: () => Promise<void>;
  closeShareMenu: () => void;
  copyImage: () => void;
} {
  const btnShare = document.getElementById('btnShare') as HTMLButtonElement;
  const shareMenu = document.getElementById('shareMenu') as HTMLDivElement;
  const shareSheetBackdrop = document.getElementById('shareSheetBackdrop') as HTMLDivElement | null;
  const btnShareClose = document.getElementById('btnShareClose') as HTMLButtonElement | null;
  const btnNativeShare = document.getElementById('btnNativeShare') as HTMLButtonElement | null;
  const btnCopyImage = document.getElementById('btnCopyImage') as HTMLButtonElement;
  const btnDownloadPng = document.getElementById('btnDownloadPng') as HTMLButtonElement;
  const btnExportSelectionPng = document.getElementById('btnExportSelectionPng') as HTMLButtonElement | null;
  const btnDownloadJpg = document.getElementById('btnDownloadJpg') as HTMLButtonElement;
  const btnDownloadWebp = document.getElementById('btnDownloadWebp') as HTMLButtonElement;
  const btnDownloadPdf = document.getElementById('btnDownloadPdf') as HTMLButtonElement;
  const btnSaveProject = document.getElementById('btnSaveProject') as HTMLButtonElement;
  const btnToggleOtherFormats = document.getElementById('btnToggleOtherFormats') as HTMLButtonElement | null;
  const shareOtherFormats = document.getElementById('shareOtherFormats') as HTMLDivElement | null;

  const setOtherFormatsOpen = (open: boolean) => {
    shareOtherFormats?.classList.toggle('hidden', !open);
    btnToggleOtherFormats?.setAttribute('aria-expanded', String(open));
    btnToggleOtherFormats?.classList.toggle('is-open', open);
  };

  btnToggleOtherFormats?.addEventListener('click', () => {
    const isHidden = shareOtherFormats?.classList.contains('hidden') ?? true;
    setOtherFormatsOpen(isHidden);
  });

  const updateNativeShareVisibility = () => {
    const show = (isMobileLayout() || isChromebook()) && canUseNativeFileShare();
    btnNativeShare?.classList.toggle('hidden', !show);
  };
  updateNativeShareVisibility();

  const openShareMenu = () => {
    updateNativeShareVisibility();
    const hasSelExport = Boolean(deps.getSelectedExportCanvas?.());
    btnExportSelectionPng?.classList.toggle('hidden', !hasSelExport);
    shareMenu.classList.remove('hidden');
    if (isMobileLayout()) {
      shareSheetBackdrop?.classList.remove('hidden');
    }
  };

  const closeShareMenu = () => {
    shareMenu.classList.add('hidden');
    shareSheetBackdrop?.classList.add('hidden');
    setOtherFormatsOpen(false);
  };

  const toggleShareMenu = () => {
    if (shareMenu.classList.contains('hidden')) openShareMenu();
    else closeShareMenu();
  };

  shareSheetBackdrop?.addEventListener('click', closeShareMenu);
  btnShareClose?.addEventListener('click', closeShareMenu);
  shareMenu.addEventListener('click', (e) => e.stopPropagation());

  btnNativeShare?.addEventListener('click', async () => {
    closeShareMenu();
    const out = deps.getExportCanvas();
    const blob = await new Promise<Blob | null>((resolve) => out.toBlob(resolve, 'image/png'));
    if (!blob) {
      deps.showToast(deps.t('toastGenFailed'));
      return;
    }
    try {
      const file = new File([blob], `goodshot_${Date.now()}.png`, { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: 'GoodShot' });
      } else {
        deps.showToast(deps.t('toastNativeShareUnsupported'));
      }
    } catch {
      // User dismissed native share sheet
    }
  });

  const downloadCanvasImage = async (
    out: HTMLCanvasElement,
    format: ExportImageFormat,
    baseName: string,
    toastKey: TranslationKey,
    quality = 0.92
  ): Promise<void> => {
    closeShareMenu();
    const result = await exportCanvasBlob(out, format, quality);
    if (!result) {
      deps.showToast(deps.t('toastGenFailed'));
      return;
    }
    const filename = `${baseName}.${result.ext}`;

    // 方案 A：iOS / iPadOS 直接跳出該格式的系統分享選單（可一鍵「儲存影像」進相簿或「儲存到檔案」）
    if (isIosDevice() && canUseNativeFileShare()) {
      try {
        const file = new File([result.blob], filename, { type: result.mime });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({ files: [file], title: 'GoodShot' });
          return;
        }
      } catch (err) {
        // 使用者主動取消分享視窗時，不另外跳出下載或錯誤提示
        if (err instanceof DOMException && err.name === 'AbortError') return;
      }
    }

    // 桌機與 Android Chrome（以及 iOS 備援）：使用 Blob URL ＋ 掛載 DOM ＋ 延遲釋放網址
    triggerBlobDownload(result.blob, filename);
    deps.showToast(deps.t(toastKey));
  };

  btnDownloadPng.addEventListener('click', () => {
    void downloadCanvasImage(deps.getExportCanvas(), 'png', `goodshot_${Date.now()}`, 'toastDlPng');
  });

  btnExportSelectionPng?.addEventListener('click', () => {
    const out = deps.getSelectedExportCanvas?.();
    if (!out) return;
    void downloadCanvasImage(out, 'png', `goodshot_sticker_${Date.now()}`, 'toastDlPng');
  });

  btnDownloadJpg.addEventListener('click', () => {
    void downloadCanvasImage(deps.getExportCanvas(), 'jpeg', `goodshot_${Date.now()}`, 'toastDlJpg', 0.92);
  });

  btnDownloadWebp.addEventListener('click', () => {
    void downloadCanvasImage(deps.getExportCanvas(), 'webp', `goodshot_${Date.now()}`, 'toastDlWebp', 0.92);
  });

  btnDownloadPdf.addEventListener('click', async () => {
    closeShareMenu();
    deps.showToast(deps.t('toastPdfGenerating'));
    const out = deps.getExportCanvas();
    await exportCanvasAsPdf(out, `goodshot_${Date.now()}.pdf`);
    deps.showToast(deps.t('toastDlPdf'));
  });

  btnSaveProject.addEventListener('click', async () => {
    closeShareMenu();
    const project = serializeProject(deps.getProjectSnapshot());
    const blob = await compressProjectToBlob(project);
    triggerBlobDownload(blob, `goodshot_${Date.now()}.goodshot`);
    deps.showToast(deps.t('toastProjectSaved'));
  });

  btnShare.addEventListener('click', (e) => {
    e.stopPropagation();
    toggleShareMenu();
  });

  const copyImage = () => {
    closeShareMenu();
    const out = deps.getExportCanvas();
    out.toBlob(async (blob) => {
      if (!blob) {
        deps.showToast(deps.t('toastGenFailed'));
        return;
      }
      try {
        if (navigator.clipboard && window.ClipboardItem) {
          await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
          deps.showToast(deps.t('toastCopiedImg'));
        } else {
          deps.showToast(deps.t('toastCopyImgUnsupported'));
        }
      } catch {
        deps.showToast(deps.t('toastCopyImgFailed'));
      }
    }, 'image/png');
  };

  btnCopyImage.addEventListener('click', copyImage);

  async function handleMobileShare(): Promise<void> {
    if (deps.isEmbedMode()) {
      deps.onEmbedSave();
      return;
    }
    toggleShareMenu();
  }

  return { handleMobileShare, closeShareMenu, copyImage };
}
