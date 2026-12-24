/**
 * Pure, deterministic Royal Letter timeline shared by:
 *   1. The live DOM experience (ShareStudio.tsx) — hand position, clip-path reveal & divider opacity
 *   2. The offline canvas video renderer (exportLetterVideo.ts) — every exported frame is a pure
 *      function of time t (ms) since the sequence began, never wall-clock drift.
 *
 * Invariant for Scene 4 on default letters (speed = 1):
 *   Scene 4 ('writing') begins at 5460 ms (blank parchment beat — NO pre-written lines visible).
 *   Hand enters at 5840 ms (1050 ms glide in -> arrives on Arabic start at 6890 ms).
 *   Arabic write: 6890 – 9190 ms (2300 ms, RTL, right → left)
 *   Line glide 1: 9190 – 9560 ms (370 ms)
 *   Urdu write:   9560 – 12560 ms (3000 ms, RTL, right → left)
 *   Line glide 2: 12560 – 12930 ms (370 ms)
 *   English write:12930 – 15130 ms (2200 ms, LTR, left → right)
 *   Hand exit:    15130 – 16180 ms (1050 ms, fades out cleanly) -> Scene 5 ('final').
 */

export type LetterPhase =
  | 'sealed'
  | 'unsealing'
  | 'flap-open'
  | 'sliding'
  | 'unfolding'
  | 'writing'
  | 'final';

export const LETTER_PHASE_SCENE: Record<LetterPhase, 1 | 2 | 3 | 4 | 5> = {
  sealed: 1,
  unsealing: 2,
  'flap-open': 2,
  sliding: 3,
  unfolding: 3,
  writing: 4,
  final: 5,
};

export const LETTER_DEFAULT_LINES = {
  ar: 'سَلَامٌ عَلَيْكَ يَا أَمِيرَ الْمُؤْمِنِينَ',
  ur: 'ولادتِ باسعادت حضرت امام علی علیہ السلام مبارک',
  en: 'Wiladat-e-Mola Ali (A.S.) Mubarak',
} as const;

export interface LetterLineSpec {
  key: 'ar' | 'ur' | 'en';
  text: string;
  lang: 'ar' | 'ur' | 'en';
  dir: 'rtl' | 'ltr';
  capFactor: number;
  capMax: number;
  lineHeight: number;
  durationMs: number;
}

export const BASE_LETTER_LINES: LetterLineSpec[] = [
  {
    key: 'ar',
    text: LETTER_DEFAULT_LINES.ar,
    lang: 'ar',
    dir: 'rtl',
    capFactor: 0.07,
    capMax: 44,
    lineHeight: 1.85,
    durationMs: 2300,
  },
  {
    key: 'ur',
    text: LETTER_DEFAULT_LINES.ur,
    lang: 'ur',
    dir: 'rtl',
    capFactor: 0.058,
    capMax: 34,
    lineHeight: 2.35,
    durationMs: 3000,
  },
  {
    key: 'en',
    text: LETTER_DEFAULT_LINES.en,
    lang: 'en',
    dir: 'ltr',
    capFactor: 0.06,
    capMax: 36,
    lineHeight: 1.42,
    durationMs: 2200,
  },
];

export function fontShorthandFor(key: LetterLineSpec['key'], px: number): string {
  if (key === 'ar') return `700 ${px}px "Amiri", serif`;
  if (key === 'ur') return `400 ${px}px "Noto Nastaliq Urdu", serif`;
  return `italic 600 ${px}px "Cormorant Garamond Variable", serif`;
}

export function hiddenClip(dir: 'rtl' | 'ltr'): string {
  return dir === 'rtl' ? 'inset(-32% 0% -36% 100%)' : 'inset(-32% 100% -36% 0%)';
}

/* -------------------------------------------------------------------------- */
/*  Dedication block (recipient / sender) — shared budget for DOM & video canvas */
/*  Rendered AFTER the English line, shown only on settled final ink (.rl-phase-final). */
/* -------------------------------------------------------------------------- */

export interface DedicationInput {
  recipientName?: string;
  senderName?: string;
  personalLang?: 'ar' | 'ur' | 'en';
}

export interface DedicationSegment {
  key: 'to' | 'from';
  text: string;
  dir: 'rtl' | 'ltr';
}

export interface DedicationBlockSpec {
  hasDedication: boolean;
  marginTop: number;
  boxH: number;
  totalH: number;
  baseFontSize: number;
  gap: number;
  sepSize: number;
  segments: DedicationSegment[];
}

export const DEDICATION_FONT_STACK = '"Manrope Variable", sans-serif';

export function dedicationFontShorthand(px: number): string {
  return `600 ${px}px ${DEDICATION_FONT_STACK}`;
}

export function directionForMixedText(text: string): 'rtl' | 'ltr' {
  for (const ch of text) {
    const cp = ch.codePointAt(0) ?? 0;
    if (
      (cp >= 0x0600 && cp <= 0x06ff) ||
      (cp >= 0x0750 && cp <= 0x077f) ||
      (cp >= 0xfb50 && cp <= 0xfdff) ||
      (cp >= 0xfe70 && cp <= 0xfeff)
    ) {
      return 'rtl';
    }
    if ((cp >= 65 && cp <= 90) || (cp >= 97 && cp <= 122)) return 'ltr';
  }
  return 'ltr';
}

export function computeDedicationSpec(
  input?: DedicationInput | null,
  layout?: { isCompact: boolean; isShort: boolean },
): DedicationBlockSpec {
  const isShort = Boolean(layout?.isShort);
  const isCompact = Boolean(layout?.isCompact);
  const marginTop = isShort ? 4 : isCompact ? 8 : 14;
  const boxH = isShort ? 22 : isCompact ? 28 : 38;
  const baseFontSize = isShort ? 11.5 : isCompact ? 13 : 16;
  const gap = isShort ? 7 : isCompact ? 9 : 11;
  const sepSize = isShort ? 5 : isCompact ? 6 : 7;

  const rec = (input?.recipientName ?? '').trim();
  const snd = (input?.senderName ?? '').trim();
  const lang = input?.personalLang ?? 'en';
  const segments: DedicationSegment[] = [];

  if (rec) {
    const text = lang === 'ar' ? `إلى ${rec}` : lang === 'ur' ? `برائے ${rec}` : `For ${rec}`;
    segments.push({ key: 'to', text, dir: directionForMixedText(text) });
  }
  if (snd) {
    const text =
      lang === 'ar'
        ? `من ${snd}`
        : lang === 'ur'
          ? `${snd} کی جانب سے`
          : `From ${snd}`;
    segments.push({ key: 'from', text, dir: directionForMixedText(text) });
  }

  const hasDedication = segments.length > 0;
  return {
    hasDedication,
    marginTop: hasDedication ? marginTop : 0,
    boxH: hasDedication ? boxH : 0,
    totalH: hasDedication ? marginTop + boxH : 0,
    baseFontSize,
    gap,
    sepSize,
    segments: hasDedication ? segments : [],
  };
}

export function progressClip(dir: 'rtl' | 'ltr', p: number): string {
  if (p <= 0) return hiddenClip(dir);
  if (p >= 1) return 'none';
  const pct = ((1 - p) * 100).toFixed(2);
  return dir === 'rtl' ? `inset(-32% 0% -36% ${pct}%)` : `inset(-32% ${pct}% -36% 0%)`;
}

/* -------------------------------------------------------------------------- */
/*  Responsive stage geometry (shared by DOM and 1920x1080 video canvas)        */
/* -------------------------------------------------------------------------- */

export interface StageLayout {
  vw: number;
  vh: number;
  envW: number;
  envH: number;
  env1CenterY: number;
  envOutCenterY: number;
  envLeft: number;
  paperW: number;
  paperH: number;
  letterCenterY: number;
  packetScale: number;
  pktScreenH: number;
  packetInOffsetY: number;
  hoverCenterY: number;
  handW: number;
  isCompact: boolean;
  isShort: boolean;
}

export function flapRisePx(envH: number): number {
  const fh = (envH * 178.56) / 372;
  const yLocal = 0.88295 * fh;
  const zBack = 0.4695 * fh;
  return (yLocal * 1350) / (1350 + zBack);
}

export function computeLetterLayout(vw: number, vh: number): StageLayout {
  const isCompact = vw < 640;
  const isShort = vh <= 560;

  const envRatio = 372 / 600;
  const copyGap = isShort ? 12 : isCompact ? 20 : 24;
  const belowEnvH = copyGap + (isShort ? 86 : isCompact ? 140 : 168);
  const topMin = isShort ? 8 : isCompact ? 16 : 24;
  const botPad = isShort ? 10 : 16;
  const envCapW = isShort ? 540 : isCompact ? 520 : 620;
  const envSideMargin = isShort ? 40 : isCompact ? 28 : 48;

  const budgetH = vh - botPad - belowEnvH - topMin;
  let lo = 100;
  let hi = Math.max(lo + 1, budgetH);
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) / 2;
    if (mid + flapRisePx(mid) <= budgetH) lo = mid;
    else hi = mid;
  }
  const envW = Math.round(
    Math.max(170, Math.min(envCapW, vw - envSideMargin, lo / envRatio)),
  );
  const envH = Math.round(envW * envRatio);

  const envTopMin = Math.round(topMin + flapRisePx(envH));
  const envTopMax = vh - botPad - belowEnvH - envH;
  const idealEnvTop = Math.round((vh - (envH + belowEnvH)) / 2);
  const env1Top =
    envTopMin <= envTopMax
      ? Math.max(envTopMin, Math.min(envTopMax, idealEnvTop))
      : Math.max(6, envTopMax);
  const env1CenterY = Math.round(env1Top + envH / 2);

  const isLandscapeShort = isShort && vw >= vh;
  const topRes = isShort ? 50 : isCompact ? 68 : 74;
  const bottomRes = isShort ? 68 : isCompact ? 80 : 90;
  const letterCenterY = Math.round((topRes + (vh - bottomRes)) / 2);
  const maxLetterH = Math.max(120, vh - topRes - bottomRes);
  const ratio = isLandscapeShort ? 0.7 : isShort ? 0.95 : isCompact ? 1.26 : 0.92;
  const paperCapW = isLandscapeShort ? 680 : isShort ? 600 : isCompact ? 430 : 648;
  const paperW = Math.round(
    Math.max(
      160,
      Math.min(paperCapW, vw - (isCompact ? 20 : 36), Math.floor(maxLetterH / ratio)),
    ),
  );
  const paperH = Math.min(maxLetterH, Math.round(paperW * ratio));

  const pktSideGap = isShort ? 20 : isCompact ? 26 : 64;
  const packetScale = Math.min(1, (envW - pktSideGap) / paperW);
  const hHalf = (paperH / 6) * packetScale;
  const uMin = Math.max(4, (envW - paperW * packetScale) / 2);
  const vEdgeRel = (uMin / (envW / 2)) * (envH * 0.48);
  const initCenterRel = Math.min(
    Math.max(40, envH - hHalf - 12),
    Math.max(hHalf + 10, envH * 0.52),
  );
  const packetInOffsetY = Math.round(initCenterRel - envH / 2);
  const pktScreenH = (paperH / 3) * packetScale;

  const envOutCenterY = Math.round(
    Math.min(
      vh - envH * 0.5 - (isShort ? 22 : 38),
      env1CenterY + (isShort ? 12 : isCompact ? 40 : 92),
    ),
  );
  const envOutTopTarget = envOutCenterY - envH / 2;
  const hoverBottom = envOutTopTarget + Math.max(0, vEdgeRel - 5);
  const hoverMin = (paperH / 12) * packetScale + (isShort ? 34 : isCompact ? 54 : 42);
  const hoverCenterY = Math.round(Math.max(hoverMin, hoverBottom - hHalf));

  const handW = Math.round(
    Math.min(430, Math.max(isShort ? 190 : 200, paperW * 0.68)),
  );

  return {
    vw,
    vh,
    envW,
    envH,
    env1CenterY,
    envOutCenterY,
    envLeft: Math.round((vw - envW) / 2),
    paperW,
    paperH,
    letterCenterY,
    packetScale,
    pktScreenH,
    packetInOffsetY,
    hoverCenterY,
    handW,
    isCompact,
    isShort,
  };
}

/* -------------------------------------------------------------------------- */
/*  Timing & segment plan (all times in ms from Open Letter click = t = 0)      */
/* -------------------------------------------------------------------------- */

export type HandKind = 'idle' | 'enter' | 'write' | 'move' | 'exit' | 'done';

export interface HandSegment {
  kind: Exclude<HandKind, 'idle' | 'done'>;
  start: number;
  end: number;
  line?: number;
  fromLine?: number;
  toLine?: number;
}

export interface LetterTiming {
  tFlapOpen: number;
  tSliding: number;
  tUnfolding: number;
  tSheetReveal: number;
  tWriting: number;
  tHandStart: number;
  tHandEnd: number;
  tVideoEnd: number;
  handSegments: HandSegment[];
}

export function scaleDurationMs(ms: number, animSpeed = 1, isCustom = true): number {
  const s = Math.min(2, Math.max(0.5, Number(animSpeed) || 1));
  return isCustom ? Math.round(ms / s) : ms;
}

export function buildLetterTiming(opts: {
  isShort: boolean;
  animSpeed?: number;
  isCustom?: boolean;
}): LetterTiming {
  const { isShort, animSpeed = 1, isCustom = true } = opts;
  const scaleMs = (ms: number) => scaleDurationMs(ms, animSpeed, isCustom);

  const tFlapOpen = scaleMs(580);
  const tSliding = scaleMs(2050);
  const tUnfolding = scaleMs(3580);
  const tSheetReveal = scaleMs(4960);
  const tWriting = scaleMs(5460);
  const tHandStart = tWriting + scaleMs(380);

  const enterDur = scaleMs(isShort ? 800 : 1050);
  const moveDur = scaleMs(isShort ? 280 : 370);
  const exitDur = scaleMs(1050);

  const handSegments: HandSegment[] = [];
  let cur = tHandStart;
  handSegments.push({ kind: 'enter', start: cur, end: cur + enterDur });
  cur += enterDur;

  BASE_LETTER_LINES.forEach((spec, i) => {
    const wDur = scaleMs(spec.durationMs);
    handSegments.push({ kind: 'write', line: i, start: cur, end: cur + wDur });
    cur += wDur;
    if (i < BASE_LETTER_LINES.length - 1) {
      handSegments.push({ kind: 'move', fromLine: i, toLine: i + 1, start: cur, end: cur + moveDur });
      cur += moveDur;
    }
  });
  handSegments.push({ kind: 'exit', start: cur, end: cur + exitDur });
  const tHandEnd = cur + exitDur;
  const tVideoEnd = tHandEnd + Math.max(1200, scaleMs(4800));

  return {
    tFlapOpen,
    tSliding,
    tUnfolding,
    tSheetReveal,
    tWriting,
    tHandStart,
    tHandEnd,
    tVideoEnd,
    handSegments,
  };
}

export function phaseAtSequenceTime(tMs: number, timing: LetterTiming): LetterPhase {
  if (tMs >= timing.tHandEnd) return 'final';
  if (tMs >= timing.tWriting) return 'writing';
  if (tMs >= timing.tUnfolding) return 'unfolding';
  if (tMs >= timing.tSliding) return 'sliding';
  if (tMs >= timing.tFlapOpen) return 'flap-open';
  if (tMs > 0) return 'unsealing';
  return 'sealed';
}

/* Fountain pen nib anchor inside /images/hand-pen.webp (measured from cutout pixels, 1000×774) */
export const NIB_IMG_X = 0.0506;
export const NIB_IMG_Y = 0.6005;
export const HAND_IMG_ASPECT = 1000 / 774; // 1.291989664...

/* Easing helpers */
export const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
export const easeInOutCubic = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
export const easeOutQuart = (t: number) => 1 - Math.pow(1 - t, 4);
export const easeInOutSine = (t: number) => -(Math.cos(Math.PI * t) - 1) / 2;
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/* Cubic-bezier(0.22, 1, 0.36, 1) evaluated by Newton-Raphson (matches --ease-lux CSS curve) */
export function easeLuxury(tRaw: number): number {
  const t = clamp01(tRaw);
  if (t === 0 || t === 1) return t;
  const x1 = 0.22;
  const y1 = 1;
  const x2 = 0.36;
  const y2 = 1;
  const sampleX = (u: number) => {
    const k = 1 - u;
    return 3 * k * k * u * x1 + 3 * k * u * u * x2 + u * u * u;
  };
  const sampleY = (u: number) => {
    const k = 1 - u;
    return 3 * k * k * u * y1 + 3 * k * u * u * y2 + u * u * u;
  };
  const sampleDerivX = (u: number) => {
    const k = 1 - u;
    return 3 * k * k * x1 + 6 * k * u * (x2 - x1) + 3 * u * u * (1 - x2);
  };
  let u = t;
  for (let i = 0; i < 8; i++) {
    const err = sampleX(u) - t;
    const d = sampleDerivX(u);
    if (Math.abs(err) < 1e-6 || Math.abs(d) < 1e-6) break;
    u = clamp01(u - err / d);
  }
  return sampleY(u);
}

/* -------------------------------------------------------------------------- */
/*  Pure hand & line-reveal state at sequence time tSeqMs                       */
/* -------------------------------------------------------------------------- */

export interface LineMeasure {
  left: number;
  right: number;
  w: number;
  top: number;
  h: number;
  nibY: number;
  baselineFromTop: number;
  dir: 'rtl' | 'ltr';
  key: LetterLineSpec['key'];
  fontSize: number;
}

export interface HandFrameState {
  kind: HandKind;
  lineIndex: number;
  hx: number;
  hy: number;
  rot: number;
  opacity: number;
  ltrPen: boolean;
  progress: [number, number, number];
  progressAttr: [string, string, string];
  dividerOpacity: number;
}

export function initialHandFrame(firstTarget?: LineMeasure): HandFrameState {
  return {
    kind: 'idle',
    lineIndex: -1,
    hx: firstTarget ? firstTarget.right : 0,
    hy: firstTarget ? firstTarget.nibY : 0,
    rot: 12,
    opacity: 0,
    ltrPen: false,
    progress: [0, 0, 0],
    progressAttr: ['0', '0', '0'],
    dividerOpacity: 0,
  };
}

export function finalProgressTuple(): { progress: [number, number, number]; progressAttr: [string, string, string] } {
  return { progress: [1, 1, 1], progressAttr: ['1', '1', '1'] };
}

export interface HandSpace {
  paperRight: number;
  paperBottom: number;
  handW: number;
  isShort: boolean;
}

export function computeHandFrame(
  tSeqMs: number,
  timing: LetterTiming,
  measures: LineMeasure[],
  space: HandSpace,
): HandFrameState {
  const safeMeasures = measures && measures.length >= 3 ? measures : null;
  if (!safeMeasures || tSeqMs < timing.tHandStart) {
    return initialHandFrame(safeMeasures ? safeMeasures[0] : undefined);
  }

  const segs = timing.handSegments;
  if (tSeqMs >= timing.tHandEnd) {
    const lastLine = safeMeasures[2];
    return {
      kind: 'done',
      lineIndex: -1,
      hx: lastLine.left + lastLine.w,
      hy: lastLine.nibY,
      rot: 10,
      opacity: 0,
      ltrPen: lastLine.dir === 'ltr',
      progress: [1, 1, 1],
      progressAttr: ['1', '1', '1'],
      dividerOpacity: 1,
    };
  }

  let seg = segs[segs.length - 1];
  for (const s of segs) {
    if (tSeqMs < s.end) {
      seg = s;
      break;
    }
  }
  const dur = Math.max(1, seg.end - seg.start);
  const localT = clamp01((tSeqMs - seg.start) / dur);

  const xAt = (idx: number, p: number) => {
    const m = safeMeasures[idx];
    return m.dir === 'rtl' ? m.right - p * m.w : m.left + p * m.w;
  };
  const yAt = (idx: number, p: number) => {
    const m = safeMeasures[idx];
    if (m.key === 'ur') {
      return m.nibY - m.fontSize * 0.06 + p * m.fontSize * 0.15;
    }
    return m.nibY;
  };
  const ltrForLine = (idx: number) => safeMeasures[idx].dir === 'ltr';
  const divFromProgress = (pUr: number) => clamp01((pUr - 0.9) / 0.1);

  if (seg.kind === 'enter') {
    const m0 = safeMeasures[0];
    const fromX = space.paperRight + space.handW * 0.45;
    const fromY = m0.nibY + 90;
    const e = easeOutQuart(localT);
    return {
      kind: 'enter',
      lineIndex: -1,
      hx: fromX + (xAt(0, 0) - fromX) * e,
      hy: fromY + (yAt(0, 0) - fromY) * e + Math.sin(localT * Math.PI) * -14,
      rot: 12 * (1 - easeInOutCubic(localT)),
      opacity: Math.min(1, localT / 0.35),
      ltrPen: ltrForLine(0),
      progress: [0, 0, 0],
      progressAttr: ['0', '0', '0'],
      dividerOpacity: 0,
    };
  }

  if (seg.kind === 'write') {
    const li = seg.line ?? 0;
    const rawP = 0.8 * localT + 0.2 * easeInOutSine(localT);
    const p = localT >= 1 ? 1 : Math.floor(rawP * 10000) / 10000;
    const prog: [number, number, number] = [
      li > 0 ? 1 : p,
      li > 1 ? 1 : li === 1 ? p : 0,
      li === 2 ? p : 0,
    ];
    const attrs: [string, string, string] = [
      prog[0] >= 1 ? '1' : prog[0].toFixed(4),
      prog[1] >= 1 ? '1' : prog[1].toFixed(4),
      prog[2] >= 1 ? '1' : prog[2].toFixed(4),
    ];
    return {
      kind: 'write',
      lineIndex: li,
      hx: xAt(li, prog[li]),
      hy: yAt(li, prog[li]) + Math.sin(localT * Math.PI * 22) * 1.6,
      rot: Math.sin(localT * Math.PI * 16) * 2.1,
      opacity: 1,
      ltrPen: ltrForLine(li),
      progress: prog,
      progressAttr: attrs,
      dividerOpacity: divFromProgress(prog[1]),
    };
  }

  if (seg.kind === 'move') {
    const fromIdx = seg.fromLine ?? 0;
    const toIdx = seg.toLine ?? Math.min(2, fromIdx + 1);
    const e = easeInOutCubic(localT);
    const fromX = xAt(fromIdx, 1);
    const fromY = yAt(fromIdx, 1);
    const toX = xAt(toIdx, 0);
    const toY = yAt(toIdx, 0);
    const completedCount = fromIdx + 1;
    const prog: [number, number, number] = [
      completedCount > 0 ? 1 : 0,
      completedCount > 1 ? 1 : 0,
      completedCount > 2 ? 1 : 0,
    ];
    return {
      kind: 'move',
      lineIndex: -1,
      hx: fromX + (toX - fromX) * e,
      hy: fromY + (toY - fromY) * e - Math.sin(localT * Math.PI) * (space.isShort ? 16 : 22),
      rot: -3 * Math.sin(localT * Math.PI),
      opacity: 1,
      ltrPen: localT >= 0.5 ? ltrForLine(toIdx) : ltrForLine(fromIdx),
      progress: prog,
      progressAttr: [prog[0] ? '1' : '0', prog[1] ? '1' : '0', prog[2] ? '1' : '0'],
      dividerOpacity: divFromProgress(prog[1]),
    };
  }

  const lastIdx = safeMeasures.length - 1;
  const fromX = xAt(lastIdx, 1);
  const fromY = yAt(lastIdx, 1);
  const exitX = space.paperRight + space.handW * 0.62;
  const exitY = space.paperBottom + 150;
  const e = easeInOutCubic(localT);
  return {
    kind: 'exit',
    lineIndex: -1,
    hx: fromX + (exitX - fromX) * e,
    hy: fromY + (exitY - fromY) * e,
    rot: 10 * e,
    opacity: Math.max(0, 1 - localT / 0.72),
    ltrPen: ltrForLine(lastIdx),
    progress: [1, 1, 1],
    progressAttr: ['1', '1', '1'],
    dividerOpacity: 1,
  };
}
