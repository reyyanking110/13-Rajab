import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import type {
  AnimationSettings,
  DbEvent,
  DbPublishedGreeting,
  DbTemplate,
  EventDraft,
  HijriCalendarSettings,
  TypographyConfig,
  WebsiteSettings,
} from '../types/platform';
import {
  DEFAULT_ANIMATION,
  DEFAULT_CALENDAR_SETTINGS,
  DEFAULT_TYPOGRAPHY,
  DEFAULT_WEBSITE_SETTINGS,
  normalizeTypography,
} from '../types/platform';
import { normalizeCalendarSettings } from '../lib/hijri';
import { ADMIN_TABS, AdminContext, type AdminTabId, type AdminContextValue } from './context';
import { normalizeAnimationValue, normalizeWebsiteValue } from './helpers';
import { OverviewModule } from './modules/OverviewModule';
import { EventsModule } from './modules/EventsModule';
import { LinksModule } from './modules/LinksModule';
import { TemplatesModule } from './modules/TemplatesModule';
import { CalendarModule } from './modules/CalendarModule';
import { DesignModule } from './modules/DesignModule';
import { WebsiteModule } from './modules/WebsiteModule';
import { AdminsModule } from './modules/AdminsModule';
import './admin.css';

type GateStatus = 'loading' | 'signedOut' | 'checkingAdmin' | 'admin' | 'denied';

function tabFromHash(): AdminTabId {
  const raw = typeof window !== 'undefined' ? window.location.hash.replace(/^#/, '') : '';
  return (ADMIN_TABS.some((t) => t.id === raw) ? raw : 'overview') as AdminTabId;
}

export function AdminApp() {
  const [gate, setGate] = useState<GateStatus>('loading');
  const [session, setSession] = useState<Session | null>(null);
  const gateSeqRef = useRef(0);

  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authBusy, setAuthBusy] = useState(false);

  const [activeTab, setActiveTabState] = useState<AdminTabId>(() => tabFromHash());
  const [events, setEvents] = useState<DbEvent[]>([]);
  const [templates, setTemplates] = useState<DbTemplate[]>([]);
  const [links, setLinks] = useState<DbPublishedGreeting[]>([]);
  const [website, setWebsite] = useState<WebsiteSettings>(DEFAULT_WEBSITE_SETTINGS);
  const [calendar, setCalendar] = useState<HijriCalendarSettings>(DEFAULT_CALENDAR_SETTINGS);
  const [typography, setTypography] = useState<TypographyConfig>(DEFAULT_TYPOGRAPHY);
  const [animation, setAnimation] = useState<AnimationSettings>(DEFAULT_ANIMATION);
  const [loadingData, setLoadingData] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);
  const [banner, setBanner] = useState<{ message: string; kind: 'ok' | 'error' | 'info' } | null>(null);
  const [draftPrefill, setDraftPrefill] = useState<EventDraft | null>(null);

  const verifySession = useCallback(async (nextSession: Session | null) => {
    const seq = ++gateSeqRef.current;
    setSession(nextSession);
    setAuthError(null);
    if (!nextSession) {
      setGate('signedOut');
      setEvents([]);
      setTemplates([]);
      setLinks([]);
      return;
    }
    setGate('checkingAdmin');
    const { data, error } = await supabase.rpc('irg_is_admin');
    if (seq !== gateSeqRef.current) return;
    if (!error && data === true) {
      setGate('admin');
    } else {
      // Access lost (e.g. admin removed themselves): drop all cached admin tables immediately.
      setEvents([]);
      setTemplates([]);
      setLinks([]);
      setGate('denied');
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      void verifySession(data.session ?? null);
    }).catch(() => {
      if (mounted) setGate('signedOut');
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!mounted) return;
      // Defer out of Supabase lock context to safely call rpc inside callback
      window.setTimeout(() => {
        if (mounted) void verifySession(nextSession);
      }, 0);
    });

    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, [verifySession]);

  useEffect(() => {
    const onHash = () => setActiveTabState(tabFromHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const setActiveTab = useCallback((tab: AdminTabId) => {
    setActiveTabState(tab);
    window.history.replaceState(null, '', `/admin#${tab}`);
  }, []);

  const notify = useCallback((message: string, kind: 'ok' | 'error' | 'info' = 'ok') => {
    setBanner({ message, kind });
  }, []);

  useEffect(() => {
    if (!banner) return;
    const t = window.setTimeout(() => setBanner(null), 6500);
    return () => window.clearTimeout(t);
  }, [banner]);

  const reloadEvents = useCallback(async () => {
    const { data, error } = await supabase
      .from('irg_events')
      .select('*')
      .eq('category', 'Wiladat')
      .order('hijri_month', { ascending: true })
      .order('hijri_day', { ascending: true });
    if (error) throw new Error(`Events load failed: ${error.message}`);
    const rows = ((data ?? []) as DbEvent[]).filter(
      (e) => e.category === 'Wiladat' && Number(e.hijri_month) >= 2 && Number(e.hijri_month) <= 12,
    );
    setEvents(rows);
  }, []);

  const reloadTemplates = useCallback(async () => {
    const { data, error } = await supabase
      .from('irg_templates')
      .select('*')
      .eq('category', 'Wiladat')
      .order('is_builtin', { ascending: false })
      .order('name', { ascending: true });
    if (error) throw new Error(`Templates load failed: ${error.message}`);
    const rows = ((data ?? []) as DbTemplate[]).filter((t) => t.category === 'Wiladat');
    setTemplates(rows);
  }, []);

  const reloadLinks = useCallback(async () => {
    const { data, error } = await supabase
      .from('irg_published_greetings')
      .select('*')
      .order('is_published', { ascending: false })
      .order('slug', { ascending: true });
    if (error) throw new Error(`Published links load failed: ${error.message}`);
    setLinks((data ?? []) as DbPublishedGreeting[]);
  }, []);

  const reloadSettings = useCallback(async () => {
    const { data, error } = await supabase
      .from('irg_settings')
      .select('key, value')
      .in('key', ['website', 'calendar', 'typography', 'animation']);
    if (error) throw new Error(`Settings load failed: ${error.message}`);
    const rows = (data ?? []) as Array<{ key: string; value: Record<string, unknown> }>;
    const byKey = new Map(rows.map((r) => [r.key, r.value]));
    setWebsite(normalizeWebsiteValue(byKey.get('website')));
    setCalendar(normalizeCalendarSettings(byKey.get('calendar')));
    setTypography(normalizeTypography(byKey.get('typography')));
    setAnimation(normalizeAnimationValue(byKey.get('animation')));
  }, []);

  const reloadAll = useCallback(async () => {
    setLoadingData(true);
    setDataError(null);
    try {
      await Promise.all([reloadEvents(), reloadTemplates(), reloadLinks(), reloadSettings()]);
    } catch (err) {
      setDataError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoadingData(false);
    }
  }, [reloadEvents, reloadLinks, reloadSettings, reloadTemplates]);

  useEffect(() => {
    if (gate === 'admin') {
      void reloadAll();
    }
  }, [gate, reloadAll]);

  const handleSignIn = async (e: FormEvent) => {
    e.preventDefault();
    if (authBusy) return;
    setAuthError(null);
    setAuthBusy(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: emailInput.trim(),
        password: passwordInput,
      });
      if (error) {
        setAuthError(error.message || 'Sign-in failed. Check your email and password.');
        setAuthBusy(false);
      }
      // Successful sign-in is handled via onAuthStateChange -> verifySession
      setPasswordInput('');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : String(err));
    } finally {
      setAuthBusy(false);
    }
  };

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    setDraftPrefill(null);
    await verifySession(null);
  }, [verifySession]);

  const recheckAccess = useCallback(async () => {
    await verifySession(session);
  }, [session, verifySession]);

  const ctxValue = useMemo<AdminContextValue>(() => ({
    sessionUserId: session?.user?.id ?? '',
    sessionEmail: session?.user?.email ?? '',
    events,
    templates,
    links,
    website,
    calendar,
    typography,
    animation,
    loadingData,
    dataError,
    reloadAll,
    reloadEvents,
    reloadTemplates,
    reloadLinks,
    reloadSettings,
    notify,
    draftPrefill,
    setDraftPrefill,
    setActiveTab,
    signOut,
    recheckAccess,
  }), [
    session, events, templates, links, website, calendar, typography, animation,
    loadingData, dataError, reloadAll, reloadEvents, reloadLinks, reloadSettings,
    reloadTemplates, notify, draftPrefill, setActiveTab, signOut, recheckAccess,
  ]);

  if (gate === 'loading' || gate === 'checkingAdmin') {
    return (
      <div className="irg-admin irg-admin-auth-screen" data-testid="admin-gate-loading">
        <div className="irg-auth-card">
          <div className="irg-auth-kicker">Wiladat Royal Letter</div>
          <h1>Verifying access…</h1>
          <p>Checking your session and administrator allowlist.</p>
        </div>
      </div>
    );
  }

  if (gate === 'signedOut') {
    return (
      <div className="irg-admin irg-admin-auth-screen" data-testid="admin-signin-screen">
        <div className="irg-auth-card irg-auth-card--box">
          <Link to="/" className="irg-back-home" data-testid="admin-back-home-link">← Back to homepage</Link>
          <div className="irg-auth-kicker">Wiladat Royal Letter · Admin Studio</div>
          <h1>Sign in to manage Wiladat letters</h1>
          <p className="irg-muted">
            Restricted to accounts on the admin allowlist. Use your existing administrator email and password.
          </p>
          <form onSubmit={handleSignIn} className="irg-form-stack" data-testid="admin-login-form">
            <label className="irg-field">
              <span>Email address</span>
              <input
                type="email"
                autoComplete="username"
                required
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                placeholder="you@example.com"
                data-testid="admin-login-email"
              />
            </label>
            <label className="irg-field">
              <span>Password</span>
              <input
                type="password"
                autoComplete="current-password"
                required
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                placeholder="Your password"
                data-testid="admin-login-password"
              />
            </label>
            {authError && (
              <div className="irg-inline-error" role="alert" data-testid="admin-login-error">
                {authError}
              </div>
            )}
            <button
              type="submit"
              className="irg-btn irg-btn-primary irg-btn-block"
              disabled={authBusy}
              data-testid="admin-login-submit"
            >
              {authBusy ? 'Signing in…' : 'Sign in'}
            </button>
          </form>
          <p className="irg-auth-note">
            Admin access is restricted to accounts on the admin allowlist. Visitors can create and publish their own Wiladat greetings freely on <Link to="/create" className="irg-inline-link">/create</Link> without admin approval.
          </p>
        </div>
      </div>
    );
  }

  if (gate === 'denied') {
    return (
      <div className="irg-admin irg-admin-auth-screen" data-testid="admin-denied-screen">
        <div className="irg-auth-card irg-auth-card--box irg-denied-card">
          <div className="irg-auth-kicker">Access restricted</div>
          <h1>Administrator access required</h1>
          <p>
            You are signed in as <strong data-testid="denied-email">{session?.user?.email}</strong>, but this account is not on the admin allowlist. Dashboard tools and draft tables are not accessible.
          </p>
          <div className="irg-btn-row">
            <button
              type="button"
              className="irg-btn irg-btn-primary"
              onClick={() => void signOut()}
              data-testid="admin-denied-signout"
            >
              Sign out
            </button>
            <Link to="/" className="irg-btn irg-btn-ghost">Return to homepage</Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <AdminContext.Provider value={ctxValue}>
      <div className="irg-admin" data-testid="admin-dashboard">
        <header className="irg-topbar">
          <div className="irg-brand">
            <div className="irg-brand-mark" aria-hidden="true">
              <svg width="16" height="16" viewBox="0 0 16 16" focusable="false">
                <path d="M8 0 L10 6 L16 8 L10 10 L8 16 L6 10 L0 8 L6 6 Z" fill="#f3d98b" />
              </svg>
            </div>
            <div>
              <div className="irg-brand-title">Wiladat Royal Letter Studio</div>
              <div className="irg-brand-sub">Universal Wiladat Greeting Platform · Months 2–12</div>
            </div>
          </div>
          <div className="irg-topbar-right">
            <span className="irg-user-chip" data-testid="admin-current-email">{session?.user?.email}</span>
            <Link to="/" className="irg-btn irg-btn-small irg-btn-ghost">Homepage</Link>
            <button
              type="button"
              className="irg-btn irg-btn-small irg-btn-outline"
              onClick={() => void signOut()}
              data-testid="admin-signout"
            >
              Sign out
            </button>
          </div>
        </header>

        <nav className="irg-tabs" aria-label="Admin modules">
          {ADMIN_TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              className={`irg-tab${activeTab === t.id ? ' is-active' : ''}`}
              onClick={() => setActiveTab(t.id)}
              aria-pressed={activeTab === t.id}
              data-tab={t.id}
            >
              {t.label}
            </button>
          ))}
        </nav>

        <main className="irg-main">
          {banner && (
            <div className={`irg-banner irg-banner--${banner.kind}`} role={banner.kind === 'error' ? 'alert' : 'status'} data-testid="admin-banner">
              <span>{banner.message}</span>
              <button type="button" className="irg-banner-close" onClick={() => setBanner(null)} aria-label="Dismiss message">×</button>
            </div>
          )}
          {dataError && (
            <div className="irg-banner irg-banner--error" role="alert">
              <span>{dataError}</span>
              <button type="button" className="irg-btn irg-btn-small irg-btn-outline" onClick={() => void reloadAll()}>
                Retry loading
              </button>
            </div>
          )}
          {activeTab === 'overview' && <OverviewModule />}
          {activeTab === 'events' && <EventsModule />}
          {activeTab === 'links' && <LinksModule />}
          {activeTab === 'templates' && <TemplatesModule />}
          {activeTab === 'calendar' && <CalendarModule />}
          {activeTab === 'design' && <DesignModule />}
          {activeTab === 'website' && <WebsiteModule />}
          {activeTab === 'admins' && <AdminsModule />}
        </main>
      </div>
    </AdminContext.Provider>
  );
}
