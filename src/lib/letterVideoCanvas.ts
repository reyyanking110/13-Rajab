/**
 * Offline 2D-canvas renderer for the Royal Letter animated video.
 *
 * Every frame is a pure function of video time tMs measured from the start of the file:
 *   0 .. s1HoldMs (LETTER_VIDEO_S1_HOLD_MS) : Scene 1 pristine sealed hold — ivory envelope,
 *        intact metallic gold wax seal on flap tip, ornament, sealedTitle and gold 'Open Letter' pill.
 *   After s1HoldMs, sequence time t = tMs - s1HoldMs runs from the Open Letter click (0 ms):
 *   Scene 1 -> 2 : wax seal breaking (first ~440ms) + hinged flap lifting (from tFlapOpen)
 *   Scene 3      : tri-fold letter sliding up out of pocket and unfolding into a seamless sheet
 *   Scene 4      : blank parchment (NO flash), then the 3 greeting strings written once each
 *                  right-to-left for Arabic & Urdu and left-to-right for English, revealed with a
 *                  geometric clip while hand-pen.webp's nib sits exactly on the ink frontier.
 *                  Full strings are always drawn in one fillText call with direction set —
 *                  Arabic/Urdu joining & harakat are NEVER broken by per-letter splitting.
 *   Scene 5      : clean hold (hand removed), gold ornament + domain below the parchment.
 */
import type { EventThemeId, MotifId } from '../types/platform';
import { getPalette, type ThemePalette } from '../data/themes';
import {
  BASE_LETTER_LINES,
  HAND_IMG_ASPECT,
  LETTER_DEFAULT_LINES,
  NIB_IMG_X,
  NIB_IMG_Y,
  clamp01,
  computeDedicationSpec,
  dedicationFontShorthand,
  computeHandFrame,
  computeLetterLayout,
  easeInOutCubic,
  easeLuxury,
  fontShorthandFor,
  lerp,
  type LetterTiming,
  type LineMeasure,
} from './letterTimeline';

export const VIDEO_VW = 1920;
export const VIDEO_VH = 1080;
/* Exact 1920×1080 stage geometry — identical to the live DOM letter on a 1920×1080 screen */
const STAGE = computeLetterLayout(VIDEO_VW, VIDEO_VH);
export const VIDEO_PAPER_W = STAGE.paperW; // 648
export const VIDEO_PAPER_H = STAGE.paperH; // 596
export const VIDEO_PAPER_LEFT = (VIDEO_VW - VIDEO_PAPER_W) / 2; // 636
export const VIDEO_PAPER_TOP = STAGE.letterCenterY - VIDEO_PAPER_H / 2; // 234 (paper bottom = 830)
export const VIDEO_HAND_W = STAGE.handW; // 430
/** Pristine Scene 1 hold at the start of every exported video before wax breaks */
export const LETTER_VIDEO_S1_HOLD_MS = 1600;
const ENV_W = STAGE.envW; // 620
const ENV_H = STAGE.envH; // 384
const ENV_HINGE_FLAP_H = (ENV_H * 178.56) / 372; // 184.32
const ENV_CLOSED_CENTER_Y = STAGE.env1CenterY; // 444
const ENV_SLIDE_CENTER_Y = STAGE.envOutCenterY; // 536
const ENV_UNFOLD_END_CENTER_Y = STAGE.envOutCenterY + Math.round(STAGE.vh * 0.06); // 601
const ENV_INIT_PACKET_CY = STAGE.env1CenterY + STAGE.packetInOffsetY; // 452
const HOVER_CENTER_Y = STAGE.hoverCenterY; // 273
const FINAL_PAPER_CENTER_Y = STAGE.letterCenterY; // 532
const PKT_SCALE = STAGE.packetScale; // ~0.858
export const VIDEO_HAND_SRC = '/images/hand-pen.webp';

export interface LetterVideoTypography {
  arScale?: number;
  urScale?: number;
  enScale?: number;
  lineHeightScale?: number;
}

export interface LetterVideoSpec {
  lines: { ar: string; ur: string; en: string };
  theme: EventThemeId;
  motif: MotifId;
  sealedTitle: string;
  calligraphyAr: string;
  showMotes: boolean;
  shareUrl: string;
  typography: LetterVideoTypography;
  timing: LetterTiming;
  recipientName?: string;
  senderName?: string;
  personalLang?: 'ar' | 'ur' | 'en';
}

export interface LetterVideoScene {
  /** Draws frame for video time tMs (ms from start of exported file, including S1 hold) */
  draw(ctx: CanvasRenderingContext2D, tMs: number): void;
  measureCanvasTextCheck(): boolean;
  /** Total video length in ms (S1 sealed hold + full sequence through S5 clean hold) */
  durationMs: number;
  /** Duration in ms of the pristine sealed Scene 1 hold at the start of the video */
  s1HoldMs: number;
}

/* -------------------------------------------------------------------------- */
/*  Asset preloading (fonts + hand cutout)                                      */
/* -------------------------------------------------------------------------- */

function withTimeout<T>(p: Promise<T>, ms: number, fallback: T): Promise<T> {
  return new Promise((resolve) => {
    const id = window.setTimeout(() => resolve(fallback), ms);
    p.then(
      (v) => {
        window.clearTimeout(id);
        resolve(v);
      },
      () => {
        window.clearTimeout(id);
        resolve(fallback);
      },
    );
  });
}

export function loadHandImage(): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.decoding = 'sync';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = VIDEO_HAND_SRC;
  });
}

export async function prepareLetterVideoFonts(
  lines: { ar: string; ur: string; en: string },
  dedicationText?: string,
): Promise<void> {
  if (typeof document === 'undefined' || !document.fonts) return;
  const arText = lines.ar || LETTER_DEFAULT_LINES.ar;
  const urText = lines.ur || LETTER_DEFAULT_LINES.ur;
  const enText = lines.en || LETTER_DEFAULT_LINES.en;
  const dedText = (dedicationText || '').trim() || 'For A Friend From Your Loved Ones';
  await withTimeout(
    Promise.all([
      document.fonts.load('700 64px "Amiri"', arText).catch(() => []),
      document.fonts.load('400 48px "Noto Nastaliq Urdu"', urText).catch(() => []),
      document.fonts
        .load('italic 600 60px "Cormorant Garamond Variable"', enText)
        .catch(() => []),
      document.fonts.load('500 45px "Cormorant Garamond Variable"', 'A Special Message Awaits You').catch(() => []),
      document.fonts.load('700 22px "Cormorant Garamond Variable"', 'Open Letter').catch(() => []),
      document.fonts.load('600 40px "Cinzel Variable"', 'Royal Letter').catch(() => []),
      document.fonts.load('500 24px "Manrope Variable"', 'https://').catch(() => []),
      document.fonts.load('600 32px "Manrope Variable"', dedText).catch(() => []),
    ]).then(() => document.fonts.ready),
    9000,
    undefined,
  );
}

/* -------------------------------------------------------------------------- */
/*  Small geometry helpers                                                      */
/* -------------------------------------------------------------------------- */

function makeCanvas(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
}

function roundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  ctx.lineTo(x + rr, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
  ctx.lineTo(x, y + rr);
  ctx.quadraticCurveTo(x, y, x + rr, y);
  ctx.closePath();
}

function polyToPath2D(points: number[][]): Path2D {
  const p = new Path2D();
  points.forEach(([x, y], i) => {
    if (i === 0) p.moveTo(x, y);
    else p.lineTo(x, y);
  });
  p.closePath();
  return p;
}

function drawKhatamMark(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  color: string | CanvasGradient,
  opacity: number,
  strokeWidth: number,
) {
  const half = r * 0.74;
  ctx.save();
  ctx.globalAlpha *= opacity;
  ctx.strokeStyle = color;
  ctx.lineWidth = strokeWidth;
  for (const deg of [0, 45]) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((deg * Math.PI) / 180);
    ctx.strokeRect(-half, -half, half * 2, half * 2);
    ctx.restore();
  }
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.24, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawMotifEmblem(
  ctx: CanvasRenderingContext2D,
  motif: MotifId,
  cx: number,
  cy: number,
  size: number,
) {
  ctx.save();
  ctx.translate(cx - size / 2, cy - size / 2);
  ctx.scale(size / 120, size / 120);

  const grad = ctx.createLinearGradient(20, 10, 100, 110);
  grad.addColorStop(0, '#E4C56E');
  grad.addColorStop(0.48, '#B8892D');
  grad.addColorStop(1, '#D7B457');

  if (motif === 'shamsa') {
    const petal = new Path2D('M60 9 C66 25 66 35 60 44 C54 35 54 25 60 9 Z');
    ctx.strokeStyle = grad;
    ctx.lineWidth = 1.25;
    for (let i = 0; i < 16; i++) {
      ctx.save();
      ctx.translate(60, 60);
      ctx.rotate((i * 22.5 * Math.PI) / 180);
      ctx.translate(-60, -60);
      ctx.stroke(petal);
      ctx.restore();
    }
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(60, 60, 40, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 0.7;
    ctx.globalAlpha = 0.7;
    ctx.beginPath();
    ctx.arc(60, 60, 34, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
    drawKhatamMark(ctx, 60, 60, 23, grad, 1, 1.5);
    ctx.fillStyle = '#0B3B2A';
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.arc(60, 60, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(60, 60, 2, 0, Math.PI * 2);
    ctx.fill();
  } else if (motif === 'khatam') {
    ctx.strokeStyle = '#B8892D';
    ctx.lineWidth = 1.2;
    ctx.globalAlpha = 0.65;
    ctx.beginPath();
    ctx.arc(60, 60, 52, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 0.8;
    ctx.globalAlpha = 0.5;
    ctx.beginPath();
    ctx.arc(60, 60, 44, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
    drawKhatamMark(ctx, 60, 60, 34, '#B8892D', 1, 2.2);
    ctx.fillStyle = '#0B3B2A';
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.arc(60, 60, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#B8892D';
    ctx.beginPath();
    ctx.arc(60, 60, 3.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (motif === 'star12') {
    const pts: [number, number][] = [];
    for (let i = 0; i < 24; i++) {
      const r = i % 2 === 0 ? 48 : 31;
      const a = (i * 15 * Math.PI) / 180;
      pts.push([60 + r * Math.sin(a), 60 - r * Math.cos(a)]);
    }
    ctx.strokeStyle = '#B8892D';
    ctx.lineWidth = 1;
    ctx.globalAlpha = 0.55;
    ctx.beginPath();
    ctx.arc(60, 60, 53, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.lineWidth = 1.8;
    ctx.lineJoin = 'round';
    ctx.stroke(polyToPath2D(pts));
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(60, 60, 9, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#B8892D';
    ctx.beginPath();
    ctx.arc(60, 60, 3, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.strokeStyle = '#B8892D';
    ctx.lineWidth = 1.4;
    ctx.globalAlpha = 0.9;
    ctx.strokeRect(30, 30, 60, 60);
    ctx.save();
    ctx.translate(60, 60);
    ctx.rotate(Math.PI / 4);
    ctx.strokeRect(-30, -30, 60, 60);
    ctx.restore();
    ctx.strokeRect(42, 42, 36, 36);
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#B8892D';
    ctx.beginPath();
    ctx.arc(60, 60, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawCornerFlourish(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  boxSize: number,
  rotateDeg: number,
) {
  ctx.save();
  ctx.translate(x + boxSize / 2, y + boxSize / 2);
  ctx.rotate((rotateDeg * Math.PI) / 180);
  ctx.scale(boxSize / 72, boxSize / 72);
  ctx.translate(-36, -36);

  ctx.strokeStyle = '#B78A2F';
  ctx.lineCap = 'round';
  ctx.lineWidth = 1.6;
  ctx.globalAlpha = 0.85;
  ctx.beginPath();
  ctx.moveTo(4, 52);
  ctx.bezierCurveTo(4, 22, 22, 4, 52, 4);
  ctx.stroke();

  ctx.lineWidth = 0.9;
  ctx.globalAlpha = 0.65;
  ctx.beginPath();
  ctx.moveTo(10, 48);
  ctx.bezierCurveTo(10, 28, 28, 10, 48, 10);
  ctx.stroke();

  ctx.lineWidth = 1.1;
  ctx.globalAlpha = 0.8;
  ctx.beginPath();
  ctx.moveTo(10, 26);
  ctx.bezierCurveTo(18, 26, 26, 18, 26, 10);
  ctx.stroke();

  ctx.lineWidth = 0.9;
  ctx.globalAlpha = 0.55;
  ctx.beginPath();
  ctx.moveTo(14, 40);
  ctx.bezierCurveTo(22, 36, 30, 28, 34, 14);
  ctx.stroke();

  ctx.globalAlpha = 0.8;
  ctx.fillStyle = '#B78A2F';
  ctx.fill(polyToPath2D([
    [12, 12],
    [18, 18],
    [12, 24],
    [6, 18],
  ]));
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#C89B3C';
  for (const [cx, cy] of [
    [30, 12],
    [12, 30],
  ]) {
    ctx.beginPath();
    ctx.arc(cx, cy, 2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function makeBrocadePatternCanvas(): HTMLCanvasElement {
  const c = makeCanvas(80, 80);
  const g = c.getContext('2d')!;
  g.strokeStyle = '#D4AF37';
  g.fillStyle = '#D4AF37';
  g.lineWidth = 1.4;
  for (const [ox, oy] of [
    [0, 0],
    [40, 0],
    [0, 40],
    [40, 40],
  ]) {
    g.globalAlpha = 0.26;
    g.save();
    g.translate(ox + 20, oy + 20);
    g.strokeRect(-8, -8, 16, 16);
    g.rotate(Math.PI / 4);
    g.strokeRect(-8, -8, 16, 16);
    g.restore();
    g.globalAlpha = 0.26;
    g.beginPath();
    g.arc(ox + 20, oy + 20, 2.2, 0, Math.PI * 2);
    g.fill();
    g.beginPath();
    g.moveTo(ox, oy + 20);
    g.lineTo(ox + 7, oy + 20);
    g.moveTo(ox + 33, oy + 20);
    g.lineTo(ox + 40, oy + 20);
    g.moveTo(ox + 20, oy);
    g.lineTo(ox + 20, oy + 7);
    g.moveTo(ox + 20, oy + 33);
    g.lineTo(ox + 20, oy + 40);
    g.stroke();
  }
  return g.canvas;
}

/* -------------------------------------------------------------------------- */
/*  Typography & sheet layout (computed once fonts are loaded)                  */
/* -------------------------------------------------------------------------- */

interface VideoLineLayout {
  key: 'ar' | 'ur' | 'en';
  text: string;
  lang: 'ar' | 'ur' | 'en';
  dir: 'rtl' | 'ltr';
  fontSize: number;
  lineBoxH: number;
  lineTopLocal: number;
  baselineFromTop: number;
  baselineYLocal: number;
  wText: number;
  inkLeftLocal: number;
}

interface VideoDedicationLayout {
  has: boolean;
  fontSize: number;
  centerYLocal: number;
  items: Array<{ kind: 'text' | 'sep'; text: string; dir: 'rtl' | 'ltr'; xLocal: number; width: number }>;
}

interface VideoSheetLayout {
  lines: [VideoLineLayout, VideoLineLayout, VideoLineLayout];
  emblemSize: number;
  emblemCenterYLocal: number;
  dividerCenterYLocal: number;
  dividerW: number;
  dedication: VideoDedicationLayout;
  sideFrameInset: number;
  innerHairlineInset: number;
  measures: LineMeasure[];
  handSpace: { paperRight: number; paperBottom: number; handW: number; isShort: boolean };
}

function makeBezierEase(x1: number, y1: number, x2: number, y2: number): (t: number) => number {
  const cx = 3 * x1;
  const bx = 3 * (x2 - x1) - cx;
  const ax = 1 - cx - bx;
  const cy = 3 * y1;
  const by = 3 * (y2 - y1) - cy;
  const ay = 1 - cy - by;
  const sx = (u: number) => ((ax * u + bx) * u + cx) * u;
  const sy = (u: number) => ((ay * u + by) * u + cy) * u;
  const dx = (u: number) => (3 * ax * u + 2 * bx) * u + cx;
  return (tRaw: number) => {
    const t = clamp01(tRaw);
    if (t === 0 || t === 1) return t;
    let u = t;
    for (let i = 0; i < 8; i++) {
      const err = sx(u) - t;
      if (Math.abs(err) < 1e-6) break;
      const d = dx(u);
      if (Math.abs(d) < 1e-6) break;
      u = clamp01(u - err / d);
    }
    if (Math.abs(sx(u) - t) > 1e-4) {
      let lo = 0;
      let hi = 1;
      u = t;
      for (let i = 0; i < 20; i++) {
        const v = sx(u);
        if (Math.abs(v - t) < 1e-6) break;
        if (v < t) lo = u;
        else hi = u;
        u = (lo + hi) / 2;
      }
    }
    return sy(u);
  };
}

const EASE_FLAP = makeBezierEase(0.55, 0.04, 0.22, 1);
const EASE_ROTOR = makeBezierEase(0.2, 0.88, 0.24, 1);

function measureAdvance(ctx: CanvasRenderingContext2D, font: string, dir: 'rtl' | 'ltr', text: string): number {
  ctx.save();
  ctx.font = font;
  ctx.direction = dir;
  ctx.textAlign = 'center';
  const w = ctx.measureText(text).width;
  ctx.restore();
  return w;
}

function computeVideoSheetLayout(
  ctx: CanvasRenderingContext2D,
  spec: LetterVideoSpec,
): VideoSheetLayout {
  const PW = VIDEO_PAPER_W; // 648
  const PH = VIDEO_PAPER_H; // 596
  const sideFrameInset = 14;
  const innerHairlineInset = 22;
  const hairClear = 28;
  const usableW = Math.max(70, Math.min(PW * 0.96 - 8, PW - innerHairlineInset * 2 - hairClear * 2)); // 548

  const hasCustomTypography = spec.typography != null && (
    spec.typography.arScale !== undefined ||
    spec.typography.urScale !== undefined ||
    spec.typography.enScale !== undefined ||
    spec.typography.lineHeightScale !== undefined
  );
  const arScale = spec.typography.arScale ?? 1;
  const urScale = spec.typography.urScale ?? 1;
  const enScale = spec.typography.enScale ?? 1;
  const lhScale = hasCustomTypography ? (spec.typography.lineHeightScale ?? 1) : 1;

  const texts = [spec.lines.ar, spec.lines.ur, spec.lines.en] as const;
  const dirs: Array<'rtl' | 'ltr'> = ['rtl', 'rtl', 'ltr'];
  const keys: Array<'ar' | 'ur' | 'en'> = ['ar', 'ur', 'en'];
  const lhs: [number, number, number] = [
    BASE_LETTER_LINES[0].lineHeight * (hasCustomTypography ? lhScale : 1),
    BASE_LETTER_LINES[1].lineHeight * (hasCustomTypography ? lhScale : 1),
    BASE_LETTER_LINES[2].lineHeight * (hasCustomTypography ? lhScale : 1),
  ];
  const scales = [arScale, urScale, enScale];

  const rawCaps = BASE_LETTER_LINES.map(
    (b, i) => Math.min(b.capMax, PW * b.capFactor) * scales[i],
  );

  let sizes = rawCaps.map((cap, i) => {
    const text = texts[i];
    if (!text) return cap;
    const nat = measureAdvance(ctx, fontShorthandFor(keys[i], cap), dirs[i], text);
    let fs = nat > usableW && nat > 0 ? (cap * usableW) / nat : cap;
    for (let k = 0; k < 12; k++) {
      const wNow = measureAdvance(ctx, fontShorthandFor(keys[i], fs), dirs[i], text);
      if (wNow <= usableW || fs <= 6) break;
      fs = Math.floor((fs * usableW * 0.992) / wNow * 5) / 5;
    }
    return Math.floor(fs * 10) / 10;
  });

  const emblemSize = 52;
  const emblemMarginBottom = 16;
  const emblemBlockH = emblemSize + emblemMarginBottom; // 68
  const divMarginTop = 22;
  const divSvgH = 24;
  const divMarginBottom = 14;
  const divBlockH = divMarginTop + divSvgH + divMarginBottom; // 60

  const dedSpec = computeDedicationSpec(
    {
      recipientName: spec.recipientName,
      senderName: spec.senderName,
      personalLang: spec.personalLang,
    },
    { isCompact: false, isShort: false }, // 1920x1080 video matches desktop DOM (isCompact=false, isShort=false)
  );

  const availInnerH = (PH - Math.round(PW * 0.09)) * 0.96;
  const sumLines = () => sizes[0] * lhs[0] + sizes[1] * lhs[1] + sizes[2] * lhs[2];
  let totalStackH = emblemBlockH + divBlockH + dedSpec.totalH + sumLines();
  if (totalStackH > availInnerH && totalStackH > 0) {
    const factor = Math.max(0.5, availInnerH / totalStackH);
    sizes = sizes.map((s) => Math.floor(s * factor * 10) / 10);
    totalStackH = emblemBlockH + divBlockH + dedSpec.totalH + sumLines();
  }

  const startY = (PH - totalStackH) / 2;
  const emblemCenterYLocal = startY + emblemSize / 2;
  const line0Top = startY + emblemBlockH;
  const lineBoxH0 = sizes[0] * lhs[0];
  const line1Top = line0Top + lineBoxH0;
  const lineBoxH1 = sizes[1] * lhs[1];
  const dividerTopLocal = line1Top + lineBoxH1 + divMarginTop;
  const line2Top = line1Top + lineBoxH1 + divBlockH;
  const lineBoxH2 = sizes[2] * lhs[2];
  const dividerCenterYLocal = dividerTopLocal + divSvgH / 2;

  // Dedication block sits directly below the English line box (mirrors DOM .rl-dedication order in .rl-lines)
  let dedication: VideoDedicationLayout = {
    has: false,
    fontSize: dedSpec.baseFontSize,
    centerYLocal: 0,
    items: [],
  };
  if (dedSpec.hasDedication && dedSpec.segments.length > 0) {
    const dedTopLocal = line2Top + lineBoxH2 + dedSpec.marginTop;
    const centerYLocal = dedTopLocal + dedSpec.boxH / 2;
    let dfs = dedSpec.baseFontSize;
    const measureItems = (fontSize: number) => {
      const out: Array<{ kind: 'text' | 'sep'; text: string; dir: 'rtl' | 'ltr'; width: number }> = [];
      dedSpec.segments.forEach((seg, idx) => {
        if (idx > 0) {
          out.push({ kind: 'sep', text: '', dir: 'ltr', width: dedSpec.sepSize });
        }
        out.push({
          kind: 'text',
          text: seg.text,
          dir: seg.dir,
          width: measureAdvance(ctx, dedicationFontShorthand(fontSize), seg.dir, seg.text),
        });
      });
      return out;
    };
    let measured = measureItems(dfs);
    let sumW = measured.reduce((acc, it) => acc + it.width, 0);
    const gapsW = dedSpec.gap * Math.max(0, measured.length - 1);
    if (sumW + gapsW > usableW && sumW > 0) {
      dfs = Math.max(7, Math.floor(dfs * (usableW - gapsW) / sumW * 10) / 10);
      measured = measureItems(dfs);
      sumW = measured.reduce((acc, it) => acc + it.width, 0);
    }
    const totalDedW = sumW + gapsW;
    let cursorX = PW / 2 - totalDedW / 2;
    const items = measured.map((it) => {
      const placed = { kind: it.kind, text: it.text, dir: it.dir, xLocal: cursorX, width: it.width };
      cursorX += it.width + dedSpec.gap;
      return placed;
    });
    dedication = { has: true, fontSize: dfs, centerYLocal, items };
  }

  const rawInfos = [
    { lineTopLocal: line0Top, lineBoxH: lineBoxH0 },
    { lineTopLocal: line1Top, lineBoxH: lineBoxH1 },
    { lineTopLocal: line2Top, lineBoxH: sizes[2] * lhs[2] },
  ];

  const linesWithMetrics: VideoLineLayout[] = rawInfos.map((r, i) => {
    const text = texts[i];
    const fontSize = sizes[i];
    const lineBoxH = r.lineBoxH;
    ctx.save();
    ctx.font = fontShorthandFor(keys[i], fontSize);
    ctx.direction = dirs[i];
    ctx.textAlign = 'center';
    const m = ctx.measureText(text);
    ctx.restore();
    const fbAsc = m.fontBoundingBoxAscent || fontSize * 1.1;
    const fbDesc = m.fontBoundingBoxDescent || fontSize * 0.35;
    const baselineFromTop =
      fbAsc + fbDesc > 0
        ? (lineBoxH - (fbAsc + fbDesc)) / 2 + fbAsc
        : lineBoxH * 0.65;
    const wText = m.width;
    return {
      key: keys[i],
      text,
      lang: keys[i] === 'ar' ? 'ar' : keys[i] === 'ur' ? 'ur' : 'en',
      dir: dirs[i],
      fontSize,
      lineBoxH,
      lineTopLocal: r.lineTopLocal,
      wText,
      inkLeftLocal: PW / 2 - wText / 2,
      baselineFromTop,
      baselineYLocal: r.lineTopLocal + baselineFromTop,
    };
  });

  const measures: LineMeasure[] = linesWithMetrics.map((l) => {
    const left = VIDEO_PAPER_LEFT + l.inkLeftLocal;
    const top = VIDEO_PAPER_TOP + l.lineTopLocal;
    return {
      left,
      right: left + l.wText,
      w: l.wText,
      top,
      h: l.lineBoxH,
      nibY: top + l.baselineFromTop,
      baselineFromTop: l.baselineFromTop,
      dir: l.dir,
      key: l.key,
      fontSize: l.fontSize,
    };
  });

  return {
    lines: linesWithMetrics as [VideoLineLayout, VideoLineLayout, VideoLineLayout],
    emblemSize,
    emblemCenterYLocal,
    dividerCenterYLocal,
    dividerW: Math.round(Math.min(PW * 0.44, 210)),
    dedication,
    sideFrameInset,
    innerHairlineInset,
    measures,
    handSpace: {
      paperRight: VIDEO_PAPER_LEFT + PW,
      paperBottom: VIDEO_PAPER_TOP + PH,
      handW: VIDEO_HAND_W,
      isShort: false,
    },
  };
}

/* -------------------------------------------------------------------------- */
/*  Pre-rendered layers (offscreen canvases built once per export)              */
/* -------------------------------------------------------------------------- */

interface StaticLayers {
  bg: HTMLCanvasElement;
  envBack: HTMLCanvasElement;
  pocket: HTMLCanvasElement;
  flapOuter: HTMLCanvasElement;
  flapInner: HTMLCanvasElement;
  wax: HTMLCanvasElement;
  paperBase: HTMLCanvasElement;
  paperPlain: HTMLCanvasElement;
}

function buildLayers(spec: LetterVideoSpec, pal: ThemePalette, L: VideoSheetLayout): StaticLayers {
  // 1. Room background (1920x1080)
  const bg = makeCanvas(VIDEO_VW, VIDEO_VH);
  {
    const g = bg.getContext('2d')!;
    const rg = g.createRadialGradient(VIDEO_VW * 0.5, VIDEO_VH * 0.42, 30, VIDEO_VW * 0.5, VIDEO_VH * 0.42, VIDEO_VW * 0.56);
    rg.addColorStop(0, pal.roomCssVars['--rl-room-core']);
    rg.addColorStop(0.52, pal.roomCssVars['--rl-room-mid']);
    rg.addColorStop(1, pal.roomCssVars['--rl-room-outer']);
    g.fillStyle = rg;
    g.fillRect(0, 0, VIDEO_VW, VIDEO_VH);

    // Soft golden candlelight halo
    const glow = g.createRadialGradient(VIDEO_VW * 0.5, VIDEO_VH * 0.45, 20, VIDEO_VW * 0.5, VIDEO_VH * 0.45, 760);
    glow.addColorStop(0, 'rgba(236, 198, 104, 0.14)');
    glow.addColorStop(0.42, 'rgba(196, 148, 54, 0.06)');
    glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    g.fillStyle = glow;
    g.fillRect(0, 0, VIDEO_VW, VIDEO_VH);

    // Subtle geometric lattice tile in side background (low contrast)
    const tile = makeCanvas(96, 96);
    const tg = tile.getContext('2d')!;
    tg.strokeStyle = '#d4af37';
    tg.lineWidth = 1;
    tg.globalAlpha = 0.08;
    tg.save();
    tg.translate(48, 48);
    tg.strokeRect(-20, -20, 40, 40);
    tg.rotate(Math.PI / 4);
    tg.strokeRect(-20, -20, 40, 40);
    tg.restore();
    tg.globalAlpha = 0.1;
    tg.beginPath();
    tg.arc(48, 48, 3, 0, Math.PI * 2);
    tg.stroke();
    const pat = g.createPattern(tile, 'repeat');
    if (pat) {
      g.fillStyle = pat;
      g.fillRect(0, 0, VIDEO_VW, VIDEO_VH);
    }

    // Vignette
    const vg = g.createRadialGradient(VIDEO_VW / 2, VIDEO_VH / 2, VIDEO_VH * 0.36, VIDEO_VW / 2, VIDEO_VH / 2, VIDEO_VW * 0.62);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(0, 8, 5, 0.78)');
    g.fillStyle = vg;
    g.fillRect(0, 0, VIDEO_VW, VIDEO_VH);
  }

  // Envelope layers share the module-level ENV_W / ENV_H constants
  const brocade = makeBrocadePatternCanvas();

  // 2. Envelope back (drawn in 600x372 viewBox space -> exact DOM SVG geometry)
  const envBack = makeCanvas(ENV_W, ENV_H);
  {
    const g = envBack.getContext('2d')!;
    g.scale(ENV_W / 600, ENV_H / 372);
    roundedRectPath(g, 0, 0, 600, 372, 10);
    const rim = g.createLinearGradient(0, 0, 0, 372);
    rim.addColorStop(0, '#EFE5CE');
    rim.addColorStop(1, '#DCCDA9');
    g.fillStyle = rim;
    g.fill();

    roundedRectPath(g, 5, 5, 590, 362, 7);
    g.save();
    g.clip();
    const ir = g.createRadialGradient(300, 152, 10, 300, 156, 360);
    ir.addColorStop(0, pal.innerStops[0]);
    ir.addColorStop(0.68, pal.innerStops[1]);
    ir.addColorStop(1, pal.innerStops[2]);
    g.fillStyle = ir;
    g.fillRect(5, 5, 590, 362);
    g.restore();

    // Brocade pattern clipped to inner rounded rect (pattern drawn in device space -> draw pattern on separate tile canvas then clip fill)
    const innerFill = makeCanvas(590, 362);
    {
      const ig = innerFill.getContext('2d')!;
      ig.drawImage(envBack, 5 * (ENV_W / 600), 5 * (ENV_H / 372), 590 * (ENV_W / 600), 362 * (ENV_H / 372), 0, 0, 590, 362);
      const pat = ig.createPattern(brocade, 'repeat');
      if (pat) {
        ig.fillStyle = pat;
        ig.globalAlpha = 0.85;
        ig.fillRect(0, 0, 590, 362);
      }
    }
    g.save();
    roundedRectPath(g, 5, 5, 590, 362, 7);
    g.clip();
    g.drawImage(innerFill, 5, 5, 590, 362);
    g.restore();
    roundedRectPath(g, 5, 5, 590, 362, 7);
    g.strokeStyle = 'rgba(212,175,55,0.28)';
    g.lineWidth = 1;
    g.stroke();
  }

  // 3. Front pocket (600x372 viewBox)
  const pocket = makeCanvas(ENV_W, ENV_H);
  {
    const g = pocket.getContext('2d')!;
    g.scale(ENV_W / 600, ENV_H / 372);
    const pocketShape = polyToPath2D([
      [0, 0],
      [300, 178.56],
      [600, 0],
      [600, 372],
      [0, 372],
    ]);
    g.save();
    g.clip(pocketShape);
    const pg = g.createLinearGradient(0.1 * 600, 0, 0.85 * 600, 372);
    pg.addColorStop(0, pal.pocketStops[0]);
    pg.addColorStop(0.45, pal.pocketStops[1]);
    pg.addColorStop(1, pal.pocketStops[2]);
    g.fillStyle = pg;
    g.fillRect(0, 0, 600, 372);

    // Side soft shading along V fold
    const shadeL = g.createLinearGradient(0, 0, 300, 178.56);
    shadeL.addColorStop(0, 'rgba(159,133,81,0.20)');
    shadeL.addColorStop(1, 'rgba(159,133,81,0.02)');
    g.fillStyle = shadeL;
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(300, 178.56);
    g.lineTo(0, 372);
    g.closePath();
    g.fill();

    g.strokeStyle = pal.pocketGoldStops[1];
    g.globalAlpha = 0.85;
    g.lineWidth = 1.6;
    g.strokeRect(18, 18, 564, 336);
    g.globalAlpha = 0.5;
    g.lineWidth = 0.8;
    g.strokeRect(25, 25, 550, 322);
    g.globalAlpha = 1;

    drawKhatamMark(g, 44, 320, 15, pal.pocketGoldStops[0], 0.7, 1.1);
    drawKhatamMark(g, 556, 320, 15, pal.pocketGoldStops[0], 0.7, 1.1);
    drawKhatamMark(g, 300, 265, 52, '#B8892D', 0.08, 1.2);
    g.restore();

    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(300, 178.56);
    g.lineTo(600, 0);
    g.strokeStyle = '#B8882E';
    g.lineWidth = 2.2;
    g.globalAlpha = 0.55;
    g.stroke();
    g.beginPath();
    g.moveTo(0, 2);
    g.lineTo(300, 181);
    g.lineTo(600, 2);
    g.strokeStyle = '#F4DFA4';
    g.lineWidth = 1;
    g.globalAlpha = 0.85;
    g.stroke();
    g.globalAlpha = 1;

    // Optional pocket calligraphy (matches DOM .rl-env-callig at top: 62% inside V-collar)
    if (spec.calligraphyAr.trim()) {
      g.save();
      g.scale(ENV_W / 600, ENV_H / 372);
      const fsVb = (Math.max(16, Math.round(ENV_W * 0.048)) / ENV_W) * 600;
      g.direction = 'rtl';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.font = `700 ${fsVb.toFixed(2)}px "Amiri", serif`;
      g.fillStyle = '#7B5B18';
      g.shadowColor = 'rgba(255, 252, 242, 0.7)';
      g.shadowOffsetY = 1;
      g.shadowBlur = 0;
      g.fillText(spec.calligraphyAr.trim(), 300, 246, 456);
      g.restore();
    }
  }

  // 4. Flap faces (viewBox 0 0 600 178.56)
  const FW = ENV_W;
  const FH = Math.round((ENV_H * 178.56) / 372);
  const flapOuter = makeCanvas(FW, FH);
  {
    const g = flapOuter.getContext('2d')!;
    g.scale(FW / 600, FH / 178.56);
    const tri = polyToPath2D([
      [0, 0],
      [600, 0],
      [300, 178.56],
    ]);
    const fg = g.createLinearGradient(0, 0, 120, 178.56);
    fg.addColorStop(0, pal.flapStops[0]);
    fg.addColorStop(0.52, pal.flapStops[1]);
    fg.addColorStop(1, pal.flapStops[2]);
    g.fillStyle = fg;
    g.fill(tri);

    const gg = g.createLinearGradient(0, 0, 120, 178.56);
    gg.addColorStop(0, pal.flapGoldStops[0]);
    gg.addColorStop(0.5, pal.flapGoldStops[1]);
    gg.addColorStop(1, pal.flapGoldStops[2]);
    g.strokeStyle = gg;
    g.lineWidth = 1.5;
    g.stroke(polyToPath2D([
      [16, 4],
      [300, 170],
      [584, 4],
    ]));
  }

  const flapInner = makeCanvas(FW, FH);
  {
    const g = flapInner.getContext('2d')!;
    g.scale(FW / 600, FH / 178.56);
    const tri = polyToPath2D([
      [0, 0],
      [600, 0],
      [300, 178.56],
    ]);
    g.save();
    g.clip(tri);
    const ir = g.createRadialGradient(300, 40, 8, 300, 60, 340);
    ir.addColorStop(0, pal.innerStops[0]);
    ir.addColorStop(0.6, pal.innerStops[1]);
    ir.addColorStop(1, pal.innerStops[2]);
    g.fillStyle = ir;
    g.fillRect(0, 0, 600, 178.56);

    const innerFill = makeCanvas(FW, FH);
    const ig = innerFill.getContext('2d')!;
    const pat = ig.createPattern(brocade, 'repeat');
    if (pat) {
      ig.fillStyle = pat;
      ig.globalAlpha = 0.85;
      ig.fillRect(0, 0, FW, FH);
    }
    g.save();
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.drawImage(innerFill, 0, 0, FW, FH);
    g.restore();
    g.restore();

    g.strokeStyle = '#D8B356';
    g.lineWidth = 1.6;
    g.globalAlpha = 0.8;
    g.stroke(polyToPath2D([
      [12, 4],
      [300, 171],
      [588, 4],
    ]));
    g.globalAlpha = 1;
  }

  // 5. Wax seal (drawn at 280px square for detail, rendered scaled when needed)
  const WS = 280;
  const wax = makeCanvas(WS, WS);
  {
    const g = wax.getContext('2d')!;
    g.scale(WS / 120, WS / 120);
    const puddle = new Path2D(
      'M60 5 C71 4 80 8 89 13 C100 19 109 29 112 41 C116 53 115 65 110 77 C105 89 97 102 84 108 C72 114 57 116 44 112 C30 109 17 102 10 89 C4 77 4 62 7 49 C10 35 17 22 30 14 C40 8 49 6 60 5 Z',
    );
    g.save();
    g.shadowColor = 'rgba(26, 18, 4, 0.5)';
    g.shadowBlur = 14;
    g.shadowOffsetY = 10;
    const wb = g.createRadialGradient(60 * 0.34, 60 * 0.28, 4, 60, 60, 68);
    pal.waxStops.forEach((c, i) => wb.addColorStop(i * 0.25, c));
    g.fillStyle = wb;
    g.fill(puddle);
    g.restore();

    g.strokeStyle = 'rgba(255,246,210,0.6)';
    g.lineWidth = 1.5;
    g.stroke(puddle);

    g.fillStyle = pal.waxWellStops[1];
    g.beginPath();
    g.arc(60, 60, 41, 0, Math.PI * 2);
    g.fill();
    const ww = g.createRadialGradient(45, 42, 4, 60, 60, 42);
    pal.waxWellStops.forEach((c, i) => ww.addColorStop(i / Math.max(1, pal.waxWellStops.length - 1), c));
    g.fillStyle = ww;
    g.beginPath();
    g.arc(60, 60, 41, 0, Math.PI * 2);
    g.fill();

    g.strokeStyle = pal.waxShadow;
    g.lineWidth = 2.4;
    g.globalAlpha = 0.75;
    g.beginPath();
    g.arc(60, 60, 41, 0, Math.PI * 2);
    g.stroke();
    g.strokeStyle = 'rgba(255,238,178,0.65)';
    g.lineWidth = 1.4;
    g.beginPath();
    g.arc(60, 60.9, 39.4, 0, Math.PI * 2);
    g.stroke();
    g.globalAlpha = 1;

    // Embossed geometric relief
    const ring = (dx: number, dy: number, col: string | CanvasGradient, alpha: number) => {
      g.save();
      g.translate(dx, dy);
      g.globalAlpha = alpha;
      g.strokeStyle = col;
      g.lineWidth = 2.4;
      g.beginPath();
      g.arc(60, 60, 34, 0, Math.PI * 2);
      g.stroke();
      g.lineWidth = 1.2;
      g.beginPath();
      g.arc(60, 60, 30, 0, Math.PI * 2);
      g.stroke();
      g.lineWidth = 2.8;
      g.strokeRect(47.5, 47.5, 25, 25);
      g.save();
      g.translate(60, 60);
      g.rotate(Math.PI / 4);
      g.strokeRect(-12.5, -12.5, 25, 25);
      g.restore();
      g.restore();
    };
    ring(1, 1.6, '#4A2E07', 0.72);
    const sealGold = g.createLinearGradient(20, 20, 100, 100);
    sealGold.addColorStop(0, '#FFF4CF');
    sealGold.addColorStop(0.38, '#F3D98B');
    sealGold.addColorStop(0.72, '#D4AF37');
    sealGold.addColorStop(1, '#B07E28');
    ring(0, 0, sealGold, 1);

    g.fillStyle = pal.waxShadow;
    g.globalAlpha = 0.7;
    g.beginPath();
    g.arc(60, 60, 6.2, 0, Math.PI * 2);
    g.fill();
    g.globalAlpha = 1;
    g.fillStyle = sealGold;
    g.beginPath();
    g.arc(60, 59.2, 5.4, 0, Math.PI * 2);
    g.fill();
  }

  // 6. Parchment base WITHOUT ink lines (parchment, grain, double gold frame, corners, emblem)
  const PW = VIDEO_PAPER_W;
  const PH = VIDEO_PAPER_H;
  const paintParchment = (g: CanvasRenderingContext2D) => {
    g.save();
    g.translate(PW * 0.5, PH * 0.38);
    const erx = PW * 0.95;
    const ery = PH * 0.78;
    g.scale(1, ery / erx);
    const pg = g.createRadialGradient(0, 0, 10, 0, 0, erx);
    pg.addColorStop(0, '#fdf8ec');
    pg.addColorStop(0.54, '#f6efe0');
    pg.addColorStop(0.88, '#ece1c6');
    pg.addColorStop(1, '#e3d3b0');
    g.fillStyle = pg;
    g.fillRect(-PW, (-PH * 2) * (erx / ery), PW * 2, PH * 4 * (erx / ery));
    g.restore();

    // Soft cotton grain (deterministic LCG noise tile)
    const noise = makeCanvas(128, 128);
    const ng = noise.getContext('2d')!;
    const imgData = ng.createImageData(128, 128);
    let seed = 13013;
    for (let i = 0; i < imgData.data.length; i += 4) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      const v = (seed >>> 24) & 255;
      imgData.data[i] = 120 + (v % 40);
      imgData.data[i + 1] = 100 + (v % 30);
      imgData.data[i + 2] = 60 + (v % 25);
      imgData.data[i + 3] = Math.round((v / 255) * 16);
    }
    ng.putImageData(imgData, 0, 0);
    const npat = g.createPattern(noise, 'repeat');
    if (npat) {
      g.fillStyle = npat;
      g.fillRect(0, 0, PW, PH);
    }

    const sheen = g.createLinearGradient(0, 0, 0, PH);
    sheen.addColorStop(0, 'rgba(255,255,255,0.22)');
    sheen.addColorStop(0.2, 'rgba(255,255,255,0)');
    sheen.addColorStop(0.82, 'rgba(154,113,36,0)');
    sheen.addColorStop(1, 'rgba(154,113,36,0.07)');
    g.fillStyle = sheen;
    g.fillRect(0, 0, PW, PH);
  };

  const paperPlain = makeCanvas(PW, PH);
  paintParchment(paperPlain.getContext('2d')!);

  const paperBase = makeCanvas(PW, PH);
  {
    const g = paperBase.getContext('2d')!;
    g.drawImage(paperPlain, 0, 0);

    const fg = g.createLinearGradient(0, 0, PW, PH);
    fg.addColorStop(0, '#D9B45A');
    fg.addColorStop(0.45, '#A97722');
    fg.addColorStop(1, '#C99D40');
    g.strokeStyle = fg;

    g.lineWidth = 1.3;
    g.globalAlpha = 0.78;
    g.strokeRect(L.sideFrameInset, L.sideFrameInset, PW - L.sideFrameInset * 2, PH - L.sideFrameInset * 2);
    g.lineWidth = 0.7;
    g.globalAlpha = 0.52;
    g.strokeRect(
      L.innerHairlineInset,
      L.innerHairlineInset,
      PW - L.innerHairlineInset * 2,
      PH - L.innerHairlineInset * 2,
    );
    g.globalAlpha = 1;

    const cs = 40; // clamp(24px, 3.1vw, 40px) at 1920px viewport
    const inset = L.sideFrameInset - 1; // 13px
    drawCornerFlourish(g, inset, inset, cs, 0);
    drawCornerFlourish(g, PW - inset - cs, inset, cs, 90);
    drawCornerFlourish(g, PW - inset - cs, PH - inset - cs, cs, 180);
    drawCornerFlourish(g, inset, PH - inset - cs, cs, 270);

    const ey = L.emblemCenterYLocal;
    const halfRos = L.emblemSize / 2;
    const lineLen = 74;
    const lg1 = g.createLinearGradient(PW / 2 - halfRos - 10 - lineLen, ey, PW / 2 - halfRos - 10, ey);
    lg1.addColorStop(0, 'rgba(184, 137, 45, 0)');
    lg1.addColorStop(0.7, 'rgba(184, 137, 45, 0.85)');
    lg1.addColorStop(1, 'rgba(184, 137, 45, 0.35)');
    g.strokeStyle = lg1;
    g.lineWidth = 1.2;
    g.beginPath();
    g.moveTo(PW / 2 - halfRos - 10 - lineLen, ey);
    g.lineTo(PW / 2 - halfRos - 10, ey);
    g.stroke();

    const lg2 = g.createLinearGradient(PW / 2 + halfRos + 10, ey, PW / 2 + halfRos + 10 + lineLen, ey);
    lg2.addColorStop(0, 'rgba(184, 137, 45, 0.35)');
    lg2.addColorStop(0.3, 'rgba(184, 137, 45, 0.85)');
    lg2.addColorStop(1, 'rgba(184, 137, 45, 0)');
    g.strokeStyle = lg2;
    g.beginPath();
    g.moveTo(PW / 2 + halfRos + 10, ey);
    g.lineTo(PW / 2 + halfRos + 10 + lineLen, ey);
    g.stroke();

    drawMotifEmblem(g, spec.motif, PW / 2, ey, L.emblemSize);
  }

  return { bg, envBack, pocket, flapOuter, flapInner, wax, paperBase, paperPlain };
}

/* -------------------------------------------------------------------------- */
/*  Scene renderer factory                                                      */
/* -------------------------------------------------------------------------- */

export function createLetterVideoScene(
  spec: LetterVideoSpec,
  handImg: HTMLImageElement | null,
): LetterVideoScene {
  const measureC = makeCanvas(32, 32);
  const measureCtx = measureC.getContext('2d')!;
  const pal = getPalette(spec.theme);
  const timing = spec.timing;
  const L = computeVideoSheetLayout(measureCtx, spec);
  const layers = buildLayers(spec, pal, L);
  const PW = VIDEO_PAPER_W;
  const PH = VIDEO_PAPER_H;
  const envLeft = (VIDEO_VW - ENV_W) / 2; // 650
  const s1HoldMs = LETTER_VIDEO_S1_HOLD_MS;
  const durationMs = s1HoldMs + timing.tVideoEnd;

  const hasTextSupport = (() => {
    measureCtx.save();
    measureCtx.font = fontShorthandFor('ar', 40);
    measureCtx.direction = 'rtl';
    const w = measureCtx.measureText(spec.lines.ar || 'سلام').width;
    measureCtx.restore();
    return w > 10;
  })();


  function drawWaxSeal(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number, alpha: number, scale: number, rotDeg: number) {
    if (alpha <= 0.003) return;
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.translate(cx, cy);
    ctx.rotate((rotDeg * Math.PI) / 180);
    ctx.scale(scale, scale);
    ctx.drawImage(layers.wax, -size / 2, -size / 2, size, size);
    ctx.restore();
  }

  function drawFlap(
    ctx: CanvasRenderingContext2D,
    angleDeg: number,
    alpha: number,
    hingeScreenY: number,
  ) {
    if (alpha <= 0.003) return;
    const cx = VIDEO_VW / 2;
    const rad = (angleDeg * Math.PI) / 180;
    const cosA = Math.cos(rad);
    const sinA = Math.sin(rad);
    const persp = 1350 / (1350 - ENV_HINGE_FLAP_H * sinA);
    const tipY = hingeScreenY + ENV_HINGE_FLAP_H * cosA * persp;

    const src = cosA >= 0 ? layers.flapOuter : layers.flapInner;
    const fw = src.width;
    const fh = src.height;
    const sx0 = 0;
    const sy0 = 0;

    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.shadowColor = cosA >= 0 ? 'rgba(0, 0, 0, 0.28)' : 'rgba(0, 0, 0, 0.22)';
    ctx.shadowBlur = 22;
    ctx.shadowOffsetY = 8;

    // Triangle source (0,0)-(fw,0)-(fw/2,fh) -> destination (A,B,C)
    const Ax = cx - ENV_W / 2;
    const Ay = hingeScreenY;
    const Bx = cx + ENV_W / 2;
    const By = hingeScreenY;
    const Cx = cx;
    const Cy = tipY;

    ctx.beginPath();
    ctx.moveTo(Ax, Ay);
    ctx.lineTo(Bx, By);
    ctx.lineTo(Cx, Cy);
    ctx.closePath();
    ctx.clip();

    ctx.shadowColor = 'transparent';
    // Map source (sx,sy) using triangle basis: (1,0)->(Bx-Ax)/fw, (0.5*fw, fh)->(Cx-Ax, Cy-Ay)
    const a = (Bx - Ax) / fw;
    const b = (By - Ay) / fw;
    const c = (Cx - Ax - 0.5 * fw * a) / fh;
    const d = (Cy - Ay - 0.5 * fw * b) / fh;
    ctx.transform(a, b, c, d, Ax - c * sy0, Ay - d * sy0);
    ctx.drawImage(src, 0, 0, fw, fh, sx0, 0, fw, fh);
    ctx.restore();
  }

  function drawPaperShadow(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r = 6) {
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.56)';
    ctx.shadowBlur = 56;
    ctx.shadowOffsetY = 32;
    ctx.fillStyle = '#f5eedc';
    roundedRectPath(ctx, x, y, w, h, r);
    ctx.fill();
    ctx.restore();
  }

  // Project local source point (u,v) of a rotated horizontal strip -> screen via horizontal row slices.
  type Pt = [number, number];
  function drawBandSlices(
    ctx: CanvasRenderingContext2D,
    src: HTMLCanvasElement,
    srcTop: number,
    srcH: number,
    mapPt: (u: number, v: number) => Pt,
    backTint = false,
    slices = 18,
  ) {
    const W = PW;
    const cL0 = mapPt(0, 0);
    const cR0 = mapPt(W, 0);
    const cR1 = mapPt(W, srcH);
    const cL1 = mapPt(0, srcH);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(cL0[0], cL0[1]);
    ctx.lineTo(cR0[0], cR0[1]);
    ctx.lineTo(cR1[0], cR1[1]);
    ctx.lineTo(cL1[0], cL1[1]);
    ctx.closePath();
    ctx.clip();
    for (let i = 0; i < slices; i++) {
      const v0 = (i / slices) * srcH;
      const v1 = ((i + 1) / slices) * srcH;
      const vm = (v0 + v1) / 2;

      const pL0 = mapPt(0, v0);
      const pL1 = mapPt(0, v1);
      const pLm = mapPt(0, vm);
      const pRm = mapPt(W, vm);

      const destY = Math.min(pL0[1], pL1[1]) - 0.15;
      const destH = Math.max(0.4, Math.abs(pL1[1] - pL0[1]) + 0.3);
      const destX = Math.min(pLm[0], pRm[0]) - 0.3;
      const destW = Math.max(0.4, Math.abs(pRm[0] - pLm[0]) + 0.6);

      // Source slice for this slice (vertical order from mapPt)
      const sTop = srcTop + v0;
      const sH = Math.max(0.5, v1 - v0);
      ctx.drawImage(src, 0, sTop, src.width, sH, destX, destY, destW, destH);

      if (backTint) {
        ctx.save();
        ctx.globalAlpha *= 0.62;
        ctx.fillStyle = '#efe6d1';
        ctx.fillRect(destX, destY, destW, destH);
        ctx.restore();
      }
    }
    ctx.restore();
  }

  function draw3DPaperFlight(ctx: CanvasRenderingContext2D, centerY: number, scale: number, t: number) {
    const W = PW;
    const H = PH;
    const third = H / 3;
    const flyX = VIDEO_VW / 2 - (W * scale) / 2;
    const flyY = centerY - (H * scale) / 2;

    const span = Math.max(200, timing.tSheetReveal - timing.tUnfolding);
    const botDur = Math.min(1150, span * 0.94);
    const topDelay = Math.min(100, span * 0.07);
    const topDur = Math.min(1260, span * 0.96 - topDelay);
    const thetaBot = lerp(166, 0, EASE_ROTOR(clamp01((t - timing.tUnfolding) / botDur)));
    const thetaTop = lerp(-164, 0, EASE_ROTOR(clamp01((t - timing.tUnfolding - topDelay) / topDur)));

    type BandDesc = { zAvg: number; draw: () => void };
    const bands: BandDesc[] = [];

    // Middle band (local y in [third, 2*third], unrotated, z = 0)
    bands.push({
      zAvg: 0,
      draw: () => {
        drawBandSlices(
          ctx,
          layers.paperPlain,
          third,
          third,
          (u, v) => [flyX + u * scale, flyY + (third + v) * scale],
          false,
          4,
        );
      },
    });

    // Top band hinged along local y = third
    {
      const rad = (thetaTop * Math.PI) / 180;
      const cosT = Math.cos(rad);
      const sinT = Math.sin(rad);
      const zAvg = (-third / 2) * sinT;
      bands.push({
        zAvg,
        draw: () => {
          drawBandSlices(
            ctx,
            layers.paperPlain,
            0,
            third,
            (u, v) => {
              const dy = v - third;
              const yR = third + dy * cosT;
              const zR = dy * sinT;
              const p = 1600 / (1600 - zR);
              const fx = W / 2 + (u - W / 2) * p;
              const fy = H / 2 + (yR - H / 2) * p;
              return [flyX + fx * scale, flyY + fy * scale];
            },
            cosT < 0,
            20,
          );
        },
      });
    }

    // Bottom band hinged along local y = 2*third
    {
      const rad = (thetaBot * Math.PI) / 180;
      const cosB = Math.cos(rad);
      const sinB = Math.sin(rad);
      const zAvg = (third / 2) * sinB;
      bands.push({
        zAvg,
        draw: () => {
          drawBandSlices(
            ctx,
            layers.paperPlain,
            2 * third,
            third,
            (u, v) => {
              const dy = v;
              const yR = 2 * third + dy * cosB;
              const zR = dy * sinB;
              const p = 1600 / (1600 - zR);
              const fx = W / 2 + (u - W / 2) * p;
              const fy = H / 2 + (yR - H / 2) * p;
              return [flyX + fx * scale, flyY + fy * scale];
            },
            cosB < 0,
            20,
          );
        },
      });
    }

    // Painter's order: smaller z (farther from viewer) drawn first
    bands.sort((a, b) => a.zAvg - b.zAvg);
    for (const b of bands) b.draw();
  }

  function drawDivider(ctx: CanvasRenderingContext2D, alpha: number) {
    if (alpha <= 0.01) return;
    // Matches what Chromium actually paints for DOM .rl-letter-divider SVG:
    // viewBox 0 0 220 24 inside width=dw (210), height=24 (preserveAspectRatio meet).
    // (The two horizontal <line> strokes reference an objectBoundingBox gradient on a
    // zero-height bbox and therefore paint nothing in DOM — only · ◇ · is visible.)
    const dw = L.dividerW;
    const s = Math.min(dw / 220, 24 / 24);
    const cx = VIDEO_VW / 2;
    const cy = VIDEO_PAPER_TOP + L.dividerCenterYLocal;
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.strokeStyle = '#B8892D';
    ctx.lineWidth = 1.2 * s;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 8 * s);
    ctx.lineTo(cx + 7 * s, cy);
    ctx.lineTo(cx, cy + 8 * s);
    ctx.lineTo(cx - 7 * s, cy);
    ctx.closePath();
    ctx.stroke();

    ctx.fillStyle = '#B8892D';
    ctx.beginPath();
    ctx.arc(cx, cy, 2 * s, 0, Math.PI * 2);
    ctx.fill();
    for (const sx of [-16 * s, 16 * s]) {
      ctx.beginPath();
      ctx.arc(cx + sx, cy, 1.5 * s, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawInkLines(ctx: CanvasRenderingContext2D, progress: [number, number, number]) {
    for (let i = 0; i < 3; i++) {
      const p = clamp01(progress[i]);
      if (p <= 0.0002) continue; // never paint a sliver of ink before its write begins
      const l = L.lines[i];
      const screenLeft = VIDEO_PAPER_LEFT + l.inkLeftLocal;
      const screenCenterX = VIDEO_VW / 2;
      const boxTopScreen = VIDEO_PAPER_TOP + l.lineTopLocal;
      const clipTop = boxTopScreen - 0.32 * l.lineBoxH;
      const clipH = 1.68 * l.lineBoxH;
      const revealW = p * l.wText;

      ctx.save();
      ctx.beginPath();
      if (l.dir === 'rtl') {
        const x0 = screenLeft + l.wText - revealW;
        ctx.rect(x0, clipTop, revealW + 1.5, clipH);
      } else {
        ctx.rect(screenLeft - 1, clipTop, revealW + 1.5, clipH);
      }
      ctx.clip();

      ctx.font = fontShorthandFor(l.key, l.fontSize);
      ctx.direction = l.dir;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = l.key === 'ar' ? '#132f24' : l.key === 'ur' ? '#1b2820' : '#1e332a';
      ctx.fillText(l.text, screenCenterX, boxTopScreen + l.baselineFromTop);
      ctx.restore();
    }
  }

  function drawDedication(ctx: CanvasRenderingContext2D) {
    const ded = L.dedication;
    if (!ded.has || ded.items.length === 0) return;
    ctx.save();
    ctx.font = dedicationFontShorthand(ded.fontSize);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const cy = VIDEO_PAPER_TOP + ded.centerYLocal;
    for (const it of ded.items) {
      if (it.kind === 'sep') {
        ctx.save();
        ctx.translate(VIDEO_PAPER_LEFT + it.xLocal + it.width / 2, cy);
        ctx.fillStyle = '#B8892D';
        ctx.beginPath();
        ctx.moveTo(0, -it.width * 0.65);
        ctx.lineTo(it.width * 0.65, 0);
        ctx.lineTo(0, it.width * 0.65);
        ctx.lineTo(-it.width * 0.65, 0);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      } else {
        ctx.fillStyle = '#433720';
        ctx.direction = it.dir;
        ctx.fillText(it.text, VIDEO_PAPER_LEFT + it.xLocal + it.width / 2, cy);
      }
    }
    ctx.restore();
  }

  function drawHand(ctx: CanvasRenderingContext2D, hx: number, hy: number, rotDeg: number, ltrPen: boolean, opacity: number) {
    if (opacity <= 0.01 || !handImg) return;
    const hw = VIDEO_HAND_W;
    const hh = hw / HAND_IMG_ASPECT;
    ctx.save();
    ctx.globalAlpha *= opacity;
    ctx.translate(hx, hy);
    ctx.rotate((rotDeg * Math.PI) / 180);
    if (ltrPen) {
      ctx.drawImage(handImg, -NIB_IMG_X * hw, -NIB_IMG_Y * hh, hw, hh);
    } else {
      ctx.scale(-1, 1);
      ctx.drawImage(handImg, -NIB_IMG_X * hw, -NIB_IMG_Y * hh, hw, hh);
    }
    ctx.restore();
  }

  function drawMotes(ctx: CanvasRenderingContext2D, t: number, alphaScale: number) {
    if (!spec.showMotes) return;
    ctx.save();
    for (let i = 0; i < 22; i++) {
      const seedX = ((i * 83 + 71) % 100) / 100;
      const baseX = 90 + seedX * (VIDEO_VW - 180);
      const phase = i * 1.93;
      const yy = VIDEO_VH + 40 - (((t * 0.028 * (0.7 + (i % 4) * 0.22) + i * 173) % (VIDEO_VH + 120)));
      const xx = baseX + Math.sin(t * 0.0012 + phase) * 34;
      const twinkle = 0.4 + 0.6 * Math.abs(Math.sin(t * 0.0022 + phase * 1.7));
      const r = 2 + (i % 3) * 1.2;
      const g = ctx.createRadialGradient(xx, yy, 0, xx, yy, r * 4);
      g.addColorStop(0, `rgba(255, 240, 190, ${(0.65 * twinkle * alphaScale).toFixed(3)})`);
      g.addColorStop(0.4, `rgba(232, 193, 95, ${(0.25 * twinkle * alphaScale).toFixed(3)})`);
      g.addColorStop(1, 'rgba(232, 193, 95, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(xx, yy, r * 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawSealedCopy(ctx: CanvasRenderingContext2D, t: number, showPill: boolean) {
    const fade = showPill ? 1 : 1 - clamp01(t / 550);
    if (fade <= 0.005) return;
    ctx.save();
    ctx.globalAlpha = fade;
    ctx.translate(0, showPill ? 0 : -18 * easeLuxury(clamp01(t / 650)));

    const envBottom = ENV_CLOSED_CENTER_Y + ENV_H / 2; // 636
    const oy = envBottom + 26 + 14; // ornament center = 676
    const cx = VIDEO_VW / 2;
    // Matches DOM .rl-sealed-ornament (68px side lines, 12px gap around 28px khatam svg)
    ctx.strokeStyle = 'rgba(228,197,110,0.72)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(cx - 94, oy);
    ctx.lineTo(cx - 26, oy);
    ctx.moveTo(cx + 26, oy);
    ctx.lineTo(cx + 94, oy);
    ctx.stroke();
    drawKhatamMark(ctx, cx, oy, 11, '#D4AF37', 1, 1.4);

    let fs = 44.8; // clamp(1.75rem, 4.4vw, 2.8rem) -> 44.8px at 1920px width
    ctx.font = `500 ${fs}px "Cormorant Garamond Variable", serif`;
    ctx.direction = 'ltr';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const title = spec.sealedTitle || 'A Special Message Awaits You';
    const tw = ctx.measureText(title).width;
    if (tw > 1240) {
      fs = (fs * 1240) / tw;
      ctx.font = `500 ${fs}px "Cormorant Garamond Variable", serif`;
    }
    const tg = ctx.createLinearGradient(0, oy + 40 - fs * 0.58, 0, oy + 40 + fs * 0.58);
    tg.addColorStop(0, '#FBF3D9');
    tg.addColorStop(0.52, '#F0D689');
    tg.addColorStop(1, '#C99D3F');
    ctx.fillStyle = tg;
    ctx.fillText(title, cx, oy + 40);

    // Scene 1 'Open Letter' pill — exact .rl-open-btn look below h3 (box 764..818, center y=791)
    if (showPill) {
      const label = 'Open Letter';
      ctx.font = '700 21.76px "Cormorant Garamond Variable", serif';
      const labelW = ctx.measureText(label).width + Math.max(0, label.length - 1) * (21.76 * 0.04);
      const bw = Math.max(206, labelW + 80);
      const bh = 54;
      const bx = cx - bw / 2;
      const by = oy + 14 + 26 + 10 + 51.97 + 22; // = 791 - bh/2 ≈ 764
      ctx.save();
      ctx.shadowColor = 'rgba(212, 175, 55, 0.42)';
      ctx.shadowBlur = 34;
      ctx.shadowOffsetY = 12;
      roundedRectPath(ctx, bx, by, bw, bh, bh / 2);
      const bg = ctx.createLinearGradient(bx, by, bx + bw, by + bh);
      bg.addColorStop(0, '#f6e2a4');
      bg.addColorStop(0.28, '#dfb856');
      bg.addColorStop(0.52, '#c28e2d');
      bg.addColorStop(0.74, '#e8c66b');
      bg.addColorStop(1, '#f3d98b');
      ctx.fillStyle = bg;
      ctx.fill();
      ctx.restore();

      roundedRectPath(ctx, bx, by, bw, bh, bh / 2);
      ctx.strokeStyle = 'rgba(255, 240, 196, 0.85)';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      ctx.fillStyle = '#032016';
      ctx.font = '700 21.76px "Cormorant Garamond Variable", serif';
      ctx.fillText(label, cx, by + bh / 2 + 1);
    }
    ctx.restore();
  }

  function drawSceneFooter(ctx: CanvasRenderingContext2D, t: number) {
    const alpha = easeInOutCubic(clamp01((t - timing.tHandEnd - 80) / 750));
    if (alpha <= 0.005) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    const cx = VIDEO_VW / 2;
    const oy = VIDEO_PAPER_TOP + PH + 112; // ~942 — cleanly below parchment bottom (830)
    const og = ctx.createLinearGradient(cx - 220, oy, cx + 220, oy);
    og.addColorStop(0, 'rgba(212,175,55,0)');
    og.addColorStop(0.5, 'rgba(212,175,55,0.85)');
    og.addColorStop(1, 'rgba(212,175,55,0)');
    ctx.strokeStyle = og;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx - 220, oy);
    ctx.lineTo(cx - 26, oy);
    ctx.moveTo(cx + 26, oy);
    ctx.lineTo(cx + 220, oy);
    ctx.stroke();
    drawKhatamMark(ctx, cx, oy, 10, '#D4AF37', 1, 1.4);
    ctx.restore();
  }

  function draw(ctx: CanvasRenderingContext2D, tMs: number): void {
    const canvas = ctx.canvas;
    const sxScale = canvas.width / VIDEO_VW;
    const syScale = canvas.height / VIDEO_VH;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#02140f';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.scale(sxScale, syScale);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    const videoT = Math.max(0, Math.min(tMs, durationMs));
    const inHold = videoT < s1HoldMs;
    // Sequence time t = ms from Open Letter click (0 during S1 pristine sealed hold)
    const t = inHold ? 0 : videoT - s1HoldMs;

    // Scene index from shared phase boundaries (t >= tHandEnd -> Scene 5 final)
    const isFinal = !inHold && t >= timing.tHandEnd;

    // 1. Room & motes
    ctx.drawImage(layers.bg, 0, 0, VIDEO_VW, VIDEO_VH);
    drawMotes(ctx, t, isFinal ? 1 : 0.75);

    // 2. Envelope & flap positions following DOM's exact phase transitions
    const tSliding = timing.tSliding;
    const tUnfolding = timing.tUnfolding;
    const tWriting = timing.tWriting;

    let curEnvCenterY = ENV_CLOSED_CENTER_Y;
    if (t >= tSliding && t < tUnfolding) {
      const p = easeLuxury(clamp01((t - tSliding) / Math.max(200, Math.min(1500, tUnfolding - tSliding))));
      curEnvCenterY = lerp(ENV_CLOSED_CENTER_Y, ENV_SLIDE_CENTER_Y, p);
    } else if (t >= tUnfolding) {
      const p = easeLuxury(clamp01((t - tUnfolding) / 1400));
      curEnvCenterY = lerp(ENV_SLIDE_CENTER_Y, ENV_UNFOLD_END_CENTER_Y, p);
    }
    const envTopScreen = curEnvCenterY - ENV_H / 2;
    const envOp = t < tUnfolding ? 1 : Math.max(0, 1 - easeLuxury(clamp01((t - tUnfolding) / 1400)));
    const flapAngle = t < timing.tFlapOpen ? 0 : -152 * EASE_FLAP(clamp01((t - timing.tFlapOpen) / 1350));

    const isPreSlide = t < tSliding;
    const showPaper3D = t >= tSliding && t < tWriting;

    // Flight center & scale (DOM paperTransform transitions)
    let flightCenterY = ENV_INIT_PACKET_CY;
    let flightScale = PKT_SCALE;
    if (t >= tSliding && t < tUnfolding) {
      const p = easeLuxury(clamp01((t - tSliding) / Math.max(200, Math.min(1500, tUnfolding - tSliding))));
      flightCenterY = lerp(ENV_INIT_PACKET_CY, HOVER_CENTER_Y, p);
    } else if (t >= tUnfolding) {
      const p = easeLuxury(clamp01((t - tUnfolding) / Math.max(300, Math.min(1400, (tWriting - tUnfolding) * 0.85))));
      flightCenterY = lerp(HOVER_CENTER_Y, FINAL_PAPER_CENTER_Y, p);
      flightScale = lerp(PKT_SCALE, 1, p);
    }

    const drawEnvelopeBack = () => {
      ctx.save();
      ctx.globalAlpha *= envOp;
      ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
      ctx.shadowBlur = 56;
      ctx.shadowOffsetY = 30;
      ctx.drawImage(layers.envBack, envLeft, envTopScreen, ENV_W, ENV_H);
      ctx.restore();
    };
    const drawEnvelopePocket = () => {
      ctx.save();
      ctx.globalAlpha *= envOp;
      ctx.drawImage(layers.pocket, envLeft, envTopScreen, ENV_W, ENV_H);
      ctx.restore();
    };

    const drawFlightPaper = () => {
      if (t < tSliding) return;
      if (showPaper3D) {
        draw3DPaperFlight(ctx, flightCenterY, flightScale, t);
        // Seamless sheet (.rl-letter-sheet) fades in over tSheetReveal..tSheetReveal+400ms
        if (t >= timing.tSheetReveal) {
          const op = clamp01((t - timing.tSheetReveal) / 400);
          drawPaperShadow(ctx, VIDEO_PAPER_LEFT, VIDEO_PAPER_TOP, PW, PH, 4);
          ctx.save();
          ctx.globalAlpha *= op;
          ctx.drawImage(layers.paperBase, VIDEO_PAPER_LEFT, VIDEO_PAPER_TOP, PW, PH);
          ctx.restore();
        }
      } else if (t >= tWriting) {
        drawPaperShadow(ctx, VIDEO_PAPER_LEFT, VIDEO_PAPER_TOP, PW, PH, 4);
        ctx.drawImage(layers.paperBase, VIDEO_PAPER_LEFT, VIDEO_PAPER_TOP, PW, PH);
        const hf =
          isFinal || t >= timing.tHandEnd
            ? null
            : computeHandFrame(t, timing, L.measures, L.handSpace);
        const prog: [number, number, number] = isFinal ? [1, 1, 1] : hf ? hf.progress : [0, 0, 0];
        drawInkLines(ctx, prog);
        drawDivider(ctx, isFinal ? 1 : hf ? hf.dividerOpacity : 0);
        // Dedication appears on the settled ink layer only in Scene 5 (matches DOM .rl-phase-final .rl-dedication),
        // never baked into paperPlain/paperBase parchment textures.
        if (isFinal) drawDedication(ctx);
      }
    };

    if (envOp > 0.004) {
      if (isPreSlide) {
        // DOM stacking Scene 1-2: back(10) -> pocket(30) -> flap(40, over pocket) -> wax seal on flap tip
        drawEnvelopeBack();
        drawEnvelopePocket();
        drawFlap(ctx, flapAngle, envOp, envTopScreen);
        const wx = VIDEO_VW / 2;
        const wy = envTopScreen + ENV_HINGE_FLAP_H;
        const sealSize = Math.max(62, Math.round(ENV_W * 0.16));
        if (inHold) {
          drawWaxSeal(ctx, wx, wy, sealSize, 1, 1, 0);
        } else {
          const waxP = clamp01(t / 440);
          if (waxP < 1) {
            const move = easeLuxury(clamp01(t / 500));
            drawWaxSeal(
              ctx,
              wx,
              wy - 18 * move,
              sealSize,
              1 - easeInOutCubic(waxP),
              1 + 0.26 * move,
              -11 * move,
            );
          }
        }
      } else {
        // DOM stacking Scene 3: back(10) -> tucked flap(14) -> paper flight(20) -> pocket(30)
        drawEnvelopeBack();
        drawFlap(ctx, flapAngle, envOp, envTopScreen);
        drawFlightPaper();
        drawEnvelopePocket();
      }
    } else {
      drawFlightPaper();
    }

    // Hand in Scene 4 ONLY — never in Scene 5
    if (!isFinal && t >= timing.tWriting && t < timing.tHandEnd) {
      const hf = computeHandFrame(t, timing, L.measures, L.handSpace);
      drawHand(ctx, hf.hx, hf.hy, hf.rot, hf.ltrPen, hf.opacity);
    }

    // Scene 1 sealed heading below envelope (stays crisp through S1 hold, fades after Open)
    if (inHold || t < timing.tSliding) {
      drawSealedCopy(ctx, t, inHold);
    }

    // Scene 5 footer strictly below parchment
    if (isFinal) {
      drawSceneFooter(ctx, t);
    }

    ctx.restore();
  }

  return {
    draw,
    durationMs,
    s1HoldMs,
    measureCanvasTextCheck: () => hasTextSupport,
  };
}

