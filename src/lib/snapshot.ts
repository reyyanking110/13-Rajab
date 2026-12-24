import {
  DEFAULT_ANIMATION,
  DEFAULT_CALENDAR_SETTINGS,
  DEFAULT_TYPOGRAPHY,
  DEFAULT_WEBSITE_SETTINGS,
  clampNum,
  isValidMotif,
  isValidTheme,
  normalizeTypography,
  type AnimationSettings,
  type EventCategory,
  type EventDraft,
  type EventThemeId,
  type HijriCalendarSettings,
  type LetterConfig,
  type LetterSnapshot,
  type MotifId,
  type PersonalInfo,
  type TypographyConfig,
  type WebsiteSettings,
} from '../types/platform';

export const DEFAULT_AR_LINE = 'سَلَامٌ عَلَيْكَ يَا أَمِيرَ الْمُؤْمِنِينَ';
export const DEFAULT_UR_LINE = 'ولادتِ باسعادت حضرت امام علی علیہ السلام مبارک';
export const DEFAULT_EN_LINE = 'Wiladat-e-Mola Ali (A.S.) Mubarak';

export interface SnapshotBuildInput {
  slug: string;
  eventId?: string | null;
  category: EventCategory;
  hijriMonth: number;
  hijriDay: number;
  titleEn: string;
  titleUr: string;
  titleAr: string;
  description?: string;
  theme: EventThemeId;
  motif: MotifId;
  lineAr: string;
  lineUr: string;
  lineEn: string;
  calligraphyAr?: string;
  shareText?: string;
  showMotes?: boolean;
  animationSpeed?: number;
  typography?: Partial<TypographyConfig>;
}

export interface SnapshotBuildOptions {
  website?: Partial<WebsiteSettings>;
  calendar?: Partial<HijriCalendarSettings> | null;
  animation?: Partial<AnimationSettings> | null;
}

export function buildSnapshot(
  input: SnapshotBuildInput,
  opts?: SnapshotBuildOptions,
): LetterSnapshot {
  const web = { ...DEFAULT_WEBSITE_SETTINGS, ...(opts?.website ?? {}) };
  const cal = {
    ...DEFAULT_CALENDAR_SETTINGS,
    ...(opts?.calendar ?? {}),
  };
  const animation = { ...DEFAULT_ANIMATION, ...(opts?.animation ?? {}) };
  const speed = Number(input.animationSpeed ?? animation.speed);
  return {
    version: 1,
    slug: input.slug.trim(),
    eventId: input.eventId ?? null,
    category: input.category,
    hijriMonth: input.hijriMonth,
    hijriDay: input.hijriDay,
    titleEn: input.titleEn.trim(),
    titleUr: input.titleUr.trim(),
    titleAr: input.titleAr.trim(),
    description: (input.description ?? '').trim(),
    theme: input.theme,
    motif: input.motif,
    lineAr: input.lineAr.trim(),
    lineUr: input.lineUr.trim(),
    lineEn: input.lineEn.trim(),
    calligraphyAr: (input.calligraphyAr ?? '').trim(),
    shareText: (input.shareText ?? '').trim(),
    shareFooterText: (web.shareFooterText ?? '').trim(),
    showMotes: input.showMotes ?? animation.showMotes,
    animationSpeed: clampNum(speed, 0.5, 2, 1),
    sealedTitle: (web.defaultSealedTitle || DEFAULT_WEBSITE_SETTINGS.defaultSealedTitle).trim(),
    openLabel: (web.openButtonLabel || DEFAULT_WEBSITE_SETTINGS.openButtonLabel).trim(),
    typography: normalizeTypography(input.typography ?? DEFAULT_TYPOGRAPHY),
    calendar: {
      convention: cal.convention ?? DEFAULT_CALENDAR_SETTINGS.convention,
      dayOffset: Number(cal.dayOffset ?? 0) || 0,
    },
  };
}

export function snapshotFromEvent(
  ev: EventDraft & { id?: string },
  opts?: SnapshotBuildOptions,
): LetterSnapshot {
  return buildSnapshot(
    {
      slug: ev.slug,
      eventId: ev.id ?? null,
      category: ev.category,
      hijriMonth: Number(ev.hijri_month),
      hijriDay: Number(ev.hijri_day),
      titleEn: ev.title_en,
      titleUr: ev.title_ur,
      titleAr: ev.title_ar,
      description: ev.description,
      theme: ev.theme,
      motif: ev.motif,
      lineAr: ev.line_ar,
      lineUr: ev.line_ur,
      lineEn: ev.line_en,
      calligraphyAr: ev.calligraphy_ar,
      shareText: ev.share_text,
      showMotes: ev.show_motes,
      animationSpeed: Number(ev.animation_speed),
      typography: ev.typography,
    },
    opts,
  );
}

export function letterConfigFromSnapshot(
  snap: LetterSnapshot,
  origin?: string,
): LetterConfig {
  const host =
    origin ??
    (typeof window !== 'undefined' ? window.location.origin : '');
  return {
    lines: { ar: snap.lineAr, ur: snap.lineUr, en: snap.lineEn },
    titleEn: snap.titleEn,
    titleUr: snap.titleUr,
    titleAr: snap.titleAr,
    sealedTitle: snap.sealedTitle || DEFAULT_WEBSITE_SETTINGS.defaultSealedTitle,
    openLabel: snap.openLabel || DEFAULT_WEBSITE_SETTINGS.openButtonLabel,
    calligraphyAr: snap.calligraphyAr,
    theme: snap.theme,
    motif: snap.motif,
    showMotes: snap.showMotes,
    animationSpeed: snap.animationSpeed,
    typography: snap.typography,
    shareUrl: host ? `${host}/letter/${encodeURIComponent(snap.slug)}` : `/letter/${encodeURIComponent(snap.slug)}`,
    shareText: [snap.shareText, snap.shareFooterText].filter(Boolean).join('\n\n'),
    recipientName: snap.personal?.recipientName ?? '',
    senderName: snap.personal?.senderName ?? '',
    personalLang: snap.personal?.language,
  };
}

export function letterConfigFromDraft(
  draft: EventDraft,
  opts?: {
    website?: Partial<WebsiteSettings>;
    origin?: string;
    forPreview?: boolean;
  },
): LetterConfig {
  const snap = snapshotFromEvent(draft, {
    website: opts?.website,
  });
  const host =
    opts?.origin ??
    (typeof window !== 'undefined' ? window.location.origin : '');
  const slugPart = encodeURIComponent(draft.slug.trim() || 'preview');
  return {
    ...letterConfigFromSnapshot(snap, opts?.origin),
    shareUrl: host
      ? `${host}/letter/${slugPart}${opts?.forPreview ? '' : ''}`
      : `/letter/${slugPart}`,
  };
}

/**
 * Strips hash (#edit=...) and query string from a share link so secret edit keys
 * can NEVER leak into WhatsApp shares or public URLs.
 */
export function cleanPublicShareUrl(rawUrl?: string): string {
  const raw = (rawUrl ?? '').trim();
  if (!raw) return '';
  try {
    const u = new URL(raw, typeof window !== 'undefined' ? window.location.origin : 'https://royal-letter.local');
    u.hash = '';
    u.search = '';
    const out = u.toString();
    return out;
  } catch {
    return raw.split('#')[0].split('?')[0];
  }
}

export function buildLetterWhatsAppText(cfg: LetterConfig): string {
  const ar = cfg.lines.ar.trim();
  const ur = cfg.lines.ur.trim();
  const en = cfg.lines.en.trim();
  const rec = (cfg.recipientName ?? '').trim();
  const snd = (cfg.senderName ?? '').trim();
  const parts: string[] = [];
  if (rec) {
    parts.push(
      cfg.personalLang === 'ar'
        ? `إلى ${rec}،`
        : cfg.personalLang === 'ur'
          ? `برائے ${rec}`
          : `For ${rec}`,
    );
  }
  parts.push(ar, '', ur, '', en);
  if (snd) {
    parts.push(
      '',
      cfg.personalLang === 'ar'
        ? `— من ${snd}`
        : cfg.personalLang === 'ur'
          ? `— ${snd} کی جانب سے`
          : `— With love, ${snd}`,
    );
  }
  if (!rec) {
    const extra = (cfg.shareText ?? '').trim();
    if (extra) parts.push('', extra);
  }
  const link = cleanPublicShareUrl(cfg.shareUrl);
  if (link) parts.push('', link);
  return parts.join('\n');
}

export function letterAbsoluteUrl(slug: string, origin?: string): string {
  const host = origin ?? (typeof window !== 'undefined' ? window.location.origin : '');
  return `${host}/letter/${encodeURIComponent(slug)}`;
}

export function parseSnapshot(raw: unknown, rowSlug: string): LetterSnapshot | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const lineAr = typeof r.lineAr === 'string' ? r.lineAr.trim() : '';
  const lineUr = typeof r.lineUr === 'string' ? r.lineUr.trim() : '';
  const lineEn = typeof r.lineEn === 'string' ? r.lineEn.trim() : '';
  if (!lineAr || !lineUr || !lineEn) return null;

  // Wiladat-only guarantee: non-Wiladat snapshots and Muharram (month 1) snapshots never render publicly
  if (r.category !== 'Wiladat') return null;
  const hmNum = Number(r.hijriMonth);
  if (!Number.isInteger(hmNum) || hmNum < 2 || hmNum > 12) return null;
  const category: EventCategory = 'Wiladat';
  const theme = isValidTheme(r.theme) ? r.theme : 'royal-emerald';
  const motif = isValidMotif(r.motif) ? r.motif : 'shamsa';
  const conv = (r.calendar && typeof r.calendar === 'object' ? (r.calendar as Record<string, unknown>).convention : undefined);
  const convention =
    conv === 'umalqura' || conv === 'islamic' || conv === 'islamic-civil' || conv === 'islamic-tbla'
      ? conv
      : 'umalqura';

  const p = r.personal && typeof r.personal === 'object' ? (r.personal as Record<string, unknown>) : null;
  const personal: PersonalInfo | undefined = p
    ? {
        recipientName: typeof p.recipientName === 'string' ? p.recipientName.slice(0, 60) : '',
        senderName: typeof p.senderName === 'string' ? p.senderName.slice(0, 60) : '',
        customMessage: typeof p.customMessage === 'string' ? p.customMessage : undefined,
        language: p.language === 'ar' || p.language === 'ur' || p.language === 'en' ? p.language : undefined,
      }
    : undefined;

  return {
    version: 1,
    slug: rowSlug,
    eventId: typeof r.eventId === 'string' ? r.eventId : null,
    category,
    hijriMonth: hmNum,
    hijriDay: clampNum(r.hijriDay, 1, 30, 1),
    titleEn: typeof r.titleEn === 'string' ? r.titleEn : lineEn,
    titleUr: typeof r.titleUr === 'string' ? r.titleUr : '',
    titleAr: typeof r.titleAr === 'string' ? r.titleAr : '',
    description: typeof r.description === 'string' ? r.description : '',
    theme,
    motif,
    lineAr,
    lineUr,
    lineEn,
    calligraphyAr: typeof r.calligraphyAr === 'string' ? r.calligraphyAr : '',
    shareText: typeof r.shareText === 'string' ? r.shareText : '',
    shareFooterText: typeof r.shareFooterText === 'string' ? r.shareFooterText : '',
    showMotes: typeof r.showMotes === 'boolean' ? r.showMotes : true,
    animationSpeed: clampNum(r.animationSpeed, 0.5, 2, 1),
    sealedTitle:
      typeof r.sealedTitle === 'string' && r.sealedTitle.trim()
        ? r.sealedTitle
        : DEFAULT_WEBSITE_SETTINGS.defaultSealedTitle,
    openLabel:
      typeof r.openLabel === 'string' && r.openLabel.trim()
        ? r.openLabel
        : DEFAULT_WEBSITE_SETTINGS.openButtonLabel,
    typography: normalizeTypography(r.typography),
    calendar: {
      convention,
      dayOffset: clampNum(
        r.calendar && typeof r.calendar === 'object'
          ? (r.calendar as Record<string, unknown>).dayOffset
          : 0,
        -2,
        2,
        0,
      ),
    },
    personal,
    templateId: typeof r.templateId === 'string' ? r.templateId : null,
  };
}
