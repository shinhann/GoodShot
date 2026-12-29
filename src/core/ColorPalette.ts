/**
 * 共用色票盤（桌機與手機統一來源）：
 * - 36 色色階盤（9 色系 × 4 階明暗，涵蓋柔和便利貼色、鮮明標註色、深色與黑白灰）
 * - 自動記憶最近使用色（持久化於 localStorage，最多 6 色）
 */

export const PALETTE_36: readonly string[] = [
  // Row 1: 淺色 / 柔和便利貼色（搭黑框 / 黑字）
  '#f8fafc', '#fecaca', '#fed7aa', '#fef08a', '#bbf7d0', '#a5f3fc', '#bfdbfe', '#ddd6fe', '#fbcfe8',
  // Row 2: 明亮鮮色（多數搭黑框 / 黑字）
  '#cbd5e1', '#f87171', '#fb923c', '#facc15', '#4ade80', '#22d3ee', '#60a5fa', '#a78bfa', '#f472b6',
  // Row 3: 標準飽和標註色（黑白框均衡）
  '#64748b', '#ef4444', '#f97316', '#eab308', '#22c55e', '#06b6d4', '#3b82f6', '#8b5cf6', '#ec4899',
  // Row 4: 深色 / 沉穩色（搭白框 / 白字）
  '#111827', '#991b1b', '#9a3412', '#854d0e', '#166534', '#155e75', '#1d4ed8', '#6b21a8', '#9d174d'
];

export const DEFAULT_QUICK_COLORS: readonly string[] = [
  '#ef4444',
  '#facc15',
  '#111827',
  '#3b82f6',
  '#22c55e',
  '#f97316'
];

const RECENT_STORAGE_KEY = 'goodshot.recentColors';
const MAX_RECENT = 6;

function normalizeHex(color: string): string | null {
  const c = (color || '').trim().toLowerCase();
  if (/^#[0-9a-f]{6}$/.test(c)) return c;
  return null;
}

export function getRecentColors(): string[] {
  try {
    const raw = localStorage.getItem(RECENT_STORAGE_KEY);
    if (!raw) return [...DEFAULT_QUICK_COLORS];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [...DEFAULT_QUICK_COLORS];
    const out: string[] = [];
    for (const item of parsed) {
      const hex = normalizeHex(String(item));
      if (hex && !out.includes(hex)) out.push(hex);
      if (out.length >= MAX_RECENT) break;
    }
    return out.length ? out : [...DEFAULT_QUICK_COLORS];
  } catch {
    return [...DEFAULT_QUICK_COLORS];
  }
}

export function recordRecentColor(color: string): string[] {
  const hex = normalizeHex(color);
  if (!hex) return getRecentColors();
  const prev = getRecentColors().filter((c) => c !== hex);
  const next = [hex, ...prev].slice(0, MAX_RECENT);
  try {
    localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // 隱私模式無法寫入時仍回傳更新後清單
  }
  return next;
}

export function resetRecentColors(): string[] {
  try {
    localStorage.removeItem(RECENT_STORAGE_KEY);
  } catch {
    // 隱私模式忽略
  }
  return [...DEFAULT_QUICK_COLORS];
}
