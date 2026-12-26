/**
 * 初始化操作說明 Modal（開啟、關閉按鈕與背景點擊關閉）。
 */
export function initHelpModal(triggerBtn: HTMLButtonElement | null): {
  open: () => void;
  close: () => void;
} {
  const helpModal = document.getElementById('helpModal') as HTMLDivElement | null;
  const btnHelpClose = document.getElementById('btnHelpClose') as HTMLButtonElement | null;

  const open = () => {
    helpModal?.classList.remove('hidden');
  };
  const close = () => {
    helpModal?.classList.add('hidden');
  };

  triggerBtn?.addEventListener('click', open);
  btnHelpClose?.addEventListener('click', close);
  helpModal?.addEventListener('click', (e) => {
    if (e.target === helpModal) close();
  });

  return { open, close };
}
