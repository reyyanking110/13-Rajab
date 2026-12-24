import {
  DEFAULT_ANIMATION,
  DEFAULT_TYPOGRAPHY,
  DEFAULT_WEBSITE_SETTINGS,
  EVENT_CATEGORIES,
  EVENT_THEME_IDS,
  GREETING_LANGUAGES,
  MOTIF_IDS,
  normalizeTypography,
  isValidCategory,
  isValidMotif,
  isValidTheme,
  slugify,
  type AnimationSettings,
  type DbEvent,
  type DbTemplate,
  type EventDraft,
  type EventInsertPayload,
  type EventCategory,
  type EventThemeId,
  type GreetingLanguage,
  type LetterSnapshot,
  type MotifId,
  type TypographyConfig,
  type WebsiteSettings,
} from '../types/platform';
import { normalizeCalendarSettings, isValidIsoDate } from '../lib/hijri';
import type { HijriCalendarSettings } from '../types/platform';
import { snapshotFromEvent } from '../lib/snapshot';

export function emptyEventDraft(
  typography: TypographyConfig = DEFAULT_TYPOGRAPHY,
  animation: AnimationSettings = DEFAULT_ANIMATION,
  website?: WebsiteSettings,
): EventDraft {
  void website;
  return {
    slug: '',
    hijri_month: 7,
    hijri_day: 13,
    category: 'Wiladat',
    title_en: '',
    title_ur: '',
    title_ar: '',
    line_ar: 'سَلَامٌ عَلَيْكَ يَا أَمِيرَ الْمُؤْمِنِينَ',
    line_ur: 'مبارک باد یہ خوشی آپ کے گھرانے کو',
    line_en: 'Blessed Greetings Mubarak',
    calligraphy_ar: '',
    share_text: '',
    description: '',
    source_notes: '',
    theme: 'royal-emerald',
    motif: 'shamsa',
    show_motes: animation.showMotes,
    animation_speed: animation.speed,
    typography: normalizeTypography(typography),
    is_enabled: true,
    is_archived: false,
    is_seed: false,
  };
}

export function draftFromEvent(ev: DbEvent): EventDraft {
  return {
    id: ev.id,
    slug: ev.slug,
    hijri_month: Number(ev.hijri_month),
    hijri_day: Number(ev.hijri_day),
    category: 'Wiladat',
    title_en: ev.title_en,
    title_ur: ev.title_ur,
    title_ar: ev.title_ar,
    line_ar: ev.line_ar,
    line_ur: ev.line_ur,
    line_en: ev.line_en,
    calligraphy_ar: ev.calligraphy_ar ?? '',
    share_text: ev.share_text ?? '',
    description: ev.description ?? '',
    source_notes: ev.source_notes ?? '',
    theme: ev.theme,
    motif: ev.motif,
    show_motes: Boolean(ev.show_motes),
    animation_speed: Number(ev.animation_speed),
    typography: normalizeTypography(ev.typography),
    is_enabled: Boolean(ev.is_enabled),
    is_archived: Boolean(ev.is_archived),
    is_seed: Boolean(ev.is_seed),
  };
}

export function draftFromTemplate(
  tpl: DbTemplate,
  existingSlugs: Set<string>,
  defaults?: { typography?: TypographyConfig; animation?: AnimationSettings },
): EventDraft {
  const baseSlug = slugify(tpl.name).slice(0, 52) || 'wiladat-greeting';
  let candidate = baseSlug;
  let n = 2;
  while (existingSlugs.has(candidate)) {
    candidate = `${baseSlug}-${n}`.slice(0, 80);
    n += 1;
  }
  return {
    slug: candidate,
    hijri_month: 7,
    hijri_day: 13,
    category: 'Wiladat',
    title_en: `${tpl.name} Wiladat`,
    title_ur: 'ولادت باسعادت مبارک',
    title_ar: tpl.line_ar.slice(0, 60),
    line_ar: tpl.line_ar,
    line_ur: tpl.line_ur,
    line_en: tpl.line_en,
    calligraphy_ar: tpl.calligraphy_ar ?? '',
    share_text: tpl.share_text ?? '',
    description: `Created from template "${tpl.name}".`,
    source_notes: `Template ${tpl.id}`,
    theme: tpl.theme,
    motif: tpl.motif,
    show_motes: Boolean(tpl.show_motes),
    animation_speed: Number(tpl.animation_speed ?? defaults?.animation?.speed ?? 1),
    typography: normalizeTypography(tpl.typography ?? defaults?.typography),
    is_enabled: true,
    is_archived: false,
    is_seed: false,
  };
}

export function draftFromTemplateFields(
  name: string,
  base: Partial<EventDraft>,
  typography: TypographyConfig = DEFAULT_TYPOGRAPHY,
  animation: AnimationSettings = DEFAULT_ANIMATION,
): EventDraft {
  const d = { ...emptyEventDraft(typography, animation), ...base };
  return {
    slug: d.slug || slugify(name) || 'custom-greeting',
    hijri_month: d.hijri_month,
    hijri_day: d.hijri_day,
    category: 'Wiladat',
    title_en: d.title_en,
    title_ur: d.title_ur,
    title_ar: d.title_ar,
    line_ar: d.line_ar,
    line_ur: d.line_ur,
    line_en: d.line_en,
    calligraphy_ar: d.calligraphy_ar ?? '',
    share_text: d.share_text ?? '',
    description: d.description ?? '',
    source_notes: d.source_notes ?? '',
    theme: d.theme,
    motif: d.motif,
    show_motes: Boolean(d.show_motes),
    animation_speed: Number(d.animation_speed ?? 1),
    typography: normalizeTypography(d.typography),
    is_enabled: d.is_enabled !== false,
    is_archived: Boolean(d.is_archived),
    is_seed: false,
  };
}

export function buildEventWritePayload(draft: EventDraft): EventInsertPayload {
  return {
    slug: draft.slug.trim().toLowerCase(),
    hijri_month: Number(draft.hijri_month),
    hijri_day: Number(draft.hijri_day),
    category: 'Wiladat',
    title_en: draft.title_en.trim(),
    title_ur: draft.title_ur.trim(),
    title_ar: draft.title_ar.trim(),
    line_ar: draft.line_ar.trim(),
    line_ur: draft.line_ur.trim(),
    line_en: draft.line_en.trim(),
    calligraphy_ar: (draft.calligraphy_ar ?? '').trim(),
    share_text: (draft.share_text ?? '').trim(),
    description: (draft.description ?? '').trim(),
    source_notes: (draft.source_notes ?? '').trim(),
    theme: draft.theme,
    motif: draft.motif,
    show_motes: Boolean(draft.show_motes),
    animation_speed: Math.round(Number(draft.animation_speed) * 100) / 100,
    typography: normalizeTypography(draft.typography),
    is_enabled: Boolean(draft.is_enabled),
    is_archived: Boolean(draft.is_archived),
    is_seed: false,
  };
}

export function normalizeWebsiteValue(raw: unknown): WebsiteSettings {
  const obj = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const str = (k: string, fallback: string) =>
    typeof obj[k] === 'string' ? (obj[k] as string) : fallback;

  // Preserve explicit array selections (even empty -> WebsiteModule validates & blocks saving
  // an empty array) while defaulting absent legacy rows to non-empty platform defaults.
  const enabledLanguages: GreetingLanguage[] = Array.isArray(obj.enabledLanguages)
    ? GREETING_LANGUAGES.filter((l) => (obj.enabledLanguages as unknown[]).includes(l))
    : [...DEFAULT_WEBSITE_SETTINGS.enabledLanguages];

  const enabledThemes: EventThemeId[] = Array.isArray(obj.enabledThemes)
    ? EVENT_THEME_IDS.filter((t) => (obj.enabledThemes as unknown[]).includes(t))
    : [...EVENT_THEME_IDS];

  return {
    siteTitle: str('siteTitle', DEFAULT_WEBSITE_SETTINGS.siteTitle),
    defaultSealedTitle: str('defaultSealedTitle', DEFAULT_WEBSITE_SETTINGS.defaultSealedTitle),
    openButtonLabel: str('openButtonLabel', DEFAULT_WEBSITE_SETTINGS.openButtonLabel),
    shareFooterText: str('shareFooterText', ''),
    heroTitle: str('heroTitle', '').trim(),
    heroSubtitle: str('heroSubtitle', '').trim(),
    introText: str('introText', ''),
    footerText: str('footerText', ''),
    enabledLanguages,
    enabledThemes,
  };
}

/**
 * Builds the JSON payload saved to `irg_settings` key `'website'`.
 * Satisfies `irg_validate_setting_row` trigger:
 * - `heroTitle` (3–90 btrim) and `heroSubtitle` (3–220 btrim) are OMITTED when blank (`""` fails trigger).
 * - `introText` (0–360) and `footerText` (0–120) included as strings (`""` allowed by trigger).
 * - `enabledLanguages` (1–3 of ar/ur/en) and `enabledThemes` (1–5 of valid themes) included non-empty.
 */
export function buildWebsiteSavePayload(web: WebsiteSettings): Record<string, unknown> {
  const clean = normalizeWebsiteValue(web);
  const payload: Record<string, unknown> = {
    siteTitle: clean.siteTitle.trim(),
    defaultSealedTitle: clean.defaultSealedTitle.trim(),
    openButtonLabel: clean.openButtonLabel.trim(),
    shareFooterText: clean.shareFooterText,
    introText: clean.introText,
    footerText: clean.footerText,
    enabledLanguages: clean.enabledLanguages,
    enabledThemes: clean.enabledThemes,
  };
  const ht = clean.heroTitle.trim();
  const hs = clean.heroSubtitle.trim();
  if (ht) payload.heroTitle = ht;
  if (hs) payload.heroSubtitle = hs;
  return payload;
}

export function normalizeAnimationValue(raw: unknown): AnimationSettings {
  const obj = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const speedNum = Number(obj.speed ?? DEFAULT_ANIMATION.speed);
  return {
    speed: Number.isFinite(speedNum) ? Math.min(2, Math.max(0.5, Math.round(speedNum * 100) / 100)) : 1,
    showMotes: typeof obj.showMotes === 'boolean' ? obj.showMotes : DEFAULT_ANIMATION.showMotes,
  };
}

export function snapshotFromDraftWithSettings(
  draft: EventDraft,
  slug: string,
  settings: { website: WebsiteSettings; calendar: HijriCalendarSettings; animation: AnimationSettings },
): LetterSnapshot {
  return snapshotFromEvent(
    { ...draft, slug },
    {
      website: settings.website,
      calendar: settings.calendar,
      animation: settings.animation,
    },
  );
}

export function snapshotDiffersFromEvent(snap: LetterSnapshot, ev: DbEvent): boolean {
  const t = normalizeTypography(ev.typography);
  const st = normalizeTypography(snap.typography);
  return (
    snap.lineAr !== ev.line_ar.trim() ||
    snap.lineUr !== ev.line_ur.trim() ||
    snap.lineEn !== ev.line_en.trim() ||
    snap.titleEn !== ev.title_en.trim() ||
    snap.theme !== ev.theme ||
    snap.motif !== ev.motif ||
    snap.calligraphyAr !== (ev.calligraphy_ar ?? '').trim() ||
    Boolean(snap.showMotes) !== Boolean(ev.show_motes) ||
    Math.abs(Number(snap.animationSpeed) - Number(ev.animation_speed)) > 0.001 ||
    st.arScale !== t.arScale ||
    st.urScale !== t.urScale ||
    st.enScale !== t.enScale ||
    st.lineHeightScale !== t.lineHeightScale
  );
}

/** Non-blocking hint for characters absent from self-hosted Arabic/Urdu WOFF2 subsets. */
export function fontSubsetHint(value: string): string | null {
  if (/[A-Za-z]/.test(value)) {
    return 'Avoid Latin letters on this line — write honorifics as words (e.g. علیہ السلام) so no glyph falls back to a system font.';
  }
  if (/[-–—()[\]]/.test(value)) {
    return 'Avoid hyphens, dashes or brackets here — this calligraphy font subset is Arabic-script only.';
  }
  return null;
}

export function safeCategory(v: unknown): EventCategory {
  return isValidCategory(v) ? v : EVENT_CATEGORIES[0];
}

export function safeTheme(v: unknown): EventThemeId {
  return isValidTheme(v) ? v : 'royal-emerald';
}

export function safeMotif(v: unknown): MotifId {
  return isValidMotif(v) ? v : MOTIF_IDS[0];
}

export function cleanCalendarForSave(cal: HijriCalendarSettings): HijriCalendarSettings {
  const n = normalizeCalendarSettings(cal);
  for (const [k, v] of Object.entries(cal.manualDates ?? {})) {
    if (!/^[0-9]{3,4}:(1[0-2]|[1-9]):([12]?[0-9]|30)$/.test(k)) {
      throw new Error(`Invalid manual key "${k}": use unpadded year:month:day like 1448:7:13 (3–4 digit year).`);
    }
    if (typeof v !== 'string' || !isValidIsoDate(v)) {
      throw new Error(`Invalid manual date for ${k}: expected a real YYYY-MM-DD date (1900–2200).`);
    }
    n.manualDates[k] = v;
  }
  return n;
}
