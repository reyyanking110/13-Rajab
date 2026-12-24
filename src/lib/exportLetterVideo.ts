/**
 * Real animated video export for the Royal Letter:
 *   - MP4 (H.264): WebCodecs VideoEncoder ('avc1...') -> mp4-muxer (fastStart in-memory, 1920x1080 @ 30fps)
 *   - WebM (VP9):  WebCodecs VideoEncoder ('vp09...') -> webm-muxer (1920x1080 @ 30fps)
 *   - GIF:         gifenc palette-quantized frames (960x540 @ 20fps, infinite loop)
 *   - Fallback:    MediaRecorder on a real animated <canvas> captureStream when WebCodecs is
 *                  unavailable or unsupported for the requested codec (honestly labelled by
 *                  the recorder's actual mimeType / container extension).
 *
 * Guarantees:
 *   - Never returns a renamed image or an empty placeholder. Resolves only with a complete,
 *     finalized Blob with size > 0.
 *   - AbortSignal cancels cleanly at any time: rendering loop stops, encoder/recorder is closed,
 *     partial bytes are discarded, promise rejects with an AbortError (never resolves success).
 */
import { Muxer as Mp4Muxer, ArrayBufferTarget as Mp4Target } from 'mp4-muxer';
import { Muxer as WebmMuxer, ArrayBufferTarget as WebmTarget } from 'webm-muxer';
import { GIFEncoder, quantize, applyPalette } from 'gifenc';
import type { LetterConfig } from '../types/platform';
import { cleanPublicShareUrl } from './snapshot';
import {
  LETTER_DEFAULT_LINES,
  buildLetterTiming,
} from './letterTimeline';
import {
  createLetterVideoScene,
  loadHandImage,
  prepareLetterVideoFonts,
  type LetterVideoSpec,
} from './letterVideoCanvas';

export type VideoExportFormat = 'mp4' | 'webm' | 'gif';

export interface VideoExportFormatInfo {
  id: VideoExportFormat;
  label: string;
  resolutionLabel: string;
  fps: number;
  width: number;
  height: number;
  detail: string;
}

export const VIDEO_FORMAT_OPTIONS: ReadonlyArray<VideoExportFormatInfo> = [
  {
    id: 'mp4',
    label: 'MP4 video',
    resolutionLabel: '1920×1080 · 30 fps',
    fps: 30,
    width: 1920,
    height: 1080,
    detail: 'H.264 MP4 — plays in <video> on phones, desktops and WhatsApp',
  },
  {
    id: 'webm',
    label: 'WebM video',
    resolutionLabel: '1920×1080 · 30 fps',
    fps: 30,
    width: 1920,
    height: 1080,
    detail: 'VP9 WebM — open web video format for browsers',
  },
  {
    id: 'gif',
    label: 'Animated GIF',
    resolutionLabel: '960×540 · 20 fps',
    fps: 20,
    width: 960,
    height: 540,
    detail: '256-color looping GIF — plays anywhere, larger file & no audio',
  },
];

export interface VideoExportResult {
  blob: Blob;
  filename: string;
  mimeType: string;
  durationSec: number;
  width: number;
  height: number;
  fps: number;
  format: VideoExportFormat;
  method: 'webcodecs' | 'mediarecorder' | 'gifenc';
  codecLabel: string;
}

export interface VideoCapabilityEntry {
  supported: boolean;
  engine: 'webcodecs' | 'mediarecorder' | 'gifenc';
  codecLabel: string;
}

export interface VideoExportCapabilities {
  mp4: VideoCapabilityEntry;
  webm: VideoCapabilityEntry;
  gif: VideoCapabilityEntry;
}

export interface ExportLetterVideoOptions {
  format: VideoExportFormat;
  letterConfig?: LetterConfig;
  onProgress?: (ratio: number, stageLabel: string) => void;
  signal?: AbortSignal;
}

/* Codec candidates (checked dynamically with isConfigSupported) */
const H264_CODECS = ['avc1.640028', 'avc1.64002a', 'avc1.4d0028', 'avc1.420028'] as const;
const VP_CODECS: ReadonlyArray<{ codec: string; muxCodec: 'V_VP9' | 'V_VP8'; label: string }> = [
  { codec: 'vp09.00.40.08', muxCodec: 'V_VP9', label: 'VP9 (vp09)' },
  { codec: 'vp09.00.10.08', muxCodec: 'V_VP9', label: 'VP9 (vp09)' },
  { codec: 'vp8', muxCodec: 'V_VP8', label: 'VP8' },
];

let cachedCaps: VideoExportCapabilities | null = null;

export async function probeVideoExportSupport(forceRefresh = false): Promise<VideoExportCapabilities> {
  if (cachedCaps && !forceRefresh) return cachedCaps;

  const hasWebCodecs = typeof VideoEncoder !== 'undefined' && typeof VideoFrame !== 'undefined';
  const hasMR = typeof MediaRecorder !== 'undefined' && typeof MediaRecorder.isTypeSupported === 'function';

  let mp4Entry: VideoCapabilityEntry = {
    supported: false,
    engine: 'mediarecorder',
    codecLabel: 'H.264',
  };
  if (hasWebCodecs) {
    for (const codec of H264_CODECS) {
      try {
        const r = await VideoEncoder.isConfigSupported({
          codec,
          width: 1920,
          height: 1080,
          bitrate: 8_000_000,
          framerate: 30,
        });
        if (r.supported) {
          mp4Entry = { supported: true, engine: 'webcodecs', codecLabel: `H.264 (${codec})` };
          break;
        }
      } catch {
        // try next codec
      }
    }
  }
  if (!mp4Entry.supported && hasMR) {
    const mrMime = firstSupportedMrType(['video/mp4;codecs=avc1.640028', 'video/mp4;codecs=avc1', 'video/mp4']);
    if (mrMime) {
      mp4Entry = {
        supported: true,
        engine: 'mediarecorder',
        codecLabel: `MediaRecorder (${mrMime})`,
      };
    }
  }

  let webmEntry: VideoCapabilityEntry = {
    supported: false,
    engine: 'mediarecorder',
    codecLabel: 'VP9',
  };
  if (hasWebCodecs) {
    for (const cand of VP_CODECS) {
      try {
        const r = await VideoEncoder.isConfigSupported({
          codec: cand.codec,
          width: 1920,
          height: 1080,
          bitrate: 8_000_000,
          framerate: 30,
        });
        if (r.supported) {
          webmEntry = { supported: true, engine: 'webcodecs', codecLabel: cand.label };
          break;
        }
      } catch {
        // next
      }
    }
  }
  if (!webmEntry.supported && hasMR) {
    const mrMime = firstSupportedMrType(['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm']);
    if (mrMime) {
      webmEntry = {
        supported: true,
        engine: 'mediarecorder',
        codecLabel: `MediaRecorder (${mrMime})`,
      };
    }
  }

  cachedCaps = {
    mp4: mp4Entry,
    webm: webmEntry,
    gif: { supported: true, engine: 'gifenc', codecLabel: 'GIF89a (256-color)' },
  };
  return cachedCaps;
}

function firstSupportedMrType(candidates: string[]): string | null {
  if (typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function') {
    return null;
  }
  for (const m of candidates) {
    try {
      if (MediaRecorder.isTypeSupported(m)) return m;
    } catch {
      // ignore
    }
  }
  return null;
}

function makeAbortError(): Error {
  try {
    return new DOMException('Video export cancelled', 'AbortError');
  } catch {
    const e = new Error('Video export cancelled');
    e.name = 'AbortError';
    return e;
  }
}

export function isExportAbortError(err: unknown): boolean {
  return !!err && typeof err === 'object' && (err as { name?: string }).name === 'AbortError';
}

function throwIfAborted(signal?: AbortSignal) {
  if (signal?.aborted) throw makeAbortError();
}

function yieldToMain(): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, 0));
}

export function canShareVideoFile(file: File): boolean {
  if (typeof navigator === 'undefined') return false;
  if (typeof navigator.canShare !== 'function' || typeof navigator.share !== 'function') return false;
  try {
    return Boolean(navigator.canShare({ files: [file] }));
  } catch {
    return false;
  }
}

export function buildVideoWhatsAppUrl(
  lines: { ar: string; ur: string; en: string },
  shareUrl: string,
  shareText?: string,
  dedication?: { recipientName?: string; senderName?: string; personalLang?: string },
): string {
  const parts: string[] = [];
  const intro = (shareText || '').trim();
  const rec = (dedication?.recipientName || '').trim();
  const snd = (dedication?.senderName || '').trim();
  if (rec) {
    parts.push(
      dedication?.personalLang === 'ar'
        ? `إلى ${rec}`
        : dedication?.personalLang === 'ur'
          ? `برائے ${rec}`
          : `For ${rec}`,
      '',
    );
  } else {
    parts.push(intro || 'Sharing a blessed Wiladat greeting with you!', '');
  }
  parts.push(lines.ar, '', lines.ur, '', lines.en);
  if (snd) {
    parts.push(
      '',
      dedication?.personalLang === 'ar'
        ? `— من ${snd}`
        : dedication?.personalLang === 'ur'
          ? `— ${snd} کی جانب سے`
          : `— With love, ${snd}`,
    );
  }
  const url = cleanPublicShareUrl(shareUrl);
  if (url) {
    parts.push('');
    parts.push(url);
  }
  return `https://wa.me/?text=${encodeURIComponent(parts.join('\n'))}`;
}

function sanitizeSlugHint(letterConfig?: LetterConfig): string {
  const url = letterConfig?.shareUrl || '';
  try {
    const u = new URL(url, typeof window !== 'undefined' ? window.location.origin : 'http://localhost');
    const parts = u.pathname.split('/').filter(Boolean);
    const last = parts[parts.length - 1] || '';
    const clean = decodeURIComponent(last)
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40);
    if (clean && clean !== 'letter') return clean;
  } catch {
    // fallback
  }
  return '';
}

function makeFilename(ext: string, letterConfig?: LetterConfig): string {
  const hint = sanitizeSlugHint(letterConfig);
  return hint ? `wiladat-royal-letter-${hint}.${ext}` : `wiladat-royal-letter.${ext}`;
}

function buildSceneSpec(letterConfig: LetterConfig | undefined, timing: ReturnType<typeof buildLetterTiming>): LetterVideoSpec {
  const cfgLines = letterConfig?.lines;
  return {
    lines: {
      ar: (cfgLines?.ar || LETTER_DEFAULT_LINES.ar).trim(),
      ur: (cfgLines?.ur || LETTER_DEFAULT_LINES.ur).trim(),
      en: (cfgLines?.en || LETTER_DEFAULT_LINES.en).trim(),
    },
    theme: letterConfig?.theme ?? 'royal-emerald',
    motif: letterConfig?.motif ?? 'shamsa',
    sealedTitle: letterConfig?.sealedTitle || 'A Special Message Awaits You',
    calligraphyAr: letterConfig?.calligraphyAr || '',
    showMotes: letterConfig?.showMotes !== false,
    shareUrl:
      cleanPublicShareUrl(letterConfig?.shareUrl || '') ||
      (typeof window !== 'undefined' ? cleanPublicShareUrl(window.location.origin + window.location.pathname) : ''),
    typography: {
      arScale: letterConfig?.typography?.arScale ?? 1,
      urScale: letterConfig?.typography?.urScale ?? 1,
      enScale: letterConfig?.typography?.enScale ?? 1,
      lineHeightScale: letterConfig?.typography?.lineHeightScale ?? 1,
    },
    timing,
    recipientName: (letterConfig?.recipientName || '').trim(),
    senderName: (letterConfig?.senderName || '').trim(),
    personalLang: letterConfig?.personalLang ?? 'en',
  };
}

/* -------------------------------------------------------------------------- */
/*  WebCodecs + mp4-muxer / webm-muxer                                          */
/* -------------------------------------------------------------------------- */

async function encodeWithWebCodecs(opts: {
  kind: 'mp4' | 'webm';
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  scene: { draw(ctx: CanvasRenderingContext2D, tMs: number): void };
  frameCount: number;
  durationMs: number;
  fps: number;
  onProgress?: (ratio: number, stageLabel: string) => void;
  signal?: AbortSignal;
}): Promise<{ blob: Blob; codecLabel: string }> {
  const { kind, canvas, ctx, scene, frameCount, fps, onProgress, signal } = opts;
  throwIfAborted(signal);

  const w = canvas.width;
  const h = canvas.height;
  const bitrate = kind === 'mp4' ? 9_000_000 : 8_000_000;

  let chosenCodec = '';
  let muxCodecForWebm: 'V_VP9' | 'V_VP8' = 'V_VP9';
  let codecLabel = '';

  if (kind === 'mp4') {
    for (const c of H264_CODECS) {
      try {
        const r = await VideoEncoder.isConfigSupported({
          codec: c,
          width: w,
          height: h,
          bitrate,
          framerate: fps,
        });
        if (r.supported) {
          chosenCodec = c;
          codecLabel = `H.264 (${c})`;
          break;
        }
      } catch {
        // next
      }
    }
    throwIfAborted(signal);
    if (!chosenCodec) throw new Error('No H.264 WebCodecs encoder profile supported');
  } else {
    for (const cand of VP_CODECS) {
      try {
        const r = await VideoEncoder.isConfigSupported({
          codec: cand.codec,
          width: w,
          height: h,
          bitrate,
          framerate: fps,
        });
        if (r.supported) {
          chosenCodec = cand.codec;
          muxCodecForWebm = cand.muxCodec;
          codecLabel = cand.label;
          break;
        }
      } catch {
        // next
      }
    }
    throwIfAborted(signal);
    if (!chosenCodec) throw new Error('No VP9/VP8 WebCodecs encoder profile supported');
  }

  let mp4Muxer: Mp4Muxer<Mp4Target> | null = null;
  let webmMuxer: WebmMuxer<WebmTarget> | null = null;
  const outBlobPartsHolder: { add: (chunk: EncodedVideoChunk, meta?: EncodedVideoChunkMetadata) => void } = {
    add: () => undefined,
  };

  if (kind === 'mp4') {
    const target = new Mp4Target();
    mp4Muxer = new Mp4Muxer({
      target,
      video: { codec: 'avc', width: w, height: h, frameRate: fps },
      fastStart: 'in-memory',
      firstTimestampBehavior: 'strict',
    });
    outBlobPartsHolder.add = (chunk, meta) => mp4Muxer?.addVideoChunk(chunk, meta);
  } else {
    const target = new WebmTarget();
    webmMuxer = new WebmMuxer({
      target,
      video: { codec: muxCodecForWebm, width: w, height: h, frameRate: fps },
      firstTimestampBehavior: 'strict',
    });
    outBlobPartsHolder.add = (chunk, meta) => webmMuxer?.addVideoChunk(chunk, meta);
  }

  let encError: Error | null = null;
  const encoder = new VideoEncoder({
    output: (chunk, meta) => {
      try {
        outBlobPartsHolder.add(chunk, meta);
      } catch (err) {
        encError = err instanceof Error ? err : new Error(String(err));
      }
    },
    error: (err) => {
      encError = err instanceof Error ? err : new Error(String(err));
    },
  });

  try {
    encoder.configure({ codec: chosenCodec, width: w, height: h, bitrate, framerate: fps });

    const keyEvery = Math.max(1, fps); // keyframe once per second for instant seeking
    for (let i = 0; i < frameCount; i++) {
      throwIfAborted(signal);
      if (encError) throw encError;

      while (encoder.encodeQueueSize > 8) {
        throwIfAborted(signal);
        if (encError) throw encError;
        await new Promise<void>((resolve) => {
          const t = window.setTimeout(resolve, 20);
          encoder.addEventListener(
            'dequeue',
            () => {
              window.clearTimeout(t);
              resolve();
            },
            { once: true },
          );
        });
      }

      const tMs = (i / fps) * 1000;
      scene.draw(ctx, tMs);
      const frame = new VideoFrame(canvas, {
        timestamp: Math.round((i * 1_000_000) / fps),
        duration: Math.round(1_000_000 / fps),
      });
      try {
        encoder.encode(frame, { keyFrame: i % keyEvery === 0 });
      } finally {
        frame.close();
      }

      onProgress?.(((i + 1) / frameCount) * 0.9, 'Rendering animation frames');
      // Yield regularly so progress bar paints and Cancel responds immediately
      if (i % 3 === 0) await yieldToMain();
    }

    throwIfAborted(signal);
    onProgress?.(0.92, 'Encoding video packets');
    await encoder.flush();
    throwIfAborted(signal);
    if (encError) throw encError;

    if (encoder.state !== 'closed') encoder.close();

    if (kind === 'mp4') {
      onProgress?.(0.97, 'Finalizing MP4 container');
      mp4Muxer!.finalize();
      const buf = mp4Muxer!.target.buffer;
      if (!buf || !buf.byteLength) throw new Error('MP4 muxer produced empty output');
      const blob = new Blob([buf], { type: 'video/mp4' });
      if (!blob.size) throw new Error('MP4 blob is empty');
      return { blob, codecLabel };
    } else {
      onProgress?.(0.97, 'Finalizing WebM container');
      webmMuxer!.finalize();
      const buf = webmMuxer!.target.buffer;
      if (!buf || !buf.byteLength) throw new Error('WebM muxer produced empty output');
      const blob = new Blob([buf], { type: 'video/webm' });
      if (!blob.size) throw new Error('WebM blob is empty');
      return { blob, codecLabel };
    }
  } catch (err) {
    try {
      if (encoder.state !== 'closed') encoder.close();
    } catch {
      // ignore cleanup errors
    }
    throw err;
  }
}

/* -------------------------------------------------------------------------- */
/*  MediaRecorder fallback (records the same real canvas scene in real time)     */
/* -------------------------------------------------------------------------- */

async function encodeWithMediaRecorder(opts: {
  kind: 'mp4' | 'webm';
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  scene: { draw(ctx: CanvasRenderingContext2D, tMs: number): void };
  durationMs: number;
  fps: number;
  onProgress?: (ratio: number, stageLabel: string) => void;
  signal?: AbortSignal;
}): Promise<{ blob: Blob; mimeType: string; codecLabel: string }> {
  const { kind, canvas, ctx, scene, durationMs, fps, onProgress, signal } = opts;
  throwIfAborted(signal);
  if (typeof MediaRecorder === 'undefined' || typeof canvas.captureStream !== 'function') {
    throw new Error('This browser supports neither WebCodecs nor MediaRecorder video capture.');
  }

  const candidates =
    kind === 'mp4'
      ? ['video/mp4;codecs=avc1.640028', 'video/mp4;codecs=avc1', 'video/mp4']
      : ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];
  const mimeType = firstSupportedMrType(candidates);
  if (!mimeType) {
    throw new Error(
      kind === 'mp4'
        ? 'MP4 recording is not supported in this browser. Please choose WebM or GIF.'
        : 'WebM recording is not supported in this browser.',
    );
  }

  const stream = canvas.captureStream(fps);
  const chunks: BlobPart[] = [];
  const recorder = new MediaRecorder(stream, {
    mimeType,
    videoBitsPerSecond: kind === 'mp4' ? 9_000_000 : 8_000_000,
  });

  let cancelled = false;

  return await new Promise<{ blob: Blob; mimeType: string; codecLabel: string }>((resolve, reject) => {
    let rafId: number | null = null;
    let startPerf = 0;
    let settled = false;

    const cleanupTracks = () => {
      for (const t of stream.getVideoTracks()) {
        try {
          t.stop();
        } catch {
          // ignore
        }
      }
    };

    const onAbort = () => {
      cancelled = true;
      if (rafId !== null) cancelAnimationFrame(rafId);
      try {
        if (recorder.state !== 'inactive') recorder.stop();
      } catch {
        cleanupTracks();
        reject(makeAbortError());
      }
    };

    signal?.addEventListener('abort', onAbort, { once: true });

    recorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) chunks.push(e.data);
    };
    recorder.onerror = () => {
      if (settled) return;
      settled = true;
      if (rafId !== null) cancelAnimationFrame(rafId);
      signal?.removeEventListener('abort', onAbort);
      cleanupTracks();
      reject(new Error('Browser video recording failed.'));
    };
    recorder.onstop = () => {
      if (settled) return;
      settled = true;
      if (rafId !== null) cancelAnimationFrame(rafId);
      signal?.removeEventListener('abort', onAbort);
      cleanupTracks();

      if (cancelled || signal?.aborted) {
        reject(makeAbortError());
        return;
      }
      const actualMime = recorder.mimeType || mimeType;
      const blob = new Blob(chunks, { type: actualMime });
      if (!blob.size) {
        reject(new Error('Recorded video is empty.'));
        return;
      }
      resolve({
        blob,
        mimeType: actualMime,
        codecLabel: `MediaRecorder (${actualMime})`,
      });
    };

    scene.draw(ctx, 0);
    recorder.start(200);
    startPerf = performance.now();

    const tick = () => {
      if (cancelled || signal?.aborted || settled) return;
      const elapsed = performance.now() - startPerf;
      scene.draw(ctx, Math.min(elapsed, durationMs));
      onProgress?.(Math.min(0.95, (elapsed / durationMs) * 0.95), 'Recording animation in real time');
      if (elapsed >= durationMs) {
        try {
          if (recorder.state !== 'inactive') recorder.stop();
        } catch {
          // onstop handles
        }
        return;
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
  });
}

/* -------------------------------------------------------------------------- */
/*  GIF via gifenc                                                             */
/* -------------------------------------------------------------------------- */

async function encodeGif(opts: {
  scene: { draw(ctx: CanvasRenderingContext2D, tMs: number): void };
  durationMs: number;
  fps: number;
  width: number;
  height: number;
  onProgress?: (ratio: number, stageLabel: string) => void;
  signal?: AbortSignal;
}): Promise<{ blob: Blob; frameCount: number }> {
  const { scene, fps, width, height, onProgress, signal } = opts;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { alpha: false, willReadFrequently: true });
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  const durationMs = opts.durationMs;
  const frameCount = Math.max(1, Math.round((durationMs / 1000) * fps));
  const delayMs = Math.round(1000 / fps); // 50ms -> 5 centiseconds -> exact 20fps

  const gif = GIFEncoder({ initialCapacity: 16 * 1024 * 1024 });

  // Build ONE high-quality global 256-color palette from representative moments across
  // all 5 scenes (S1 gold seal, flap brocade, parchment, skin-tone hand, ink, S5) so colors
  // never flicker between frames and no per-frame local color tables bloat the file.
  const sampleCount = 12;
  const pixelsTotal = width * height;
  const stridePx = 8; // every 8th pixel
  const samplesPerFrame = Math.ceil(pixelsTotal / stridePx);
  const sampleBuf = new Uint8Array(sampleCount * samplesPerFrame * 4);
  const sCanvas = document.createElement('canvas');
  sCanvas.width = width;
  sCanvas.height = height;
  const sCtx = sCanvas.getContext('2d', { alpha: false, willReadFrequently: true })!;
  for (let s = 0; s < sampleCount; s++) {
    throwIfAborted(signal);
    const st = Math.min(durationMs - 1, (s / (sampleCount - 1)) * durationMs * 0.985 + (s === 0 ? 0 : 120));
    scene.draw(sCtx, st);
    const d = sCtx.getImageData(0, 0, width, height).data;
    let out = s * samplesPerFrame * 4;
    for (let p = 0; p < pixelsTotal; p += stridePx) {
      const j = p * 4;
      sampleBuf[out] = d[j];
      sampleBuf[out + 1] = d[j + 1];
      sampleBuf[out + 2] = d[j + 2];
      sampleBuf[out + 3] = 255;
      out += 4;
    }
    onProgress?.(((s + 1) / sampleCount) * 0.04, 'Building 256-color palette');
    await yieldToMain();
  }
  throwIfAborted(signal);
  const globalPalette = quantize(sampleBuf, 256, { format: 'rgb565' });
  while (globalPalette.length < 256) globalPalette.push(globalPalette[globalPalette.length - 1]);

  for (let i = 0; i < frameCount; i++) {
    throwIfAborted(signal);
    const tMs = (i / fps) * 1000;
    scene.draw(ctx, tMs);
    const imageData = ctx.getImageData(0, 0, width, height);
    const rgba = new Uint8Array(imageData.data); // exact-length fresh buffer (byteOffset = 0)
    const index = applyPalette(rgba, globalPalette, 'rgb565');
    if (i === 0) {
      gif.writeFrame(index, width, height, {
        palette: globalPalette,
        delay: delayMs,
        repeat: 0, // loop forever
        dispose: 1, // keep frame in place (full-frame opaque frames)
        colorDepth: 8,
      });
    } else {
      gif.writeFrame(index, width, height, {
        delay: delayMs,
        dispose: 1,
        colorDepth: 8,
      });
    }

    onProgress?.(((i + 1) / frameCount) * 0.96, 'Quantizing GIF frames');
    if (i % 2 === 0) await yieldToMain();
  }

  throwIfAborted(signal);
  onProgress?.(0.99, 'Writing GIF file');
  gif.finish();
  const bytes = gif.bytes();
  if (!bytes || !bytes.byteLength) throw new Error('GIF encoder produced empty output');
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const blob = new Blob([copy.buffer], { type: 'image/gif' });
  if (!blob.size) throw new Error('GIF blob is empty');
  return { blob, frameCount };
}

/* -------------------------------------------------------------------------- */
/*  Public entry point                                                         */
/* -------------------------------------------------------------------------- */

export async function exportLetterVideo(
  options: ExportLetterVideoOptions,
): Promise<VideoExportResult> {
  const { format, letterConfig, onProgress, signal } = options;
  throwIfAborted(signal);

  const animSpeed = letterConfig
    ? Math.min(2, Math.max(0.5, Number(letterConfig.animationSpeed) || 1))
    : 1;
  const timing = buildLetterTiming({
    isShort: false,
    animSpeed,
    isCustom: true,
  });

  onProgress?.(0, 'Preparing calligraphy fonts');
  const dedFontText = `${letterConfig?.recipientName || ''} ${letterConfig?.senderName || ''} For From إلی إلى من برائے کی جانب سے`.trim();
  const [handImg] = await Promise.all([loadHandImage(), prepareLetterVideoFonts({
    ar: (letterConfig?.lines?.ar || LETTER_DEFAULT_LINES.ar).trim(),
    ur: (letterConfig?.lines?.ur || LETTER_DEFAULT_LINES.ur).trim(),
    en: (letterConfig?.lines?.en || LETTER_DEFAULT_LINES.en).trim(),
  }, dedFontText)]);
  throwIfAborted(signal);

  const spec = buildSceneSpec(letterConfig, timing);
  const scene = createLetterVideoScene(spec, handImg);
  const durationMs = scene.durationMs;
  throwIfAborted(signal);

  if (format === 'gif') {
    const width = 960;
    const height = 540;
    const fps = 20;
    const { blob, frameCount } = await encodeGif({
      scene,
      durationMs,
      fps,
      width,
      height,
      onProgress,
      signal,
    });
    throwIfAborted(signal);
    onProgress?.(1, 'Complete');
    return {
      blob,
      filename: makeFilename('gif', letterConfig),
      mimeType: 'image/gif',
      durationSec: frameCount / fps,
      width,
      height,
      fps,
      format: 'gif',
      method: 'gifenc',
      codecLabel: 'GIF89a (256-color global palette, 20 fps)',
    };
  }

  // MP4 or WebM video (1920x1080 @ 30 fps)
  const width = 1920;
  const height = 1080;
  const fps = 30;
  const frameCount = Math.round((durationMs / 1000) * fps);
  const exactDurationSec = frameCount / fps;

  const vc = document.createElement('canvas');
  vc.width = width;
  vc.height = height;
  const vctx = vc.getContext('2d', { alpha: false });
  if (!vctx) throw new Error('Canvas 2D context unavailable for video export');

  let webCodecsOk = false;
  try {
    if (typeof VideoEncoder !== 'undefined' && typeof VideoFrame !== 'undefined') {
      webCodecsOk = true;
    }
  } catch {
    webCodecsOk = false;
  }

  if (webCodecsOk) {
    try {
      const encoded = await encodeWithWebCodecs({
        kind: format,
        canvas: vc,
        ctx: vctx,
        scene,
        frameCount,
        durationMs,
        fps,
        onProgress,
        signal,
      });
      throwIfAborted(signal);
      onProgress?.(1, 'Complete');
      return {
        blob: encoded.blob,
        filename: makeFilename(format === 'mp4' ? 'mp4' : 'webm', letterConfig),
        mimeType: format === 'mp4' ? 'video/mp4' : 'video/webm',
        durationSec: exactDurationSec,
        width,
        height,
        fps,
        format,
        method: 'webcodecs',
        codecLabel: encoded.codecLabel,
      };
    } catch (err) {
      if (isExportAbortError(err) || signal?.aborted) throw makeAbortError();
      // Non-cancellation failure: fall through to MediaRecorder fallback with honest labelling.
    }
  }

  throwIfAborted(signal);
  onProgress?.(0, 'Using browser MediaRecorder fallback');
  const rec = await encodeWithMediaRecorder({
    kind: format,
    canvas: vc,
    ctx: vctx,
    scene,
    durationMs,
    fps,
    onProgress,
    signal,
  });
  throwIfAborted(signal);
  const ext = rec.mimeType.toLowerCase().includes('webm') ? 'webm' : 'mp4';
  onProgress?.(1, 'Complete');
  return {
    blob: rec.blob,
    filename: makeFilename(ext, letterConfig),
    mimeType: rec.mimeType,
    durationSec: Math.round((durationMs / 1000) * 100) / 100,
    width,
    height,
    fps,
    format: ext === 'webm' ? 'webm' : format === 'mp4' ? 'mp4' : 'webm',
    method: 'mediarecorder',
    codecLabel: rec.codecLabel,
  };
}
