import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import {
  fetchPublicWebsiteAndCalendar,
  friendlyGreetingRpcError,
  generateOwnerEditToken,
  localizedHijriDateLabel,
  saveSessionEditToken,
} from '../lib/publicPlatform';
import { formatNextExpectedDate, MOON_SIGHTING_NOTE } from '../lib/hijri';
import {
  letterAbsoluteUrl,
  buildLetterWhatsAppText,
  DEFAULT_AR_LINE,
  DEFAULT_EN_LINE,
  DEFAULT_UR_LINE,
} from '../lib/snapshot';
import { shareOnWhatsApp, copyText } from '../utils/share';
import {
  DEFAULT_CALENDAR_SETTINGS,
  DEFAULT_WEBSITE_SETTINGS,
  EVENT_THEME_LIST,
  MOTIF_LIST,
  normalizeTypography,
  isValidSlug,
  type EventThemeId,
  type GreetingLanguage,
  type HijriCalendarSettings,
  type MotifId,
  type WebsiteSettings,
} from '../types/platform';
import { THEME_PALETTES } from '../data/themes';
import { ShareStudio } from '../components/ShareStudio';
import './createGreeting.css';

interface PublicEventOption {
  id: string;
  slug: string;
  category: string;
  hijri_month: number;
  hijri_day: number;
  title_en: string;
  title_ur: string;
  title_ar: string;
  line_ar: string;
  line_ur: string;
  line_en: string;
  calligraphy_ar: string;
  share_text: string;
  theme: EventThemeId;
  motif: MotifId;
  show_motes: boolean;
  animation_speed: number | string;
  typography: Record<string, unknown> | null;
  is_enabled: boolean;
  is_archived: boolean;
}

interface PublicTemplateOption {
  id: string;
  name: string;
  category: string;
  theme: EventThemeId;
  motif: MotifId;
  line_ar: string;
  line_ur: string;
  line_en: string;
  calligraphy_ar: string | null;
  show_motes: boolean;
  animation_speed: number | string;
  typography: Record<string, unknown> | null;
  is_published?: boolean;
}

interface PublishResult {
  id: string;
  slug: string;
  ownerId: string | null;
  cleanPath: string;
  cleanAbsoluteUrl: string;
  privateEditLink: string;
  rawToken: string;
  recipientName: string;
  senderName: string;
}

type SlugCheck =
  | { state: 'idle' }
  | { state: 'checking' }
  | { state: 'available' }
  | { state: 'taken' }
  | { state: 'invalid' };

const LINE_LIMITS: Record<GreetingLanguage, { min: number; max: number }> = {
  ar: { min: 4, max: 56 },
  ur: { min: 6, max: 62 },
  en: { min: 8, max: 64 },
};

function computeAutoSlug(eventSlug: string, recipient: string): string {
  const baseEv = eventSlug || 'wiladat-greeting';
  const ascii = recipient
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  const combined = ascii.length >= 2 ? `${baseEv}-${ascii}` : baseEv;
  const clean = combined
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-{2,}/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 68)
    .replace(/-+$/g, '');
  return clean.length >= 2 ? clean : 'wiladat-greeting';
}

export function CreateGreetingPage() {
  const [searchParams] = useSearchParams();
  const eventParam = searchParams.get('event') || '';

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [events, setEvents] = useState<PublicEventOption[]>([]);
  const [templates, setTemplates] = useState<PublicTemplateOption[]>([]);
  const [website, setWebsite] = useState<WebsiteSettings>(DEFAULT_WEBSITE_SETTINGS);
  const [calendar, setCalendar] = useState<HijriCalendarSettings>(DEFAULT_CALENDAR_SETTINGS);

  const [session, setSession] = useState<Session | null>(null);

  const [selectedEventId, setSelectedEventId] = useState('');
  const [selectedTemplateId, setSelectedTemplateId] = useState('');
  const [messageLang, setMessageLang] = useState<GreetingLanguage>('en');
  const [lineAr, setLineAr] = useState('');
  const [lineUr, setLineUr] = useState('');
  const [lineEn, setLineEn] = useState('');
  const [recipient, setRecipient] = useState('');
  const [sender, setSender] = useState('');
  const [theme, setTheme] = useState<EventThemeId>('royal-emerald');
  const [motif, setMotif] = useState<MotifId>('shamsa');
  const [customSlug, setCustomSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [autoSuffix, setAutoSuffix] = useState(true);

  const [slugStatus, setSlugStatus] = useState<SlugCheck>({ state: 'idle' });
  const [previewOpen, setPreviewOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [submitErrors, setSubmitErrors] = useState<string[]>([]);
  const [publishResult, setPublishResult] = useState<PublishResult | null>(null);

  // Optional Supabase Auth sign-in / sign-up state
  const [authMode, setAuthMode] = useState<'signIn' | 'signUp'>('signIn');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [copiedWhich, setCopiedWhich] = useState<string | null>(null);

  const initializedRef = useRef(false);
  const lastAppliedEventParamRef = useRef<string>('');
  const initialEventParamRef = useRef<string>(eventParam);

  const enabledLanguages = website.enabledLanguages;
  const enabledThemes = website.enabledThemes;

  const loadLiveData = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const [evRes, tplRes, settings] = await Promise.all([
        supabase
          .from('irg_events')
          .select('*')
          .eq('category', 'Wiladat')
          .eq('is_enabled', true)
          .eq('is_archived', false)
          .order('hijri_month', { ascending: true })
          .order('hijri_day', { ascending: true }),
        supabase
          .from('irg_templates')
          .select('*')
          .eq('category', 'Wiladat')
          .eq('is_published', true)
          .order('is_builtin', { ascending: false })
          .order('name', { ascending: true }),
        fetchPublicWebsiteAndCalendar(),
      ]);

      if (evRes.error) throw new Error(evRes.error.message || 'Could not load Wiladat occasions.');
      if (tplRes.error) throw new Error(tplRes.error.message || 'Could not load templates.');

      const cleanEvents = ((evRes.data ?? []) as unknown as PublicEventOption[]).filter(
        (e) => e && e.category === 'Wiladat' && e.is_enabled === true && e.is_archived === false && Number(e.hijri_month) >= 2 && Number(e.hijri_month) <= 12,
      );
      const cleanTemplates = ((tplRes.data ?? []) as unknown as PublicTemplateOption[]).filter(
        (t) => t && t.category === 'Wiladat' && t.is_published !== false,
      );

      setEvents(cleanEvents);
      setTemplates(cleanTemplates);
      setWebsite(settings.website);
      setCalendar(settings.calendar);
      setLoading(false);

      const langs = settings.website.enabledLanguages;
      const themes = settings.website.enabledThemes;
      const initialLang: GreetingLanguage = langs.includes('en') ? 'en' : langs[0] || 'en';

      if (!initializedRef.current) {
        initializedRef.current = true;
        const wanted = initialEventParamRef.current.trim().toLowerCase();
        const firstEv =
          (wanted ? cleanEvents.find((e) => e.slug === wanted) : undefined) ??
          cleanEvents[0] ??
          null;

        if (firstEv) {
          setSelectedEventId(firstEv.id);
          setSelectedTemplateId('');
          setLineAr(firstEv.line_ar);
          setLineUr(firstEv.line_ur);
          setLineEn(firstEv.line_en);
          setTheme(themes.includes(firstEv.theme) ? firstEv.theme : themes[0] || 'royal-emerald');
          setMotif(firstEv.motif || 'shamsa');
          lastAppliedEventParamRef.current = wanted && wanted === firstEv.slug ? wanted : '';
        }
        setMessageLang(initialLang);
      }
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : String(err));
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadLiveData();
  }, [loadLiveData]);

  // Handle in-app navigation from homepage occasion cards `/create?event=<slug>`
  useEffect(() => {
    if (!initializedRef.current || loading || !eventParam) return;
    const cleanParam = eventParam.trim().toLowerCase();
    if (lastAppliedEventParamRef.current === cleanParam) return;
    const found = events.find((e) => e.slug === cleanParam);
    if (found) {
      lastAppliedEventParamRef.current = cleanParam;
      applyPresetByIds(found.id, '');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eventParam, loading, events]);

  // Auth session tracking (optional account sign-in; works signed-out regardless)
  useEffect(() => {
    let mounted = true;
    void (async () => {
      try {
        const { data } = await supabase.auth.getSession();
        if (mounted) setSession(data.session ?? null);
      } catch {
        // ignore session read errors
      }
    })();
    const { data: sub } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (mounted) setSession(nextSession);
    });
    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  const selectedEvent = useMemo(
    () => events.find((e) => e.id === selectedEventId) ?? null,
    [events, selectedEventId],
  );
  const selectedTemplate = useMemo(
    () => templates.find((t) => t.id === selectedTemplateId) ?? null,
    [templates, selectedTemplateId],
  );

  const applyPresetByIds = useCallback(
    (evId: string, tplId: string) => {
      const ev = events.find((e) => e.id === evId) ?? null;
      const tpl = tplId ? templates.find((t) => t.id === tplId) ?? null : null;
      if (ev) setSelectedEventId(ev.id);
      setSelectedTemplateId(tpl ? tpl.id : '');

      const ar = (tpl?.line_ar || ev?.line_ar || DEFAULT_AR_LINE).trim();
      const ur = (tpl?.line_ur || ev?.line_ur || DEFAULT_UR_LINE).trim();
      const en = (tpl?.line_en || ev?.line_en || DEFAULT_EN_LINE).trim();
      setLineAr(ar);
      setLineUr(ur);
      setLineEn(en);

      const candidateTheme = tpl?.theme || ev?.theme || 'royal-emerald';
      setTheme(enabledThemes.includes(candidateTheme) ? candidateTheme : enabledThemes[0] || 'royal-emerald');
      setMotif(tpl?.motif || ev?.motif || 'shamsa');
    },
    [events, templates, enabledThemes],
  );

  // Keep chosen message language within website-enabled languages
  useEffect(() => {
    if (loading) return;
    if (!enabledLanguages.includes(messageLang) && enabledLanguages.length > 0) {
      setMessageLang(enabledLanguages[0]);
    }
  }, [enabledLanguages, messageLang, loading]);

  const slugValue = useMemo(
    () => (slugTouched ? customSlug : computeAutoSlug(selectedEvent?.slug || 'wiladat-greeting', recipient)),
    [slugTouched, customSlug, selectedEvent?.slug, recipient],
  );

  // Real live slug availability check via public RPC `irg_is_slug_available`
  useEffect(() => {
    if (loading) return;
    const s = slugValue.trim().toLowerCase();
    if (!isValidSlug(s)) {
      setSlugStatus({ state: 'invalid' });
      return;
    }
    let active = true;
    setSlugStatus({ state: 'checking' });
    const timer = window.setTimeout(() => {
      void (async () => {
        try {
          const { data, error } = await supabase.rpc('irg_is_slug_available', { p_slug: s });
          if (!active) return;
          if (error) {
            setSlugStatus({ state: 'idle' });
            return;
          }
          setSlugStatus(data === true ? { state: 'available' } : { state: 'taken' });
        } catch {
          if (active) setSlugStatus({ state: 'idle' });
        }
      })();
    }, 350);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [slugValue, loading]);

  const linesForLang = useCallback(
    (lang: GreetingLanguage) => (lang === 'ar' ? lineAr : lang === 'ur' ? lineUr : lineEn),
    [lineAr, lineUr, lineEn],
  );
  const setLinesForLang = useCallback((lang: GreetingLanguage, value: string) => {
    if (lang === 'ar') setLineAr(value);
    else if (lang === 'ur') setLineUr(value);
    else setLineEn(value);
  }, []);

  const primaryLine = linesForLang(messageLang);
  const activeMotifNotes = (p: EventThemeId) => {
    const pal = THEME_PALETTES[p] || THEME_PALETTES['royal-emerald'];
    return `radial-gradient(circle at 34% 28%, ${pal.waxStops[0]} 0%, ${pal.pocketStops[1]} 65%, ${pal.pocketStops[2]} 100%)`;
  };

  const previewShareText = useMemo(() => {
    const r = recipient.trim();
    const s = sender.trim();
    if (messageLang === 'ar') {
      return r ? `إلى ${r}${s ? ` — من ${s}` : ''}` : '';
    }
    if (messageLang === 'ur') {
      return r ? `برائے ${r}${s ? ` — ${s} کی جانب سے` : ''}` : '';
    }
    return r ? `For ${r}${s ? ` — With love, ${s}` : ''}` : '';
  }, [recipient, sender, messageLang]);

  const previewCfg = useMemo(
    () => ({
      lines: {
        ar: lineAr.trim() || selectedTemplate?.line_ar || selectedEvent?.line_ar || DEFAULT_AR_LINE,
        ur: lineUr.trim() || selectedTemplate?.line_ur || selectedEvent?.line_ur || DEFAULT_UR_LINE,
        en: lineEn.trim() || selectedTemplate?.line_en || selectedEvent?.line_en || DEFAULT_EN_LINE,
      },
      titleEn: selectedEvent?.title_en || 'Wiladat Royal Letter',
      sealedTitle: website.defaultSealedTitle || 'A Special Message Awaits You',
      openLabel: website.openButtonLabel || 'Open Letter',
      calligraphyAr: selectedTemplate?.calligraphy_ar || selectedEvent?.calligraphy_ar || '',
      theme,
      motif,
      showMotes: selectedTemplate?.show_motes ?? selectedEvent?.show_motes ?? true,
      animationSpeed: Number(selectedTemplate?.animation_speed ?? selectedEvent?.animation_speed ?? 1) || 1,
      typography: normalizeTypography(selectedTemplate?.typography ?? selectedEvent?.typography ?? undefined),
      shareUrl: letterAbsoluteUrl(isValidSlug(slugValue) ? slugValue.trim() : 'preview'),
      shareText: previewShareText,
      recipientName: recipient.trim(),
      senderName: sender.trim(),
      personalLang: messageLang,
    }),
    [lineAr, lineUr, lineEn, selectedTemplate, selectedEvent, website.defaultSealedTitle, website.openButtonLabel, theme, motif, slugValue, previewShareText, recipient, sender, messageLang],
  );

  const validateForm = useCallback((): string[] => {
    const errs: string[] = [];
    const rec = recipient.trim();
    const snd = sender.trim();
    const ar = lineAr.trim();
    const ur = lineUr.trim();
    const en = lineEn.trim();

    if (!selectedEvent) errs.push('Choose a live enabled Wiladat occasion.');
    else if (selectedEvent.category !== 'Wiladat' || !selectedEvent.is_enabled || selectedEvent.is_archived) {
      errs.push('Only enabled, non-archived Wiladat occasions can be used.');
    }
    if (rec.length < 2 || rec.length > 40) errs.push('Recipient name must be between 2 and 40 characters.');
    if (snd.length > 40) errs.push('Sender name must be 40 characters or fewer.');

    const checkLine = (val: string, lang: GreetingLanguage, label: string) => {
      const lim = LINE_LIMITS[lang];
      if (val.length < lim.min || val.length > lim.max) {
        errs.push(`${label} must be ${lim.min}–${lim.max} characters (currently ${val.length}).`);
      }
      if (lang !== 'en' && /[A-Za-z()[\]]/.test(val)) {
        errs.push(`${label} must stay in ${lang === 'ar' ? 'Arabic' : 'Urdu'} script without Latin letters or brackets — write honorifics as words (e.g. علیہ السلام).`);
      }
    };
    checkLine(ar, 'ar', 'Arabic handwritten line');
    checkLine(ur, 'ur', 'Urdu handwritten line');
    checkLine(en, 'en', 'English handwritten line');

    if (!enabledLanguages.includes(messageLang)) {
      errs.push('Selected greeting language is currently disabled by the site administrator.');
    }
    if (!enabledThemes.includes(theme)) {
      errs.push('Selected theme is currently disabled by the site administrator.');
    }
    if (!isValidSlug(slugValue)) {
      errs.push('Link slug must be 2–80 lowercase letters, numbers and single hyphens (e.g. 13-rajab-for-zainab).');
    }
    if (slugStatus.state === 'taken' && !autoSuffix) {
      errs.push('SLUG_TAKEN: That link slug is already used. Pick another slug or tick “Automatically add a number suffix”.');
    }
    return errs;
  }, [selectedEvent, recipient, sender, lineAr, lineUr, lineEn, enabledLanguages, messageLang, enabledThemes, theme, slugValue, slugStatus.state, autoSuffix]);

  const handlePublish = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    const errs = validateForm();
    setSubmitErrors(errs);
    if (errs.length > 0) {
      const errBox = document.querySelector('.cg-form-top-errors');
      if (errBox) errBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }

    setBusy(true);
    try {
      const token = generateOwnerEditToken();
      const cleanAr = lineAr.trim();
      const cleanUr = lineUr.trim();
      const cleanEn = lineEn.trim();
      const langLine = messageLang === 'ar' ? cleanAr : messageLang === 'ur' ? cleanUr : cleanEn;

      const { data, error } = await supabase.rpc('irg_create_public_greeting', {
        p_event_id: selectedEvent!.id,
        p_recipient_name: recipient.trim(),
        p_sender_name: sender.trim(),
        p_custom_message: langLine,
        p_message_lang: messageLang,
        p_line_ar: cleanAr,
        p_line_ur: cleanUr,
        p_line_en: cleanEn,
        p_theme: theme,
        p_motif: motif,
        p_template_id: selectedTemplateId || null,
        p_slug: slugValue.trim().toLowerCase(),
        p_auto_suffix: autoSuffix,
        p_sealed_title: website.defaultSealedTitle || 'A Special Message Awaits You',
        p_show_motes: previewCfg.showMotes,
        p_animation_speed: previewCfg.animationSpeed,
        p_typography: previewCfg.typography,
        p_owner_token: token,
      });

      if (error) {
        setSubmitErrors([friendlyGreetingRpcError(error)]);
        return;
      }

      const res = (data ?? {}) as { id?: string; slug?: string; ownerId?: string | null };
      if (!res.id || !res.slug) {
        throw new Error('The server did not return a published greeting link. Please try again.');
      }

      const cleanUrl = letterAbsoluteUrl(res.slug);
      saveSessionEditToken(res.slug, token);
      setPublishResult({
        id: res.id,
        slug: res.slug,
        ownerId: res.ownerId ?? null,
        cleanPath: `/letter/${res.slug}`,
        cleanAbsoluteUrl: cleanUrl,
        privateEditLink: `${cleanUrl}#edit=${token}`,
        rawToken: token,
        recipientName: recipient.trim(),
        senderName: sender.trim(),
      });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setSubmitErrors([friendlyGreetingRpcError(err)]);
    } finally {
      setBusy(false);
    }
  };

  const handleCopy = async (which: string, text: string) => {
    const ok = await copyText(text);
    if (ok) {
      setCopiedWhich(which);
      window.setTimeout(() => setCopiedWhich((cur) => (cur === which ? null : cur)), 2200);
    }
  };

  const downloadKeyTxt = (r: PublishResult) => {
    const body = [
      'Royal Letter — Your Private Wiladat Greeting Edit Key',
      '-----------------------------------------------------',
      'KEEP THIS FILE PRIVATE. Anyone with the edit key can edit your letter.',
      '',
      `Public link to share: ${r.cleanAbsoluteUrl}`,
      `Private edit link (do NOT share publicly): ${r.privateEditLink}`,
      `Raw edit key (keep secret): ${r.rawToken}`,
      '',
      'Safety notes:',
      '- Share ONLY the public link above. Never send the #edit= link or raw key to WhatsApp groups or strangers.',
      '- The raw edit key is shown once here and is never stored in plain text on the server (only its SHA-256 hash).',
      '- If you link this letter to your email account later (or signed in while creating it), signing in to that account on',
      '  your account lets you edit this letter even if you lose this key. Your letter slug never changes.',
    ].join('\n');
    const blob = new Blob([body], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `royal-letter-edit-key-${r.slug}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(() => URL.revokeObjectURL(url), 2000);
  };

  const handleAuthSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (authBusy) return;
    setAuthError(null);
    setAuthNotice(null);
    const email = authEmail.trim().toLowerCase();
    if (!email || !email.includes('@')) {
      setAuthError('Enter a valid email address.');
      return;
    }
    if (authPassword.length < 6) {
      setAuthError('Password must be at least 6 characters.');
      return;
    }
    setAuthBusy(true);
    try {
      if (authMode === 'signIn') {
        const { error } = await supabase.auth.signInWithPassword({ email, password: authPassword });
        if (error) throw error;
        setAuthPassword('');
        setAuthNotice(`Signed in as ${email}. New greetings you create will belong to your account.`);
      } else {
        const { data, error } = await supabase.auth.signUp({ email, password: authPassword });
        if (error) throw error;
        setAuthPassword('');
        if (!data.session) {
          // mailer_autoconfirm=false on this project -> honest confirmation-email notice, never pretend signed in
          setAuthNotice(
            `Account created — please check your email to confirm your address before signing in (confirmation emails are enabled on this project). Meanwhile you can still publish immediately and edit your letter with your secret edit key!`,
          );
        } else {
          setAuthNotice(`Account created and signed in as ${email}.`);
        }
      }
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : String(err));
    } finally {
      setAuthBusy(false);
    }
  };

  return (
    <div className="cg-page" dir="ltr" data-testid="create-page">
      <header className="cg-topbar">
        <div className="cg-topbar-inner">
          <Link to="/" className="cg-back">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M19 12H5M11 6l-6 6 6 6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            Royal Letter · Universal Wiladat
          </Link>
          <div className="cg-top-actions">
            {session?.user?.email ? (
              <>
                <span className="cg-user-pill" data-testid="create-signedin-email">
                  {session.user.email}
                </span>
                <button
                  type="button"
                  className="cg-btn cg-btn-outline cg-btn-sm"
                  onClick={() => void supabase.auth.signOut()}
                  data-testid="create-signout-btn"
                >
                  Sign out
                </button>
              </>
            ) : (
              <span className="cg-user-pill">Works signed-out · Instant publish</span>
            )}
          </div>
        </div>
      </header>

      <div className="cg-wrap">
        <div className="cg-head">
          <span className="cg-eyebrow">Wiladat Greeting Studio</span>
          <h1 className="cg-title">Create a Wiladat Royal Letter</h1>
          <p className="cg-sub">
            Choose an occasion, write your own words in Arabic, Urdu, or English, and publish straight to a shareable link — no admin approval needed.
          </p>
        </div>

        {loading && (
          <div className="cg-card" data-testid="create-loading" aria-busy="true">
            <p className="cg-muted" style={{ margin: 0 }}>Loading live Wiladat occasions, published templates and site settings…</p>
          </div>
        )}

        {!loading && loadError && (
          <div className="cg-card" role="alert" data-testid="create-load-error">
            <div className="cg-error-box" style={{ marginBottom: 14 }}>{loadError}</div>
            <p className="cg-muted">We only load live occasions and templates from the server — nothing is replaced with sample data.</p>
            <button type="button" className="cg-btn cg-btn-gold" onClick={() => void loadLiveData()} data-testid="create-load-retry">
              Try again
            </button>
          </div>
        )}

        {!loading && !loadError && events.length === 0 && (
          <div className="cg-card" data-testid="create-empty-events">
            <h2 style={{ fontFamily: 'var(--font-serif)', color: 'var(--gold-pale)', marginTop: 0 }}>No Wiladat occasions are enabled right now</h2>
            <p className="cg-muted">The site administrator has not enabled any Wiladat occasions at the moment. Please check back soon or visit the homepage.</p>
            <Link to="/" className="cg-btn cg-btn-gold">Back to homepage</Link>
          </div>
        )}

        {!loading && !loadError && events.length > 0 && (
          <>
            {publishResult && (
              <section className="cg-result-card" data-testid="create-success-card" aria-live="polite">
                <span className="cg-eyebrow">Published live</span>
                <h2>Your Wiladat royal letter is live!</h2>
                <p className="cg-sub">
                  Published immediately for <strong>{publishResult.recipientName}</strong> at{' '}
                  <code style={{ color: 'var(--gold-light)' }}>{publishResult.cleanPath}</code>
                  {publishResult.ownerId
                    ? ' · Linked to your signed-in owner account.'
                    : ' · Not tied to any account — keep your private edit key safe!'}
                </p>

                <div style={{ marginTop: 16 }}>
                  <span className="cg-label">Public link to share with friends &amp; family (safe for WhatsApp)</span>
                  <code className="cg-code-box" data-testid="result-public-url">{publishResult.cleanAbsoluteUrl}</code>
                  <div className="cg-mini-btn-row" style={{ marginTop: 10 }}>
                    <a href={publishResult.cleanPath} className="cg-btn cg-btn-gold" data-testid="result-open-letter-link">
                      Open my letter
                    </a>
                    <button
                      type="button"
                      className="cg-btn cg-btn-outline"
                      onClick={() => void handleCopy('publicUrl', publishResult.cleanAbsoluteUrl)}
                      data-testid="result-copy-public-btn"
                    >
                      {copiedWhich === 'publicUrl' ? 'Copied!' : 'Copy public link'}
                    </button>
                    <button
                      type="button"
                      className="cg-btn cg-btn-outline"
                      onClick={() => {
                        const waCfg = {
                          lines: {
                            ar: lineAr.trim(),
                            ur: lineUr.trim(),
                            en: lineEn.trim(),
                          },
                          shareUrl: publishResult.cleanAbsoluteUrl,
                          recipientName: publishResult.recipientName,
                          senderName: publishResult.senderName,
                          personalLang: messageLang,
                        };
                        shareOnWhatsApp(buildLetterWhatsAppText(waCfg));
                      }}
                      data-testid="result-whatsapp-btn"
                    >
                      Share on WhatsApp (link only)
                    </button>
                  </div>
                </div>

                {
                  <div className="cg-private-box" data-testid="private-key-panel">
                    <h3>Your secret edit key — shown once</h3>
                    <p className="cg-muted">
                      Save your private edit link or raw edit key below. Only people with this key (or signed into the owner account if linked) can edit this letter.
                    </p>

                    <span className="cg-label">Private edit link (includes #edit= key — never share this with recipients)</span>
                    <code className="cg-code-box" data-testid="result-private-edit-url">{publishResult.privateEditLink}</code>
                    <div className="cg-mini-btn-row" style={{ marginBottom: 14 }}>
                      <button
                        type="button"
                        className="cg-btn cg-btn-outline cg-btn-sm"
                        onClick={() => void handleCopy('privateUrl', publishResult.privateEditLink)}
                        data-testid="copy-private-link-btn"
                      >
                        {copiedWhich === 'privateUrl' ? 'Copied private link!' : 'Copy private edit link'}
                      </button>
                    </div>

                    <span className="cg-label">Raw secret edit key</span>
                    <code className="cg-code-box" data-testid="result-raw-token">{publishResult.rawToken}</code>
                    <div className="cg-mini-btn-row" style={{ marginBottom: 12 }}>
                      <button
                        type="button"
                        className="cg-btn cg-btn-outline cg-btn-sm"
                        onClick={() => void handleCopy('rawToken', publishResult.rawToken)}
                        data-testid="copy-raw-token-btn"
                      >
                        {copiedWhich === 'rawToken' ? 'Copied key!' : 'Copy raw edit key'}
                      </button>
                      <button
                        type="button"
                        className="cg-btn cg-btn-gold cg-btn-sm"
                        onClick={() => downloadKeyTxt(publishResult)}
                        data-testid="download-edit-key-btn"
                      >
                        Download key (.txt)
                      </button>
                    </div>

                    <p className="cg-warn" data-testid="keep-private-warning">
                      Keep this private! This raw edit key is displayed ONLY NOW — we never store it in plain text on our servers and cannot show it again later. Never share it on WhatsApp; share only the clean public link above.
                    </p>
                    <p className="cg-muted">
                      Lost your key later? <strong>Secure recovery:</strong> sign in to the owning email account that owns this letter — your signed-in account unlocks editing even without the key. You can also create an optional account below or link this letter from its editor.
                    </p>
                  </div>
                }

                <div className="cg-mini-btn-row" style={{ marginTop: 18 }}>
                  <button
                    type="button"
                    className="cg-btn cg-btn-outline"
                    onClick={() => {
                      setPublishResult(null);
                      setSubmitErrors([]);
                    }}
                    data-testid="create-another-btn"
                  >
                    Edit form / create another greeting
                  </button>
                </div>
              </section>
            )}

            <div className="cg-layout">
              <form className="cg-col" onSubmit={(e) => void handlePublish(e)} noValidate>
                <div className="cg-form-top-errors" />
                {submitErrors.length > 0 && (
                  <div className="cg-error-box" role="alert" data-testid="create-errors">
                    <strong>Please fix these before publishing:</strong>
                    <ul>
                      {submitErrors.map((msg, i) => (
                        <li key={i}>{msg}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* 1. Occasion */}
                <section className="cg-card">
                  <div className="cg-card-head">
                    <h2>Occasion &amp; template</h2>
                    <span className="cg-step-badge">STEP 1</span>
                  </div>

                  <label className="cg-field">
                    <span className="cg-label">
                      <span>Wiladat occasion (live &amp; enabled)</span>
                      <small>{events.length} available</small>
                    </span>
                    <select
                      id="create-event"
                      className="cg-select"
                      value={selectedEventId}
                      onChange={(e) => {
                        lastAppliedEventParamRef.current = '';
                        applyPresetByIds(e.target.value, '');
                      }}
                      data-testid="create-event-select"
                    >
                      {events.map((ev) => (
                        <option key={ev.id} value={ev.id} data-event-slug={ev.slug}>
                          {localizedHijriDateLabel(ev.hijri_day, ev.hijri_month, 'en')} — {ev.title_en}
                        </option>
                      ))}
                    </select>
                    {selectedEvent && (
                      <span className="cg-help" data-testid="create-selected-event-info">
                        {selectedEvent.title_ar} · {selectedEvent.title_ur} ·{' '}
                        {(() => {
                          const occ = formatNextExpectedDate(selectedEvent.hijri_month, selectedEvent.hijri_day, calendar);
                          return occ ? `${occ.shortDateLabel} (${MOON_SIGHTING_NOTE})` : 'Wiladat celebration';
                        })()}
                      </span>
                    )}
                  </label>

                  <div className="cg-field">
                    <span className="cg-label">
                      <span>Design template (live published Wiladat templates)</span>
                      <small>{templates.length} published</small>
                    </span>
                    <div className="cg-tpl-grid" data-testid="create-templates-grid">
                      <button
                        type="button"
                        className={`cg-tpl-card${selectedTemplateId === '' ? ' is-active' : ''}`}
                        aria-pressed={selectedTemplateId === ''}
                        onClick={() => selectedEvent && applyPresetByIds(selectedEvent.id, '')}
                        data-testid="create-template-default"
                      >
                        <span className="cg-tpl-name">Occasion's signature style</span>
                        <span className="cg-tpl-line-en">Use {selectedEvent?.theme} theme &amp; occasion lines</span>
                      </button>
                      {templates.map((tpl) => (
                        <button
                          key={tpl.id}
                          type="button"
                          className={`cg-tpl-card${selectedTemplateId === tpl.id ? ' is-active' : ''}`}
                          aria-pressed={selectedTemplateId === tpl.id}
                          onClick={() => selectedEvent && applyPresetByIds(selectedEvent.id, tpl.id)}
                          data-testid={`create-template-${tpl.id}`}
                          data-template-name={tpl.name}
                        >
                          <span className="cg-tpl-name">{tpl.name}</span>
                          <span className="cg-tpl-line-ar" dir="rtl" lang="ar">{tpl.line_ar}</span>
                          <span className="cg-tpl-line-en">{tpl.line_en}</span>
                        </button>
                      ))}
                    </div>
                    <span className="cg-help">Pre-fills suggested lines and theme below — you can edit every line afterwards.</span>
                  </div>
                </section>

                {/* 2. Language & personalized lines */}
                <section className="cg-card">
                  <div className="cg-card-head">
                    <h2>Your words, handwritten</h2>
                    <span className="cg-step-badge">STEP 2</span>
                  </div>

                  <div className="cg-field">
                    <span className="cg-label">
                      <span>Greeting language</span>
                      <small>Respects site-enabled languages</small>
                    </span>
                    <div className="cg-pills cg-lang-row" role="group" aria-label="Greeting language">
                      {enabledLanguages.map((l) => (
                        <button
                          key={l}
                          type="button"
                          className={`cg-pill ${l === 'ar' ? 'cg-pill-ar' : l === 'ur' ? 'cg-pill-ur' : ''}${messageLang === l ? ' is-active' : ''}`}
                          aria-pressed={messageLang === l}
                          onClick={() => setMessageLang(l)}
                          data-testid={`create-lang-${l}`}
                        >
                          {l === 'ar' ? 'العربية (Arabic)' : l === 'ur' ? 'اردو (Urdu)' : 'English'}
                        </button>
                      ))}
                    </div>
                  </div>

                  <label className="cg-field">
                    <span className="cg-label">
                      <span>
                        Personalized message in {messageLang === 'ar' ? 'Arabic' : messageLang === 'ur' ? 'Urdu' : 'English'} (becomes that handwritten line)
                      </span>
                      <small data-testid="custom-message-counter">{primaryLine.trim().length} / {LINE_LIMITS[messageLang].max}</small>
                    </span>
                    <textarea
                      id="customMessage"
                      name="customMessage"
                      rows={2}
                      maxLength={LINE_LIMITS[messageLang].max}
                      dir={messageLang === 'en' ? 'ltr' : 'rtl'}
                      lang={messageLang}
                      className={`cg-textarea cg-textarea-${messageLang}`}
                      value={primaryLine}
                      onChange={(e) => setLinesForLang(messageLang, e.target.value)}
                      placeholder={messageLang === 'ar' ? 'اكتب تهنئتك هنا' : messageLang === 'ur' ? 'اپنی تہنیت یہاں لکھیں' : 'Write your personalized greeting here'}
                      data-testid="create-custom-message"
                    />
                    <span className="cg-help">
                      Minimum {LINE_LIMITS[messageLang].min} characters. This exact text is drawn in{' '}
                      {messageLang === 'ar' ? 'Arabic calligraphy (Amiri)' : messageLang === 'ur' ? 'Urdu Nastaliq calligraphy' : 'English italic script'} on the parchment and in exported videos.
                    </span>
                  </label>

                  <div className="cg-help" style={{ margin: '14px 0 10px', fontWeight: 700, color: 'var(--gold-champagne)' }}>
                    All three handwritten lines on the parchment (edit any of them freely — kept in sync):
                  </div>

                  <label className="cg-field">
                    <span className="cg-label">
                      <span>Arabic handwritten line (lineAr)</span>
                      <small data-testid="line-ar-counter">{lineAr.trim().length} / 56 (min 4)</small>
                    </span>
                    <input
                      type="text"
                      dir="rtl"
                      lang="ar"
                      maxLength={56}
                      className="cg-input cg-input-ar"
                      value={lineAr}
                      onChange={(e) => setLineAr(e.target.value)}
                      data-testid="create-line-ar"
                    />
                    <span className="cg-help">Arabic script only, 4–56 characters, no Latin letters or brackets.</span>
                  </label>

                  <label className="cg-field">
                    <span className="cg-label">
                      <span>Urdu handwritten line (lineUr)</span>
                      <small data-testid="line-ur-counter">{lineUr.trim().length} / 62 (min 6)</small>
                    </span>
                    <input
                      type="text"
                      dir="rtl"
                      lang="ur"
                      maxLength={62}
                      className="cg-input cg-input-ur"
                      value={lineUr}
                      onChange={(e) => setLineUr(e.target.value)}
                      data-testid="create-line-ur"
                    />
                    <span className="cg-help">Urdu script only, 6–62 characters, no Latin letters or brackets.</span>
                  </label>

                  <label className="cg-field">
                    <span className="cg-label">
                      <span>English handwritten line (lineEn)</span>
                      <small data-testid="line-en-counter">{lineEn.trim().length} / 64 (min 8)</small>
                    </span>
                    <input
                      type="text"
                      dir="ltr"
                      lang="en"
                      maxLength={64}
                      className="cg-input cg-input-en"
                      value={lineEn}
                      onChange={(e) => setLineEn(e.target.value)}
                      data-testid="create-line-en"
                    />
                    <span className="cg-help">English text, 8–64 characters.</span>
                  </label>
                </section>

                {/* 3. Recipient & sender */}
                <section className="cg-card">
                  <div className="cg-card-head">
                    <h2>Who is this letter for?</h2>
                    <span className="cg-step-badge">STEP 3</span>
                  </div>
                  <div className="cg-grid-2">
                    <label className="cg-field">
                      <span className="cg-label">
                        <span>Recipient name *</span>
                        <small data-testid="recipient-counter">{recipient.length} / 40</small>
                      </span>
                      <input
                        id="recipientName"
                        type="text"
                        className="cg-input"
                        minLength={2}
                        maxLength={40}
                        placeholder="e.g. Ayesha Zahra"
                        value={recipient}
                        onChange={(e) => setRecipient(e.target.value)}
                        data-testid="create-recipient-name"
                        required
                      />
                      <span className="cg-help">2–40 characters. Shown on parchment &amp; videos.</span>
                    </label>
                    <label className="cg-field">
                      <span className="cg-label">
                        <span>Sender name (optional)</span>
                        <small data-testid="sender-counter">{sender.length} / 40</small>
                      </span>
                      <input
                        id="senderName"
                        type="text"
                        className="cg-input"
                        maxLength={40}
                        placeholder="e.g. Hassan & Family"
                        value={sender}
                        onChange={(e) => setSender(e.target.value)}
                        data-testid="create-sender-name"
                      />
                      <span className="cg-help">Up to 40 characters. Shown as signature.</span>
                    </label>
                  </div>
                </section>

                {/* 4. Theme, motif, slug */}
                <section className="cg-card">
                  <div className="cg-card-head">
                    <h2>Palette, ornament &amp; link</h2>
                    <span className="cg-step-badge">STEP 4</span>
                  </div>

                  <div className="cg-field">
                    <span className="cg-label">
                      <span>Visual theme</span>
                      <small>Enabled themes only</small>
                    </span>
                    <div className="cg-theme-grid" data-testid="create-themes-grid">
                      {EVENT_THEME_LIST.filter((t) => enabledThemes.includes(t.id)).map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          className={`cg-theme-btn${theme === t.id ? ' is-active' : ''}`}
                          aria-pressed={theme === t.id}
                          onClick={() => setTheme(t.id)}
                          data-testid={`create-theme-${t.id}`}
                          title={t.note}
                        >
                          <span className="cg-theme-swatch" style={{ background: activeMotifNotes(t.id) }} />
                          <span>{t.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="cg-field" style={{ marginTop: 14 }}>
                    <span className="cg-label">
                      <span>Envelope &amp; parchment motif</span>
                      <small>4 geometric motifs</small>
                    </span>
                    <div className="cg-pills" role="group" aria-label="Motif">
                      {MOTIF_LIST.map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          className={`cg-pill${motif === m.id ? ' is-active' : ''}`}
                          aria-pressed={motif === m.id}
                          onClick={() => setMotif(m.id)}
                          data-testid={`create-motif-${m.id}`}
                        >
                          {m.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="cg-field" style={{ marginTop: 18 }}>
                    <span className="cg-label">
                      <span>Custom link slug</span>
                      <small>Auto-suggested from occasion &amp; recipient</small>
                    </span>
                    <div className="cg-slug-row">
                      <span className="cg-slug-prefix">/letter/</span>
                      <input
                        id="custom-slug"
                        type="text"
                        className="cg-slug-input"
                        dir="ltr"
                        maxLength={80}
                        value={slugValue}
                        onChange={(e) => {
                          setSlugTouched(true);
                          setCustomSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 80));
                        }}
                        data-testid="create-slug"
                      />
                    </div>
                    <span className="cg-slug-status" data-status={slugStatus.state} data-testid="create-slug-status">
                      {slugStatus.state === 'checking'
                        ? 'Checking live availability…'
                        : slugStatus.state === 'available'
                          ? '✓ Available — this link name is free!'
                          : slugStatus.state === 'taken'
                            ? 'Already taken — choose another name (or allow auto suffix below).'
                            : slugStatus.state === 'invalid'
                              ? 'Use 2–80 lowercase letters (a–z), numbers and single hyphens only.'
                              : 'Live availability checked automatically as you type.'}
                    </span>
                    <label className="cg-check">
                      <input
                        type="checkbox"
                        checked={autoSuffix}
                        onChange={(e) => setAutoSuffix(e.target.checked)}
                        data-testid="create-auto-suffix"
                      />
                      <span>If taken on publish, automatically append a number suffix (`-2`, `-3`…) instead of failing.</span>
                    </label>
                    {slugTouched && (
                      <button
                        type="button"
                        className="cg-btn cg-btn-outline cg-btn-sm"
                        style={{ alignSelf: 'flex-start', marginTop: 6 }}
                        onClick={() => {
                          setSlugTouched(false);
                          setCustomSlug('');
                        }}
                        data-testid="create-reset-auto-slug"
                      >
                        Reset to auto-suggested slug
                      </button>
                    )}
                  </div>
                </section>

                <section className="cg-card">
                  <div className="cg-actions-row" style={{ marginBottom: 12 }}>
                    <button
                      type="button"
                      className="cg-btn cg-btn-outline"
                      onClick={() => setPreviewOpen(true)}
                      data-testid="create-preview-btn"
                    >
                      Live animated preview
                    </button>
                    <button
                      type="submit"
                      className="cg-btn cg-btn-gold"
                      disabled={busy || events.length === 0}
                      data-testid="create-publish-btn"
                    >
                      {busy ? 'Publishing your letter…' : 'Publish greeting now'}
                    </button>
                  </div>
                  <p className="cg-muted" style={{ margin: 0 }}>
                    Publishes immediately — no admin approval. Signed-out letters belong to whoever holds the secret edit key (shown once after publishing). Never added to WhatsApp shares.
                  </p>
                </section>
              </form>

              {/* Right column: live inline preview + optional account */}
              <aside className="cg-preview-sticky">
                <div className="cg-card">
                  <div className="cg-card-head">
                    <h3>Live parchment preview</h3>
                    <span className="cg-step-badge">UPDATES LIVE</span>
                  </div>
                  <div className="cg-parchment" data-testid="create-inline-preview">
                    <div className="cg-prev-ar" dir="rtl" lang="ar">{lineAr.trim() || '…'}</div>
                    <div className="cg-prev-ur" dir="rtl" lang="ur">{lineUr.trim() || '…'}</div>
                    <div className="cg-prev-en" dir="ltr" lang="en">{lineEn.trim() || '…'}</div>
                    {(recipient.trim() || sender.trim()) && (
                      <div className="cg-prev-ded" data-testid="create-inline-dedication">
                        {recipient.trim() && <span>{messageLang === 'ar' ? `إلى ${recipient.trim()}` : messageLang === 'ur' ? `برائے ${recipient.trim()}` : `For ${recipient.trim()}`}</span>}
                        {recipient.trim() && sender.trim() && (
                          <svg width="7" height="7" viewBox="0 0 10 10" aria-hidden="true" focusable="false" style={{ flex: '0 0 auto', alignSelf: 'center' }}>
                            <path d="M5 1 L9 5 L5 9 L1 5 Z" fill="#B8892D" />
                          </svg>
                        )}
                        {sender.trim() && <span>{messageLang === 'ar' ? `من ${sender.trim()}` : messageLang === 'ur' ? `${sender.trim()} کی جانب سے` : `From ${sender.trim()}`}</span>}
                      </div>
                    )}
                  </div>
                  <div className="cg-mini-btn-row" style={{ marginTop: 14 }}>
                    <button
                      type="button"
                      className="cg-btn cg-btn-gold cg-btn-sm"
                      onClick={() => setPreviewOpen(true)}
                      data-testid="create-live-share-studio-btn"
                    >
                      Open animated ShareStudio preview
                    </button>
                  </div>
                  <p className="cg-muted" style={{ marginTop: 10, marginBottom: 0 }}>
                    In ShareStudio, press <strong>Open Letter</strong> to watch the wax seal break, the envelope open, and your three handwritten lines appear with the calligraphy hand.
                  </p>
                </div>

                <div className="cg-card" data-testid="create-optional-account">
                  <div className="cg-card-head">
                    <h3>Optional email account</h3>
                    <span className="cg-step-badge">OPTIONAL</span>
                  </div>
                  {session?.user ? (
                    <>
                      <p className="cg-muted">
                        You are signed in as <strong>{session.user.email}</strong>. Greetings you publish now are owned by your account (<code>owner_id</code>), so signing in always unlocks editing.
                      </p>
                      <button
                        type="button"
                        className="cg-btn cg-btn-outline cg-btn-sm"
                        onClick={() => void supabase.auth.signOut()}
                      >
                        Sign out and publish as guest
                      </button>
                    </>
                  ) : (
                    <>
                      <p className="cg-muted">
                        You can publish right now <strong>without an account</strong>. Or sign in / create a free account so you never lose access if you misplace your edit key.
                      </p>
                      <div className="cg-auth-tabs">
                        <button
                          type="button"
                          className={`cg-pill${authMode === 'signIn' ? ' is-active' : ''}`}
                          onClick={() => { setAuthMode('signIn'); setAuthError(null); }}
                          data-testid="create-auth-tab-signin"
                        >
                          Sign in
                        </button>
                        <button
                          type="button"
                          className={`cg-pill${authMode === 'signUp' ? ' is-active' : ''}`}
                          onClick={() => { setAuthMode('signUp'); setAuthError(null); }}
                          data-testid="create-auth-tab-signup"
                        >
                          Create account
                        </button>
                      </div>
                      <form onSubmit={(e) => void handleAuthSubmit(e)}>
                        <label className="cg-field">
                          <span className="cg-label"><span>Email</span></span>
                          <input
                            type="email"
                            autoComplete="email"
                            className="cg-input"
                            value={authEmail}
                            onChange={(e) => setAuthEmail(e.target.value)}
                            placeholder="you@example.com"
                            required
                            data-testid="create-auth-email"
                          />
                        </label>
                        <label className="cg-field">
                          <span className="cg-label"><span>Password (min 6 characters)</span></span>
                          <input
                            type="password"
                            autoComplete={authMode === 'signUp' ? 'new-password' : 'current-password'}
                            minLength={6}
                            className="cg-input"
                            value={authPassword}
                            onChange={(e) => setAuthPassword(e.target.value)}
                            placeholder="At least 6 characters"
                            required
                            data-testid="create-auth-password"
                          />
                        </label>
                        {authError && (
                          <div className="cg-error-box" role="alert" data-testid="create-auth-error">{authError}</div>
                        )}
                        <button type="submit" className="cg-btn cg-btn-outline cg-btn-block" disabled={authBusy} data-testid="create-auth-submit">
                          {authBusy ? 'Please wait…' : authMode === 'signIn' ? 'Sign in (optional)' : 'Create account (optional)'}
                        </button>
                      </form>
                    </>
                  )}
                  {authNotice && (
                    <div className="cg-notice" role="status" style={{ marginTop: 12, marginBottom: 0 }} data-testid="create-auth-notice">
                      {authNotice}
                    </div>
                  )}
                </div>
              </aside>
            </div>
          </>
        )}
      </div>

      {previewOpen && (
        <ShareStudio
          open={true}
          letterConfig={previewCfg}
          initialLang={messageLang}
          onClose={() => setPreviewOpen(false)}
        />
      )}
    </div>
  );
}
