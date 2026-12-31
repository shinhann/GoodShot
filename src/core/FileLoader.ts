import { deserializeProject, type GoodShotProjectFile } from './ProjectStorage';
import { downscaleImageIfNeeded } from './ViewportMath';
import type { TranslationKey } from '../i18n/locales';

export interface FileLoaderDeps {
  canvasWrap: HTMLElement;
  isPaperMode: () => boolean;
  hasActiveBackground?: () => boolean;
  isEditingText: () => boolean;
  applyLoadedBackground: (img: HTMLImageElement) => void;
  applyRestoredProject: (restored: Awaited<ReturnType<typeof deserializeProject>>) => void;
  insertImageObject: (img: HTMLImageElement) => void;
  onPasteAnnotation?: () => void;
  t: (key: TranslationKey) => string;
  showToast: (msg: string) => void;
}

/**
 * 初始化檔案載入與匯入控制器（上傳圖片/.goodshot、插入貼圖、拖放、Ctrl+V 貼上）。
 */
export function initFileLoader(deps: FileLoaderDeps): {
  loadProjectJson: (project: GoodShotProjectFile) => Promise<void>;
  loadBgOrProjectFile: (file: File | undefined) => void;
  insertStickerFile: (file: File | undefined) => void;
  openUpload: () => void;
  openInsertImage: () => void;
} {
  const btnUpload = document.getElementById('btnUpload') as HTMLButtonElement;
  const fileInput = document.getElementById('fileInput') as HTMLInputElement;
  const btnInsertImage = document.getElementById('btnInsertImage') as HTMLButtonElement;
  const insertImageInput = document.getElementById('insertImageInput') as HTMLInputElement;

  async function loadProjectJson(project: GoodShotProjectFile): Promise<void> {
    const restored = await deserializeProject(project);
    deps.applyRestoredProject(restored);
    deps.showToast(deps.t('toastProjectLoaded'));
  }

  function loadBgOrProjectFile(file: File | undefined): void {
    if (!file) return;
    if (file.name.endsWith('.goodshot') || file.type === 'application/json') {
      const reader = new FileReader();
      reader.onload = async (ev) => {
        try {
          const json = JSON.parse(ev.target?.result as string) as GoodShotProjectFile;
          await loadProjectJson(json);
        } catch {
          deps.showToast(deps.t('toastProjectReadFailed'));
        }
      };
      reader.readAsText(file);
      return;
    }
    if (!file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = async () => {
        const { img: finalImg } = await downscaleImageIfNeeded(img, 2400);
        deps.applyLoadedBackground(finalImg);
      };
      img.src = ev.target?.result as string;
    };
    reader.readAsDataURL(file);
  }

  function insertStickerFile(file: File | undefined): void {
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        deps.insertImageObject(img);
      };
      img.src = ev.target?.result as string;
    };
    reader.readAsDataURL(file);
  }

  btnUpload.addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', () => {
    loadBgOrProjectFile(fileInput.files?.[0]);
    fileInput.value = '';
  });
  btnInsertImage.addEventListener('click', () => insertImageInput.click());
  insertImageInput.addEventListener('change', () => {
    insertStickerFile(insertImageInput.files?.[0]);
    insertImageInput.value = '';
  });

  deps.canvasWrap.addEventListener('dragover', (e) => e.preventDefault());
  deps.canvasWrap.addEventListener('drop', (e) => {
    e.preventDefault();
    if (e.dataTransfer?.files.length) loadBgOrProjectFile(e.dataTransfer.files[0]);
  });

  window.addEventListener('paste', (e) => {
    if (deps.isEditingText()) return;
    const items = e.clipboardData?.items;
    if (items) {
      for (const item of items) {
        if (item.type.includes('image')) {
          const f = item.getAsFile();
          if (f) {
            // Smart paste: if canvas already has a background/paper, insert as movable sticker so nothing gets overwritten
            if (deps.isPaperMode() || deps.hasActiveBackground?.()) insertStickerFile(f);
            else loadBgOrProjectFile(f);
          }
          return;
        }
      }
    }
    deps.onPasteAnnotation?.();
  });

  return {
    loadProjectJson,
    loadBgOrProjectFile,
    insertStickerFile,
    openUpload: () => fileInput.click(),
    openInsertImage: () => insertImageInput.click()
  };
}
