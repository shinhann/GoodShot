(() => {
  const OVERLAY_ID = '__goodshot_region_selector_overlay__';
  const existing = document.getElementById(OVERLAY_ID);
  if (existing) {
    existing.remove();
  }

  const lang = (navigator.language || 'zh-TW').toLowerCase();
  const hintText = lang.startsWith('zh')
    ? '拖拉框選要編輯的區域，按 Esc 取消'
    : lang.startsWith('ja')
      ? 'ドラッグして範囲を選択（Esc でキャンセル）'
      : lang.startsWith('ko')
        ? '드래그하여 영역을 선택하세요 (Esc 취소)'
        : 'Drag to select an area to edit (Esc to cancel)';

  const overlay = document.createElement('div');
  overlay.id = OVERLAY_ID;
  overlay.style.cssText = [
    'position: fixed',
    'inset: 0',
    'z-index: 2147483647',
    'cursor: crosshair',
    'user-select: none',
    '-webkit-user-select: none',
    'touch-action: none',
    'background: rgba(15, 23, 42, 0.38)'
  ].join(';');

  const hint = document.createElement('div');
  hint.textContent = hintText;
  hint.style.cssText = [
    'position: fixed',
    'top: 18px',
    'left: 50%',
    'transform: translateX(-50%)',
    'padding: 8px 16px',
    'border-radius: 999px',
    'background: rgba(15, 23, 42, 0.88)',
    'color: #f8fafc',
    'font: 600 13px/1.2 system-ui, -apple-system, "Segoe UI", "Noto Sans TC", sans-serif',
    'box-shadow: 0 8px 24px rgba(0,0,0,0.28)',
    'pointer-events: none',
    'white-space: nowrap'
  ].join(';');

  const box = document.createElement('div');
  box.style.cssText = [
    'position: fixed',
    'display: none',
    'border: 2px solid #facc15',
    'border-radius: 4px',
    'box-shadow: 0 0 0 99999px rgba(15, 23, 42, 0.45)',
    'pointer-events: none',
    'box-sizing: border-box'
  ].join(';');

  const dimLabel = document.createElement('div');
  dimLabel.style.cssText = [
    'position: fixed',
    'display: none',
    'padding: 3px 8px',
    'border-radius: 6px',
    'background: #0f172a',
    'color: #facc15',
    'font: 600 11px/1.2 ui-monospace, SFMono-Regular, Menlo, monospace',
    'pointer-events: none',
    'white-space: nowrap'
  ].join(';');

  overlay.append(hint, box, dimLabel);
  document.documentElement.appendChild(overlay);

  let dragging = false;
  let startX = 0;
  let startY = 0;
  let currentRect = null;

  function cleanup() {
    window.removeEventListener('keydown', onKeyDown, true);
    overlay.remove();
  }

  function onKeyDown(e) {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      cleanup();
    }
  }

  function updateBox(clientX, clientY) {
    const x = Math.max(0, Math.min(startX, clientX));
    const y = Math.max(0, Math.min(startY, clientY));
    const right = Math.min(window.innerWidth, Math.max(startX, clientX));
    const bottom = Math.min(window.innerHeight, Math.max(startY, clientY));
    const width = Math.max(0, right - x);
    const height = Math.max(0, bottom - y);

    currentRect = { x, y, width, height };
    overlay.style.background = 'transparent';
    box.style.display = 'block';
    box.style.left = `${x}px`;
    box.style.top = `${y}px`;
    box.style.width = `${width}px`;
    box.style.height = `${height}px`;

    const dpr = window.devicePixelRatio || 1;
    dimLabel.style.display = 'block';
    dimLabel.textContent = `${Math.round(width * dpr)} × ${Math.round(height * dpr)}`;
    const labelTop = y > 28 ? y - 26 : Math.min(window.innerHeight - 24, bottom + 6);
    const labelLeft = Math.min(window.innerWidth - 96, x);
    dimLabel.style.top = `${labelTop}px`;
    dimLabel.style.left = `${labelLeft}px`;
  }

  overlay.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) {
      cleanup();
      return;
    }
    e.preventDefault();
    dragging = true;
    startX = e.clientX;
    startY = e.clientY;
    overlay.setPointerCapture(e.pointerId);
    updateBox(e.clientX, e.clientY);
  });

  overlay.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    e.preventDefault();
    updateBox(e.clientX, e.clientY);
  });

  overlay.addEventListener('pointerup', (e) => {
    if (!dragging) return;
    dragging = false;
    updateBox(e.clientX, e.clientY);
    const rect = currentRect;
    cleanup();

    if (!rect || rect.width < 8 || rect.height < 8) {
      return;
    }

    // Wait two frames so the overlay is completely removed before captureVisibleTab
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setTimeout(() => {
          chrome.runtime.sendMessage({
            type: 'REGION_SELECTED',
            rect: {
              x: rect.x,
              y: rect.y,
              width: rect.width,
              height: rect.height,
              viewportWidth: window.innerWidth,
              viewportHeight: window.innerHeight,
              dpr: window.devicePixelRatio || 1
            }
          });
        }, 40);
      });
    });
  });

  overlay.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    cleanup();
  });

  window.addEventListener('keydown', onKeyDown, true);
})();
