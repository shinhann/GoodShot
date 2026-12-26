/**
 * Checks whether the browser supports screen capture via getDisplayMedia.
 * Typically available on desktop Chromium/Firefox/Safari, unavailable on iOS Safari.
 */
export function isScreenCaptureSupported(): boolean {
  return (
    typeof navigator !== 'undefined' &&
    Boolean(navigator.mediaDevices && typeof navigator.mediaDevices.getDisplayMedia === 'function')
  );
}

/**
 * Captures a single frame from a user-selected screen/window/tab using getDisplayMedia
 * and returns it as a decoded HTMLImageElement.
 */
export async function captureScreenToImage(): Promise<HTMLImageElement | null> {
  if (!isScreenCaptureSupported()) {
    throw new Error('SCREEN_CAPTURE_UNSUPPORTED');
  }

  const stream = await navigator.mediaDevices.getDisplayMedia({
    video: { cursor: 'always' } as MediaTrackConstraints,
    audio: false
  });

  try {
    const video = document.createElement('video');
    video.srcObject = stream;
    video.muted = true;
    video.playsInline = true;

    await new Promise<void>((resolve, reject) => {
      video.onloadedmetadata = () => {
        video
          .play()
          .then(() => resolve())
          .catch(reject);
      };
      video.onerror = () => reject(new Error('VIDEO_LOAD_FAILED'));
    });

    // Give the browser a frame to paint the video surface
    await new Promise((r) => setTimeout(r, 120));

    const width = video.videoWidth || 1280;
    const height = video.videoHeight || 720;
    const off = document.createElement('canvas');
    off.width = width;
    off.height = height;
    const ctx = off.getContext('2d');
    if (!ctx) throw new Error('CANVAS_CTX_FAILED');
    ctx.drawImage(video, 0, 0, width, height);

    const dataUrl = off.toDataURL('image/png');
    const img = new Image();
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('IMAGE_DECODE_FAILED'));
      img.src = dataUrl;
    });
    return img;
  } finally {
    stream.getTracks().forEach((track) => track.stop());
  }
}
