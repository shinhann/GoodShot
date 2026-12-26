export interface TrashZoneController {
  show: () => void;
  hide: () => void;
  updatePointer: (clientX: number, clientY: number) => boolean;
  isArmed: () => boolean;
  playConfettiBurst: () => void;
}

const CONFETTI_COLORS = ['#f8fafc', '#ef4444', '#facc15', '#60a5fa', '#cbd5e1'];

export function createTrashZone(host: HTMLElement): TrashZoneController {
  host.innerHTML = `
    <div id="trashZone" class="trash-zone" aria-hidden="true">
      <svg class="trash-svg" viewBox="0 0 24 24" width="28" height="28">
        <g class="trash-lid">
          <path d="M5 6h14v2H5V6zm4-2h6l1 2H8l1-2z" fill="currentColor"/>
        </g>
        <g class="trash-body">
          <path d="M6 9h12l-1 11a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2L6 9zm4 3v6h1.5v-6H10zm2.5 0v6H14v-6h-1.5z" fill="currentColor"/>
        </g>
      </svg>
    </div>
  `;

  const el = host.querySelector('#trashZone') as HTMLDivElement;
  let visible = false;
  let armed = false;

  const show = () => {
    if (visible) return;
    visible = true;
    armed = false;
    el.classList.remove('armed');
    el.classList.add('visible');
    document.body.classList.add('trash-dragging');
  };

  const hide = () => {
    if (!visible && !armed) return;
    visible = false;
    armed = false;
    el.classList.remove('visible', 'armed');
    document.body.classList.remove('trash-dragging');
  };

  const updatePointer = (clientX: number, clientY: number): boolean => {
    if (!visible) return false;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dist = Math.hypot(clientX - cx, clientY - cy);
    const nextArmed = dist <= Math.max(52, rect.width * 0.85);
    if (nextArmed !== armed) {
      armed = nextArmed;
      el.classList.toggle('armed', armed);
      if (armed && typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(14);
      }
    }
    return armed;
  };

  const playConfettiBurst = () => {
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;

    const layer = document.createElement('div');
    layer.className = 'trash-confetti-layer';

    for (let i = 0; i < 12; i++) {
      const piece = document.createElement('span');
      piece.className = 'trash-confetti-piece';
      const angle = (Math.PI * 2 * i) / 12 + (Math.random() - 0.5) * 0.35;
      const radius = 26 + Math.random() * 34;
      const dx = Math.round(Math.cos(angle) * radius);
      const dy = Math.round(Math.sin(angle) * radius - 14);
      const rot = Math.round((Math.random() - 0.5) * 320);
      piece.style.left = `${cx}px`;
      piece.style.top = `${cy}px`;
      piece.style.background = CONFETTI_COLORS[i % CONFETTI_COLORS.length];
      piece.style.setProperty('--dx', `${dx}px`);
      piece.style.setProperty('--dy', `${dy}px`);
      piece.style.setProperty('--rot', `${rot}deg`);
      layer.appendChild(piece);
    }

    document.body.appendChild(layer);
    window.setTimeout(() => layer.remove(), 520);
  };

  return {
    show,
    hide,
    updatePointer,
    isArmed: () => armed,
    playConfettiBurst
  };
}
