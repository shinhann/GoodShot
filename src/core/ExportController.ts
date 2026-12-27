import { exportCanvasAsPdf, exportCanvasDataUrl } from './Exporter';
import { serializeProject } from './ProjectStorage';
import { canUseNativeFileShare, isChromebook, isMobileLayout } from './ViewportMath';
import type { AnnotationObject } from '../types/editor';

export interface ExportControllerDeps {
  getExportCanvas: () => HTMLCanvasElement;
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
      deps.showToast('產生圖片失敗');
      return;
    }
    try {
      const file = new File([blob], `goodshot_${Date.now()}.png`, { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: 'GoodShot' });
      } else {
        deps.showToast('目前裝置不支援系統檔案分享，請改用下載 PNG');
      }
    } catch {
      // User dismissed native share sheet
    }
  });

  btnDownloadPng.addEventListener('click', () => {
    const out = deps.getExportCanvas();
    triggerDownload(exportCanvasDataUrl(out, 'png'), `goodshot_${Date.now()}.png`);
    closeShareMenu();
    deps.showToast('已下載 PNG');
  });

  btnDownloadJpg.addEventListener('click', () => {
    const out = deps.getExportCanvas();
    triggerDownload(exportCanvasDataUrl(out, 'jpeg', 0.92), `goodshot_${Date.now()}.jpg`);
    closeShareMenu();
    deps.showToast('已下載 JPG');
  });

  btnDownloadWebp.addEventListener('click', () => {
    const out = deps.getExportCanvas();
    triggerDownload(exportCanvasDataUrl(out, 'webp', 0.92), `goodshot_${Date.now()}.webp`);
    closeShareMenu();
    deps.showToast('已下載 WebP');
  });

  btnDownloadPdf.addEventListener('click', async () => {
    closeShareMenu();
    deps.showToast('正在產生 PDF...');
    const out = deps.getExportCanvas();
    await exportCanvasAsPdf(out, `goodshot_${Date.now()}.pdf`);
    deps.showToast('已下載 PDF');
  });

  btnSaveProject.addEventListener('click', () => {
    closeShareMenu();
    const project = serializeProject(deps.getProjectSnapshot());
    const blob = new Blob([JSON.stringify(project)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    triggerDownload(url, `goodshot_${Date.now()}.goodshot`);
    URL.revokeObjectURL(url);
    deps.showToast('已儲存專案檔 (.goodshot)');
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
        deps.showToast('產生圖片失敗');
        return;
      }
      try {
        if (navigator.clipboard && window.ClipboardItem) {
          await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
          deps.showToast('已複製圖片到剪貼簿，可直接貼上！');
        } else {
          deps.showToast('目前瀏覽器不支援直接複製圖片，請改用下載 PNG');
        }
      } catch {
        deps.showToast('複製圖片失敗（請確認瀏覽器權限或使用 HTTPS 環境）');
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
      deps.showToast('已複製 Base64');
    } catch {
      deps.showToast('複製失敗');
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
