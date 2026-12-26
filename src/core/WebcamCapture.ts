import { renderIcon } from '../ui/icons';
import type { TranslationKey } from '../i18n/locales';

export function isWebcamSupported(): boolean {
  return (
    typeof navigator !== 'undefined' &&
    Boolean(navigator.mediaDevices && typeof navigator.mediaDevices.getUserMedia === 'function')
  );
}

/**
 * Opens a fullscreen camera modal with pinch-to-zoom & digital/hardware zoom support,
 * returning the captured photo as a decoded HTMLImageElement or null if canceled.
 */
export async function openWebcamCaptureModal(
  t: (key: TranslationKey) => string
): Promise<HTMLImageElement | null> {
  if (!isWebcamSupported()) {
    throw new Error('WEBCAM_UNSUPPORTED');
  }

  let devices: MediaDeviceInfo[] = [];
  try {
    const all = await navigator.mediaDevices.enumerateDevices();
    devices = all.filter((d) => d.kind === 'videoinput');
  } catch {
    devices = [];
  }

  let currentDeviceIdx = 0;
  let currentFacing: 'environment' | 'user' = 'environment';
  let activeStream: MediaStream | null = null;
  let zoomLevel = 1;
  let hardwareZoomSupported = false;

  const overlay = document.createElement('div');
  overlay.className = 'webcam-overlay';
  overlay.innerHTML = `
    <div class="webcam-top-bar">
      <span class="webcam-hint">${t('webcamZoomHint')}</span>
      <div class="webcam-top-actions">
        <button type="button" id="wcBtnSwitch" class="webcam-icon-btn hidden" title="${t('webcamSwitch')}">
          ${renderIcon('rotate_right', 22)}
        </button>
        <button type="button" id="wcBtnClose" class="webcam-icon-btn" title="${t('close')}">
          ${renderIcon('close', 22)}
        </button>
      </div>
    </div>
    <div class="webcam-stage" id="wcStage">
      <video id="wcVideo" class="webcam-video" autoplay playsinline muted></video>
    </div>
    <div class="webcam-bottom-bar">
      <div class="webcam-zoom-controls">
        <span id="wcZoomLabel" class="webcam-zoom-label">1.0x</span>
        <input type="range" id="wcZoomRange" min="1" max="3" step="0.1" value="1" />
      </div>
      <button type="button" id="wcBtnShutter" class="webcam-shutter-btn" title="${t('webcamCapture')}">
        <span class="webcam-shutter-inner"></span>
      </button>
      <div style="width:88px;"></div>
    </div>
  `;
  document.body.appendChild(overlay);

  const video = overlay.querySelector('#wcVideo') as HTMLVideoElement;
  const stage = overlay.querySelector('#wcStage') as HTMLDivElement;
  const btnSwitch = overlay.querySelector('#wcBtnSwitch') as HTMLButtonElement;
  const btnClose = overlay.querySelector('#wcBtnClose') as HTMLButtonElement;
  const btnShutter = overlay.querySelector('#wcBtnShutter') as HTMLButtonElement;
  const zoomRange = overlay.querySelector('#wcZoomRange') as HTMLInputElement;
  const zoomLabel = overlay.querySelector('#wcZoomLabel') as HTMLSpanElement;

  const stopStream = () => {
    if (activeStream) {
      activeStream.getTracks().forEach((tr) => tr.stop());
      activeStream = null;
    }
  };

  const applyZoom = async (val: number) => {
    zoomLevel = Math.max(1, Math.min(3, val));
    zoomRange.value = zoomLevel.toFixed(1);
    zoomLabel.textContent = `${zoomLevel.toFixed(1)}x`;

    const track = activeStream?.getVideoTracks()[0];
    if (hardwareZoomSupported && track) {
      try {
        await track.applyConstraints({ advanced: [{ zoom: zoomLevel } as MediaTrackConstraintSet] });
        video.style.transform = '';
        return;
      } catch {
        hardwareZoomSupported = false;
      }
    }
    video.style.transform = `scale(${zoomLevel})`;
  };

  const startStream = async () => {
    stopStream();
    const constraints: MediaStreamConstraints = {
      audio: false,
      video:
        devices.length > 1 && devices[currentDeviceIdx]?.deviceId
          ? { deviceId: { exact: devices[currentDeviceIdx].deviceId }, width: { ideal: 1920 }, height: { ideal: 1080 } }
          : { facingMode: currentFacing, width: { ideal: 1920 }, height: { ideal: 1080 } }
    };
    activeStream = await navigator.mediaDevices.getUserMedia(constraints);
    video.srcObject = activeStream;
    await video.play();

    // Re-enumerate after permission is granted so multiple cameras become visible
    try {
      const updated = await navigator.mediaDevices.enumerateDevices();
      devices = updated.filter((d) => d.kind === 'videoinput');
    } catch {
      // ignore
    }
    btnSwitch.classList.toggle('hidden', devices.length < 2);

    const track = activeStream.getVideoTracks()[0];
    const caps = track?.getCapabilities?.() as { zoom?: { min: number; max: number } } | undefined;
    hardwareZoomSupported = Boolean(caps && caps.zoom && caps.zoom.max > 1);
    await applyZoom(1);
  };

  // Pinch-to-zoom on touchscreen
  let pinchStartDist = 0;
  let pinchStartZoom = 1;
  const getDist = (touches: TouchList) =>
    Math.hypot(touches[0].clientX - touches[1].clientX, touches[0].clientY - touches[1].clientY);

  stage.addEventListener(
    'touchstart',
    (e) => {
      if (e.touches.length === 2) {
        pinchStartDist = getDist(e.touches);
        pinchStartZoom = zoomLevel;
      }
    },
    { passive: true }
  );
  stage.addEventListener(
    'touchmove',
    (e) => {
      if (e.touches.length === 2 && pinchStartDist > 10) {
        e.preventDefault();
        const ratio = getDist(e.touches) / pinchStartDist;
        void applyZoom(pinchStartZoom * ratio);
      }
    },
    { passive: false }
  );

  zoomRange.addEventListener('input', () => {
    void applyZoom(Number(zoomRange.value));
  });

  try {
    await startStream();
  } catch (err) {
    stopStream();
    overlay.remove();
    throw err;
  }

  return new Promise<HTMLImageElement | null>((resolve) => {
    const cleanupAndResolve = (img: HTMLImageElement | null) => {
      stopStream();
      overlay.remove();
      resolve(img);
    };

    btnClose.addEventListener('click', () => cleanupAndResolve(null));
    btnSwitch.addEventListener('click', () => {
      if (devices.length > 1) {
        currentDeviceIdx = (currentDeviceIdx + 1) % devices.length;
      } else {
        currentFacing = currentFacing === 'environment' ? 'user' : 'environment';
      }
      void startStream().catch(() => {});
    });

    btnShutter.addEventListener('click', () => {
      const vw = video.videoWidth || 1280;
      const vh = video.videoHeight || 720;
      const cropScale = hardwareZoomSupported ? 1 : zoomLevel;
      const sw = Math.round(vw / cropScale);
      const sh = Math.round(vh / cropScale);
      const sx = Math.round((vw - sw) / 2);
      const sy = Math.round((vh - sh) / 2);

      const off = document.createElement('canvas');
      off.width = sw;
      off.height = sh;
      const ctx = off.getContext('2d');
      if (!ctx) {
        cleanupAndResolve(null);
        return;
      }
      ctx.drawImage(video, sx, sy, sw, sh, 0, 0, sw, sh);
      const img = new Image();
      img.onload = () => cleanupAndResolve(img);
      img.onerror = () => cleanupAndResolve(null);
      img.src = off.toDataURL('image/png');
    });
  });
}
