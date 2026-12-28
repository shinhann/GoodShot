import { exportCanvasAsPdf, exportCanvasDataUrl } from './Exporter';
import { serializeProject } from './ProjectStorage';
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

export function triggerDownload(dataUrl: string, filename: string): void {
  const a = document.createElement('a');
  a.download = filename;
  a.href = dataUrl;
  a.click();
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
  const btnCopyBase64 = document.getElementById('btnCopyBase64') as HTMLButtonElement;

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

  btnDownloadPng.addEventListener('click', () => {
    const out = deps.getExportCanvas();
    triggerDownload(exportCanvasDataUrl(out, 'png'), `goodshot_${Date.now()}.png`);
    closeShareMenu();
    deps.showToast(deps.t('toastDlPng'));
  });

  btnExportSelectionPng?.addEventListener('click', () => {
    const out = deps.getSelectedExportCanvas?.();
    if (!out) return;
    triggerDownload(exportCanvasDataUrl(out, 'png'), `goodshot_sticker_${Date.now()}.png`);
    closeShareMenu();
    deps.showToast(deps.t('toastDlPng'));
  });

  btnDownloadJpg.addEventListener('click', () => {
    const out = deps.getExportCanvas();
    triggerDownload(exportCanvasDataUrl(out, 'jpeg', 0.92), `goodshot_${Date.now()}.jpg`);
    closeShareMenu();
    deps.showToast(deps.t('toastDlJpg'));
  });

  btnDownloadWebp.addEventListener('click', () => {
    const out = deps.getExportCanvas();
    triggerDownload(exportCanvasDataUrl(out, 'webp', 0.92), `goodshot_${Date.now()}.webp`);
    closeShareMenu();
    deps.showToast(deps.t('toastDlWebp'));
  });

  btnDownloadPdf.addEventListener('click', async () => {
    closeShareMenu();
    deps.showToast(deps.t('toastPdfGenerating'));
    const out = deps.getExportCanvas();
    await exportCanvasAsPdf(out, `goodshot_${Date.now()}.pdf`);
    deps.showToast(deps.t('toastDlPdf'));
  });

  btnSaveProject.addEventListener('click', () => {
    closeShareMenu();
    const project = serializeProject(deps.getProjectSnapshot());
    const blob = new Blob([JSON.stringify(project)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    triggerDownload(url, `goodshot_${Date.now()}.goodshot`);
    URL.revokeObjectURL(url);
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

  btnCopyBase64.addEventListener('click', () => {
    const out = deps.getExportCanvas();
    const ta = document.createElement('textarea');
    ta.value = out.toDataURL('image/png');
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      deps.showToast(deps.t('toastCopyBase64'));
    } catch {
      deps.showToast(deps.t('toastCopyFailed'));
    }
    document.body.removeChild(ta);
    closeShareMenu();
  });

  async function handleMobileShare(): Promise<void> {
    if (deps.isEmbedMode()) {
      deps.onEmbedSave();
      return;
    }
    toggleShareMenu();
  }

  return { handleMobileShare, closeShareMenu, copyImage };
}
