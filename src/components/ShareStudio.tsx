import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { getSiteUrl, type Language } from '../data/content';
import { shareOnWhatsApp } from '../utils/share';
import { CloseIcon, WhatsAppIcon } from './ui/Icons';
import { useReducedMotion } from '../hooks/useReducedMotion';
import type { EventThemeId, LetterConfig, MotifId } from '../types/platform';
import { getPalette } from '../data/themes';
import { buildLetterWhatsAppText as buildLetterWhatsAppFromConfig } from '../lib/snapshot';
import {
  BASE_LETTER_LINES,
  HAND_IMG_ASPECT,
  LETTER_DEFAULT_LINES,
  LETTER_PHASE_SCENE,
  NIB_IMG_X,
  NIB_IMG_Y,
  buildLetterTiming,
  computeDedicationSpec,
  computeHandFrame,
  computeLetterLayout,
  fontShorthandFor,
  hiddenClip,
  progressClip,
  type LetterPhase,
  type LineMeasure,
  type LetterLineSpec,
  type StageLayout,
} from '../lib/letterTimeline';
import {
  VIDEO_FORMAT_OPTIONS,
  buildVideoWhatsAppUrl,
  canShareVideoFile,
  exportLetterVideo,
  isExportAbortError,
  probeVideoExportSupport,
  type VideoExportCapabilities,
  type VideoExportFormat,
  type VideoExportResult,
} from '../lib/exportLetterVideo';
import './ShareStudio.css';

interface ShareStudioProps {
  open: boolean;
  initialLang: Language;
  onClose: () => void;
  letterConfig?: LetterConfig;
}

/* -------------------------------------------------------------------------- */
/*  The exact three lines of the royal letter (never split into letter spans)  */
/* -------------------------------------------------------------------------- */

const ARABIC_LINE = LETTER_DEFAULT_LINES.ar;
const URDU_LINE = LETTER_DEFAULT_LINES.ur;
const ENGLISH_LINE = LETTER_DEFAULT_LINES.en;
const LETTER_LINES = BASE_LETTER_LINES;
const computeLayout = computeLetterLayout;
type Phase = LetterPhase;
const PHASE_SCENE = LETTER_PHASE_SCENE;

function buildLetterWhatsAppText(): string {
  const link = getSiteUrl();
  const body = [ARABIC_LINE, '', URDU_LINE, '', ENGLISH_LINE].join('\n');
  return link ? `${body}\n\n${link}` : body;
}

function formatBytes(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  if (bytes >= 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${bytes} B`;
}

/* -------------------------------------------------------------------------- */
/*  Decorative SVG components (pure geometry — zero emojis)                    */
/* -------------------------------------------------------------------------- */

function KhatamMark({
  cx,
  cy,
  r,
  color,
  opacity = 1,
  strokeWidth = 1.2,
  filled = false,
}: {
  cx: number;
  cy: number;
  r: number;
  color: string;
  opacity?: number;
  strokeWidth?: number;
  filled?: boolean;
}) {
  const half = r * 0.74;
  const d = `M ${cx - half} ${cy - half} H ${cx + half} V ${cy + half} H ${cx - half} Z`;
  return (
    <g opacity={opacity} stroke={color} strokeWidth={strokeWidth}>
      <path d={d} fill={filled ? color : 'none'} />
      <path d={d} transform={`rotate(45 ${cx} ${cy})`} fill={filled ? color : 'none'} />
      <circle cx={cx} cy={cy} r={r * 0.24} fill={color} stroke="none" />
    </g>
  );
}

function ShamsaRosette({ size, id }: { size: number; id: string }) {
  const petals = Array.from({ length: 16 }, (_, i) => i * 22.5);
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      aria-hidden="true"
      focusable="false"
      className="rl-shamsa"
    >
      <defs>
        <linearGradient id={`${id}-gold`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#E4C56E" />
          <stop offset="48%" stopColor="#B8892D" />
          <stop offset="100%" stopColor="#D7B457" />
        </linearGradient>
      </defs>
      {petals.map((deg) => (
        <path
          key={deg}
          d="M60 9 C66 25 66 35 60 44 C54 35 54 25 60 9 Z"
          transform={`rotate(${deg} 60 60)`}
          fill="none"
          stroke={`url(#${id}-gold)`}
          strokeWidth="1.25"
        />
      ))}
      <circle cx="60" cy="60" r="40" fill="none" stroke={`url(#${id}-gold)`} strokeWidth="1.1" />
      <circle cx="60" cy="60" r="34" fill="none" stroke={`url(#${id}-gold)`} strokeWidth="0.7" opacity="0.7" />
      <KhatamMark cx={60} cy={60} r={23} color={`url(#${id}-gold)`} strokeWidth={1.5} />
      <circle cx="60" cy="60" r="4" fill="#0B3B2A" opacity="0.85" />
      <circle cx="60" cy="60" r="2" fill={`url(#${id}-gold)`} />
    </svg>
  );
}

function LetterMotifEmblem({ motif, size, id }: { motif: MotifId; size: number; id: string }) {
  if (motif === 'shamsa') return <ShamsaRosette size={size} id={id} />;
  if (motif === 'khatam') {
    return (
      <svg width={size} height={size} viewBox="0 0 120 120" aria-hidden="true" focusable="false" className="rl-shamsa">
        <circle cx="60" cy="60" r="52" fill="none" stroke="#B8892D" strokeWidth="1.2" opacity="0.65" />
        <circle cx="60" cy="60" r="44" fill="none" stroke="#B8892D" strokeWidth="0.8" opacity="0.5" />
        <KhatamMark cx={60} cy={60} r={34} color="#B8892D" strokeWidth={2.2} />
        <circle cx="60" cy="60" r="8" fill="#0B3B2A" opacity="0.85" />
        <circle cx="60" cy="60" r="3.5" fill="#B8892D" />
      </svg>
    );
  }
  if (motif === 'star12') {
    const points: string[] = [];
    for (let i = 0; i < 24; i++) {
      const r = i % 2 === 0 ? 48 : 31;
      const a = (i * 15 * Math.PI) / 180;
      points.push(`${(60 + r * Math.sin(a)).toFixed(2)},${(60 - r * Math.cos(a)).toFixed(2)}`);
    }
    return (
      <svg width={size} height={size} viewBox="0 0 120 120" aria-hidden="true" focusable="false" className="rl-shamsa">
        <circle cx="60" cy="60" r="53" fill="none" stroke="#B8892D" strokeWidth="1" opacity="0.55" />
        <polygon points={points.join(' ')} fill="none" stroke="#B8892D" strokeWidth="1.8" strokeLinejoin="round" />
        <circle cx="60" cy="60" r="9" fill="none" stroke="#B8892D" strokeWidth="1.4" />
        <circle cx="60" cy="60" r="3" fill="#B8892D" />
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" aria-hidden="true" focusable="false" className="rl-shamsa">
      <g fill="none" stroke="#B8892D" strokeWidth="1.4" opacity="0.9">
        <rect x="30" y="30" width="60" height="60" />
        <rect x="30" y="30" width="60" height="60" transform="rotate(45 60 60)" />
        <rect x="42" y="42" width="36" height="36" />
      </g>
      <circle cx="60" cy="60" r="6" fill="#B8892D" />
    </svg>
  );
}

function CornerFlourish({ rotate }: { rotate: number }) {
  return (
    <svg
      width="100%"
      height="100%"
      viewBox="0 0 72 72"
      style={{ transform: `rotate(${rotate}deg)`, display: 'block' }}
      aria-hidden="true"
      focusable="false"
    >
      <g fill="none" stroke="#B78A2F" strokeLinecap="round">
        <path d="M4 52 C4 22 22 4 52 4" strokeWidth="1.6" opacity="0.85" />
        <path d="M10 48 C10 28 28 10 48 10" strokeWidth="0.9" opacity="0.65" />
        <path d="M10 26 C18 26 26 18 26 10" strokeWidth="1.1" opacity="0.8" />
        <path d="M14 40 C22 36 30 28 34 14" strokeWidth="0.9" opacity="0.55" />
      </g>
      <path d="M12 12 L18 18 L12 24 L6 18 Z" fill="#B78A2F" opacity="0.8" />
      <circle cx="30" cy="12" r="2" fill="#C89B3C" />
      <circle cx="12" cy="30" r="2" fill="#C89B3C" />
    </svg>
  );
}

/* -------------------------------------------------------------------------- */
/*  Main cinematic letter experience                                           */
/* -------------------------------------------------------------------------- */

export function ShareStudio({ open, onClose, letterConfig }: ShareStudioProps) {
  const reducedMotion = useReducedMotion();
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const [phase, setPhase] = useState<Phase>('sealed');
  const [sheetReveal, setSheetReveal] = useState(false);
  const [fontSizes, setFontSizes] = useState<number[]>([34, 30, 34]);
  const [viewport, setViewport] = useState(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 1440,
    h: typeof window !== 'undefined' ? window.innerHeight : 900,
  }));

  const layout = useMemo(
    () => computeLayout(viewport.w, viewport.h),
    [viewport.w, viewport.h],
  );

  const hasLetterConfig = letterConfig != null;
  const lineArText = letterConfig?.lines.ar ?? ARABIC_LINE;
  const lineUrText = letterConfig?.lines.ur ?? URDU_LINE;
  const lineEnText = letterConfig?.lines.en ?? ENGLISH_LINE;
  const arScale = hasLetterConfig ? (letterConfig?.typography?.arScale ?? 1) : 1;
  const urScale = hasLetterConfig ? (letterConfig?.typography?.urScale ?? 1) : 1;
  const enScale = hasLetterConfig ? (letterConfig?.typography?.enScale ?? 1) : 1;
  const lhScale = hasLetterConfig ? (letterConfig?.typography?.lineHeightScale ?? 1) : 1;

  const lineSpecs = useMemo<LetterLineSpec[]>(() => {
    if (!hasLetterConfig) return LETTER_LINES;
    return [
      { ...LETTER_LINES[0], text: lineArText },
      { ...LETTER_LINES[1], text: lineUrText },
      { ...LETTER_LINES[2], text: lineEnText },
    ];
  }, [hasLetterConfig, lineArText, lineUrText, lineEnText]);

  const effLineHeights = useMemo(
    () =>
      hasLetterConfig
        ? [
            lineSpecs[0].lineHeight * lhScale,
            lineSpecs[1].lineHeight * lhScale,
            lineSpecs[2].lineHeight * lhScale,
          ]
        : [LETTER_LINES[0].lineHeight, LETTER_LINES[1].lineHeight, LETTER_LINES[2].lineHeight],
    [hasLetterConfig, lineSpecs, lhScale],
  );

  const dedication = useMemo(
    () =>
      computeDedicationSpec(
        {
          recipientName: hasLetterConfig ? letterConfig?.recipientName : undefined,
          senderName: hasLetterConfig ? letterConfig?.senderName : undefined,
          personalLang: letterConfig?.personalLang,
        },
        { isCompact: layout.isCompact, isShort: layout.isShort },
      ),
    [hasLetterConfig, letterConfig?.recipientName, letterConfig?.senderName, letterConfig?.personalLang, layout.isCompact, layout.isShort],
  );
  const [dedFontSize, setDedFontSize] = useState<number>(16);
  const dedToSeg = dedication.segments.find((s) => s.key === 'to') ?? null;
  const dedFromSeg = dedication.segments.find((s) => s.key === 'from') ?? null;

  const animSpeed = hasLetterConfig
    ? Math.min(2, Math.max(0.5, Number(letterConfig?.animationSpeed) || 1))
    : 1;
  const scaleMs = useCallback(
    (ms: number) => (hasLetterConfig ? Math.round(ms / animSpeed) : ms),
    [hasLetterConfig, animSpeed],
  );
  const showMotesEnabled = !hasLetterConfig || letterConfig?.showMotes !== false;
  const sealedTitleText =
    hasLetterConfig && letterConfig?.sealedTitle ? letterConfig.sealedTitle : 'A Special Message Awaits You';
  const openLabelText =
    hasLetterConfig && letterConfig?.openLabel ? letterConfig.openLabel : 'Open Letter';
  const pal = hasLetterConfig ? getPalette(letterConfig?.theme as EventThemeId | undefined) : null;
  const motifToRender: MotifId = hasLetterConfig ? (letterConfig?.motif ?? 'shamsa') : 'shamsa';

  const dialogRef = useRef<HTMLDivElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const openBtnRef = useRef<HTMLButtonElement | null>(null);
  const prevFocusRef = useRef<HTMLElement | null>(null);

  const sheetRef = useRef<HTMLDivElement | null>(null);
  const lineElsRef = useRef<Array<HTMLSpanElement | null>>([null, null, null]);
  const dedLineRef = useRef<HTMLDivElement | null>(null);
  const handRef = useRef<HTMLDivElement | null>(null);
  const dividerRef = useRef<HTMLDivElement | null>(null);

  const timersRef = useRef<number[]>([]);
  const rafRef = useRef<number | null>(null);
  const runIdRef = useRef(0);
  const progressRef = useRef<number[]>([0, 0, 0]);
  const dividerShownRef = useRef(false);
  const seqStartPerfRef = useRef(0);
  const lastPhaseRef = useRef<Phase>('sealed');
  const sheetRevealRef = useRef(false);
  const measureCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const scene = PHASE_SCENE[phase];
  const paperSettled = phase === 'writing' || phase === 'final';
  const unfoldingActive =
    phase === 'unfolding' || phase === 'writing' || phase === 'final';
  const packetVisible = phase === 'sliding' || unfoldingActive;

  const clearTimersAndRaf = useCallback(() => {
    for (const id of timersRef.current) window.clearTimeout(id);
    timersRef.current = [];
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  const schedule = useCallback((ms: number, fn: () => void) => {
    const id = window.setTimeout(() => {
      timersRef.current = timersRef.current.filter((t) => t !== id);
      fn();
    }, ms);
    timersRef.current.push(id);
  }, []);

  /* Fit each line onto ONE single line inside the parchment gold frame.
     Measures the real .rl-ink spans directly — zero duplicate/mirror text nodes in DOM. */
  const fitLines = useCallback(() => {
    const sheet = sheetRef.current;
    if (!sheet) return;
    const els = lineElsRef.current;
    if (!els[0] || !els[1] || !els[2]) return;

    const w = layout.paperW;
    const isCompact = layout.isCompact;
    const hairInset = layout.isShort ? 12 : isCompact ? 14 : 22;
    const hairClear = layout.isShort ? 14 : isCompact ? 14 : 28;
    const usableW = Math.max(
      70,
      Math.min(w * 0.96 - 8, w - hairInset * 2 - hairClear * 2),
    );

    const scaleFactors = hasLetterConfig ? [arScale, urScale, enScale] : [1, 1, 1];
    const rawSizes = lineSpecs.map((spec, i) => {
      const el = els[i];
      const cap = Math.min(spec.capMax, w * spec.capFactor) * scaleFactors[i];
      if (!el) return cap;
      el.style.fontSize = `${cap}px`;
      const natural = el.offsetWidth;
      if (!natural || natural <= 0) return cap;
      return Math.min(cap, (cap * usableW) / natural);
    });

    const innerContentH = layout.paperH - Math.round(layout.paperW * 0.09);
    const availInnerH = innerContentH * 0.96;
    const emblemTotalH = layout.isShort ? 24 + 4 : isCompact ? 36 + 10 : 52 + 16;
    const dividerBlockH = layout.isShort ? 30 : isCompact ? 44 : 60;
    const extraH = emblemTotalH + dividerBlockH + dedication.totalH;
    const neededH =
      rawSizes[0] * effLineHeights[0] +
      rawSizes[1] * effLineHeights[1] +
      rawSizes[2] * effLineHeights[2] +
      extraH;

    let factor = 1;
    if (neededH > availInnerH && neededH > 0) {
      factor = Math.max(0.5, availInnerH / neededH);
    }
    const next = rawSizes.map((s, i) => {
      let sz = Math.floor(s * factor * 10) / 10;
      const el = els[i];
      if (el) {
        for (let guard = 0; guard < 80; guard++) {
          el.style.fontSize = `${sz}px`;
          if (el.offsetWidth <= usableW || sz <= 6) break;
          sz = Math.round((sz - 0.2) * 10) / 10;
        }
      }
      if (el) el.style.fontSize = `${sz}px`;
      return sz;
    });
    setFontSizes((prev) =>
      prev.length === next.length && prev.every((v, i) => Math.abs(v - next[i]) < 0.25)
        ? prev
        : next,
    );

    let nextDedSz = dedication.baseFontSize;
    const dedEl = dedLineRef.current;
    if (dedication.hasDedication && dedEl) {
      dedEl.style.fontSize = `${nextDedSz}px`;
      for (let guard = 0; guard < 80; guard++) {
        if (dedEl.offsetWidth <= usableW || nextDedSz <= 6.5) break;
        nextDedSz = Math.round((nextDedSz - 0.2) * 10) / 10;
        dedEl.style.fontSize = `${nextDedSz}px`;
      }
      nextDedSz = Math.max(6.5, nextDedSz);
    }
    setDedFontSize((prev) => (Math.abs(prev - nextDedSz) < 0.2 ? prev : nextDedSz));
  }, [layout.paperH, layout.paperW, layout.isCompact, layout.isShort, lineSpecs, effLineHeights, hasLetterConfig, arScale, urScale, enScale, dedication]);

  // Load calligraphy fonts early so measurements & strokes are exact (never restarts writing!)
  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    const loads: Promise<unknown>[] = [];
    if (typeof document !== 'undefined' && document.fonts) {
      loads.push(
        document.fonts.load('700 32px "Amiri"', lineArText).catch(() => []),
        document.fonts.load('400 32px "Noto Nastaliq Urdu"', lineUrText).catch(() => []),
        document.fonts
          .load('italic 600 32px "Cormorant Garamond Variable"', lineEnText)
          .catch(() => []),
      );
      if (dedication.hasDedication) {
        loads.push(
          document.fonts
            .load(
              '600 24px "Manrope Variable"',
              dedication.segments.map((s) => s.text).join(' '),
            )
            .catch(() => []),
        );
      }
      Promise.all(loads).then(() => {
        if (!cancelled) fitLines();
      });
    }
    return () => {
      cancelled = true;
    };
  }, [open, fitLines, lineArText, lineUrText, lineEnText, dedication.hasDedication, dedication.segments]);

  useLayoutEffect(() => {
    if (!open) return;
    fitLines();
  }, [open, fitLines]);

  useEffect(() => {
    if (!open) return;
    const onResize = () => {
      setViewport({ w: window.innerWidth, h: window.innerHeight });
    };
    window.addEventListener('resize', onResize, { passive: true });
    return () => window.removeEventListener('resize', onResize);
  }, [open]);

  useLayoutEffect(() => {
    if (open) fitLines();
  }, [open, layout.paperW, layout.paperH, fitLines]);

  /* Measure live ink boxes in local sheet CSS pixels (exact alphabetic baseline from canvas metrics) */
  const measureLineTargets = useCallback((): LineMeasure[] => {
    const sheet = sheetRef.current;
    const PW = layout.paperW;
    const PH = layout.paperH;
    if (!sheet) {
      return lineSpecs.map((spec, i) => {
        const w = PW * 0.72;
        const left = (PW - w) / 2;
        const h = spec.lineHeight * (fontSizes[i] || 32);
        const top = PH * 0.28 + i * (h + 40);
        const baselineFromTop = h * 0.68;
        return {
          left,
          right: left + w,
          w,
          top,
          h,
          nibY: top + baselineFromTop,
          baselineFromTop,
          dir: spec.dir,
          key: spec.key,
          fontSize: fontSizes[i] || 32,
        };
      });
    }
    const sr = sheet.getBoundingClientRect();
    const k = sr.width > 0 ? PW / sr.width : 1;
    if (!measureCanvasRef.current) {
      measureCanvasRef.current = document.createElement('canvas');
    }
    const ctx = measureCanvasRef.current.getContext('2d');

    return lineSpecs.map((spec, i) => {
      const el = lineElsRef.current[i];
      const fs = fontSizes[i] || 32;
      let left = PW * 0.1;
      let w = PW * 0.8;
      let top = PH * 0.25 + i * 120;
      let h = spec.lineHeight * fs;
      if (el) {
        const r = el.getBoundingClientRect();
        left = (r.left - sr.left) * k;
        w = (r.width || el.offsetWidth) * k || w;
        top = (r.top - sr.top) * k;
        h = (r.height || el.offsetHeight) * k || h;
      }
      let baselineFromTop =
        h * (spec.key === 'ar' ? 0.64 : spec.key === 'ur' ? 0.78 : 0.72);
      if (ctx) {
        ctx.save();
        ctx.font = fontShorthandFor(spec.key, fs);
        ctx.direction = spec.dir;
        const m = ctx.measureText(spec.text);
        ctx.restore();
        const fbAsc = m.fontBoundingBoxAscent || fs * 1.1;
        const fbDesc = m.fontBoundingBoxDescent || fs * 0.35;
        if (fbAsc + fbDesc > 0) baselineFromTop = (h - (fbAsc + fbDesc)) / 2 + fbAsc;
      }
      return {
        left,
        right: left + w,
        w,
        top,
        h,
        nibY: top + baselineFromTop,
        baselineFromTop,
        dir: spec.dir,
        key: spec.key,
        fontSize: fs,
      };
    });
  }, [layout.paperW, layout.paperH, fontSizes, lineSpecs]);

  const measureRef = useRef(measureLineTargets);
  const lineSpecsRef = useRef(lineSpecs);
  useEffect(() => {
    measureRef.current = measureLineTargets;
  }, [measureLineTargets]);
  useEffect(() => {
    lineSpecsRef.current = lineSpecs;
  }, [lineSpecs]);

  const applyHiddenInk = useCallback(() => {
    progressRef.current = [0, 0, 0];
    dividerShownRef.current = false;
    if (dividerRef.current) dividerRef.current.style.opacity = '0';
    lineSpecsRef.current.forEach((spec, i) => {
      const el = lineElsRef.current[i];
      if (el) el.style.clipPath = hiddenClip(spec.dir);
      const row = el?.closest('.rl-line');
      if (row) row.setAttribute('data-progress', '0');
    });
  }, []);

  const applyFinalInk = useCallback(() => {
    progressRef.current = [1, 1, 1];
    dividerShownRef.current = true;
    if (dividerRef.current) dividerRef.current.style.opacity = '1';
    lineSpecsRef.current.forEach((_, i) => {
      const el = lineElsRef.current[i];
      if (el) el.style.clipPath = 'none';
      const row = el?.closest('.rl-line');
      if (row) row.setAttribute('data-progress', '1');
    });
  }, []);

  useLayoutEffect(() => {
    if (!open) return;
    if (phase === 'final') applyFinalInk();
    else applyHiddenInk();
  }, [open, phase, applyFinalInk, applyHiddenInk]);

  /* Master sequence: one absolute rAF clock drives phases, sheet reveal, ink & hand together. */
  const startCinematicSequence = useCallback(() => {
    clearTimersAndRaf();
    runIdRef.current += 1;
    const runId = runIdRef.current;

    if (reducedMotion) {
      sheetRevealRef.current = true;
      setSheetReveal(true);
      lastPhaseRef.current = 'final';
      applyFinalInk();
      setPhase('final');
      return;
    }

    const timing = buildLetterTiming({
      isShort: layout.isShort,
      animSpeed,
      isCustom: hasLetterConfig,
    });
    seqStartPerfRef.current = performance.now();
    lastPhaseRef.current = 'unsealing';
    sheetRevealRef.current = false;
    setSheetReveal(false);
    applyHiddenInk();
    setPhase('unsealing');

    const tick = (ts: number) => {
      if (runIdRef.current !== runId) return;
      const t = Math.max(0, ts - seqStartPerfRef.current);

      let nextPhase: Phase = 'unsealing';
      if (t >= timing.tHandEnd) nextPhase = 'final';
      else if (t >= timing.tWriting) nextPhase = 'writing';
      else if (t >= timing.tUnfolding) nextPhase = 'unfolding';
      else if (t >= timing.tSliding) nextPhase = 'sliding';
      else if (t >= timing.tFlapOpen) nextPhase = 'flap-open';

      if (nextPhase !== lastPhaseRef.current) {
        lastPhaseRef.current = nextPhase;
        setPhase(nextPhase);
      }

      if (t >= timing.tSheetReveal && !sheetRevealRef.current) {
        sheetRevealRef.current = true;
        setSheetReveal(true);
      }

      if (t >= timing.tWriting && t < timing.tHandEnd) {
        const measures = measureRef.current();
        const space = {
          paperRight: layout.paperW,
          paperBottom: layout.paperH,
          handW: layout.handW,
          isShort: layout.isShort,
        };
        const hf = computeHandFrame(t, timing, measures, space);
        lineSpecsRef.current.forEach((spec, i) => {
          const el = lineElsRef.current[i];
          if (el) el.style.clipPath = progressClip(spec.dir, hf.progress[i]);
          const row = el?.closest('.rl-line');
          if (row) row.setAttribute('data-progress', hf.progressAttr[i]);
        });
        const showDiv = hf.progress[1] > 0.92;
        dividerShownRef.current = showDiv;
        if (dividerRef.current) dividerRef.current.style.opacity = showDiv ? '1' : '0';

        const hand = handRef.current;
        if (hand) {
          hand.style.transform = `translate3d(${hf.hx.toFixed(2)}px, ${hf.hy.toFixed(2)}px, 0) rotate(${hf.rot.toFixed(2)}deg)`;
          hand.style.opacity = hf.opacity.toFixed(3);
          hand.dataset.phaseKind = hf.kind;
          hand.dataset.lineIndex = String(hf.lineIndex);
          hand.classList.toggle('is-ltr-pen', hf.ltrPen);
        }
      }

      if (t < timing.tHandEnd) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        rafRef.current = null;
        lastPhaseRef.current = 'final';
        applyFinalInk();
        setPhase('final');
      }
    };

    rafRef.current = requestAnimationFrame(tick);
  }, [clearTimersAndRaf, reducedMotion, applyHiddenInk, applyFinalInk, layout.isShort, layout.paperW, layout.paperH, layout.handW, animSpeed, hasLetterConfig]);

  const jumpToFinal = useCallback(() => {
    clearTimersAndRaf();
    runIdRef.current += 1;
    lastPhaseRef.current = 'final';
    sheetRevealRef.current = true;
    setSheetReveal(true);
    applyFinalInk();
    setPhase('final');
  }, [clearTimersAndRaf, applyFinalInk]);

  const handleOpenLetter = useCallback(() => {
    if (phase !== 'sealed') return;
    startCinematicSequence();
  }, [phase, startCinematicSequence]);

  /* Video export modal state & handlers */
  const [videoModalOpen, setVideoModalOpen] = useState(false);
  const [videoFormat, setVideoFormat] = useState<VideoExportFormat>('mp4');
  const [videoStage, setVideoStage] = useState<'idle' | 'rendering' | 'done' | 'cancelled' | 'error'>('idle');
  const [videoProgress, setVideoProgress] = useState(0);
  const [videoStageLabel, setVideoStageLabel] = useState('');
  const [videoError, setVideoError] = useState('');
  const [videoResult, setVideoResult] = useState<VideoExportResult | null>(null);
  const [videoResultUrl, setVideoResultUrl] = useState('');
  const [videoCaps, setVideoCaps] = useState<VideoExportCapabilities | null>(null);
  const [videoShareNote, setVideoShareNote] = useState('');

  const videoModalOpenRef = useRef(false);
  const videoAbortRef = useRef<AbortController | null>(null);
  const videoModalBoxRef = useRef<HTMLDivElement | null>(null);
  const videoUrlRef = useRef('');

  const clearVideoResult = useCallback(() => {
    if (videoUrlRef.current) {
      URL.revokeObjectURL(videoUrlRef.current);
      videoUrlRef.current = '';
    }
    setVideoResult(null);
    setVideoResultUrl('');
  }, []);

  const closeVideoModal = useCallback(() => {
    videoModalOpenRef.current = false;
    const ac = videoAbortRef.current;
    if (ac) ac.abort();
    videoAbortRef.current = null;
    setVideoModalOpen(false);
    setVideoStage('idle');
    setVideoProgress(0);
    clearVideoResult();
  }, [clearVideoResult]);

  const openVideoModal = useCallback(() => {
    clearVideoResult();
    setVideoStage('idle');
    setVideoProgress(0);
    setVideoError('');
    setVideoStageLabel('');
    videoModalOpenRef.current = true;
    setVideoModalOpen(true);
    probeVideoExportSupport()
      .then((caps) => setVideoCaps(caps))
      .catch(() => {});
  }, [clearVideoResult]);

  useEffect(() => {
    if (!open && videoModalOpenRef.current) {
      videoModalOpenRef.current = false;
      videoAbortRef.current?.abort();
      videoAbortRef.current = null;
      setVideoModalOpen(false);
      clearVideoResult();
    }
  }, [open, clearVideoResult]);

  useEffect(() => {
    return () => {
      videoAbortRef.current?.abort();
      if (videoUrlRef.current) {
        URL.revokeObjectURL(videoUrlRef.current);
        videoUrlRef.current = '';
      }
    };
  }, []);

  useEffect(() => {
    if (!videoModalOpen) return;
    const t = window.setTimeout(() => {
      const first = videoModalBoxRef.current?.querySelector<HTMLElement>(
        'button:not([disabled]), a[href]',
      );
      first?.focus();
    }, 30);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        closeVideoModal();
        return;
      }
      if (e.key !== 'Tab' || !videoModalBoxRef.current) return;
      const items = Array.from(
        videoModalBoxRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), a[href]',
        ),
      ).filter((el) => el.offsetParent !== null);
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('keydown', onKey, true);
    };
  }, [videoModalOpen, closeVideoModal]);

  const startVideoExport = useCallback(async () => {
    videoAbortRef.current?.abort();
    clearVideoResult();
    setVideoStage('rendering');
    setVideoProgress(0);
    setVideoError('');
    setVideoStageLabel('Preparing calligraphy fonts');
    const ac = new AbortController();
    videoAbortRef.current = ac;

    try {
      const result = await exportLetterVideo({
        format: videoFormat,
        letterConfig,
        signal: ac.signal,
        onProgress: (ratio, label) => {
          if (ac.signal.aborted) return;
          setVideoProgress(Math.max(0, Math.min(100, Math.floor(ratio * 100))));
          setVideoStageLabel(label);
        },
      });
      if (ac.signal.aborted) return;
      if (!result || !result.blob || result.blob.size <= 0) {
        throw new Error('Export finished without producing video data. Please try another format.');
      }
      const url = URL.createObjectURL(result.blob);
      videoUrlRef.current = url;
      setVideoResult(result);
      setVideoResultUrl(url);
      setVideoProgress(100);
      setVideoStageLabel('Complete');
      setVideoStage('done');
    } catch (err) {
      if (isExportAbortError(err) || ac.signal.aborted) {
        clearVideoResult();
        setVideoProgress(0);
        setVideoStageLabel('Cancelled');
        setVideoStage('cancelled');
        return;
      }
      clearVideoResult();
      setVideoError(
        err instanceof Error && err.message
          ? err.message
          : 'Video export failed. Please try another format.',
      );
      setVideoStage('error');
    } finally {
      if (videoAbortRef.current === ac) videoAbortRef.current = null;
    }
  }, [videoFormat, letterConfig, clearVideoResult]);

  const handleCancelVideoExport = useCallback(() => {
    videoAbortRef.current?.abort();
  }, []);

  const canWebShareThisVideo = useMemo(() => {
    if (videoStage !== 'done' || !videoResult || !videoResult.blob || videoResult.blob.size <= 0) return false;
    try {
      const file = new File([videoResult.blob], videoResult.filename, { type: videoResult.mimeType });
      return canShareVideoFile(file);
    } catch {
      return false;
    }
  }, [videoStage, videoResult]);

  const handleShareVideoFile = useCallback(async () => {
    if (!videoResult || !videoResult.blob || videoResult.blob.size === 0) return;
    const file = new File([videoResult.blob], videoResult.filename, { type: videoResult.mimeType });
    if (!canShareVideoFile(file)) {
      setVideoShareNote(
        'Direct video file sharing is not supported in this browser right now. Use Download video to save the file, then attach it in your app.',
      );
      return;
    }
    try {
      await navigator.share({
        files: [file],
        title: letterConfig?.titleEn || 'Royal Wiladat Letter',
        text: 'A blessed Wiladat greeting for you',
      });
    } catch (err) {
      if (err && typeof err === 'object' && (err as { name?: string }).name === 'AbortError') {
        setVideoShareNote('Share sheet dismissed — your video is still ready below.');
      } else {
        setVideoShareNote('The browser could not complete video sharing. Use Download video to save the file.');
      }
    }
  }, [videoResult, letterConfig?.titleEn]);

  const handleReplay = useCallback(() => {
    if (videoModalOpenRef.current) {
      closeVideoModal();
    }
    clearTimersAndRaf();
    runIdRef.current += 1;
    if (reducedMotion) {
      jumpToFinal();
      return;
    }
    lastPhaseRef.current = 'sealed';
    sheetRevealRef.current = false;
    setSheetReveal(false);
    setPhase('sealed');
    applyHiddenInk();
    schedule(scaleMs(340), () => startCinematicSequence());
  }, [closeVideoModal, clearTimersAndRaf, jumpToFinal, reducedMotion, applyHiddenInk, schedule, scaleMs, startCinematicSequence]);

  // Reduced motion switched on mid-sequence -> settle immediately in final letter
  useEffect(() => {
    if (open && reducedMotion && phase !== 'sealed' && phase !== 'final') {
      jumpToFinal();
    }
  }, [open, reducedMotion, phase, jumpToFinal]);

  // Open lifecycle: reset state, focus management, scroll lock, Escape & Tab trap
  useEffect(() => {
    if (!open) return;

    clearTimersAndRaf();
    runIdRef.current += 1;
    lastPhaseRef.current = 'sealed';
    sheetRevealRef.current = false;
    setPhase('sealed');
    setSheetReveal(false);
    progressRef.current = [0, 0, 0];
    dividerShownRef.current = false;
    if (dividerRef.current) dividerRef.current.style.opacity = '0';
    lineSpecsRef.current.forEach((spec, i) => {
      const el = lineElsRef.current[i];
      if (el) el.style.clipPath = hiddenClip(spec.dir);
      el?.closest('.rl-line')?.setAttribute('data-progress', '0');
    });

    prevFocusRef.current = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const t = window.setTimeout(() => {
      openBtnRef.current?.focus();
    }, 80);

    const onKey = (e: KeyboardEvent) => {
      if (videoModalOpenRef.current) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key !== 'Tab' || !dialogRef.current) return;
      const focusables = Array.from(
        dialogRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])',
        ),
      ).filter((el) => el.offsetParent !== null);
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };

    window.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
      clearTimersAndRaf();
      runIdRef.current += 1;
      prevFocusRef.current?.focus?.();
    };
  }, [open, onClose, clearTimersAndRaf]);

  const handleWhatsApp = useCallback(() => {
    if (hasLetterConfig && letterConfig) {
      const text = buildLetterWhatsAppFromConfig(letterConfig);
      const url = `https://wa.me/?text=${encodeURIComponent(text)}`;
      window.open(url, '_blank', 'noopener,noreferrer');
      return;
    }
    shareOnWhatsApp(buildLetterWhatsAppText());
  }, [hasLetterConfig, letterConfig]);

  useEffect(() => {
    if (!open || !hasLetterConfig) return;
    const prevTitle = document.title;
    if (letterConfig?.titleEn && letterConfig.titleEn.trim()) {
      document.title = letterConfig.titleEn.trim();
    }
    return () => {
      document.title = prevTitle;
    };
  }, [open, hasLetterConfig, letterConfig?.titleEn]);

  if (!open) return null;

  /* ---- Position & transform values derived cleanly from phase + layout ---- */
  let envCenterY = layout.env1CenterY;
  if (phase === 'sliding') envCenterY = layout.envOutCenterY;
  if (phase === 'unfolding' || phase === 'writing' || phase === 'final') {
    envCenterY = layout.envOutCenterY + Math.round(layout.vh * 0.06);
  }
  const envTop = envCenterY - layout.envH / 2;
  const envelopeOpacity =
    phase === 'unfolding' || phase === 'writing' || phase === 'final' ? 0 : 1;

  const envTransitionMs =
    phase === 'final' || phase === 'sealed'
      ? 0
      : phase === 'unfolding'
        ? 1400
        : 1500;
  const envTransform = `translate3d(${layout.envLeft}px, ${envTop}px, 0px)`;

  let packetCenterY = layout.env1CenterY + layout.packetInOffsetY;
  if (phase === 'flap-open') packetCenterY = layout.env1CenterY + layout.packetInOffsetY;
  if (phase === 'sliding') packetCenterY = layout.hoverCenterY;
  if (unfoldingActive) packetCenterY = layout.letterCenterY;

  const packetScaleNow = unfoldingActive ? 1 : layout.packetScale;
  const packetTx = layout.vw / 2 - layout.paperW / 2;
  const packetTy = Math.round(packetCenterY * 100) / 100 - layout.paperH / 2;
  const paperTransform = `translate3d(${packetTx}px, ${packetTy}px, 0px) scale(${packetScaleNow})`;
  const paperTransitionMs =
    phase === 'final'
      ? 0
      : phase === 'sliding'
        ? 1500
        : phase === 'unfolding'
          ? 1400
          : phase === 'sealed'
            ? 0
            : 700;

  // Flap stays closed while wax breaks, then lifts in 3D from top hinge
  const flapDeg = phase === 'sealed' || phase === 'unsealing' ? 0 : -152;
  const flapTransitionMs = phase === 'flap-open' ? 1350 : phase === 'sealed' ? 0 : 1200;
  const flapH = (layout.envH * 178.56) / 372;

  const handH = Math.round(layout.handW / HAND_IMG_ASPECT);
  const sheetIsFinal = paperSettled || sheetReveal;

  const sealSize = Math.round(Math.max(62, layout.envW * 0.16));
  const rosetteSize = layout.isShort ? 24 : layout.isCompact ? 36 : 52;
  const dividerW = Math.round(Math.min(layout.paperW * 0.44, 210));
  const sideFrameInset = layout.isShort ? 7 : layout.isCompact ? 8 : 14;
  const innerHairlineInset = layout.isShort ? 12 : layout.isCompact ? 14 : 22;

  // Ambient gold dust motes (pre-computed deterministic positions; capped count)
  const ambientCount = layout.isCompact ? 12 : 20;
  const finalParticles = layout.isCompact ? 12 : 24;
  const particles = Array.from({ length: ambientCount }, (_, i) => {
    const x = ((i * 37 + 19) % 100);
    const y = ((i * 53 + 11) % 100);
    const dur = 9 + ((i * 7) % 9);
    const delay = -((i * 1.7) % 12);
    const size = 2 + (i % 3);
    return { x, y, dur, delay, size, key: i };
  });
  const finalMotes = Array.from({ length: finalParticles }, (_, i) => {
    const x = ((i * 29 + 7) % 100);
    const y = ((i * 41 + 23) % 100);
    const dur = 7 + ((i * 5) % 8);
    const delay = -((i * 0.9) % 10);
    const size = 2 + (i % 2);
    return { x, y, dur, delay, size, key: i };
  });

  return (
    <div
      className={`studio-overlay royal-letter rl-phase-${phase}`}
      style={pal ? { background: pal.roomCssVars['--rl-room-outer'] } : undefined}
      data-scene={scene}
      data-phase={phase}
      data-noor-ignore="true"
      onMouseDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
    >
      <div
        ref={dialogRef}
        className="rl-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="rl-dialog-title"
      >
        <h2 id="rl-dialog-title" className="sr-only">
          Royal Wiladat Letter
        </h2>

        {/* Ambient room atmosphere & soft candlelight */}
        <div
          className="rl-atmosphere"
          aria-hidden="true"
          style={
            pal
              ? {
                  background: `radial-gradient(ellipse 80% 65% at 50% 42%, ${pal.roomCssVars['--rl-room-core']} 0%, ${pal.roomCssVars['--rl-room-mid']} 56%, ${pal.roomCssVars['--rl-room-outer']} 100%)`,
                }
              : undefined
          }
        >
          <div className="rl-candle-glow" />
          <div className="rl-lattice-bg" />
          <div className="rl-vignette" />
          <div className="rl-ambient-dust">
            {showMotesEnabled && particles.map((p) => (
              <span
                key={p.key}
                className="rl-dust-mote"
                style={{
                  left: `${p.x}%`,
                  top: `${p.y}%`,
                  width: `${p.size}px`,
                  height: `${p.size}px`,
                  animationDuration: `${p.dur}s`,
                  animationDelay: `${p.delay}s`,
                }}
              />
            ))}
          </div>
        </div>

        {/* Final scene ambient golden motes around the completed parchment */}
        {phase === 'final' && !reducedMotion && showMotesEnabled && (
          <div className="rl-final-motes" aria-hidden="true">
            {finalMotes.map((m) => (
              <span
                key={m.key}
                className="rl-final-mote"
                style={{
                  left: `${m.x}%`,
                  top: `${m.y}%`,
                  width: `${m.size}px`,
                  height: `${m.size}px`,
                  animationDuration: `${m.dur}s`,
                  animationDelay: `${m.delay}s`,
                }}
              />
            ))}
          </div>
        )}

        {/* Persistent close button */}
        <button
          ref={closeBtnRef}
          type="button"
          className="rl-close-btn"
          aria-label="Close letter"
          onClick={onClose}
        >
          <CloseIcon size={20} />
        </button>

        {/* Stage plane — crisp deterministic layer order for envelope, paper, flap */}
        <div className="rl-stage-plane" aria-hidden={false}>
          {/* 1. Envelope back wall & emerald silk interior (z 10) */}
          <div
            className="rl-env-back"
            style={{
              width: layout.envW,
              height: layout.envH,
              transform: envTransform,
              opacity: envelopeOpacity,
              transitionDuration: `${envTransitionMs}ms`,
              transitionProperty: 'transform, opacity',
            }}
          >
            <svg
              width={layout.envW}
              height={layout.envH}
              viewBox="0 0 600 372"
              preserveAspectRatio="none"
              className="rl-svg-fill"
              aria-hidden="true"
              focusable="false"
            >
              <defs>
                <linearGradient id={`${uid}-envBackEdge`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#EFE5CE" />
                  <stop offset="100%" stopColor="#DCCDA9" />
                </linearGradient>
                <radialGradient id={`${uid}-envInner`} cx="50%" cy="42%" r="68%">
                  <stop offset="0%" stopColor={pal ? pal.innerStops[0] : '#0A3B2B'} />
                  <stop offset="68%" stopColor={pal ? pal.innerStops[1] : '#05261C'} />
                  <stop offset="100%" stopColor={pal ? pal.innerStops[2] : '#02150F'} />
                </radialGradient>
                <pattern
                  id={`${uid}-envPat`}
                  width="40"
                  height="40"
                  patternUnits="userSpaceOnUse"
                >
                  <g
                    fill="none"
                    stroke="#D4AF37"
                    strokeWidth="0.7"
                    opacity="0.26"
                  >
                    <rect x="12" y="12" width="16" height="16" />
                    <rect
                      x="12"
                      y="12"
                      width="16"
                      height="16"
                      transform="rotate(45 20 20)"
                    />
                    <circle cx="20" cy="20" r="2.2" />
                    <path d="M0 20 H7 M33 20 H40 M20 0 V7 M20 33 V40" />
                  </g>
                </pattern>
              </defs>
              <rect x="0" y="0" width="600" height="372" rx="10" fill={`url(#${uid}-envBackEdge)`} />
              <rect x="5" y="5" width="590" height="362" rx="7" fill={`url(#${uid}-envInner)`} />
              <rect x="5" y="5" width="590" height="362" rx="7" fill={`url(#${uid}-envPat)`} />
              <rect
                x="5"
                y="5"
                width="590"
                height="362"
                rx="7"
                fill="none"
                stroke="rgba(212,175,55,0.28)"
                strokeWidth="1"
              />
            </svg>
          </div>

          {/* 2. Emerging & unfolding letter parchment (z 20, between back and front pocket) */}
          <div
            className={`rl-letter-flight${paperSettled ? ' is-flat' : ''}`}
            style={{
              width: layout.paperW,
              height: layout.paperH,
              transform: paperTransform,
              transitionDuration: `${paperTransitionMs}ms`,
              visibility: packetVisible || sheetIsFinal || unfoldingActive ? 'visible' : 'hidden',
            }}
          >
            {/* Folded 3-panel paper geometry for physical unfolding */}
            {!paperSettled && (
              <div className="rl-paper-3d" style={{ visibility: packetVisible ? 'visible' : 'hidden' }}>
                {/* Top third: hinge at bottom of top third */}
                <div className="rl-band-holder rl-band-holder--top" style={{ height: layout.paperH / 3 }}>
                  <div
                    className={`rl-band-rotor rl-band-rotor--top${unfoldingActive ? ' is-unfolded' : ''}`}
                    style={{ transform: `rotateX(${unfoldingActive ? 0 : -164}deg)` }}
                  >
                    <div className="rl-band-face rl-band-face--front rl-band-front--top" style={{ height: layout.paperH / 3 }} />
                    <div className="rl-band-face rl-band-face--back" style={{ height: layout.paperH / 3 }} />
                  </div>
                </div>
                {/* Middle third */}
                <div
                  className="rl-band-middle"
                  style={{ top: layout.paperH / 3, height: layout.paperH / 3 }}
                />
                {/* Bottom third: hinge at top of bottom third */}
                <div
                  className="rl-band-holder rl-band-holder--bottom"
                  style={{ top: (layout.paperH / 3) * 2, height: layout.paperH / 3 }}
                >
                  <div
                    className={`rl-band-rotor rl-band-rotor--bottom${unfoldingActive ? ' is-unfolded' : ''}`}
                    style={{ transform: `rotateX(${unfoldingActive ? 0 : 166}deg)` }}
                  >
                    <div className="rl-band-face rl-band-face--front rl-band-front--bottom" style={{ height: layout.paperH / 3 }} />
                    <div className="rl-band-face rl-band-face--back" style={{ height: layout.paperH / 3 }} />
                  </div>
                </div>
              </div>
            )}

            {/* The seamless final letter sheet */}
            <div
              ref={sheetRef}
              className={`rl-letter-sheet${sheetIsFinal ? ' is-visible' : ''}${paperSettled ? ' is-settled' : ''}`}
            >
              {/* Cotton paper lighting & grain */}
              <div className="rl-paper-shade" aria-hidden="true" />

              {/* Double gold frame + corner ornaments */}
              <svg
                className="rl-letter-frame"
                width={layout.paperW}
                height={layout.paperH}
                viewBox={`0 0 ${layout.paperW} ${layout.paperH}`}
                aria-hidden="true"
                focusable="false"
              >
                <defs>
                  <linearGradient id={`${uid}-frameGold`} x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#D9B45A" />
                    <stop offset="45%" stopColor="#A97722" />
                    <stop offset="100%" stopColor="#C99D40" />
                  </linearGradient>
                </defs>
                <rect
                  x={sideFrameInset}
                  y={sideFrameInset}
                  width={layout.paperW - sideFrameInset * 2}
                  height={layout.paperH - sideFrameInset * 2}
                  fill="none"
                  stroke={`url(#${uid}-frameGold)`}
                  strokeWidth="1.3"
                  opacity="0.78"
                />
                <rect
                  x={innerHairlineInset}
                  y={innerHairlineInset}
                  width={layout.paperW - innerHairlineInset * 2}
                  height={layout.paperH - innerHairlineInset * 2}
                  fill="none"
                  stroke={`url(#${uid}-frameGold)`}
                  strokeWidth="0.7"
                  opacity="0.52"
                />
              </svg>

              <div
                className="rl-corners"
                style={{ inset: `${sideFrameInset - 1}px` }}
                aria-hidden="true"
              >
                <span className="rl-corner rl-corner--tl">
                  <CornerFlourish rotate={0} />
                </span>
                <span className="rl-corner rl-corner--tr">
                  <CornerFlourish rotate={90} />
                </span>
                <span className="rl-corner rl-corner--br">
                  <CornerFlourish rotate={180} />
                </span>
                <span className="rl-corner rl-corner--bl">
                  <CornerFlourish rotate={270} />
                </span>
              </div>

              {/* Letter content composition */}
              <div className="rl-letter-content">
                <div className="rl-letter-emblem" aria-hidden="true">
                  <span className="rl-emblem-line" />
                  {hasLetterConfig ? (
                    <LetterMotifEmblem motif={motifToRender} size={rosetteSize} id={`${uid}-sh`} />
                  ) : (
                    <ShamsaRosette size={rosetteSize} id={`${uid}-sh`} />
                  )}
                  <span className="rl-emblem-line" />
                </div>

                <div className="rl-lines">
                  <div
                    className="rl-line rl-line--ar"
                    dir="rtl"
                    lang="ar"
                    data-line="ar"
                    data-progress="0"
                  >
                    <span
                      ref={(el) => {
                        lineElsRef.current[0] = el;
                      }}
                      className="rl-ink rl-ink--ar"
                      style={{
                        fontSize: `${fontSizes[0]}px`,
                        lineHeight: effLineHeights[0],
                      }}
                    >
                      {lineSpecs[0].text}
                    </span>
                  </div>

                  <div
                    className="rl-line rl-line--ur"
                    dir="rtl"
                    lang="ur"
                    data-line="ur"
                    data-progress="0"
                  >
                    <span
                      ref={(el) => {
                        lineElsRef.current[1] = el;
                      }}
                      className="rl-ink rl-ink--ur"
                      style={{
                        fontSize: `${fontSizes[1]}px`,
                        lineHeight: effLineHeights[1],
                      }}
                    >
                      {lineSpecs[1].text}
                    </span>
                  </div>

                  <div
                    ref={dividerRef}
                    className="rl-letter-divider"
                    aria-hidden="true"
                  >
                    <svg
                      width={dividerW}
                      height="24"
                      viewBox="0 0 220 24"
                      focusable="false"
                    >
                      <defs>
                        <linearGradient id={`${uid}-divGold`} x1="0" y1="0" x2="1" y2="0">
                          <stop offset="0%" stopColor="#C89B3C" stopOpacity="0" />
                          <stop offset="30%" stopColor="#B8892D" stopOpacity="0.85" />
                          <stop offset="50%" stopColor="#A97722" />
                          <stop offset="70%" stopColor="#B8892D" stopOpacity="0.85" />
                          <stop offset="100%" stopColor="#C89B3C" stopOpacity="0" />
                        </linearGradient>
                      </defs>
                      <line x1="4" y1="12" x2="88" y2="12" stroke={`url(#${uid}-divGold)`} strokeWidth="1.2" />
                      <line x1="132" y1="12" x2="216" y2="12" stroke={`url(#${uid}-divGold)`} strokeWidth="1.2" />
                      <path d="M110 4 L117 12 L110 20 L103 12 Z" fill="none" stroke="#B8892D" strokeWidth="1.2" />
                      <circle cx="110" cy="12" r="2" fill="#B8892D" />
                      <circle cx="94" cy="12" r="1.5" fill="#B8892D" />
                      <circle cx="126" cy="12" r="1.5" fill="#B8892D" />
                    </svg>
                  </div>

                  <div
                    className="rl-line rl-line--en"
                    dir="ltr"
                    lang="en"
                    data-line="en"
                    data-progress="0"
                  >
                    <span
                      ref={(el) => {
                        lineElsRef.current[2] = el;
                      }}
                      className="rl-ink rl-ink--en"
                      style={{
                        fontSize: `${fontSizes[2]}px`,
                        lineHeight: effLineHeights[2],
                      }}
                    >
                      {lineSpecs[2].text}
                    </span>
                  </div>

                  {dedication.hasDedication && (
                    <div
                      className="rl-dedication"
                      data-testid="rl-dedication"
                      style={{ height: `${dedication.boxH}px`, marginTop: `${dedication.marginTop}px` }}
                    >
                      <div
                        ref={dedLineRef}
                        className="rl-dedication-line"
                        dir="ltr"
                        style={{ fontSize: `${dedFontSize}px`, gap: `${dedication.gap}px` }}
                      >
                        {dedToSeg && (
                          <span className="rl-ded-seg" dir={dedToSeg.dir} data-ded="recipient">
                            {dedToSeg.text}
                          </span>
                        )}
                        {dedToSeg && dedFromSeg && (
                          <svg
                            className="rl-ded-sep"
                            width={dedication.sepSize}
                            height={dedication.sepSize}
                            viewBox="0 0 10 10"
                            aria-hidden="true"
                            focusable="false"
                          >
                            <path d="M5 1 L9 5 L5 9 L1 5 Z" fill="#B8892D" />
                          </svg>
                        )}
                        {dedFromSeg && (
                          <span className="rl-ded-seg" dir={dedFromSeg.dir} data-ded="sender">
                            {dedFromSeg.text}
                          </span>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Realistic writing hand holding golden fountain pen (Scene 4 only) */}
              {phase === 'writing' && !reducedMotion && (
                <div
                  ref={handRef}
                  className="rl-writing-hand"
                  aria-hidden="true"
                  data-phase-kind="idle"
                  data-line-index="-1"
                  style={{
                    opacity: 0,
                    ['--hand-w' as string]: `${layout.handW}px`,
                    ['--hand-h' as string]: `${handH}px`,
                  }}
                >
                  <div className="rl-writing-hand__inner">
                    <img
                      src="/images/hand-pen.webp"
                      alt=""
                      width={layout.handW}
                      height={Math.round(handH)}
                      draggable={false}
                      className="rl-hand-img rl-hand-img--main"
                      style={{
                        width: `${layout.handW}px`,
                        height: `${handH}px`,
                        left: `${-NIB_IMG_X * layout.handW}px`,
                        top: `${-NIB_IMG_Y * handH}px`,
                      }}
                    />
                    <img
                      src="/images/hand-pen.webp"
                      alt=""
                      width={layout.handW}
                      height={Math.round(handH)}
                      draggable={false}
                      className="rl-hand-img rl-hand-img--mirror"
                      style={{
                        width: `${layout.handW}px`,
                        height: `${handH}px`,
                        left: `${-(1 - NIB_IMG_X) * layout.handW}px`,
                        top: `${-NIB_IMG_Y * handH}px`,
                      }}
                    />
                    <span className="rl-nib-glint" />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* 3. Front pocket (z 30, polygon in SVG — hides paper still inside slot) */}
          <div
            className="rl-env-pocket"
            style={{
              width: layout.envW,
              height: layout.envH,
              transform: envTransform,
              opacity: envelopeOpacity,
              transitionDuration: `${envTransitionMs}ms`,
            }}
            aria-hidden="true"
          >
            <svg
              width={layout.envW}
              height={layout.envH}
              viewBox="0 0 600 372"
              preserveAspectRatio="none"
              className="rl-svg-fill"
              focusable="false"
            >
              <defs>
                <linearGradient id={`${uid}-pocketIvory`} x1="0.1" y1="0" x2="0.85" y2="1">
                  <stop offset="0%" stopColor={pal ? pal.pocketStops[0] : '#FCF8EE'} />
                  <stop offset="45%" stopColor={pal ? pal.pocketStops[1] : '#F3EAD5'} />
                  <stop offset="100%" stopColor={pal ? pal.pocketStops[2] : '#E2D2B1'} />
                </linearGradient>
                <linearGradient id={`${uid}-pocketSideShade`} x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#9F8551" stopOpacity="0.22" />
                  <stop offset="18%" stopColor="#FFFFFF" stopOpacity="0" />
                  <stop offset="82%" stopColor="#FFFFFF" stopOpacity="0" />
                  <stop offset="100%" stopColor="#9F8551" stopOpacity="0.24" />
                </linearGradient>
                <linearGradient id={`${uid}-pocketGold`} x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor={pal ? pal.pocketGoldStops[0] : '#E2C168'} />
                  <stop offset="50%" stopColor={pal ? pal.pocketGoldStops[1] : '#B5862C'} />
                  <stop offset="100%" stopColor={pal ? pal.pocketGoldStops[2] : '#D4AF37'} />
                </linearGradient>
                <clipPath id={`${uid}-pocketClip`}>
                  <polygon points="0,0 300,178.56 600,0 600,372 0,372" />
                </clipPath>
              </defs>
              <g clipPath={`url(#${uid}-pocketClip)`}>
                <rect x="0" y="0" width="600" height="372" fill={`url(#${uid}-pocketIvory)`} />
                <rect x="0" y="0" width="600" height="372" fill={`url(#${uid}-pocketSideShade)`} />
                {/* Double gold border */}
                <rect
                  x="18"
                  y="18"
                  width="564"
                  height="336"
                  fill="none"
                  stroke={`url(#${uid}-pocketGold)`}
                  strokeWidth="1.5"
                  vectorEffect="non-scaling-stroke"
                  opacity="0.85"
                />
                <rect
                  x="25"
                  y="25"
                  width="550"
                  height="322"
                  fill="none"
                  stroke={`url(#${uid}-pocketGold)`}
                  strokeWidth="0.8"
                  vectorEffect="non-scaling-stroke"
                  opacity="0.55"
                />
                {/* Subtle corner khatam ornaments */}
                <KhatamMark cx={44} cy={320} r={15} color={`url(#${uid}-pocketGold)`} opacity={0.7} strokeWidth={1.1} />
                <KhatamMark cx={556} cy={320} r={15} color={`url(#${uid}-pocketGold)`} opacity={0.7} strokeWidth={1.1} />
                {/* Subtle central embossed medallion watermark */}
                <KhatamMark cx={300} cy={265} r={52} color="#B8892D" opacity={0.075} strokeWidth={1.2} />
                <circle cx="300" cy="265" r="68" fill="none" stroke="#B8892D" strokeWidth="1" opacity="0.06" />
              </g>
              {/* Gold foil bevel along V-neck fold */}
              <polyline
                points="0,0 300,178.56 600,0"
                fill="none"
                stroke="#B8882E"
                strokeWidth="2.2"
                vectorEffect="non-scaling-stroke"
                opacity="0.55"
              />
              <polyline
                points="0,2 300,181 600,2"
                fill="none"
                stroke="#F4DFA4"
                strokeWidth="1"
                vectorEffect="non-scaling-stroke"
                opacity="0.85"
              />
            </svg>
            {hasLetterConfig && letterConfig?.calligraphyAr?.trim() ? (
              <div
                dir="rtl"
                lang="ar"
                className="rl-env-callig"
                style={{
                  position: 'absolute',
                  left: '12%',
                  right: '12%',
                  top: '62%',
                  textAlign: 'center',
                  direction: 'rtl',
                  fontFamily: "'Amiri', serif",
                  fontWeight: 700,
                  fontSize: `${Math.max(16, Math.round(layout.envW * 0.048))}px`,
                  lineHeight: 1.6,
                  color: '#7B5B18',
                  whiteSpace: 'nowrap',
                  letterSpacing: 'normal',
                  pointerEvents: 'none',
                  textShadow: '0 1px 0 rgba(255,252,242,0.7)',
                }}
              >
                {letterConfig.calligraphyAr}
              </div>
            ) : null}
          </div>

          {/* 4. Hinged top flap with inner brocade lining & wax seal */}
          <div
            className={`rl-env-flap${phase !== 'sealed' && phase !== 'unsealing' && phase !== 'flap-open' ? ' is-tucked' : ''}`}
            style={{
              width: layout.envW,
              height: flapH,
              transform: envTransform,
              opacity: envelopeOpacity,
              transitionDuration: `${envTransitionMs}ms`,
            }}
            aria-hidden="true"
          >
            <div
              className="rl-flap-hinge"
              style={{
                transform: `perspective(1350px) rotateX(${flapDeg}deg)`,
                transitionDuration: `${flapTransitionMs}ms`,
              }}
            >
              <div className="rl-flap-face rl-flap-outer">
                <svg
                  width="100%"
                  height="100%"
                  viewBox="0 0 600 178.56"
                  preserveAspectRatio="none"
                  className="rl-svg-fill"
                  focusable="false"
                >
                  <defs>
                    <linearGradient id={`${uid}-flapIvory`} x1="0" y1="0" x2="0.2" y2="1">
                      <stop offset="0%" stopColor={pal ? pal.flapStops[0] : '#FFFBF2'} />
                      <stop offset="52%" stopColor={pal ? pal.flapStops[1] : '#F5EEDB'} />
                      <stop offset="100%" stopColor={pal ? pal.flapStops[2] : '#E6D6B4'} />
                    </linearGradient>
                    <linearGradient id={`${uid}-flapGold`} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={pal ? pal.flapGoldStops[0] : '#D9B65A'} />
                      <stop offset="100%" stopColor={pal ? pal.flapGoldStops[2] : '#A77824'} />
                    </linearGradient>
                  </defs>
                  <polygon points="0,0 600,0 300,178.56" fill={`url(#${uid}-flapIvory)`} />
                  <polygon
                    points="16,4 300,170 584,4"
                    fill="none"
                    stroke={`url(#${uid}-flapGold)`}
                    strokeWidth="1.5"
                    vectorEffect="non-scaling-stroke"
                    opacity="0.9"
                  />
                  <polygon
                    points="32,5 300,157 568,5"
                    fill="none"
                    stroke={`url(#${uid}-flapGold)`}
                    strokeWidth="0.8"
                    vectorEffect="non-scaling-stroke"
                    opacity="0.5"
                  />
                </svg>
              </div>
              <div className="rl-flap-face rl-flap-inner">
                <svg
                  width="100%"
                  height="100%"
                  viewBox="0 0 600 178.56"
                  preserveAspectRatio="none"
                  className="rl-svg-fill"
                  focusable="false"
                >
                  <defs>
                    <linearGradient id={`${uid}-flapInnerShade`} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={pal ? pal.innerStops[0] : '#0B4633'} />
                      <stop offset="60%" stopColor={pal ? pal.innerStops[1] : '#062D20'} />
                      <stop offset="100%" stopColor={pal ? pal.innerStops[2] : '#041D15'} />
                    </linearGradient>
                    <pattern
                      id={`${uid}-flapInnerPat`}
                      width="38"
                      height="38"
                      patternUnits="userSpaceOnUse"
                    >
                      <g fill="none" stroke="#E4C568" strokeWidth="0.75" opacity="0.34">
                        <rect x="11" y="11" width="16" height="16" />
                        <rect
                          x="11"
                          y="11"
                          width="16"
                          height="16"
                          transform="rotate(45 19 19)"
                        />
                        <circle cx="19" cy="19" r="2" />
                      </g>
                    </pattern>
                  </defs>
                  <polygon points="0,0 600,0 300,178.56" fill={`url(#${uid}-flapInnerShade)`} />
                  <polygon points="0,0 600,0 300,178.56" fill={`url(#${uid}-flapInnerPat)`} />
                  <polygon
                    points="12,4 300,171 588,4"
                    fill="none"
                    stroke="#D8B356"
                    strokeWidth="1.6"
                    vectorEffect="non-scaling-stroke"
                    opacity="0.8"
                  />
                </svg>
              </div>

              {/* Golden wax seal with Islamic geometric emboss */}
              <div
                className={`rl-wax-seal${phase !== 'sealed' ? ' is-broken' : ''}`}
                style={{ width: sealSize, height: sealSize }}
              >
                <svg
                  width={sealSize}
                  height={sealSize}
                  viewBox="0 0 120 120"
                  aria-hidden="true"
                  focusable="false"
                >
                  <defs>
                    <radialGradient id={`${uid}-waxBase`} cx="34%" cy="28%" r="76%">
                      <stop offset="0%" stopColor={pal ? pal.waxStops[0] : '#FDF1C6'} />
                      <stop offset="22%" stopColor={pal ? pal.waxStops[1] : '#F3D98B'} />
                      <stop offset="50%" stopColor={pal ? pal.waxStops[2] : '#D9AE43'} />
                      <stop offset="78%" stopColor={pal ? pal.waxStops[3] : '#B07E28'} />
                      <stop offset="100%" stopColor={pal ? pal.waxStops[4] : '#7C5617'} />
                    </radialGradient>
                    <radialGradient id={`${uid}-waxWell`} cx="62%" cy="68%" r="66%">
                      <stop offset="0%" stopColor={pal ? pal.waxWellStops[0] : '#D4A33A'} />
                      <stop offset="48%" stopColor={pal ? pal.waxWellStops[1] : '#BC8B2C'} />
                      <stop offset="84%" stopColor={pal ? pal.waxWellStops[2] : '#8E641C'} />
                      <stop offset="100%" stopColor={pal ? pal.waxWellStops[3] : '#6E4B10'} />
                    </radialGradient>
                    <linearGradient id={`${uid}-sealGold`} x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor="#FFF4CF" />
                      <stop offset="38%" stopColor="#F3D98B" />
                      <stop offset="72%" stopColor="#D4AF37" />
                      <stop offset="100%" stopColor="#B07E28" />
                    </linearGradient>
                  </defs>
                  {/* Molten metallic gold wax puddle silhouette */}
                  <path
                    d="M60 5 C71 4 80 8 89 13 C100 19 109 29 112 41 C116 53 115 65 110 77 C105 89 97 102 84 108 C72 114 57 116 44 112 C30 109 17 102 10 89 C4 77 4 62 7 49 C10 35 17 22 30 14 C40 8 49 6 60 5 Z"
                    fill={`url(#${uid}-waxBase)`}
                  />
                  <path
                    d="M60 5 C71 4 80 8 89 13 C100 19 109 29 112 41 C116 53 115 65 110 77 C105 89 97 102 84 108 C72 114 57 116 44 112 C30 109 17 102 10 89 C4 77 4 62 7 49 C10 35 17 22 30 14 C40 8 49 6 60 5 Z"
                    fill="none"
                    stroke="rgba(255,246,210,0.6)"
                    strokeWidth="1.5"
                  />
                  {/* Pressed seal depression in gold wax */}
                  <circle cx="60" cy="60" r="41" fill={`url(#${uid}-waxWell)`} />
                  <circle cx="60" cy="60" r="41" fill="none" stroke={pal ? pal.waxShadow : '#5E3D0E'} strokeWidth="2.4" opacity="0.75" />
                  <circle cx="60" cy="60.9" r="39.4" fill="none" stroke="rgba(255,238,178,0.65)" strokeWidth="1.4" />
                  {/* Embossed geometric relief in raised gold wax */}
                  <g strokeLinecap="round" strokeLinejoin="round">
                    <g transform="translate(1 1.6)" stroke="#4A2E07" opacity="0.72" fill="none">
                      <circle cx="60" cy="60" r="34" strokeWidth="2.4" />
                      <circle cx="60" cy="60" r="30" strokeWidth="1.2" />
                      <rect x="47.5" y="47.5" width="25" height="25" strokeWidth="2.8" />
                      <rect x="47.5" y="47.5" width="25" height="25" transform="rotate(45 60 60)" strokeWidth="2.8" />
                    </g>
                    <g stroke={`url(#${uid}-sealGold)`} fill="none">
                      <circle cx="60" cy="60" r="34" strokeWidth="2.2" />
                      <circle cx="60" cy="60" r="30" strokeWidth="1" />
                      <rect x="47.5" y="47.5" width="25" height="25" strokeWidth="2.4" />
                      <rect
                        x="47.5"
                        y="47.5"
                        width="25"
                        height="25"
                        transform="rotate(45 60 60)"
                        strokeWidth="2.4"
                      />
                    </g>
                    <circle cx="60" cy="60" r="6.2" fill={pal ? pal.waxShadow : '#5E3D0E'} opacity="0.7" />
                    <circle cx="60" cy="59.2" r="5.4" fill={`url(#${uid}-sealGold)`} />
                  </g>
                </svg>
              </div>
            </div>
          </div>
        </div>

        {/* Envelope click target (pointer-only convenience; accessible action is Open Letter button) */}
        {phase === 'sealed' && (
          <div
            className="rl-envelope-hitarea"
            style={{
              left: `${layout.envLeft - 14}px`,
              top: `${envTop - 14}px`,
              width: `${layout.envW + 28}px`,
              height: `${layout.envH + 28}px`,
            }}
            onClick={handleOpenLetter}
            aria-hidden="true"
          />
        )}

        {/* SCENE 1: Heading & Open Letter CTA */}
        <div
          className={`rl-sealed-copy${phase === 'sealed' ? ' is-shown' : ' is-hidden'}`}
          style={{
            top: `${Math.round(env1TopBottom(layout) + (layout.isShort ? 12 : layout.isCompact ? 18 : 26))}px`,
          }}
          aria-hidden={phase !== 'sealed'}
        >
          <div className="rl-sealed-ornament" aria-hidden="true">
            <span />
            <svg width="28" height="28" viewBox="0 0 40 40" focusable="false">
              <KhatamMark cx={20} cy={20} r={11} color="#D4AF37" strokeWidth={1.3} />
            </svg>
            <span />
          </div>
          <h3 className="rl-sealed-title">{sealedTitleText}</h3>
          {phase === 'sealed' ? (
            <button
              ref={openBtnRef}
              type="button"
              className="rl-open-btn"
              onClick={handleOpenLetter}
            >
              {openLabelText}
            </button>
          ) : (
            <div className="rl-open-btn-spacer" />
          )}
        </div>

        {/* SCENE 5: Final actions */}
        {phase === 'final' && (
          <div
            className="rl-final-actions"
            style={{
              top: `${Math.round(
                layout.letterCenterY +
                  layout.paperH / 2 +
                  (layout.isShort ? 6 : layout.isCompact ? 14 : 20),
              )}px`,
            }}
          >
            <button
              type="button"
              className="rl-action-btn rl-wa-btn"
              onClick={handleWhatsApp}
            >
              <WhatsAppIcon size={20} />
              <span>Share on WhatsApp</span>
            </button>
            <button
              type="button"
              className="rl-action-btn rl-replay-btn"
              onClick={handleReplay}
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                focusable="false"
              >
                <path d="M3.5 11a8.5 8.5 0 1 1 2.4 6.4" />
                <path d="M3.5 5v6h6" />
              </svg>
              <span>Replay</span>
            </button>
          </div>
        )}

        {/* Skip button during cinematic sequence (Scenes 2–4) */}
        {scene >= 2 && scene < 5 && (
          <button type="button" className="rl-skip-btn" onClick={jumpToFinal}>
            Skip animation
          </button>
        )}

        {phase === 'final' && (
          <button
            type="button"
            className="rl-video-entry"
            data-testid="video-entry-btn"
            onClick={openVideoModal}
            aria-haspopup="dialog"
            aria-label="Save or share animated video"
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
              focusable="false"
            >
              <rect x="3" y="5" width="13" height="14" rx="2.5" />
              <path d="M16 10.2 21 7v10l-5-3.2" />
            </svg>
            <span>Save video</span>
          </button>
        )}

        <span className="sr-only" aria-live="polite">
          {phase === 'final' ? 'Letter ready to read and share' : ''}
        </span>

        {videoModalOpen && (
          <div className="rlv-backdrop" onMouseDown={(e) => e.stopPropagation()}>
            <div
              ref={videoModalBoxRef}
              className="rlv-dialog"
              role="dialog"
              aria-modal="true"
              aria-labelledby={`${uid}-video-modal-title`}
              data-testid="video-modal"
            >
              <div className="rlv-head">
                <h3 id={`${uid}-video-modal-title`} className="rlv-title">
                  Animated Letter Video
                </h3>
                <button
                  type="button"
                  className="rlv-close"
                  aria-label="Close video export"
                  onClick={closeVideoModal}
                  data-testid="video-modal-close"
                >
                  <CloseIcon size={18} />
                </button>
              </div>

              {videoStage === 'idle' && (
                <>
                  <p className="rlv-sub">
                    Exports the real animated letter — wax seal, envelope opening, unfolding parchment,
                    all three greetings written in calligraphy and a clean final hold.
                  </p>
                  <div className="rlv-options" role="group" aria-label="Choose video format">
                    {VIDEO_FORMAT_OPTIONS.map((opt) => {
                      const capEntry =
                        opt.id === 'mp4'
                          ? videoCaps?.mp4
                          : opt.id === 'webm'
                            ? videoCaps?.webm
                            : videoCaps?.gif;
                      const unsupported = capEntry ? !capEntry.supported : false;
                      const codecLine =
                        opt.id === 'gif'
                          ? 'GIF89a · 256-color global palette'
                          : capEntry
                            ? capEntry.codecLabel
                            : opt.id === 'mp4'
                              ? 'H.264 (WebCodecs)'
                              : 'VP9 (WebCodecs)';
                      const isMrFallback =
                        opt.id !== 'gif' && capEntry?.supported && capEntry.engine === 'mediarecorder';
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          className={`rlv-opt${videoFormat === opt.id ? ' is-selected' : ''}`}
                          aria-pressed={videoFormat === opt.id}
                          data-testid={`video-format-${opt.id}`}
                          disabled={unsupported}
                          onClick={() => setVideoFormat(opt.id)}
                        >
                          <span className="rlv-opt-top">
                            <strong>{opt.label}</strong>
                            <span className="rlv-opt-res">{opt.resolutionLabel}</span>
                          </span>
                          <span className="rlv-opt-codec">
                            {unsupported ? 'Not supported on this browser' : codecLine}
                          </span>
                          <span className="rlv-opt-desc">
                            {unsupported
                              ? 'Choose another format supported by this browser'
                              : isMrFallback
                                ? 'Uses browser MediaRecorder fallback — final format shown on export'
                                : opt.detail}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  <div className="rlv-foot-actions">
                    <button
                      type="button"
                      className="rlv-btn rlv-btn-primary"
                      data-testid="video-export-start"
                      disabled={
                        videoCaps
                          ? !(
                              (videoFormat === 'mp4' && videoCaps.mp4.supported) ||
                              (videoFormat === 'webm' && videoCaps.webm.supported) ||
                              (videoFormat === 'gif' && videoCaps.gif.supported)
                            )
                          : false
                      }
                      onClick={() => void startVideoExport()}
                    >
                      Create video
                    </button>
                  </div>
                </>
              )}

              {videoStage === 'rendering' && (
                <div className="rlv-progress-wrap" data-testid="video-progress-area">
                  <p className="rlv-stage-text">{videoStageLabel || 'Rendering animation'}</p>
                  <div
                    className="rlv-bar"
                    role="progressbar"
                    aria-label="Video export progress"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={videoProgress}
                    data-testid="video-progressbar"
                  >
                    <div className="rlv-bar-fill" style={{ width: `${videoProgress}%` }} />
                  </div>
                  <p className="rlv-pct" data-testid="video-progress-pct">
                    {videoProgress}%
                  </p>
                  <div className="rlv-foot-actions">
                    <button
                      type="button"
                      className="rlv-btn rlv-btn-danger"
                      onClick={handleCancelVideoExport}
                      data-testid="video-cancel-btn"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}

              {videoStage === 'cancelled' && (
                <div className="rlv-state-panel" data-testid="video-cancelled" role="status">
                  <p className="rlv-state-title">Video export cancelled</p>
                  <p className="rlv-sub">
                    The render stopped and partial data was discarded. No video file was created.
                  </p>
                  <div className="rlv-foot-actions">
                    <button
                      type="button"
                      className="rlv-btn rlv-btn-secondary"
                      onClick={() => {
                        setVideoStage('idle');
                        setVideoError('');
                      }}
                      data-testid="video-back-to-options"
                    >
                      Back to formats
                    </button>
                  </div>
                </div>
              )}

              {videoStage === 'error' && (
                <div className="rlv-state-panel" data-testid="video-error" role="alert">
                  <p className="rlv-state-title">Could not create the video</p>
                  <p className="rlv-sub">{videoError}</p>
                  <div className="rlv-foot-actions">
                    <button
                      type="button"
                      className="rlv-btn rlv-btn-secondary"
                      onClick={() => setVideoStage('idle')}
                    >
                      Choose format
                    </button>
                    <button
                      type="button"
                      className="rlv-btn rlv-btn-primary"
                      onClick={() => void startVideoExport()}
                      data-testid="video-retry-btn"
                    >
                      Try again
                    </button>
                  </div>
                </div>
              )}

              {videoStage === 'done' && videoResult && videoResult.blob.size > 0 && videoResultUrl && (
                <div className="rlv-done-panel" data-testid="video-success">
                  <p className="rlv-state-title">
                    {videoResult.format === 'gif' ? 'Your animated GIF is ready' : 'Your animated video is ready'}
                  </p>
                  <p className="rlv-file-meta" data-testid="video-file-meta">
                    {videoResult.mimeType.split(';')[0]} · {videoResult.width}×{videoResult.height} ·{' '}
                    {videoResult.durationSec.toFixed(1)}s · {formatBytes(videoResult.blob.size)}
                  </p>
                  <p className="rlv-sub">{videoResult.codecLabel}{letterConfig?.titleEn ? ` · ${letterConfig.titleEn}` : ''}</p>

                  {videoResult.format === 'gif' ? (
                    <img
                      className="rlv-preview-video"
                      src={videoResultUrl}
                      alt={letterConfig?.titleEn || 'Royal Wiladat Letter'}
                      title={letterConfig?.titleEn || 'Royal Wiladat Letter'}
                      data-testid="video-result-preview"
                    />
                  ) : (
                    <video
                      className="rlv-preview-video"
                      src={videoResultUrl}
                      controls
                      playsInline
                      loop
                      muted
                      preload="auto"
                      title={letterConfig?.titleEn || 'Royal Wiladat Letter'}
                      data-testid="video-result-preview"
                    />
                  )}

                  <div className="rlv-foot-actions rlv-actions-wrap">
                    <a
                      className="rlv-btn rlv-btn-primary rlv-download-a"
                      href={videoResultUrl}
                      download={videoResult.filename}
                      data-testid="video-download-link"
                    >
                      Download video
                    </a>
                    {canWebShareThisVideo && (
                      <button
                        type="button"
                        className="rlv-btn rlv-btn-secondary"
                        onClick={() => void handleShareVideoFile()}
                        data-testid="video-web-share-btn"
                      >
                        Share video file
                      </button>
                    )}
                  </div>
                  {videoShareNote && (
                    <p className="rlv-note" role="status" data-testid="video-share-note">
                      {videoShareNote}
                    </p>
                  )}
                  {!canWebShareThisVideo && (
                    <p className="rlv-note">
                      Direct video-file sharing is not offered on this browser/device — tap{' '}
                      <strong>Download video</strong> to save it first, then share the saved file manually.
                    </p>
                  )}

                  <div className="rlv-wa-sep" />
                  <div className="rlv-wa-section" data-testid="video-wa-section">
                    <p className="rlv-wa-heading">Share on WhatsApp with text + link</p>
                    <p className="rlv-note">
                      WhatsApp web links (wa.me) can only open a message with text and a link — they
                      cannot attach video files. Use this link for text + link, or tap{' '}
                      <strong>Download video</strong> first and attach the saved video manually in WhatsApp.
                    </p>
                    <a
                      className="rlv-wa-link"
                      href={buildVideoWhatsAppUrl(
                        { ar: lineArText, ur: lineUrText, en: lineEnText },
                        letterConfig?.shareUrl || getSiteUrl(),
                        letterConfig?.shareText,
                        hasLetterConfig
                          ? {
                              recipientName: letterConfig?.recipientName,
                              senderName: letterConfig?.senderName,
                              personalLang: letterConfig?.personalLang,
                            }
                          : undefined,
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      data-testid="video-wa-text-link"
                    >
                      Open WhatsApp text + link
                    </a>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function env1TopBottom(layout: StageLayout): number {
  return layout.env1CenterY + layout.envH / 2;
}
