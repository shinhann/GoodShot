import './styles/main.css';
import { renderIcon, type IconName } from './ui/icons';

const app = document.getElementById('app');
if (!app) throw new Error('Missing #app container');

const tools: Array<{ id: string; icon: IconName; label: string }> = [
  { id: 'select', icon: 'near_me', label: '選取 / 移動 (V)' },
  { id: 'lasso', icon: 'lasso_select', label: '套索多選 (Q)' },
  { id: 'arrow', icon: 'north_east', label: '箭頭 (A)' },
  { id: 'shape', icon: 'rectangle', label: '幾何圖形 (R/O/L)' },
  { id: 'text', icon: 'title', label: '文字 (T)' },
  { id: 'step', icon: 'looks_one', label: '號碼順序 (N)' },
  { id: 'emoji', icon: 'mood', label: '表情符號' },
  { id: 'image', icon: 'add_photo_alternate', label: '插入圖片 / 貼圖' },
  { id: 'pen', icon: 'draw', label: '畫筆 (P)' },
  { id: 'mask', icon: 'water_drop', label: '遮蔽：馬賽克 / 模糊 (M)' },
  { id: 'eraser', icon: 'ink_eraser', label: '橡皮擦 (E)' }
];

app.innerHTML = `
  <div class="toolbar">
    <div class="group">
      <button class="icon-btn" title="上傳圖片">${renderIcon('upload')}</button>
      <button class="icon-btn" title="新增空白畫紙 / 計算紙">${renderIcon('note_add')}</button>
      <button class="icon-btn" title="調整底圖（裁切 / 旋轉）">${renderIcon('crop')}</button>
    </div>
    <div class="group">
      ${tools
        .map(
          (t, i) =>
            `<button class="icon-btn${i === 0 ? ' active' : ''}" data-tool="${t.id}" title="${t.label}">${renderIcon(t.icon)}</button>`
        )
        .join('')}
    </div>
    <div class="group" style="margin-left:auto; border-right:none;">
      <button class="icon-btn" title="復原 (Ctrl+Z)" disabled>${renderIcon('undo')}</button>
      <button class="icon-btn" title="重做 (Ctrl+Y)" disabled>${renderIcon('redo')}</button>
      <button class="icon-btn" title="刪除 (Delete)" disabled>${renderIcon('delete')}</button>
      <button class="primary" title="分享與匯出">${renderIcon('share')}<span>匯出</span></button>
      <button class="icon-btn" title="操作說明與快捷鍵">${renderIcon('help')}</button>
      <button class="icon-btn" title="更多操作">${renderIcon('more_vert')}</button>
    </div>
  </div>
  <div class="subbar">
    <span style="font-size:12px; color:var(--muted);">GoodShot Phase 1 專案骨架已就緒（離線 Material Design 圖示載入成功）</span>
    <span class="hint">Step 1 驗證完成後將進入核心引擎模組化</span>
  </div>
  <div class="canvas-wrap">
    <div class="canvas-stage">
      <canvas id="canvas" width="920" height="520"></canvas>
    </div>
  </div>
`;

const canvas = document.getElementById('canvas') as HTMLCanvasElement;
const ctx = canvas.getContext('2d');
if (ctx) {
  const g = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
  g.addColorStop(0, '#f8fafc');
  g.addColorStop(1, '#e2e8f0');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(60, 60, 800, 44);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(60, 104, 800, 356);
  ctx.fillStyle = '#cbd5e1';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText('GoodShot — Vite + TypeScript 專案骨架（Step 1）', 84, 87);
  ctx.fillStyle = '#334155';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText('步驟 1 檢查頁：離線圖示與畫布就緒', 96, 165);
}
