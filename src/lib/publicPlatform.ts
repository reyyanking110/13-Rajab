import { supabase } from './supabase';
import { isoToLocalDate, normalizeCalendarSettings } from './hijri';
import {
  DEFAULT_WEBSITE_SETTINGS,
  EVENT_THEME_IDS,
  GREETING_LANGUAGES,
  HIJRI_MONTH_NAMES,
  isGreetingLanguage,
  type EventThemeId,
  type GreetingLanguage,
  type HijriCalendarSettings,
  type WebsiteSettings,
} from '../types/platform';

/**
 * Normalizes the PUBLIC `website` settings object for browser use.
 * Never fetches private settings (`typography` / `animation` are admin-only via RLS).
 */
export function normalizePublicWebsiteSettings(raw: unknown): WebsiteSettings {
  const obj = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const str = (key: string, fallback: string) =>
    typeof obj[key] === 'string' ? (obj[key] as string) : fallback;

  const langsRaw = Array.isArray(obj.enabledLanguages) ? obj.enabledLanguages : null;
  const langs: GreetingLanguage[] = langsRaw
    ? (GREETING_LANGUAGES.filter((l) => langsRaw.includes(l)))
    : [...DEFAULT_WEBSITE_SETTINGS.enabledLanguages];

  const themesRaw = Array.isArray(obj.enabledThemes) ? obj.enabledThemes : null;
  const themes: EventThemeId[] = themesRaw
    ? (EVENT_THEME_IDS.filter((t) => themesRaw.includes(t)))
    : [...DEFAULT_WEBSITE_SETTINGS.enabledThemes];

  return {
    siteTitle: str('siteTitle', DEFAULT_WEBSITE_SETTINGS.siteTitle),
    defaultSealedTitle: str('defaultSealedTitle', DEFAULT_WEBSITE_SETTINGS.defaultSealedTitle),
    openButtonLabel: str('openButtonLabel', DEFAULT_WEBSITE_SETTINGS.openButtonLabel),
    shareFooterText: str('shareFooterText', DEFAULT_WEBSITE_SETTINGS.shareFooterText),
    heroTitle: str('heroTitle', '').trim() || '',
    heroSubtitle: str('heroSubtitle', '').trim() || '',
    introText: typeof obj.introText === 'string' ? obj.introText : '',
    footerText: typeof obj.footerText === 'string' ? obj.footerText : '',
    enabledLanguages: langs.length > 0 ? langs : ['ar', 'ur', 'en'],
    enabledThemes: themes.length > 0 ? themes : [...EVENT_THEME_IDS],
  };
}

export interface PublicWebsiteCalendar {
  website: WebsiteSettings;
  calendar: HijriCalendarSettings;
}

/**
 * Reads ONLY the two publicly readable settings rows (`website`, `calendar`).
 * RLS policy `irg_settings_public_select` independently restricts this on the server.
 */
export async function fetchPublicWebsiteAndCalendar(): Promise<PublicWebsiteCalendar> {
  const { data, error } = await supabase
    .from('irg_settings')
    .select('key, value')
    .in('key', ['website', 'calendar']);

  if (error) throw new Error(error.message || 'Could not load website settings.');

  const rows = (data ?? []) as Array<{ key: string; value: Record<string, unknown> }>;
  const byKey = new Map(rows.map((r) => [r.key, r.value]));
  return {
    website: normalizePublicWebsiteSettings(byKey.get('website')),
    calendar: normalizeCalendarSettings(byKey.get('calendar')),
  };
}

/* ---------------- Wiladat-only localized Hijri labels (months 2–12 ONLY; Muharram = month 1 never renders) ---------------- */

const MONTH_NAMES_AR: Record<number, string> = {
  2: 'صفر',
  3: 'ربيع الأول',
  4: 'ربيع الثاني',
  5: 'جمادى الأولى',
  6: 'جمادى الآخرة',
  7: 'رجب',
  8: 'شعبان',
  9: 'رمضان',
  10: 'شوال',
  11: 'ذو القعدة',
  12: 'ذو الحجة',
};

const MONTH_NAMES_UR: Record<number, string> = {
  2: 'صفر',
  3: 'ربیع الاول',
  4: 'ربیع الثانی',
  5: 'جمادی الاول',
  6: 'جمادی الثانی',
  7: 'رجب',
  8: 'شعبان',
  9: 'رمضان',
  10: 'شوال',
  11: 'ذوالقعدہ',
  12: 'ذوالحجہ',
};

export function localizedHijriMonth(month: number, lang: GreetingLanguage): string {
  const m = Number(month);
  if (!Number.isInteger(m) || m < 2 || m > 12) return '';
  if (lang === 'ar') return MONTH_NAMES_AR[m] ?? '';
  if (lang === 'ur') return MONTH_NAMES_UR[m] ?? '';
  return HIJRI_MONTH_NAMES[m - 1] ?? '';
}

export function localizedHijriDateLabel(day: number, month: number, lang: GreetingLanguage): string {
  const mName = localizedHijriMonth(month, lang);
  if (!mName) return '';
  if (lang === 'ar') return `${day} ${mName}`;
  return `${day} ${mName}`;
}

export function formatExpectedGregorianLabel(iso: string, lang: GreetingLanguage): string {
  const d = isoToLocalDate(iso);
  const locale = lang === 'ar' ? 'ar' : lang === 'ur' ? 'ur' : 'en-GB';
  try {
    return new Intl.DateTimeFormat(locale, {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(d);
  } catch {
    try {
      return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }).format(d);
    } catch {
      return iso;
    }
  }
}

export function directionForLanguage(lang: GreetingLanguage): 'rtl' | 'ltr' {
  return lang === 'ar' || lang === 'ur' ? 'rtl' : 'ltr';
}

export function isGreetingLang(v: unknown): v is GreetingLanguage {
  return isGreetingLanguage(v);
}

/* ---------------- Localized homepage copy (EN / UR / AR, dir="rtl" for AR & UR) ---------------- */

export interface HomeCopy {
  brandTag: string;
  navOccasions: string;
  navLetters: string;
  navPreview: string;
  navCreate: string;
  heroEyebrow: string;
  heroDefaultTitle: string;
  heroDefaultSubtitle: string;
  heroCta: string;
  heroSecondaryCta: string;
  heroBadgeLine: string;
  introEyebrow: string;
  occasionsTitle: string;
  occasionsSubtitle: string;
  expectedLabel: string;
  moonNote: string;
  wiladatTag: string;
  createGreeting: string;
  loadingOccasions: string;
  errorTitle: string;
  errorBody: string;
  retry: string;
  emptyOccasionsTitle: string;
  emptyOccasionsBody: string;
  linksTitle: string;
  linksSubtitle: string;
  openLetter: string;
  emptyLinksTitle: string;
  emptyLinksBody: string;
  emptySearchMsg: string;
  showAllLetters: string;
  showFewerLetters: string;
  filterOccasionsPlaceholder: string;
  howTitle: string;
  step1Title: string;
  step1Body: string;
  step2Title: string;
  step2Body: string;
  step3Title: string;
  step3Body: string;
  bannerAlt1: string;
  bannerAlt2: string;
  langLabel: string;
}

export const HOME_COPY: Record<GreetingLanguage, HomeCopy> = {
  en: {
    brandTag: 'Royal Letter',
    navOccasions: 'Occasions',
    navLetters: 'Published letters',
    navPreview: 'Letter',
    navCreate: 'Create greeting',
    heroEyebrow: 'The Universal Wiladat Greeting Platform',
    heroDefaultTitle: 'Every blessed Wiladat, honoured in one royal letter.',
    heroDefaultSubtitle:
      'Create a personal greeting in Arabic, Urdu, or English with calligraphy on cotton parchment, a sealed envelope, and your secret key to edit it later.',
    heroCta: 'Create your greeting',
    heroSecondaryCta: 'Preview a royal letter',
    heroBadgeLine: 'Published instantly · No admin approval needed · Arabic, Urdu & English',
    introEyebrow: 'About Royal Letter',
    occasionsTitle: 'Wiladat Occasions',
    occasionsSubtitle: 'Choose a joyful Wiladat celebration and write a letter in your own words.',
    expectedLabel: 'Expected Gregorian date',
    moonNote: 'Expected date — subject to local moon sighting.',
    wiladatTag: 'Wiladat',
    createGreeting: 'Create greeting',
    loadingOccasions: 'Loading live Wiladat occasions and published letters…',
    errorTitle: 'We could not load live Wiladat data',
    errorBody: 'Check your connection and try again. We never substitute sample data for live occasions or links.',
    retry: 'Try again',
    emptyOccasionsTitle: 'No Wiladat occasions are currently open',
    emptyOccasionsBody: 'The administrator has not enabled any Wiladat occasions yet. Please check back soon.',
    linksTitle: 'Published Wiladat Letters',
    linksSubtitle: 'Real greetings shared by our community — open a sealed envelope and read it on parchment.',
    openLetter: 'Open letter',
    emptyLinksTitle: 'No published letters yet',
    emptyLinksBody: 'Be the first to create a Wiladat greeting — it goes live immediately once published.',
    emptySearchMsg: 'No occasions match your search.',
    showAllLetters: 'Show all published letters',
    showFewerLetters: 'Show fewer letters',
    filterOccasionsPlaceholder: 'Search by name or month…',
    howTitle: 'How your royal letter comes to life',
    step1Title: 'Choose & personalize',
    step1Body: 'Pick an enabled Wiladat occasion, choose Arabic, Urdu, or English, and add the recipient and sender names.',
    step2Title: 'Watch it come alive',
    step2Body: 'Preview the wax seal, opening envelope, and three handwritten calligraphy lines on ivory cotton paper.',
    step3Title: 'Publish & share',
    step3Body: 'Publish straight to a clean link and share it on WhatsApp. Keep your private edit key safe to make changes later.',
    bannerAlt1: 'Illuminated sanctuary arches in emerald and gold',
    bannerAlt2: 'Minarets at dusk',
    langLabel: 'Language',
  },
  ar: {
    brandTag: 'الرسالة الملكية',
    navOccasions: 'المناسبات',
    navLetters: 'الرسائل المنشورة',
    navPreview: 'Letter',
    navCreate: 'أنشئ تهنئة',
    heroEyebrow: 'منصة تهاني الولادات المباركة للجميع',
    heroDefaultTitle: 'لكلّ ولادةٍ مباركة، رسالة ملكية تُليق بجمال المناسبة.',
    heroDefaultSubtitle:
      'أنشئ تهنئتك الشخصية بالعربية أو الأردية أو الإنجليزية بخطّ جميل على ورق قطني فاخر، داخل ظرف مختوم بالشمع، مع مفتاح سرّي للتعديل لاحقاً.',
    heroCta: 'أنشئ تهنئتك الآن',
    heroSecondaryCta: 'معاينة رسالة ملكية',
    heroBadgeLine: 'تُنشر فوراً · دون الحاجة لموافقة الإدارة · بالعربية والأردية والإنجليزية',
    introEyebrow: 'عن الرسالة الملكية',
    occasionsTitle: 'مناسبات الولادات المباركة',
    occasionsSubtitle: 'اختر مناسبة الولادة التي تودّ الاحتفال بها واكتب رسالتك بكلماتك الخاصة.',
    expectedLabel: 'التاريخ الميلادي المتوقّع',
    moonNote: 'التاريخ المتوقّع — يخضع لرؤية الهلال محلياً.',
    wiladatTag: 'ولادة مباركة',
    createGreeting: 'إنشاء تهنئة',
    loadingOccasions: 'جارٍ تحميل مناسبات الولادات والرسائل المنشورة…',
    errorTitle: 'تعذّر تحميل بيانات الولادات المباشرة',
    errorBody: 'يرجى التحقق من الاتصال بالإنترنت والمحاولة مرة أخرى. نعرض فقط البيانات المنشورة الحقيقية.',
    retry: 'إعادة المحاولة',
    emptyOccasionsTitle: 'لا توجد مناسبات ولادات مفعّلة حالياً',
    emptyOccasionsBody: 'لم يقم المسؤول بتفعيل مناسبات ولادات بعد. ندعوك للعودة قريباً.',
    linksTitle: 'رسائل الولادات المنشورة',
    linksSubtitle: 'تهانٍ حقيقية مشاركة من مجتمعنا — افتح الظرف المختوم واقرأها على الورق القطني.',
    openLetter: 'افتح الرسالة',
    emptyLinksTitle: 'لا توجد رسائل منشورة بعد',
    emptyLinksBody: 'كن أول من يصنع تهنئة ولادات مباركة — تُنشر فور إتمامها.',
    emptySearchMsg: 'لا توجد مناسبات مطابقة لبحثك.',
    showAllLetters: 'عرض جميع الرسائل المنشورة',
    showFewerLetters: 'عرض أقل',
    filterOccasionsPlaceholder: 'ابحث باسم المناسبة أو الشهر…',
    howTitle: 'كيف تتحوّل تهنئتك إلى رسالة ملكية',
    step1Title: 'اختر وخصّص رسالتك',
    step1Body: 'اختر مناسبة ولادات، وحدّد اللغة، وأضف اسم المستلم واسم المُرسل إن رغبت.',
    step2Title: 'شاهد السحر أمامك',
    step2Body: 'استمتع بمعاينة كسر الختم وفتح الظرف وكتابة ثلاثة أسطر بخطّ اليد على الورق العاجي.',
    step3Title: 'انشر وشارك',
    step3Body: 'انشر رسالتك برابط نظيف وشاركها عبر واتساب، واحتفظ بمفتاح التعديل السرّي لنفسك فقط.',
    bannerAlt1: 'أقواس حرم مضيئة بالزمردي والذهبي',
    bannerAlt2: 'مآذن عند الغسق',
    langLabel: 'اللغة',
  },
  ur: {
    brandTag: 'رائل لیٹر',
    navOccasions: 'ولادت کے مواقع',
    navLetters: 'شائع شدہ خطوط',
    navPreview: 'Letter',
    navCreate: 'تہنیت بنائیں',
    heroEyebrow: 'تمام خوشگوار ولادتوں کے لیے یکساں پلیٹ فارم',
    heroDefaultTitle: 'ہر مسرور ولادت کی خوشی کے لیے، ایک شاہانہ خط۔',
    heroDefaultSubtitle:
      'عربی، اردو یا انگریزی میں اپنی پسند کا پیغام لکھیں، نفیس روئی کے کاغذ پر خوبصورت خطاطی اور مہر بند لفافے کے ساتھ، اور بعد میں ترمیم کے لیے اپنی خفیہ کلید اپنے پاس رکھیں۔',
    heroCta: 'اپنی تہنیت بنائیں',
    heroSecondaryCta: 'رائل لیٹر کی جھلک دیکھیں',
    heroBadgeLine: 'فوراً شائع ہوتا ہے · انتظامی منظوری کی ضرورت نہیں · عربی، اردو اور انگریزی',
    introEyebrow: 'رائل لیٹر کے بارے میں',
    occasionsTitle: 'ولادتِ باسعادت کے مواقع',
    occasionsSubtitle: 'خوشی کی مناسبت منتخب کریں اور اپنے الفاظوں میں خوبصورت تہنیت لکھیں۔',
    expectedLabel: 'متوقع عیسوی تاریخ',
    moonNote: 'متوقع تاریخ — مقامی چاند کی رؤیت کے تابع ہے۔',
    wiladatTag: 'ولادت',
    createGreeting: 'تہنیت بنائیں',
    loadingOccasions: 'ولادت کے مواقع اور شائع شدہ خطوط لوڈ ہو رہے ہیں…',
    errorTitle: 'ولادت کے براہِ راست ڈیٹا لوڈ نہیں ہو سکا',
    errorBody: 'براہ کرم انٹرنیٹ کنکشن چیک کر کے دوبارہ کوشش کریں۔ ہم صرف اصل اور شائع شدہ ڈیٹا دکھاتے ہیں۔',
    retry: 'دوبارہ کوشش کریں',
    emptyOccasionsTitle: 'اس وقت کوئی ولادت کا موقع فعال نہیں ہے',
    emptyOccasionsBody: 'منتظم نے ابھی کوئی ولادت کا موقع فعال نہیں کیا۔ براہ کرم کچھ وقت بعد دوبارہ دیکھیں۔',
    linksTitle: 'شائع شدہ ولادت خطوط',
    linksSubtitle: 'ہماری کمیونٹی کے اصل پیغامات — مختوم شدہ لفافہ کھولیں اور ورق پر خط پڑھیں۔',
    openLetter: 'خط کھولیں',
    emptyLinksTitle: 'ابھی کوئی خط شائع نہیں ہوا',
    emptyLinksBody: 'سب سے پہلے ولادت کی تہنیت بنانے والوں میں شامل ہوں — بناتے ہی یہ فوراً شائع ہوگا۔',
    emptySearchMsg: 'آپ کی تلاش سے ملنے والا کوئی موقع نہیں ملا۔',
    showAllLetters: 'تمام شائع شدہ خطوط دکھائیں',
    showFewerLetters: 'کم خطوط دکھائیں',
    filterOccasionsPlaceholder: 'نام یا مہینے سے تلاش کریں…',
    howTitle: 'آپ کا رائل لیٹر کیسے تیار ہوتا ہے',
    step1Title: 'منتخب کریں اور ذاتی بنائیں',
    step1Body: 'ولادت کا موقع، زبان اور وصول کنندہ اور بھیجنے والے کا نام منتخب کریں۔',
    step2Title: 'خود ہوتے دیکھیں',
    step2Body: 'مہر ٹوٹنے، لفافہ کھلنے اور سفید کاغذ پر تین سطروں کے ہاتھ سے لکھے جانے کا منظر دیکھیں۔',
    step3Title: 'شائع کریں اور بھیجیں',
    step3Body: 'اپنا پیغام صاف لنک سے شائع کریں اور واٹس ایپ پر بانٹیں۔ ترمیم کے لیے خفیہ کلید اپنے پاس رکھیں۔',
    bannerAlt1: 'زمرد اور سنہری حرم کے محراب',
    bannerAlt2: 'غروب کے وقت مینار',
    langLabel: 'زبان',
  },
};

/* ---------------- Private edit-token session storage (raw token NEVER goes in URLs or query strings) ---------------- */

export function editTokenSessionKey(slug: string): string {
  return `irg:edit-token:${slug.trim().toLowerCase()}`;
}

export function readSessionEditToken(slug: string): string | null {
  try {
    const v = window.sessionStorage.getItem(editTokenSessionKey(slug));
    return v && v.trim() ? v.trim() : null;
  } catch {
    return null;
  }
}

export function saveSessionEditToken(slug: string, token: string): void {
  try {
    if (token && token.trim()) {
      window.sessionStorage.setItem(editTokenSessionKey(slug), token.trim());
    }
  } catch {
    // Storage unavailable (private mode restrictions) — edit link token still works for this page load
  }
}

export function clearSessionEditToken(slug: string): void {
  try {
    window.sessionStorage.removeItem(editTokenSessionKey(slug));
  } catch {
    // ignore
  }
}

/** Extracts `#edit=...` token from a URL fragment safely. */
export function parseEditTokenFromHash(hash: string): string | null {
  const raw = (hash || '').replace(/^#/, '');
  if (!raw) return null;
  // Support plain `#edit=TOKEN` as well as standard URLSearchParams encoding
  const params = new URLSearchParams(raw);
  const v = params.get('edit');
  if (v) return decodeSafeURIComponent(v);
  const m = raw.match(/(?:^|&)edit=([^&]*)/);
  return m ? decodeSafeURIComponent(m[1]) : null;
}

function decodeSafeURIComponent(s: string): string {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
}

export function generateOwnerEditToken(): string {
  const bytes = new Uint8Array(32); // 256-bit key -> 64 lowercase hex chars (within DB 32..160 limit)
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export function friendlyGreetingRpcError(err: unknown): string {
  const msg =
    err && typeof err === 'object' && 'message' in err
      ? String((err as { message?: unknown }).message ?? '')
      : String(err ?? '');
  const code = err && typeof err === 'object' && 'code' in err ? String((err as { code?: unknown }).code ?? '') : '';

  if (/RATE_LIMIT/i.test(msg)) {
    return 'Too many requests right now — the live rate limit is protecting letters. Please wait a few minutes and try again.';
  }
  if (code === '23505' || /SLUG_TAKEN/i.test(msg)) {
    return 'That link slug is already taken. Choose a different link name (or turn on automatic suffixes) and try again.';
  }
  if (/SLUG_INVALID/i.test(msg)) {
    return 'Use 2–80 lowercase Latin letters, numbers and single hyphens for the link (e.g. mola-ali-greeting).';
  }
  if (code === '42501' || /not allowed to edit|not allowed to delete|not linked to|already linked|Invalid owner edit key|Please sign in/i.test(msg)) {
    return msg || 'You are not allowed to edit this greeting with this session or edit key.';
  }
  if (msg.includes('disabled by the site administrator')) {
    return msg;
  }
  if (code === '23514') {
    return msg || 'One of the greeting lines needs a small correction — check its length and script.';
  }
  if (code === '22023') {
    return msg || 'Some details in the form are outside the allowed range — please review the highlighted fields.';
  }
  return msg || 'Something went wrong. Please try again.';
}
