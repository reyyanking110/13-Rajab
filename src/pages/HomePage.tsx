import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import {
  formatExpectedGregorianLabel,
  fetchPublicWebsiteAndCalendar,
  localizedHijriDateLabel,
  directionForLanguage,
  HOME_COPY,
} from '../lib/publicPlatform';
import {
  formatNextExpectedDate,
  MOON_SIGHTING_NOTE,
} from '../lib/hijri';
import { parseSnapshot } from '../lib/snapshot';
import {
  DEFAULT_CALENDAR_SETTINGS,
  DEFAULT_WEBSITE_SETTINGS,
  type GreetingLanguage,
  type HijriCalendarSettings,
  type WebsiteSettings,
} from '../types/platform';
import { ShareStudio } from '../components/ShareStudio';
import './homePage.css';

interface HomeEventRow {
  id: string;
  slug: string;
  hijri_month: number;
  hijri_day: number;
  category: string;
  title_en: string;
  title_ur: string;
  title_ar: string;
  line_ar: string;
  line_ur: string;
  line_en: string;
  is_enabled: boolean;
  is_archived: boolean;
}

interface HomeLinkRow {
  slug: string;
  title: string;
  is_published: boolean;
  recipient_name?: string | null;
  snapshot: Record<string, unknown>;
}

type LoadState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | {
      status: 'ready';
      events: HomeEventRow[];
      links: HomeLinkRow[];
      website: WebsiteSettings;
      calendar: HijriCalendarSettings;
    };

function StarEmblem({ size = 34 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true" focusable="false">
      <g fill="none" stroke="#E6C76B" strokeWidth="1.2">
        <rect x="10" y="10" width="20" height="20" />
        <rect x="10" y="10" width="20" height="20" transform="rotate(45 20 20)" />
        <circle cx="20" cy="20" r="13" strokeOpacity="0.55" />
      </g>
      <circle cx="20" cy="20" r="3.2" fill="#D4AF37" />
    </svg>
  );
}

/**
 * Universal Wiladat homepage (`/`):
 * Reads ONLY live enabled Wiladat occasions, published Wiladat snapshots and public
 * `website`/`calendar` settings from Supabase (RLS enforced server-side).
 * Never falls back to seed bundles or mock links.
 */
export function HomePage() {
  const [lang, setLang] = useState<GreetingLanguage>('en');
  const [state, setState] = useState<LoadState>({ status: 'loading' });
  const [retryNonce, setRetryNonce] = useState(0);
  const [query, setQuery] = useState('');
  const [showAllLinks, setShowAllLinks] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);

  const dir = directionForLanguage(lang);
  const copy = HOME_COPY[lang];

  useEffect(() => {
    let cancelled = false;
    setState({ status: 'loading' });

    Promise.all([
      supabase
        .from('irg_events')
        .select('id, slug, hijri_month, hijri_day, category, title_en, title_ur, title_ar, line_ar, line_ur, line_en, is_enabled, is_archived')
        .eq('category', 'Wiladat')
        .eq('is_enabled', true)
        .eq('is_archived', false)
        .order('hijri_month', { ascending: true })
        .order('hijri_day', { ascending: true }),
      supabase
        .from('irg_published_greetings')
        .select('slug, title, is_published, recipient_name, snapshot')
        .eq('is_published', true)
        .order('slug', { ascending: true }),
      fetchPublicWebsiteAndCalendar(),
    ])
      .then(([eventsRes, linksRes, settings]) => {
        if (cancelled) return;
        if (eventsRes.error) throw new Error(eventsRes.error.message || 'Events query failed');
        if (linksRes.error) throw new Error(linksRes.error.message || 'Links query failed');

        const events = ((eventsRes.data ?? []) as unknown as HomeEventRow[]).filter(
          (e) =>
            e &&
            e.category === 'Wiladat' &&
            e.is_enabled === true &&
            e.is_archived === false &&
            Number(e.hijri_month) >= 2 &&
            Number(e.hijri_month) <= 12,
        );

        const links = ((linksRes.data ?? []) as unknown as HomeLinkRow[]).filter((row) => {
          if (!row || row.is_published !== true) return false;
          const snap = parseSnapshot(row.snapshot, row.slug);
          return Boolean(snap && snap.category === 'Wiladat');
        });

        setState({
          status: 'ready',
          events,
          links,
          website: settings.website,
          calendar: settings.calendar,
        });
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setState({
          status: 'error',
          message: err instanceof Error ? err.message : 'Network request failed while contacting Supabase.',
        });
      });

    return () => {
      cancelled = true;
    };
  }, [retryNonce]);

  // Sync document language/direction with AR/UR toggle (dir="rtl" for Arabic & Urdu)
  useEffect(() => {
    const html = document.documentElement;
    const prevDir = html.getAttribute('dir') || 'ltr';
    const prevLang = html.getAttribute('lang') || 'en';
    html.setAttribute('dir', dir);
    html.setAttribute('lang', lang);
    return () => {
      html.setAttribute('dir', prevDir);
      html.setAttribute('lang', prevLang);
    };
  }, [dir, lang]);

  useEffect(() => {
    const prevTitle = document.title;
    document.title =
      lang === 'ar'
        ? 'الرسالة الملكية — تهاني الولادات المباركة'
        : lang === 'ur'
          ? 'رائل لیٹر — ولادتِ باسعادت تہنیتیں'
          : 'Royal Letter — Universal Wiladat Greetings';
    const absOg = `${window.location.origin}/og-image.jpg`;
    document.querySelector('meta[property="og:image"]')?.setAttribute('content', absOg);
    return () => {
      document.title = prevTitle;
    };
  }, [lang]);

  const openPreviewStudio = useCallback(() => setPreviewOpen(true), []);
  const closePreviewStudio = useCallback(() => setPreviewOpen(false), []);

  const website = state.status === 'ready' ? state.website : DEFAULT_WEBSITE_SETTINGS;
  const calendar = state.status === 'ready' ? state.calendar : DEFAULT_CALENDAR_SETTINGS;

  const featuredEvent = useMemo(() => {
    if (state.status !== 'ready' || state.events.length === 0) return null;
    return (
      state.events.find((e) => e.slug === '13-rajab') ??
      state.events[0]
    );
  }, [state]);

  const filteredEvents = useMemo(() => {
    if (state.status !== 'ready') return [];
    const q = query.trim().toLowerCase();
    if (!q) return state.events;
    return state.events.filter((ev) => {
      const mNameEn = localizedHijriDateLabel(ev.hijri_day, ev.hijri_month, 'en').toLowerCase();
      return (
        ev.title_en.toLowerCase().includes(q) ||
        (ev.title_ur || '').toLowerCase().includes(q) ||
        (ev.title_ar || '').includes(query.trim()) ||
        ev.slug.toLowerCase().includes(q) ||
        mNameEn.includes(q)
      );
    });
  }, [state, query]);

  const titleFor = useCallback(
    (ev: HomeEventRow) => {
      if (lang === 'ar') return ev.title_ar || ev.title_en;
      if (lang === 'ur') return ev.title_ur || ev.title_en;
      return ev.title_en;
    },
    [lang],
  );

  const rawHeroTitle = website.heroTitle.trim();
  const rawHeroSubtitle = website.heroSubtitle.trim();
  const rawIntro = website.introText.trim();
  const rawFooter = website.footerText.trim();

  const heroTitleText = rawHeroTitle || copy.heroDefaultTitle;
  const heroSubtitleText = rawHeroSubtitle || copy.heroDefaultSubtitle;

  return (
    <div className="hp-page" dir={dir} lang={lang} data-testid="home-page" data-lang={lang}>
      <header className="hp-nav">
        <div className="hp-wrap hp-nav-inner">
          <Link to="/" className="hp-brand" aria-label={copy.brandTag}>
            <StarEmblem size={34} />
            <span className="hp-brand-text">
              <span className="hp-brand-title">{copy.brandTag}</span>
              <span className="hp-brand-sub">Royal Letter · Wiladat</span>
            </span>
          </Link>

          <nav className="hp-nav-links" aria-label="Primary navigation">
            <a href="#occasions" className="hp-nav-anchor">
              {copy.navOccasions}
            </a>
            <a href="#published" className="hp-nav-anchor">
              {copy.navLetters}
            </a>
            {/* Clean 'Letter' preview button — opens the 5-scene royal letter directly */}
            <button
              type="button"
              className="navbar__studio-btn"
              onClick={openPreviewStudio}
              data-testid="home-letter-preview-nav"
            >
              {copy.navPreview}
            </button>
          </nav>

          <div className="hp-nav-links">
            <div className="hp-lang-switch" role="group" aria-label={copy.langLabel}>
              {(
                [
                  { id: 'ar', full: 'العربية', abbr: 'ع' },
                  { id: 'ur', full: 'اردو', abbr: 'ا' },
                  { id: 'en', full: 'English', abbr: 'EN' },
                ] as const
              ).map((l) => (
                <button
                  key={l.id}
                  type="button"
                  className="hp-lang-btn"
                  aria-pressed={lang === l.id}
                  onClick={() => setLang(l.id)}
                  data-testid={`home-lang-${l.id}`}
                >
                  <span className="hp-lang-full">{l.full}</span>
                  <span className="hp-lang-abbr" aria-hidden="true">
                    {l.abbr}
                  </span>
                </button>
              ))}
            </div>
            <Link to="/create" className="hp-nav-create" data-testid="home-nav-create">
              {copy.navCreate}
            </Link>
          </div>
        </div>
      </header>

      <main id="main-content">
        <section className="hp-hero">
          <div className="hp-hero-bg" aria-hidden="true" />
          <div className="hp-wrap hp-hero-grid">
            <div className="hp-hero-copy">
              <span className="hp-eyebrow">
                <span className="hp-eyebrow-line" aria-hidden="true" />
                {copy.heroEyebrow}
              </span>
              <h1 className="hp-hero-title" data-testid="home-hero-title">
                {heroTitleText}
              </h1>
              <p className="hp-hero-sub">{heroSubtitleText}</p>
              <div className="hp-hero-ctas">
                <Link to="/create" className="hp-btn hp-btn--gold" data-testid="home-hero-create">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                    <path d="M12 5v14M5 12h14" strokeLinecap="round" />
                  </svg>
                  {copy.heroCta}
                </Link>
                <button
                  type="button"
                  className="hp-btn hero__btn btn-outline"
                  onClick={openPreviewStudio}
                  data-testid="home-hero-preview"
                >
                  {copy.heroSecondaryCta}
                </button>
              </div>
              <div className="hp-hero-note">
                <StarEmblem size={18} />
                <span>{copy.heroBadgeLine}</span>
              </div>
            </div>

            <div className="hp-hero-visual">
              <div className="hp-arch-frame">
                <div className="hp-arch-inner">
                  <img src="/images/sanctuary-arches.webp" alt={copy.bannerAlt1} />
                  {featuredEvent && (
                    <div className="hp-arch-caption">
                      <span className="hp-arch-caption-kicker">{copy.wiladatTag}</span>
                      <span className="hp-arch-caption-title">{featuredEvent.title_en}</span>
                      <span className="hp-arch-caption-date">
                        {localizedHijriDateLabel(featuredEvent.hijri_day, featuredEvent.hijri_month, lang)}
                        {(() => {
                          const occ = formatNextExpectedDate(
                            featuredEvent.hijri_month,
                            featuredEvent.hijri_day,
                            calendar,
                          );
                          return occ ? ` · ${formatExpectedGregorianLabel(occ.iso, lang)}` : '';
                        })()}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="hp-intro-band" aria-label={copy.introEyebrow}>
          <div className="hp-wrap hp-intro-grid">
            <div className="hp-intro-text">
              <div className="hp-eyebrow">
                <span className="hp-eyebrow-line" aria-hidden="true" />
                {copy.introEyebrow}
              </div>
              <p>{rawIntro || copy.heroDefaultSubtitle}</p>
            </div>
            <div className="hp-minarets-card">
              <img
                className="hp-minarets-thumb"
                src="/images/minarets-dusk.webp"
                alt={copy.bannerAlt2}
                loading="lazy"
              />
              <div className="hp-minarets-copy">
                <strong>{copy.howTitle}</strong>
                <span>{copy.heroBadgeLine}</span>
              </div>
            </div>
          </div>
        </section>

        <section id="occasions" className="hp-section" data-testid="home-occasions-section">
          <div className="hp-wrap">
            <div className="hp-sec-head">
              <div className="hp-sec-head-copy">
                <h2 className="hp-sec-title">{copy.occasionsTitle}</h2>
                <p className="hp-sec-sub">{copy.occasionsSubtitle}</p>
              </div>
              {state.status === 'ready' && state.events.length > 0 && (
                <input
                  type="search"
                  className="hp-search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={copy.filterOccasionsPlaceholder}
                  aria-label={copy.filterOccasionsPlaceholder}
                  data-testid="home-occasion-search"
                />
              )}
            </div>

            {state.status === 'loading' && (
              <div data-testid="home-loading" aria-busy="true">
                <p className="hp-sec-sub" style={{ marginBottom: 20, textAlign: 'center' }}>
                  {copy.loadingOccasions}
                </p>
                <div className="hp-skeleton-grid" aria-hidden="true">
                  {Array.from({ length: 6 }, (_, i) => (
                    <div key={i} className="hp-skeleton-card" />
                  ))}
                </div>
              </div>
            )}

            {state.status === 'error' && (
              <div className="hp-state-card" role="alert" data-testid="home-error">
                <h3>{copy.errorTitle}</h3>
                <p>
                  {copy.errorBody}
                  <br />
                  <small style={{ opacity: 0.72 }} dir="ltr">{state.message}</small>
                </p>
                <button
                  type="button"
                  className="hp-btn hp-btn--gold"
                  onClick={() => setRetryNonce((n) => n + 1)}
                  data-testid="home-retry-btn"
                >
                  {copy.retry}
                </button>
              </div>
            )}

            {state.status === 'ready' && state.events.length === 0 && (
              <div className="hp-state-card" data-testid="home-events-empty">
                <h3>{copy.emptyOccasionsTitle}</h3>
                <p>{copy.emptyOccasionsBody}</p>
                <Link to="/create" className="hp-btn hp-btn--gold">
                  {copy.heroCta}
                </Link>
              </div>
            )}

            {state.status === 'ready' && state.events.length > 0 && filteredEvents.length === 0 && (
              <div className="hp-state-card" data-testid="home-events-no-match">
                <p style={{ marginBottom: 0 }}>{copy.emptySearchMsg}</p>
              </div>
            )}

            {state.status === 'ready' && filteredEvents.length > 0 && (
              <div className="hp-events-grid" data-testid="home-events-grid">
                {filteredEvents.map((ev) => {
                  const occ = formatNextExpectedDate(Number(ev.hijri_month), Number(ev.hijri_day), calendar);
                  const tText = titleFor(ev);
                  const showEnSub = lang !== 'en' && tText !== ev.title_en;
                  return (
                    <article key={ev.id || ev.slug} className="hp-event-card" data-event-slug={ev.slug} data-testid="occasion-card">
                      <div className="hp-event-card-top">
                        <span className="hp-date-pill">
                          {localizedHijriDateLabel(Number(ev.hijri_day), Number(ev.hijri_month), lang)}
                        </span>
                        <span className="hp-cat-tag">{copy.wiladatTag}</span>
                      </div>
                      <h3
                        className={
                          lang === 'ar'
                            ? 'hp-ev-title hp-ev-title--ar'
                            : lang === 'ur'
                              ? 'hp-ev-title hp-ev-title--ur'
                              : 'hp-ev-title'
                        }
                        dir={directionForLanguage(lang)}
                        lang={lang}
                      >
                        {tText}
                      </h3>
                      {showEnSub && (
                        <p className="hp-ev-en-sub" dir="ltr">
                          {ev.title_en}
                        </p>
                      )}
                      <div className="hp-ev-dates">
                        <div className="hp-ev-greg" data-testid="occasion-gregorian">
                          {occ ? formatExpectedGregorianLabel(occ.iso, lang) : copy.expectedLabel}
                        </div>
                        <div className="hp-ev-sighting">
                          {lang === 'en' ? MOON_SIGHTING_NOTE : copy.moonNote}
                        </div>
                      </div>
                      <Link
                        to={`/create?event=${encodeURIComponent(ev.slug)}`}
                        className="hp-card-create"
                        data-testid={`occasion-create-${ev.slug}`}
                      >
                        {copy.createGreeting}
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true" style={{ transform: dir === 'rtl' ? 'scaleX(-1)' : undefined }}>
                          <path d="M5 12h14M13 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      </Link>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        <section id="published" className="hp-section hp-section-alt" data-testid="home-links-section">
          <div className="hp-wrap">
            <div className="hp-sec-head">
              <div className="hp-sec-head-copy">
                <h2 className="hp-sec-title">{copy.linksTitle}</h2>
                <p className="hp-sec-sub">{copy.linksSubtitle}</p>
              </div>
            </div>

            {state.status === 'ready' && state.links.length === 0 && (
              <div className="hp-state-card" data-testid="home-links-empty">
                <h3>{copy.emptyLinksTitle}</h3>
                <p>{copy.emptyLinksBody}</p>
                <Link to="/create" className="hp-btn hp-btn--gold">
                  {copy.heroCta}
                </Link>
              </div>
            )}

            {state.status === 'ready' && state.links.length > 0 && (
              <>
                <div className="hp-links-grid" data-testid="home-links-grid">
                  {(showAllLinks ? state.links : state.links.slice(0, 12)).map((l) => {
                    const personalRec =
                      (l.recipient_name || '').trim() ||
                      (l.snapshot && typeof l.snapshot === 'object' && l.snapshot.personal && typeof l.snapshot.personal === 'object'
                        ? String((l.snapshot.personal as Record<string, unknown>).recipientName ?? '')
                        : '');
                    return (
                      <Link
                        key={l.slug}
                        to={`/letter/${encodeURIComponent(l.slug)}`}
                        className="hp-letter-item"
                        data-testid="published-letter-link"
                        data-link-slug={l.slug}
                      >
                        <span className="hp-letter-seal" aria-hidden="true">
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                            <rect x="3" y="6" width="18" height="13" rx="2" />
                            <path d="M3 8l9 6 9-6" />
                          </svg>
                        </span>
                        <span className="hp-letter-meta">
                          <span className="hp-letter-name">{l.title}</span>
                          <span className="hp-letter-slug">/letter/{l.slug}</span>
                          {personalRec.trim() && (
                            <span className="hp-letter-person">{personalRec.trim()}</span>
                          )}
                        </span>
                      </Link>
                    );
                  })}
                </div>
                {state.links.length > 12 && (
                  <div className="hp-center">
                    <button
                      type="button"
                      className="hp-outline-btn"
                      onClick={() => setShowAllLinks((v) => !v)}
                      data-testid="home-toggle-all-links"
                    >
                      {showAllLinks ? copy.showFewerLetters : `${copy.showAllLetters} (${state.links.length})`}
                    </button>
                  </div>
                )}
              </>
            )}

            {state.status === 'error' && (
              <div className="hp-center">
                <button type="button" className="hp-outline-btn" onClick={() => setRetryNonce((n) => n + 1)}>
                  {copy.retry}
                </button>
              </div>
            )}
          </div>
        </section>

        <section className="hp-section" aria-label={copy.howTitle}>
          <div className="hp-wrap">
            <div className="hp-sec-head">
              <div className="hp-sec-head-copy">
                <h2 className="hp-sec-title">{copy.howTitle}</h2>
              </div>
            </div>
            <div className="hp-steps-grid">
              <div className="hp-step-card">
                <span className="hp-step-num">01</span>
                <h3>{copy.step1Title}</h3>
                <p>{copy.step1Body}</p>
              </div>
              <div className="hp-step-card">
                <span className="hp-step-num">02</span>
                <h3>{copy.step2Title}</h3>
                <p>{copy.step2Body}</p>
              </div>
              <div className="hp-step-card">
                <span className="hp-step-num">03</span>
                <h3>{copy.step3Title}</h3>
                <p>{copy.step3Body}</p>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="hp-footer">
        <div className="hp-wrap hp-footer-inner">
          <div className="hp-footer-brand">
            <strong>{copy.brandTag} · Royal Letter</strong>
            <span className="hp-footer-text">{rawFooter || copy.heroEyebrow}</span>
          </div>
          <div className="hp-footer-links">
            <Link to="/create">{copy.heroCta}</Link>
            <Link to="/admin">Admin</Link>
          </div>
        </div>
      </footer>

      {previewOpen && (
        <ShareStudio open={true} initialLang="en" onClose={closePreviewStudio} />
      )}
    </div>
  );
}
