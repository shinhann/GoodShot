/**
 * PWA 安裝狀態與提示管理（零外部依賴）。
 * - 監聽 beforeinstallprompt（Chrome / Edge / Chromebook / Android）
 * - 偵測 standalone 模式與 appinstalled 事件
 * - 記住使用者是否已手動關閉開始畫面的低調安裝提示條
 */

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

const DISMISS_KEY = 'goodshot.pwaHintDismissed';

let deferredPrompt: BeforeInstallPromptEvent | null = null;
let installed = false;
const listeners = new Set<() => void>();
let initialized = false;

function notify(): void {
  listeners.forEach((fn) => fn());
}

export function isStandalonePwa(): boolean {
  if (installed) return true;
  if (typeof window === 'undefined') return false;
  const standaloneMedia = window.matchMedia?.('(display-mode: standalone)').matches ?? false;
  const iosStandalone = (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
  return standaloneMedia || iosStandalone;
}

export function canPromptInstall(): boolean {
  return deferredPrompt !== null && !isStandalonePwa();
}

export function isInstallHintDismissed(): boolean {
  try {
    return localStorage.getItem(DISMISS_KEY) === '1';
  } catch {
    return false;
  }
}

export function dismissInstallHint(): void {
  try {
    localStorage.setItem(DISMISS_KEY, '1');
  } catch {
    // 隱私模式無法寫入 localStorage 時仍觸發介面隱藏
  }
  notify();
}

export function shouldShowStartInstallHint(): boolean {
  return !isStandalonePwa() && !isInstallHintDismissed();
}

export async function promptPwaInstall(): Promise<'accepted' | 'dismissed' | 'unavailable'> {
  if (!deferredPrompt) return 'unavailable';
  const evt = deferredPrompt;
  deferredPrompt = null;
  notify();
  try {
    await evt.prompt();
    const choice = await evt.userChoice;
    if (choice.outcome === 'accepted') {
      installed = true;
      notify();
    }
    return choice.outcome;
  } catch {
    return 'unavailable';
  }
}

export function subscribePwaInstall(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function initPwaInstall(): void {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e as BeforeInstallPromptEvent;
    notify();
  });

  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    installed = true;
    notify();
  });

  window.matchMedia?.('(display-mode: standalone)').addEventListener?.('change', () => {
    notify();
  });
}
