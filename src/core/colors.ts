export function isLightColor(hex: string): boolean {
  if (!hex || !hex.startsWith('#') || hex.length !== 7) return false;
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return 0.299 * r + 0.587 * g + 0.114 * b > 186;
}

export function getContrastStroke(color: string): string {
  return isLightColor(color) ? 'rgba(17, 24, 39, 0.88)' : 'rgba(255, 255, 255, 0.85)';
}

export function getContrastText(color: string): string {
  return isLightColor(color) ? '#111827' : '#ffffff';
}

export function uid(): string {
  return 'obj_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7);
}
