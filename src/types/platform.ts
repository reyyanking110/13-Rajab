/* Universal Shia Islamic Events Greeting Platform — shared domain types & constants */

// Platform is exclusively for joyful Wiladat (birth) celebrations.
export const EVENT_CATEGORIES = ['Wiladat'] as const;
export type EventCategory = (typeof EVENT_CATEGORIES)[number];

export const HIJRI_MONTH_NAMES = [
  'Muharram',
  'Safar',
  'Rabi-ul-Awwal',
  'Rabi-us-Sani',
  'Jamadi-ul-Awwal',
  'Jamadi-us-Sani',
  'Rajab',
  'Shaban',
  'Ramadan',
  'Shawwal',
  'Zilqad',
  'Zilhajj',
] as const;

export function hijriMonthName(month: number): string {
  return HIJRI_MONTH_NAMES[month - 1] ?? '';
}

export type EventThemeId =
  | 'royal-emerald'
  | 'celestial-sapphire'
  | 'royal-burgundy'
  | 'sacred-crimson'
  | 'ivory-emerald';

export const EVENT_THEME_LIST: ReadonlyArray<{
  id: EventThemeId;
  label: string;
  note: string;
}> = [
  {
    id: 'royal-emerald',
    label: 'Royal Emerald & Gold',
    note: 'Emerald silk brocade, ivory cotton envelope & pure gold wax for joyful Wiladat celebrations',
  },
  {
    id: 'celestial-sapphire',
    label: 'Celestial Sapphire Starlight',
    note: 'Moonlit sapphire silk brocade and starry gold envelope for joyful Wiladat celebrations',
  },
  {
    id: 'royal-burgundy',
    label: 'Royal Burgundy & Gold',
    note: 'Deep garnet silk interior and warm gold-trimmed ivory envelope for Wiladat gatherings',
  },
  {
    id: 'sacred-crimson',
    label: 'Crimson Festive Gold',
    note: 'Rich crimson silk brocade and crimson chamber for jubilant Wiladat jashan celebrations',
  },
  {
    id: 'ivory-emerald',
    label: 'Ivory Sanctuary Emerald',
    note: 'Luminous ivory-gold envelope with emerald silk brocade for serene Wiladat mubarak letters',
  },
];

export const EVENT_THEME_IDS: EventThemeId[] = EVENT_THEME_LIST.map((t) => t.id);

export function isValidTheme(v: unknown): v is EventThemeId {
  return typeof v === 'string' && (EVENT_THEME_IDS as string[]).includes(v);
}

export const MOTIF_LIST: ReadonlyArray<{ id: MotifId; label: string }> = [
  { id: 'shamsa', label: 'Shamsa Rosette' },
  { id: 'khatam', label: 'Eight-Point Khatam' },
  { id: 'star12', label: 'Twelve-Point Star' },
  { id: 'lattice', label: 'Interlaced Lattice' },
];

export type MotifId = 'shamsa' | 'khatam' | 'star12' | 'lattice';
export const MOTIF_IDS: MotifId[] = ['shamsa', 'khatam', 'star12', 'lattice'];

export function isValidMotif(v: unknown): v is MotifId {
  return typeof v === 'string' && (MOTIF_IDS as string[]).includes(v);
}

export function isValidCategory(v: unknown): v is EventCategory {
  return typeof v === 'string' && (EVENT_CATEGORIES as readonly string[]).includes(v);
}

export interface TypographyConfig {
  arScale: number;
  urScale: number;
  enScale: number;
  lineHeightScale: number;
}

export const DEFAULT_TYPOGRAPHY: TypographyConfig = {
  arScale: 1,
  urScale: 1,
  enScale: 1,
  lineHeightScale: 1,
};

export const TYPOGRAPHY_MIN = 0.85;
export const TYPOGRAPHY_MAX = 1.15;

export interface AnimationSettings {
  speed: number;
  showMotes: boolean;
}

export const DEFAULT_ANIMATION: AnimationSettings = {
  speed: 1,
  showMotes: true,
};

export type HijriConventionId = 'umalqura' | 'islamic' | 'islamic-civil' | 'islamic-tbla';

export const HIJRI_CONVENTIONS: ReadonlyArray<{
  id: HijriConventionId;
  label: string;
  description: string;
}> = [
  {
    id: 'umalqura',
    label: 'Umm al-Qura (Intl islamic-umalqura)',
    description: 'Calculated civil calendar of Makkah via Intl.DateTimeFormat',
  },
  {
    id: 'islamic',
    label: 'Intl Islamic Lunar (islamic)',
    description: 'Default browser ICU Islamic lunar tables',
  },
  {
    id: 'islamic-civil',
    label: 'Tabular Islamic Civil (islamic-civil)',
    description: 'Arithmetic tabular Islamic calendar (Friday epoch, al-Fazari style)',
  },
  {
    id: 'islamic-tbla',
    label: 'Tabular Astronomical (islamic-tbla)',
    description: 'Arithmetic astronomical tabular calendar (Thursday epoch, al-Battani)',
  },
];

export interface HijriCalendarSettings {
  convention: HijriConventionId;
  dayOffset: number; // -2..+2 moon-sighting adjustment for all dates
  monthAdjustments: Record<string, number>; // month "1".."12" -> -2..+2 local start adjustment
  manualDates: Record<string, string>; // key `${hijriYear}:${month}:${day}` -> "YYYY-MM-DD"
}

export const DEFAULT_CALENDAR_SETTINGS: HijriCalendarSettings = {
  convention: 'umalqura',
  dayOffset: 0,
  monthAdjustments: {},
  manualDates: {},
};

export type GreetingLanguage = 'ar' | 'ur' | 'en';
export const GREETING_LANGUAGES: GreetingLanguage[] = ['ar', 'ur', 'en'];

export function isGreetingLanguage(v: unknown): v is GreetingLanguage {
  return v === 'ar' || v === 'ur' || v === 'en';
}

export interface PersonalInfo {
  recipientName?: string;
  senderName?: string;
  customMessage?: string;
  language?: GreetingLanguage;
}

export interface WebsiteSettings {
  siteTitle: string;
  defaultSealedTitle: string;
  openButtonLabel: string;
  shareFooterText: string;
  heroTitle: string;
  heroSubtitle: string;
  introText: string;
  footerText: string;
  enabledLanguages: GreetingLanguage[];
  enabledThemes: EventThemeId[];
}

export const DEFAULT_WEBSITE_SETTINGS: WebsiteSettings = {
  siteTitle: 'Royal Letter — Wiladat Greetings',
  defaultSealedTitle: 'A Special Message Awaits You',
  openButtonLabel: 'Open Letter',
  shareFooterText: '',
  heroTitle: '',
  heroSubtitle: '',
  introText: '',
  footerText: '',
  enabledLanguages: ['ar', 'ur', 'en'],
  enabledThemes: [...EVENT_THEME_IDS],
};

/* ---------------- Letter engine config ---------------- */

export interface LetterConfig {
  lines: { ar: string; ur: string; en: string };
  titleEn?: string;
  titleUr?: string;
  titleAr?: string;
  sealedTitle?: string;
  openLabel?: string;
  calligraphyAr?: string;
  theme?: EventThemeId;
  motif?: MotifId;
  showMotes?: boolean;
  animationSpeed?: number;
  typography?: Partial<TypographyConfig>;
  shareUrl?: string;
  shareText?: string;
  recipientName?: string;
  senderName?: string;
  personalLang?: GreetingLanguage;
}

/* ---------------- Published snapshot ---------------- */

export interface LetterSnapshot {
  version: 1;
  slug: string;
  eventId: string | null;
  category: EventCategory;
  hijriMonth: number;
  hijriDay: number;
  titleEn: string;
  titleUr: string;
  titleAr: string;
  description: string;
  theme: EventThemeId;
  motif: MotifId;
  lineAr: string;
  lineUr: string;
  lineEn: string;
  calligraphyAr: string;
  shareText: string;
  shareFooterText: string;
  showMotes: boolean;
  animationSpeed: number;
  sealedTitle: string;
  openLabel: string;
  typography: TypographyConfig;
  calendar: Pick<HijriCalendarSettings, 'convention' | 'dayOffset'>;
  personal?: PersonalInfo;
  templateId?: string | null;
}

/* ---------------- Database row shapes ---------------- */

export interface DbEvent {
  id: string;
  slug: string;
  hijri_month: number;
  hijri_day: number;
  category: EventCategory;
  title_en: string;
  title_ur: string;
  title_ar: string;
  line_ar: string;
  line_ur: string;
  line_en: string;
  calligraphy_ar: string;
  share_text: string;
  description: string;
  source_notes: string;
  theme: EventThemeId;
  motif: MotifId;
  show_motes: boolean;
  animation_speed: number | string;
  typography: Partial<TypographyConfig>;
  is_enabled: boolean;
  is_archived?: boolean;
  is_seed: boolean;
  created_at?: string;
  updated_at?: string;
}

export type EventInsertPayload = Omit<
  DbEvent,
  'id' | 'created_at' | 'updated_at' | 'is_seed'
> & { is_seed?: boolean };

export interface EventDraft extends EventInsertPayload {
  id?: string;
}

export interface DbTemplate {
  id: string;
  name: string;
  category: EventCategory;
  theme: EventThemeId;
  motif: MotifId;
  line_ar: string;
  line_ur: string;
  line_en: string;
  calligraphy_ar: string;
  share_text: string;
  typography: Partial<TypographyConfig>;
  animation_speed: number | string;
  show_motes: boolean;
  is_builtin: boolean;
  is_published?: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface DbPublishedGreeting {
  id: string;
  slug: string;
  event_id: string | null;
  title: string;
  snapshot: LetterSnapshot;
  is_published: boolean;
  published_by?: string | null;
  owner_id?: string | null;
  recipient_name?: string;
  sender_name?: string;
  template_id?: string | null;
  created_at?: string;
  updated_at?: string;
}

export type SettingKey = 'website' | 'calendar' | 'typography' | 'animation';

export interface DbSettingRow {
  key: SettingKey;
  value: Record<string, unknown>;
  updated_at?: string;
}

/* ---------------- Validation helpers (client mirror of DB checks) ---------------- */

export const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function isValidSlug(slug: string): boolean {
  return SLUG_RE.test(slug) && slug.length >= 2 && slug.length <= 80;
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFKD')
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-{2,}/g, '-')
    .slice(0, 72)
    .replace(/-+$/g, '');
}

export function clampInt(v: unknown, min: number, max: number, fallback: number): number {
  const n = typeof v === 'number' ? v : Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.round(n)));
}

export function clampNum(v: unknown, min: number, max: number, fallback: number): number {
  const n = typeof v === 'number' ? v : Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.round(Math.min(max, Math.max(min, n)) * 100) / 100;
}

export function normalizeTypography(raw: unknown): TypographyConfig {
  const obj = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const c = (key: keyof TypographyConfig) =>
    clampNum(obj[key], TYPOGRAPHY_MIN, TYPOGRAPHY_MAX, DEFAULT_TYPOGRAPHY[key]);
  return {
    arScale: c('arScale'),
    urScale: c('urScale'),
    enScale: c('enScale'),
    lineHeightScale: c('lineHeightScale'),
  };
}

export interface EventDraftErrors {
  [field: string]: string;
}

export function validateEventDraft(draft: Partial<EventDraft>): EventDraftErrors {
  const errors: EventDraftErrors = {};
  const slug = (draft.slug ?? '').trim();
  if (!slug) errors.slug = 'Slug is required for the shareable link.';
  else if (!isValidSlug(slug)) {
    errors.slug = 'Use 2–80 lowercase letters, numbers and single hyphens only (e.g. 15-shaban).';
  }

  const hm = Number(draft.hijri_month);
  if (!Number.isInteger(hm) || hm < 2 || hm > 12) {
    errors.hijri_month = 'Hijri month must be between 2 and 12 (Safar to Zilhajj) for Wiladat occasions.';
  }
  const hd = Number(draft.hijri_day);
  if (!Number.isInteger(hd) || hd < 1 || hd > 30) {
    errors.hijri_day = 'Hijri day must be between 1 and 30.';
  }
  if (draft.category !== 'Wiladat' || !isValidCategory(draft.category)) {
    errors.category = 'Category must be Wiladat — only joyful birth celebrations are supported.';
  }

  const checkStr = (
    key: string,
    value: unknown,
    min: number,
    max: number,
    label: string,
  ) => {
    const s = typeof value === 'string' ? value.trim() : '';
    if (!s) {
      errors[key] = `${label} is required.`;
      return;
    }
    if (s.length < min || s.length > max) {
      errors[key] = `${label} must be ${min}–${max} characters (currently ${s.length}).`;
    }
  };

  checkStr('title_en', draft.title_en, 3, 120, 'English title');
  checkStr('title_ur', draft.title_ur, 2, 160, 'Urdu title');
  checkStr('title_ar', draft.title_ar, 2, 140, 'Arabic title');
  checkStr('line_ar', draft.line_ar, 4, 56, 'Arabic handwritten greeting');
  checkStr('line_ur', draft.line_ur, 6, 62, 'Urdu handwritten greeting');
  checkStr('line_en', draft.line_en, 8, 64, 'English handwritten greeting');

  if (draft.line_ar && /[A-Za-z()[\]]/.test(draft.line_ar)) {
    errors.line_ar = 'Keep Arabic handwritten line in Arabic script without Latin letters or brackets (use عليه السلام as words).';
  }
  if (draft.line_ur && /[A-Za-z()\[\]]/.test(draft.line_ur)) {
    errors.line_ur = 'Keep Urdu line in Urdu script without English letters or brackets (use علیہ السلام instead of A.S.).';
  }
  if (draft.line_ar && /[A-Za-z()[\]]/.test(draft.line_ar)) {
    errors.line_ar = 'Keep Arabic handwritten line in Arabic script without Latin letters or brackets.';
  }

  if ((draft.calligraphy_ar ?? '').length > 60) {
    errors.calligraphy_ar = 'Envelope calligraphy must be 60 characters or fewer (short phrases look best).';
  }
  if (draft.calligraphy_ar && /[A-Za-z()[\]]/.test(draft.calligraphy_ar)) {
    errors.calligraphy_ar = 'Envelope calligraphy should be in Arabic script.';
  }
  if ((draft.share_text ?? '').length > 700) {
    errors.share_text = 'Share message must be 700 characters or fewer.';
  }
  if ((draft.description ?? '').length > 700) {
    errors.description = 'Description must be 700 characters or fewer.';
  }
  if ((draft.source_notes ?? '').length > 1500) {
    errors.source_notes = 'Source notes must be 1500 characters or fewer.';
  }
  if (!isValidTheme(draft.theme)) errors.theme = 'Choose a valid visual theme.';
  if (!isValidMotif(draft.motif)) errors.motif = 'Choose a valid decorative motif.';

  const sp = Number(draft.animation_speed ?? 1);
  if (!Number.isFinite(sp) || sp < 0.5 || sp > 2) {
    errors.animation_speed = 'Animation speed must be between 0.5 and 2.';
  }

  const t = normalizeTypography(draft.typography);
  const rawT = draft.typography ?? {};
  for (const k of ['arScale', 'urScale', 'enScale', 'lineHeightScale'] as const) {
    const val = Number(rawT[k] ?? DEFAULT_TYPOGRAPHY[k]);
    if (!Number.isFinite(val) || val < TYPOGRAPHY_MIN || val > TYPOGRAPHY_MAX || t[k] !== Math.round(val * 100) / 100) {
      errors[k] = 'Typography scale must be between 0.85 and 1.15.';
    }
  }

  return errors;
}
