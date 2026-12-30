import type { PenBrush, PenMode, PenObject, Point } from '../types/editor';

/**
 * 將工具列的畫筆模式對應到物件儲存的筆刷型別（維持舊版 .goodshot 向下相容）。
 */
export function penModeToBrush(mode: PenMode): PenBrush {
  if (mode === 'fountain') return 'fountain';
  if (mode === 'pencil') return 'pencil';
  return 'normal';
}

/**
 * 從已儲存的 PenObject 推導回 UI 畫筆模式（舊檔未存 brush 時預設視為一般畫筆）。
 */
export function getObjectPenMode(obj: Pick<PenObject, 'isHighlighter' | 'brush'>): PenMode {
  if (obj.isHighlighter) return 'highlighter';
  if (obj.brush === 'fountain') return 'fountain';
  if (obj.brush === 'pencil') return 'pencil';
  return 'pen';
}

// 快取每個顏色對應的 128x128 石墨紙紋離屏貼圖與純 Alpha 紙紋遮罩（跨主畫布與匯出畫布皆可重用）
const pencilTileCache = new Map<string, HTMLCanvasElement>();
let pencilMaskTileCache: HTMLCanvasElement | null = null;
let pencilMaskCanvasCache: HTMLCanvasElement | null = null;

function parseColorToRgb(color: string): [number, number, number] {
  const hex = color.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(hex)) {
    return [
      parseInt(hex.slice(1, 3), 16),
      parseInt(hex.slice(3, 5), 16),
      parseInt(hex.slice(5, 7), 16)
    ];
  }
  if (/^#[0-9a-fA-F]{3}$/.test(hex)) {
    return [
      parseInt(hex[1] + hex[1], 16),
      parseInt(hex[2] + hex[2], 16),
      parseInt(hex[3] + hex[3], 16)
    ];
  }
  if (typeof document !== 'undefined') {
    const probe = document.createElement('canvas');
    probe.width = 1;
    probe.height = 1;
    const pctx = probe.getContext('2d');
    if (pctx) {
      pctx.fillStyle = hex;
      pctx.fillRect(0, 0, 1, 1);
      const d = pctx.getImageData(0, 0, 1, 1).data;
      return [d[0], d[1], d[2]];
    }
  }
  return [17, 24, 39];
}

/**
 * 固定種子的快速偽亂數（Mulberry32），確保每次畫面重繪時鉛筆紙紋不會閃爍跳動。
 */
function createDeterministicRng(seed = 0x51f15eed): () => number {
  let s = seed >>> 0;
  return () => {
    s += 0x6d2b79f5;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildPencilGrainAlphaField(size: number): Uint8Array {
  const rand = createDeterministicRng(0x676f6f64);
  const coarseW = 32;
  const coarse = new Float32Array(coarseW * coarseW);
  for (let i = 0; i < coarse.length; i++) {
    coarse[i] = rand();
  }

  const alphas = new Uint8Array(size * size);
  const scale = coarseW / size;
  for (let y = 0; y < size; y++) {
    const gy = y * scale;
    const y0 = Math.floor(gy) % coarseW;
    const y1 = (y0 + 1) % coarseW;
    const fy = gy - Math.floor(gy);
    for (let x = 0; x < size; x++) {
      const gx = x * scale;
      const x0 = Math.floor(gx) % coarseW;
      const x1 = (x0 + 1) % coarseW;
      const fx = gx - Math.floor(gx);

      // 雙線性插值產生平滑的紙張凹凸纖維，再混入細碎石墨顆粒
      const v00 = coarse[y0 * coarseW + x0];
      const v10 = coarse[y0 * coarseW + x1];
      const v01 = coarse[y1 * coarseW + x0];
      const v11 = coarse[y1 * coarseW + x1];
      const fiber = (v00 * (1 - fx) + v10 * fx) * (1 - fy) + (v01 * (1 - fx) + v11 * fx) * fy;
      const fine = rand();
      const combined = fiber * 0.58 + fine * 0.42;

      // 高對比孔隙：凹處真正留白透明，凸處明確附著石墨
      let alpha: number;
      if (combined < 0.36) {
        alpha = Math.round(combined * 30);
      } else if (combined < 0.52) {
        alpha = Math.round(22 + ((combined - 0.36) / 0.16) * 120);
      } else {
        alpha = Math.round(142 + ((combined - 0.52) / 0.48) * 113);
      }
      alphas[y * size + x] = Math.max(0, Math.min(255, alpha));
    }
  }
  return alphas;
}

function getPencilMaskTile(): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  if (pencilMaskTileCache) return pencilMaskTileCache;

  const size = 128;
  const tile = document.createElement('canvas');
  tile.width = size;
  tile.height = size;
  const tctx = tile.getContext('2d');
  if (!tctx || typeof tctx.createImageData !== 'function') return null;

  const imgData = tctx.createImageData(size, size);
  const data = imgData.data;
  const alphas = buildPencilGrainAlphaField(size);
  for (let i = 0; i < alphas.length; i++) {
    const idx = i * 4;
    data[idx] = 255;
    data[idx + 1] = 255;
    data[idx + 2] = 255;
    data[idx + 3] = alphas[i];
  }
  tctx.putImageData(imgData, 0, 0);
  pencilMaskTileCache = tile;
  return tile;
}

function getPencilGrainTile(color: string): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const key = color.trim().toLowerCase();
  const cached = pencilTileCache.get(key);
  if (cached) return cached;

  const size = 128;
  const tile = document.createElement('canvas');
  tile.width = size;
  tile.height = size;
  const tctx = tile.getContext('2d');
  if (!tctx || typeof tctx.createImageData !== 'function') return null;

  const [r, g, b] = parseColorToRgb(key);
  const imgData = tctx.createImageData(size, size);
  const data = imgData.data;
  const alphas = buildPencilGrainAlphaField(size);

  for (let i = 0; i < alphas.length; i++) {
    const idx = i * 4;
    data[idx] = r;
    data[idx + 1] = g;
    data[idx + 2] = b;
    data[idx + 3] = alphas[i];
  }

  tctx.putImageData(imgData, 0, 0);
  pencilTileCache.set(key, tile);
  return tile;
}

/**
 * 對筆畫點序列做一次平滑細分（Chaikin 曲線），消除滑鼠或手指快速揮動時的折線稜角。
 */
export function smoothStrokePoints(rawPoints: Point[]): Point[] {
  const dedup: Point[] = [rawPoints[0]];
  for (let i = 1; i < rawPoints.length; i++) {
    const prev = dedup[dedup.length - 1];
    const curr = rawPoints[i];
    if (Math.hypot(curr.x - prev.x, curr.y - prev.y) >= 0.4 || i === rawPoints.length - 1) {
      dedup.push(curr);
    }
  }
  if (dedup.length < 3) return dedup;

  const out: Point[] = [dedup[0]];
  for (let i = 0; i < dedup.length - 1; i++) {
    const p0 = dedup[i];
    const p1 = dedup[i + 1];
    const pr0 = p0.p ?? 0.55;
    const pr1 = p1.p ?? 0.55;
    out.push({
      x: p0.x * 0.75 + p1.x * 0.25,
      y: p0.y * 0.75 + p1.y * 0.25,
      p: pr0 * 0.75 + pr1 * 0.25
    });
    out.push({
      x: p0.x * 0.25 + p1.x * 0.75,
      y: p0.y * 0.25 + p1.y * 0.75,
      p: pr0 * 0.25 + pr1 * 0.75
    });
  }
  out.push(dedup[dedup.length - 1]);
  return out;
}

const HIGHLIGHTER_CHISEL_RAD = (35 * Math.PI) / 180;
const HIGHLIGHTER_NIB_X = Math.sin(HIGHLIGHTER_CHISEL_RAD);
const HIGHLIGHTER_NIB_Y = -Math.cos(HIGHLIGHTER_CHISEL_RAD);
const HIGHLIGHTER_NIB_SCALE = 1 / Math.cos(HIGHLIGHTER_CHISEL_RAD);

/**
 * 螢光筆筆刷：35° 實體斜平頭（Chisel Tip）＋克制微壓感（0.85×～1.12×），
 * 以單一 Path 合併所有四邊形並一次 fill()，確保整筆透明度完全均勻無接縫。
 */
function drawHighlighterStroke(c: CanvasRenderingContext2D, obj: PenObject): void {
  const baseW = Math.max(4, obj.width || 22);
  const pts = obj.points.length >= 3 ? smoothStrokePoints(obj.points) : obj.points;

  c.globalCompositeOperation = 'multiply';
  c.globalAlpha = 0.42;

  const nibHalfLen = (p: number | undefined): number => {
    const pr = Math.max(0, Math.min(1, p ?? 0.55));
    const pressureScale = 0.85 + pr * 0.27;
    return baseW * 0.5 * HIGHLIGHTER_NIB_SCALE * pressureScale;
  };

  if (pts.length === 1) {
    const pt = pts[0];
    const r = nibHalfLen(pt.p);
    const thick = Math.max(2, baseW * 0.22);
    const tx = HIGHLIGHTER_NIB_Y * thick;
    const ty = -HIGHLIGHTER_NIB_X * thick;
    c.beginPath();
    c.moveTo(pt.x + HIGHLIGHTER_NIB_X * r + tx, pt.y + HIGHLIGHTER_NIB_Y * r + ty);
    c.lineTo(pt.x + HIGHLIGHTER_NIB_X * r - tx, pt.y + HIGHLIGHTER_NIB_Y * r - ty);
    c.lineTo(pt.x - HIGHLIGHTER_NIB_X * r - tx, pt.y - HIGHLIGHTER_NIB_Y * r - ty);
    c.lineTo(pt.x - HIGHLIGHTER_NIB_X * r + tx, pt.y - HIGHLIGHTER_NIB_Y * r + ty);
    c.closePath();
    c.fill();
    return;
  }

  // 所有筆段四邊形以一致的順/逆時針方向併入同一個 Path，再用 nonzero 一次填色，避免透明疊加產生深色節點
  c.beginPath();
  for (let i = 1; i < pts.length; i++) {
    const p0 = pts[i - 1];
    const p1 = pts[i];
    const r0 = nibHalfLen(p0.p);
    const r1 = nibHalfLen(p1.p);

    const a0x = p0.x + HIGHLIGHTER_NIB_X * r0;
    const a0y = p0.y + HIGHLIGHTER_NIB_Y * r0;
    const b0x = p0.x - HIGHLIGHTER_NIB_X * r0;
    const b0y = p0.y - HIGHLIGHTER_NIB_Y * r0;

    const a1x = p1.x + HIGHLIGHTER_NIB_X * r1;
    const a1y = p1.y + HIGHLIGHTER_NIB_Y * r1;
    const b1x = p1.x - HIGHLIGHTER_NIB_X * r1;
    const b1y = p1.y - HIGHLIGHTER_NIB_Y * r1;

    // 確保四邊形繞向一致（cross product > 0），否則反轉頂點順序，防止 nonzero 互相抵消挖洞
    const cross = (p1.x - p0.x) * (b0y - a0y) - (p1.y - p0.y) * (b0x - a0x);
    if (cross >= 0) {
      c.moveTo(a0x, a0y);
      c.lineTo(a1x, a1y);
      c.lineTo(b1x, b1y);
      c.lineTo(b0x, b0y);
    } else {
      c.moveTo(b0x, b0y);
      c.lineTo(b1x, b1y);
      c.lineTo(a1x, a1y);
      c.lineTo(a0x, a0y);
    }
    c.closePath();
  }
  c.fill('nonzero');
}

function drawNormalPenStroke(c: CanvasRenderingContext2D, obj: PenObject): void {
  const baseW = Math.max(1.2, obj.width);
  if (obj.points.length === 1) {
    const p = obj.points[0];
    c.beginPath();
    c.arc(p.x, p.y, baseW / 2, 0, Math.PI * 2);
    c.fill();
    return;
  }

  // 穩定等粗（像原子筆 / 白板筆），與鋼筆、鉛筆明確區隔
  const pts = obj.points.length >= 3 ? smoothStrokePoints(obj.points) : obj.points;
  c.lineWidth = baseW;
  c.beginPath();
  c.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) {
    c.lineTo(pts[i].x, pts[i].y);
  }
  c.stroke();
}

/**
 * 鋼筆筆刷：結合筆壓／揮動速度反差、40° 斜尖筆尖角度與起收筆出鋒，以單一封閉平滑輪廓一次填色成形。
 */
function drawFountainStroke(c: CanvasRenderingContext2D, obj: PenObject): void {
  const pts = smoothStrokePoints(obj.points);
  const baseW = Math.max(1.5, obj.width);

  if (pts.length === 1 || (pts.length === 2 && Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y) < 0.6)) {
    const p = pts[0];
    const r = Math.max(1, baseW * 0.52);
    c.save();
    c.translate(p.x, p.y);
    c.rotate(-0.68);
    c.beginPath();
    c.ellipse(0, 0, r * 1.25, r * 0.68, 0, 0, Math.PI * 2);
    c.fill();
    c.restore();
    return;
  }

  const n = pts.length;
  const cumLen = new Float64Array(n);
  for (let i = 1; i < n; i++) {
    cumLen[i] = cumLen[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
  }
  const totalLen = cumLen[n - 1] || 1;
  const entryLen = Math.min(baseW * 2.2, totalLen * 0.22);
  const exitLen = Math.min(baseW * 3.4, totalLen * 0.3);
  const tailP = pts[n - 1].p ?? 0.55;
  const tipFloor = Math.max(0.06, Math.min(0.42, tailP * 0.5));

  const left: Point[] = [];
  const right: Point[] = [];

  for (let i = 0; i < n; i++) {
    const prev = pts[Math.max(0, i - 1)];
    const next = pts[Math.min(n - 1, i + 1)];
    let dx = next.x - prev.x;
    let dy = next.y - prev.y;
    const dLen = Math.hypot(dx, dy) || 1;
    dx /= dLen;
    dy /= dLen;

    const nx = -dy;
    const ny = dx;
    const theta = Math.atan2(dy, dx);

    const p = Math.max(0.06, Math.min(1, pts[i].p ?? 0.55));
    const pressureScale = 0.24 + Math.pow(p, 1.45) * 1.18;
    // 強化 40° 斜尖反差（0.52～1.28，橫細豎粗），滑鼠與手指也能寫出明顯鋼筆筆鋒
    const nibScale = 0.52 + 0.76 * Math.abs(Math.sin(theta + 0.7));

    const entryT = entryLen > 0.5 ? Math.min(1, cumLen[i] / entryLen) : 1;
    const entryTaper = 0.32 + 0.68 * (1 - Math.pow(1 - entryT, 2));

    const remain = totalLen - cumLen[i];
    const exitT = exitLen > 0.5 ? Math.min(1, remain / exitLen) : 1;
    const exitTaper = tipFloor + (1 - tipFloor) * Math.sin((exitT * Math.PI) / 2);

    const r = Math.max(0.4, baseW * 0.5 * pressureScale * nibScale * entryTaper * exitTaper);
    left.push({ x: pts[i].x + nx * r, y: pts[i].y + ny * r });
    right.push({ x: pts[i].x - nx * r, y: pts[i].y - ny * r });
  }

  c.beginPath();
  c.moveTo(left[0].x, left[0].y);
  for (let i = 1; i < n - 1; i++) {
    const mx = (left[i].x + left[i + 1].x) / 2;
    const my = (left[i].y + left[i + 1].y) / 2;
    c.quadraticCurveTo(left[i].x, left[i].y, mx, my);
  }
  c.lineTo(left[n - 1].x, left[n - 1].y);

  // 收筆圓滑筆尖包覆
  c.quadraticCurveTo(pts[n - 1].x, pts[n - 1].y, right[n - 1].x, right[n - 1].y);

  for (let i = n - 2; i > 0; i--) {
    const mx = (right[i].x + right[i - 1].x) / 2;
    const my = (right[i].y + right[i - 1].y) / 2;
    c.quadraticCurveTo(right[i].x, right[i].y, mx, my);
  }
  c.lineTo(right[0].x, right[0].y);
  c.quadraticCurveTo(pts[0].x, pts[0].y, left[0].x, left[0].y);
  c.closePath();
  c.fill();
}

/**
 * 鉛筆筆刷（參考 MyPaint CC0 筆刷配方概念）：
 * 以固定種子「印章式微點（Dab）＋微隨機抖動」繪製於單筆緊緻離屏圖層，
 * 最後一次套用高對比 128x128 紙紋遮罩，確保重疊筆段不會填滿吃掉顆粒感。
 */
function renderPencilOffscreen(
  c: CanvasRenderingContext2D,
  obj: PenObject,
  pts: Point[],
  baseW: number
): boolean {
  if (typeof document === 'undefined' || typeof c.drawImage !== 'function') return false;
  const maskTile = getPencilMaskTile();
  if (!maskTile) return false;

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const pt of pts) {
    if (pt.x < minX) minX = pt.x;
    if (pt.y < minY) minY = pt.y;
    if (pt.x > maxX) maxX = pt.x;
    if (pt.y > maxY) maxY = pt.y;
  }

  const pad = Math.ceil(baseW * 1.6 + 8);
  const bx = Math.floor(minX - pad);
  const by = Math.floor(minY - pad);
  const bw = Math.ceil(maxX - minX + pad * 2);
  const bh = Math.ceil(maxY - minY + pad * 2);

  // 超大筆畫安全上限，避免極端情況消耗過多記憶體
  if (bw <= 0 || bh <= 0 || bw > 2600 || bh > 2600) return false;

  if (!pencilMaskCanvasCache) {
    pencilMaskCanvasCache = document.createElement('canvas');
  }
  const off = pencilMaskCanvasCache;
  if (off.width !== bw) off.width = bw;
  if (off.height !== bh) off.height = bh;
  const octx = off.getContext('2d');
  if (!octx || typeof octx.createPattern !== 'function') return false;

  const maskPattern = octx.createPattern(maskTile, 'repeat');
  if (!maskPattern) return false;

  octx.save();
  octx.clearRect(0, 0, bw, bh);
  octx.fillStyle = obj.color;
  octx.strokeStyle = obj.color;
  octx.lineCap = 'round';
  octx.lineJoin = 'round';

  // 由起點與點數衍生固定種子，確保畫面平移縮放與重繪時顆粒完全不閃爍
  const seed =
    ((Math.round(pts[0].x * 13) * 73856093) ^
      (Math.round(pts[0].y * 17) * 19349663) ^
      (pts.length * 83492791)) >>>
    0;
  const rand = createDeterministicRng(seed || 0x2b2b2b);

  if (pts.length === 1) {
    const p = Math.max(0.08, Math.min(1, pts[0].p ?? 0.55));
    const r = Math.max(0.9, (baseW * (0.36 + Math.pow(p, 1.1) * 0.72)) / 2);
    octx.globalAlpha = Math.max(0.24, Math.min(0.84, 0.22 + Math.pow(p, 1.05) * 0.62));
    octx.beginPath();
    octx.arc(pts[0].x - bx, pts[0].y - by, r, 0, Math.PI * 2);
    octx.fill();
  } else {
    // 預先計算累積長度，做出「剛削好寫過幾字」的溫和鉛筆收尖（不至於像毛筆／鋼筆過尖）
    const n = pts.length;
    const cumLen = new Float64Array(n);
    for (let i = 1; i < n; i++) {
      cumLen[i] = cumLen[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
    }
    const totalLen = cumLen[n - 1] || 1;
    const entryLen = Math.min(baseW * 1.4, totalLen * 0.14);
    const exitLen = Math.min(baseW * 2.0, totalLen * 0.22);

    // 1) 核心柔和石墨筆芯（略細、濃淡反差拉開、帶自然鉛筆尖起收鋒）
    for (let i = 1; i < n; i++) {
      const prev = pts[i - 1];
      const curr = pts[i];
      const pPrev = Math.max(0.08, Math.min(1, prev.p ?? 0.55));
      const pCurr = Math.max(0.08, Math.min(1, curr.p ?? 0.55));
      const avgP = (pPrev + pCurr) / 2;
      const dx = curr.x - prev.x;
      const dy = curr.y - prev.y;
      const dist = Math.hypot(dx, dy);
      const angle = dist > 0.01 ? Math.atan2(dy, dx) : 0;

      const baseCoreR = Math.max(0.55, (baseW * (0.24 + Math.pow(avgP, 1.15) * 0.56)) / 2);
      const step = Math.max(0.85, baseCoreR * 0.44);
      const count = Math.max(1, Math.ceil(dist / step));

      // 拉開輕重濃淡反差（輕描淡灰、重壓紮實）
      const baseDabAlpha = Math.max(0.09, Math.min(0.56, 0.08 + Math.pow(avgP, 1.25) * 0.48));

      for (let s = 0; s < count; s++) {
        const t = count === 1 ? 1 : s / count;
        const arcLen = cumLen[i - 1] + dist * t;
        const remain = totalLen - arcLen;

        // 溫和鉛筆尖：起筆 0.62× → 1.0×，收筆 1.0× → 0.46×
        const entryT = entryLen > 0.5 ? Math.min(1, arcLen / entryLen) : 1;
        const entryTaper = 0.62 + 0.38 * Math.sin((entryT * Math.PI) / 2);
        const exitT = exitLen > 0.5 ? Math.min(1, remain / exitLen) : 1;
        const exitTaper = 0.46 + 0.54 * Math.sin((exitT * Math.PI) / 2);
        const taper = entryTaper * exitTaper;

        const coreR = Math.max(0.42, baseCoreR * taper);
        const jitter = Math.max(0.24, coreR * 0.32);
        const x = prev.x + dx * t - bx + (rand() - 0.5) * jitter;
        const y = prev.y + dy * t - by + (rand() - 0.5) * jitter;
        const rVar = coreR * (0.82 + rand() * 0.34);

        // 收筆微淡離紙感
        const alphaFade = 0.68 + 0.32 * exitTaper;
        octx.globalAlpha = baseDabAlpha * alphaFade * (0.74 + rand() * 0.48);
        octx.beginPath();
        // 微扁橢圓（1.0 × 0.78）保留鉛筆圓潤並帶一點俐落筆鋒
        octx.ellipse(x, y, rVar, rVar * 0.78, angle, 0, Math.PI * 2);
        octx.fill();

        // 偶發性乾擦碳粉微粒毛邊
        if (rand() < 0.34) {
          const sx = x + (rand() - 0.5) * coreR * 1.9;
          const sy = y + (rand() - 0.5) * coreR * 1.9;
          const sr = Math.max(0.4, coreR * (0.16 + rand() * 0.22));
          octx.globalAlpha = Math.min(0.46, baseDabAlpha * alphaFade * 0.85);
          octx.beginPath();
          octx.arc(sx, sy, sr, 0, Math.PI * 2);
          octx.fill();
        }
      }
    }
  }

  // 2) 整筆畫一次性乘上高對比紙張纖維孔隙遮罩（畫再慢也不會把紙紋填平！）
  octx.globalCompositeOperation = 'destination-in';
  octx.globalAlpha = 1;
  octx.fillStyle = maskPattern;
  octx.fillRect(0, 0, bw, bh);
  octx.restore();

  // 3) 將處理好的石墨筆跡貼回主畫布
  c.save();
  c.globalAlpha = 0.92;
  c.drawImage(off, bx, by);
  c.restore();
  return true;
}

function drawPencilStroke(c: CanvasRenderingContext2D, obj: PenObject): void {
  const baseW = Math.max(1.2, obj.width);
  const pts = smoothStrokePoints(obj.points);

  if (renderPencilOffscreen(c, obj, pts, baseW)) {
    return;
  }

  // 安全備援路徑（如測試環境 Mock Canvas 或超大筆畫範圍）
  const tile = getPencilGrainTile(obj.color);
  const pattern = tile && typeof c.createPattern === 'function' ? c.createPattern(tile, 'repeat') : null;
  const paintStyle: string | CanvasPattern = pattern || obj.color;

  c.strokeStyle = paintStyle;
  c.fillStyle = paintStyle;

  if (pts.length === 1) {
    const p = Math.max(0.08, Math.min(1, pts[0].p ?? 0.55));
    const r = Math.max(0.6, (baseW * (0.28 + Math.pow(p, 1.15) * 0.68)) / 2);
    c.globalAlpha = Math.max(0.22, Math.min(0.96, 0.2 + Math.pow(p, 1.1) * 0.78));
    c.beginPath();
    c.arc(pts[0].x, pts[0].y, r, 0, Math.PI * 2);
    c.fill();
    return;
  }

  for (let i = 1; i < pts.length; i++) {
    const prev = pts[i - 1];
    const curr = pts[i];
    const pPrev = Math.max(0.08, Math.min(1, prev.p ?? 0.55));
    const pCurr = Math.max(0.08, Math.min(1, curr.p ?? 0.55));
    const avgP = (pPrev + pCurr) / 2;

    const coreW = Math.max(0.8, baseW * (0.28 + Math.pow(avgP, 1.15) * 0.68));
    const coreAlpha = Math.max(0.22, Math.min(0.96, 0.2 + Math.pow(avgP, 1.1) * 0.78));

    if (avgP > 0.35) {
      c.globalAlpha = Math.min(0.2, 0.16 * avgP);
      c.lineWidth = coreW * 1.28;
      c.beginPath();
      c.moveTo(prev.x + 0.3, prev.y + 0.2);
      c.lineTo(curr.x + 0.3, curr.y + 0.2);
      c.stroke();
    }

    c.globalAlpha = coreAlpha;
    c.lineWidth = coreW;
    c.beginPath();
    c.moveTo(prev.x, prev.y);
    c.lineTo(curr.x, curr.y);
    c.stroke();
  }
}

/**
 * 統一畫筆渲染入口：支援一般畫筆、鋼筆、鉛筆與螢光筆。
 */
export function drawPenStroke(c: CanvasRenderingContext2D, obj: PenObject): void {
  if (!obj.points || obj.points.length === 0) return;
  c.save();
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.strokeStyle = obj.color;
  c.fillStyle = obj.color;

  if (obj.isHighlighter) {
    drawHighlighterStroke(c, obj);
  } else if (obj.brush === 'fountain') {
    drawFountainStroke(c, obj);
  } else if (obj.brush === 'pencil') {
    drawPencilStroke(c, obj);
  } else {
    drawNormalPenStroke(c, obj);
  }

  c.restore();
}
