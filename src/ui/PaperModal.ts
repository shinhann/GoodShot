import { createPaperImage, renderPaperToCanvas } from '../core/PaperGenerator';
import type { PaperPattern } from '../types/editor';

export interface PaperModalDeps {
  onCreatePaper: (result: {
    img: HTMLImageElement | null;
    width: number;
    height: number;
    pattern: PaperPattern;
  }) => void;
}

/**
 * 初始化「新增空白畫紙 / 計算紙」Modal 與即時預覽。
 */
export function initPaperModal(deps: PaperModalDeps): {
  open: () => void;
  close: () => void;
  getPattern: () => PaperPattern;
} {
  const paperModal = document.getElementById('paperModal') as HTMLDivElement;
  const paperPreviewCanvas = document.getElementById('paperPreviewCanvas') as HTMLCanvasElement;
  const paperPreviewDims = document.getElementById('paperPreviewDims') as HTMLSpanElement;
  const paperSizeSelect = document.getElementById('paperSizeSelect') as HTMLSelectElement;
  const paperBgSelect = document.getElementById('paperBgSelect') as HTMLSelectElement;
  const paperSpacingSelect = document.getElementById('paperSpacingSelect') as HTMLSelectElement;
  const btnPaperCancel = document.getElementById('btnPaperCancel') as HTMLButtonElement;
  const btnPaperConfirm = document.getElementById('btnPaperConfirm') as HTMLButtonElement;
  const paperPatternButtons = document.querySelectorAll<HTMLButtonElement>('.paper-pattern-card');

  let selectedPaperPattern: PaperPattern = 'grid';

  function updatePaperPreview(): void {
    const [wStr, hStr] = paperSizeSelect.value.split('x');
    const width = Number(wStr) || 920;
    const height = Number(hStr) || 520;
    const bgColor = paperBgSelect.value;
    const spacing = Number(paperSpacingSelect.value) || 28;

    document.querySelectorAll<SVGRectElement>('.paper-thumb-bg').forEach((r) => {
      r.setAttribute('fill', bgColor);
    });

    const fullOff = renderPaperToCanvas({
      pattern: selectedPaperPattern,
      bgColor,
      spacing,
      width,
      height
    });

    paperBgSelect.disabled = selectedPaperPattern === 'transparent';
    paperSpacingSelect.disabled = selectedPaperPattern === 'transparent' || selectedPaperPattern === 'blank';
    paperPreviewCanvas.classList.toggle('transparent-preview', selectedPaperPattern === 'transparent');

    const maxW = 300;
    const maxH = 155;
    const scale = Math.min(maxW / width, maxH / height);
    paperPreviewCanvas.width = Math.round(width * scale);
    paperPreviewCanvas.height = Math.round(height * scale);
    const pctx = paperPreviewCanvas.getContext('2d');
    if (pctx) {
      pctx.clearRect(0, 0, paperPreviewCanvas.width, paperPreviewCanvas.height);
      if (selectedPaperPattern !== 'transparent') {
        pctx.drawImage(fullOff, 0, 0, paperPreviewCanvas.width, paperPreviewCanvas.height);
      }
    }
    paperPreviewDims.textContent = `${width} × ${height} px`;
  }

  function open(): void {
    if (window.innerWidth < 768 && window.innerHeight > window.innerWidth) {
      paperSizeSelect.value = '750x1200';
    }
    paperModal.classList.remove('hidden');
    updatePaperPreview();
  }

  function close(): void {
    paperModal.classList.add('hidden');
  }

  btnPaperCancel.addEventListener('click', close);
  paperPatternButtons.forEach((b) =>
    b.addEventListener('click', () => {
      selectedPaperPattern = b.dataset.pattern as PaperPattern;
      paperPatternButtons.forEach((x) => x.classList.toggle('active', x === b));
      updatePaperPreview();
    })
  );
  paperSizeSelect.addEventListener('change', updatePaperPreview);
  paperBgSelect.addEventListener('change', updatePaperPreview);
  paperSpacingSelect.addEventListener('change', updatePaperPreview);

  btnPaperConfirm.addEventListener('click', async () => {
    const [wStr, hStr] = paperSizeSelect.value.split('x');
    const width = Number(wStr) || 920;
    const height = Number(hStr) || 520;
    const bgColor = paperBgSelect.value;
    const spacing = Number(paperSpacingSelect.value) || 28;
    const img = await createPaperImage({
      pattern: selectedPaperPattern,
      bgColor,
      spacing,
      width,
      height
    });
    close();
    deps.onCreatePaper({
      img,
      width,
      height,
      pattern: selectedPaperPattern
    });
  });

  return {
    open,
    close,
    getPattern: () => selectedPaperPattern
  };
}
