/**
 * 初始化操作說明 / 快捷鍵 / 安裝 / 關於 Modal（含 4 個分頁切換與背景點擊關閉）。
 */
export function initHelpModal(triggerBtn: HTMLButtonElement | null): {
  open: (tab?: 'guide' | 'shortcuts' | 'install' | 'about') => void;
  close: () => void;
  switchTab: (name: 'guide' | 'shortcuts' | 'install' | 'about') => void;
} {
  const helpModal = document.getElementById('helpModal') as HTMLDivElement | null;
  const btnHelpClose = document.getElementById('btnHelpClose') as HTMLButtonElement | null;
  const tabButtons = helpModal?.querySelectorAll<HTMLButtonElement>('[data-help-tab]') ?? [];
  const tabPanels = helpModal?.querySelectorAll<HTMLElement>('[data-help-panel]') ?? [];

  const switchTab = (name: string) => {
    tabButtons.forEach((btn) => {
      const active = btn.dataset.helpTab === name;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', String(active));
    });
    tabPanels.forEach((panel) => {
      panel.classList.toggle('hidden', panel.dataset.helpPanel !== name);
    });
  };

  tabButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      switchTab(btn.dataset.helpTab || 'guide');
    });
  });

  const open = (tab?: 'guide' | 'shortcuts' | 'install' | 'about') => {
    if (tab) switchTab(tab);
    helpModal?.classList.remove('hidden');
  };
  const close = () => {
    helpModal?.classList.add('hidden');
  };

  triggerBtn?.addEventListener('click', () => open());
  btnHelpClose?.addEventListener('click', close);
  helpModal?.addEventListener('click', (e) => {
    if (e.target === helpModal) close();
  });

  return { open, close, switchTab };
}
