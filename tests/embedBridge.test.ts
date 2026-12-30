import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  isEmbedAutosaveEnabled,
  isEmbedMode,
  isValidProjectPayload,
  listenEmbedLoad,
  resetEmbedOriginForTest,
  sendEmbedAutosave,
  sendEmbedReady,
  sendEmbedSave,
  type EmbedLoadPayload
} from '../src/core/EmbedBridge';
import type { GoodShotProjectFile } from '../src/core/ProjectStorage';

const SAMPLE_DATA_URL = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

const SAMPLE_PROJECT: GoodShotProjectFile = {
  version: 1,
  savedAt: '2026-12-29T00:00:00.000Z',
  canvasWidth: 800,
  canvasHeight: 600,
  paperMode: false,
  bgDataUrl: SAMPLE_DATA_URL,
  origBgDataUrl: SAMPLE_DATA_URL,
  objects: []
};

describe('EmbedBridge', () => {
  let listeners: Map<string, Set<EventListenerOrEventListenerObject>>;
  let mockOpener: { postMessage: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    listeners = new Map();
    mockOpener = { postMessage: vi.fn() };
    resetEmbedOriginForTest();

    vi.stubGlobal('window', {
      location: { search: '?mode=embed' },
      opener: mockOpener,
      parent: null,
      addEventListener: (type: string, handler: EventListenerOrEventListenerObject) => {
        if (!listeners.has(type)) listeners.set(type, new Set());
        listeners.get(type)!.add(handler);
      },
      removeEventListener: (type: string, handler: EventListenerOrEventListenerObject) => {
        listeners.get(type)?.delete(handler);
      }
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  const dispatchMessage = (data: unknown, origin = 'https://example.com') => {
    const event = { data, origin } as MessageEvent;
    listeners.get('message')?.forEach((handler) => {
      if (typeof handler === 'function') handler(event);
      else handler.handleEvent(event);
    });
  };

  it('detects embed mode from query string', () => {
    expect(isEmbedMode('?mode=embed')).toBe(true);
    expect(isEmbedMode('?mode=embed&parentOrigin=https://example.com')).toBe(true);
    expect(isEmbedMode('?foo=bar')).toBe(false);
    expect(isEmbedMode('')).toBe(false);
  });

  it('detects opt-in embed autosave flag', () => {
    expect(isEmbedAutosaveEnabled('?mode=embed&autosave=1')).toBe(true);
    expect(isEmbedAutosaveEnabled('?mode=embed')).toBe(false);
    expect(isEmbedAutosaveEnabled('?autosave=1')).toBe(false);
  });

  it('emits GOODSHOT_AUTOSAVE payload with extras', () => {
    const cleanup = listenEmbedLoad(() => {});
    dispatchMessage({ type: 'GOODSHOT_LOAD_IMAGE', dataUrl: SAMPLE_DATA_URL }, 'chrome-extension://abc123');
    const sent = sendEmbedAutosave(SAMPLE_DATA_URL, {
      thumbnailDataUrl: 'data:image/webp;base64,AAA=',
      project: SAMPLE_PROJECT,
      meta: { fileId: 'drv-1' }
    });
    expect(sent).toBe(true);
    expect(mockOpener.postMessage).toHaveBeenCalledWith(
      {
        type: 'GOODSHOT_AUTOSAVE',
        dataUrl: SAMPLE_DATA_URL,
        thumbnailDataUrl: 'data:image/webp;base64,AAA=',
        project: SAMPLE_PROJECT,
        meta: { fileId: 'drv-1' }
      },
      'chrome-extension://abc123'
    );
    cleanup();
  });

  it('validates .goodshot project payload shape', () => {
    expect(isValidProjectPayload(SAMPLE_PROJECT)).toBe(true);
    expect(isValidProjectPayload({ version: 2, objects: [] })).toBe(false);
    expect(isValidProjectPayload({ version: 1, objects: 'bad' })).toBe(false);
    expect(isValidProjectPayload(null)).toBe(false);
  });

  it('emits GOODSHOT_READY to opener window', () => {
    expect(sendEmbedReady()).toBe(true);
    expect(mockOpener.postMessage).toHaveBeenCalledWith({ type: 'GOODSHOT_READY' }, '*');
  });

  it('loads legacy image-only message and echoes save payload', () => {
    const received: EmbedLoadPayload[] = [];
    const cleanup = listenEmbedLoad((payload) => received.push(payload));

    dispatchMessage({ type: 'GOODSHOT_LOAD_IMAGE', dataUrl: SAMPLE_DATA_URL }, 'https://gas.app');
    expect(received).toEqual([{ dataUrl: SAMPLE_DATA_URL, project: undefined, meta: undefined }]);

    const sent = sendEmbedSave(SAMPLE_DATA_URL, {
      thumbnailDataUrl: 'data:image/webp;base64,AAA=',
      project: SAMPLE_PROJECT,
      meta: { fileId: 'abc123' }
    });
    expect(sent).toBe(true);
    expect(mockOpener.postMessage).toHaveBeenCalledWith(
      {
        type: 'GOODSHOT_SAVE_IMAGE',
        dataUrl: SAMPLE_DATA_URL,
        thumbnailDataUrl: 'data:image/webp;base64,AAA=',
        project: SAMPLE_PROJECT,
        meta: { fileId: 'abc123' }
      },
      'https://gas.app'
    );

    cleanup();
  });

  it('accepts project-only message with metadata', () => {
    const received: EmbedLoadPayload[] = [];
    const cleanup = listenEmbedLoad((payload) => received.push(payload));

    dispatchMessage(
      {
        type: 'GOODSHOT_LOAD_IMAGE',
        project: SAMPLE_PROJECT,
        meta: { fileId: 'card-42', title: 'Homework' }
      },
      'null'
    );

    expect(received).toHaveLength(1);
    expect(received[0].dataUrl).toBeUndefined();
    expect(received[0].project).toEqual(SAMPLE_PROJECT);
    expect(received[0].meta).toEqual({ fileId: 'card-42', title: 'Homework' });

    cleanup();
  });

  it('rejects untrusted origin and unsafe dataUrl payloads', () => {
    (window.location as { search: string }).search = '?mode=embed&parentOrigin=https://trusted.app';
    const received: EmbedLoadPayload[] = [];
    const cleanup = listenEmbedLoad((payload) => received.push(payload));

    dispatchMessage({ type: 'GOODSHOT_LOAD_IMAGE', dataUrl: SAMPLE_DATA_URL }, 'https://evil.app');
    dispatchMessage({ type: 'GOODSHOT_LOAD_IMAGE', dataUrl: 'javascript:alert(1)' }, 'https://trusted.app');
    expect(received).toHaveLength(0);

    dispatchMessage({ type: 'GOODSHOT_LOAD_IMAGE', dataUrl: SAMPLE_DATA_URL }, 'https://trusted.app');
    expect(received).toHaveLength(1);

    cleanup();
  });
});
