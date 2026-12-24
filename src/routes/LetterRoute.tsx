import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import type { Session } from '@supabase/supabase-js';
import { fetchPublishedGreetingBySlug, supabase } from '../lib/supabase';
import { buildLetterWhatsAppText, letterConfigFromSnapshot, letterAbsoluteUrl, parseSnapshot } from '../lib/snapshot';
import {
  clearSessionEditToken,
  fetchPublicWebsiteAndCalendar,
  friendlyGreetingRpcError,
  isGreetingLang,
  parseEditTokenFromHash,
  readSessionEditToken,
  saveSessionEditToken,
} from '../lib/publicPlatform';
import { shareOnWhatsApp } from '../utils/share';
import {
  EVENT_THEME_IDS,
  EVENT_THEME_LIST,
  GREETING_LANGUAGES,
  MOTIF_LIST,
  isValidTheme,
  isValidMotif,
  type EventThemeId,
  type GreetingLanguage,
  type LetterConfig,
  type LetterSnapshot,
  type MotifId,
} from '../types/platform';
import { ShareStudio } from '../components/ShareStudio';
import './letterRoute.css';

type LoadState =
  | { status: 'loading' }
  | { status: 'ready'; vm: LetterVM }
  | { status: 'unavailable' };

interface LetterVM {
  id: string;
  slug: string;
  ownerId: string | null;
  isPublished: boolean;
  snap: LetterSnapshot;
  cfg: LetterConfig;
  rowRecipient: string;
  rowSender: string;
}

interface EditDraft {
  id: string;
  recipientName: string;
  senderName: string;
  messageLang: GreetingLanguage;
  lineAr: string;
  lineUr: string;
  lineEn: string;
  theme: EventThemeId;
  motif: MotifId;
  isPublished: boolean;
  sealedTitle: string;
  templateId: string | null;
}

const LINE_MIN: Record<GreetingLanguage, number> = { ar: 4, ur: 6, en: 8 };
const LINE_MAX: Record<GreetingLanguage, number> = { ar: 56, ur: 62, en: 64 };

function decodeURIComponentSafe(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

/**
 * Reads `#edit=` IMMEDIATELY, persists the key in sessionStorage keyed by slug,
 * and strips the fragment from the address bar with history.replaceState
 * so the key never sits in `window.location.href` while the letter is shown.
 */
function captureAndStripEditHash(slug: string): string | null {
  const clean = slug.trim().toLowerCase();
  try {
    const rawHash = window.location.hash || '';
    const tok = parseEditTokenFromHash(rawHash);
    if (tok && tok.length >= 16) {
      saveSessionEditToken(clean, tok);
      window.history.replaceState(
        window.history.state ?? null,
        '',
        window.location.pathname + window.location.search,
      );
    } else if (rawHash.includes('edit=')) {
      // Hash had edit param (even malformed) — strip it immediately so it never leaks into shares
      window.history.replaceState(
        window.history.state ?? null,
        '',
        window.location.pathname + window.location.search,
      );
    }
  } catch {
    // Ignore storage/history edge cases in restricted browsers
  }
  return readSessionEditToken(clean);
}

function buildVmFromSnapshot(input: {
  id: string;
  slug: string;
  ownerId: string | null;
  isPublished: boolean;
  snap: LetterSnapshot;
  rowRecipient?: string;
  rowSender?: string;
}): LetterVM {
  const host = typeof window !== 'undefined' ? window.location.origin : '';
  const rowRec = (input.rowRecipient ?? '').trim();
  const rowSnd = (input.rowSender ?? '').trim();
  const recipientName = (input.snap.personal?.recipientName || rowRec || '').trim();
  const senderName = (input.snap.personal?.senderName ?? rowSnd ?? '').trim();
  const base = letterConfigFromSnapshot(input.snap, host);
  const cleanUrl = letterAbsoluteUrl(input.slug, host);
  return {
    id: input.id,
    slug: input.slug,
    ownerId: input.ownerId,
    isPublished: input.isPublished,
    snap: input.snap,
    rowRecipient: recipientName,
    rowSender: senderName,
    cfg: {
      ...base,
      lines: { ar: input.snap.lineAr, ur: input.snap.lineUr, en: input.snap.lineEn },
      shareUrl: cleanUrl, // Always clean canonical public URL — never location.href with hash/query
      recipientName,
      senderName,
      personalLang: input.snap.personal?.language,
    },
  };
}

export function LetterRoute() {
  const params = useParams<{ slug: string }>();
  const cleanSlug = decodeURIComponentSafe(params.slug || '').trim().toLowerCase();

  // Capture `#edit=` synchronously before first paint (token never reaches ShareStudio/WhatsApp/video URL)
  const [sessionEditToken, setSessionEditTokenState] = useState<string | null>(
    () => captureAndStripEditHash(cleanSlug),
  );

  const [state, setState] = useState<LoadState>({ status: 'loading' });
  const [reloadNonce, setReloadNonce] = useState(0);
  const [session, setSession] = useState<Session | null>(null);
  const [studioOpen, setStudioOpen] = useState(true);

  // Editor state
  const [editorOpen, setEditorOpen] = useState(false);
  const [draftLoading, setDraftLoading] = useState(false);
  const [draftError, setDraftError] = useState<string | null>(null);
  const [draft, setDraft] = useState<EditDraft | null>(null);
  const [editorErrors, setEditorErrors] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);

  // Owner settings options (website enabledLanguages / enabledThemes)
  const [enabledLanguages, setEnabledLanguages] = useState<GreetingLanguage[]>(['ar', 'ur', 'en']);
  const [enabledThemes, setEnabledThemes] = useState<EventThemeId[]>([...EVENT_THEME_IDS]);

  // Delete confirmation
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // Account linking / sign-in inside editor
  const [linkBusy, setLinkBusy] = useState(false);
  const [linkNotice, setLinkNotice] = useState<string | null>(null);
  const [linkError, setLinkError] = useState<string | null>(null);
  const [authMode, setAuthMode] = useState<'signIn' | 'signUp'>('signIn');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  const editorRef = useRef<HTMLDivElement | null>(null);
  const tokenRef = useRef<string | null>(sessionEditToken);
  tokenRef.current = sessionEditToken;

  // Auth session sync
  useEffect(() => {
    let mounted = true;
    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (mounted) setSession(data.session ?? null);
      })
      .catch(() => {});
    const { data: sub } = supabase.auth.onAuthStateChange((_event, next) => {
      if (mounted) setSession(next);
    });
    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  // Ensure token captured on slug changes + hashchange events (SPA navigation to #edit= link)
  useEffect(() => {
    const t = captureAndStripEditHash(cleanSlug);
    setSessionEditTokenState(t);
    tokenRef.current = t;

    const onHashChange = () => {
      const nextT = captureAndStripEditHash(cleanSlug);
      if (nextT !== tokenRef.current) {
        setSessionEditTokenState(nextT);
        tokenRef.current = nextT;
        setReloadNonce((n) => n + 1);
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [cleanSlug]);

  // Load letter:
  // 1) Public published row (`is_published = true` + RLS) -> must pass Wiladat-only parseSnapshot guard
  // 2) If not publicly visible and caller holds token / owner session, try owner-only `irg_get_greeting_for_edit`
  useEffect(() => {
    let cancelled = false;

    const applyRow = (input: {
      id: string;
      slug: string;
      owner_id: string | null;
      is_published: boolean;
      recipient_name?: string;
      sender_name?: string;
      snapshot: unknown;
    }): boolean => {
      const snap = parseSnapshot(input.snapshot, input.slug || cleanSlug);
      if (!snap || snap.category !== 'Wiladat' || snap.hijriMonth < 2 || snap.hijriMonth > 12) {
        return false;
      }
      setState({
        status: 'ready',
        vm: buildVmFromSnapshot({
          id: input.id,
          slug: input.slug || cleanSlug,
          ownerId: input.owner_id ?? null,
          isPublished: input.is_published,
          snap,
          rowRecipient: input.recipient_name,
          rowSender: input.sender_name,
        }),
      });
      return true;
    };

    setState((prev) => (prev.status === 'ready' && prev.vm.slug === cleanSlug ? prev : { status: 'loading' }));

    fetchPublishedGreetingBySlug(cleanSlug)
      .then(async ({ data, error }) => {
        if (cancelled) return;
        if (error || !cleanSlug) {
          setState({ status: 'unavailable' });
          return;
        }
        if (data && data.is_published === true) {
          const ok = applyRow(data);
          if (ok) return;
          // Non-Wiladat or month 1 snapshot must NEVER render publicly — even for owner fallback here
          setState({ status: 'unavailable' });
          return;
        }

        // Not publicly published: try authorized owner/token RPC to let the owner view/edit & republish it
        const tok = tokenRef.current || readSessionEditToken(cleanSlug);
        if (tok || session?.user?.id) {
          try {
            const { data: editData } = await supabase.rpc('irg_get_greeting_for_edit', {
              p_slug: cleanSlug,
              p_token: tok || null,
            });
            if (cancelled) return;
            const rec = (editData ?? null) as Record<string, unknown> | null;
            if (rec && typeof rec === 'object' && rec.id) {
              const snapObj = (rec.snapshot ?? null) as Record<string, unknown> | null;
              if (
                snapObj &&
                snapObj.category === 'Wiladat' &&
                Number(snapObj.hijriMonth) >= 2 &&
                Number(snapObj.hijriMonth) <= 12
              ) {
                const snap = parseSnapshot(snapObj, cleanSlug);
                if (snap && snap.category === 'Wiladat') {
                  setState({
                    status: 'ready',
                    vm: buildVmFromSnapshot({
                      id: String(rec.id),
                      slug: String(rec.slug || cleanSlug),
                      ownerId: typeof rec.ownerId === 'string' ? rec.ownerId : null,
                      isPublished: rec.isPublished !== false,
                      snap,
                      rowRecipient: String(rec.recipientName || ''),
                      rowSender: String(rec.senderName || ''),
                    }),
                  });
                  return;
                }
              }
            }
          } catch {
            // fall through to unavailable
          }
        }
        if (!cancelled) setState({ status: 'unavailable' });
      })
      .catch(() => {
        if (!cancelled) setState({ status: 'unavailable' });
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cleanSlug, reloadNonce]);

  const vm = state.status === 'ready' ? state.vm : null;

  const hasSessionToken = !!sessionEditToken || !!readSessionEditToken(cleanSlug);
  const isOwnerByAuth = !!session?.user?.id && !!vm?.ownerId && session.user.id === vm.ownerId;
  const canEdit = hasSessionToken || isOwnerByAuth;

  const handleCloseStudio = useCallback(() => {
    setStudioOpen(false);
  }, []);

  const refreshVmAfterSave = useCallback(
    async (token: string | null) => {
      const { data } = await supabase.rpc('irg_get_greeting_for_edit', {
        p_slug: cleanSlug,
        p_token: token || null,
      });
      const rec = (data ?? null) as Record<string, unknown> | null;
      if (!rec || !rec.id) return;
      const snapObj = (rec.snapshot ?? null) as Record<string, unknown> | null;
      const snap = snapObj ? parseSnapshot(snapObj, cleanSlug) : null;
      if (snap && snap.category === 'Wiladat') {
        setState({
          status: 'ready',
          vm: buildVmFromSnapshot({
            id: String(rec.id),
            slug: String(rec.slug || cleanSlug),
            ownerId: typeof rec.ownerId === 'string' ? rec.ownerId : null,
            isPublished: rec.isPublished !== false,
            snap,
            rowRecipient: String(rec.recipientName || ''),
            rowSender: String(rec.senderName || ''),
          }),
        });
      }
    },
    [cleanSlug],
  );

  const openEditor = useCallback(async () => {
    setEditorOpen(true);
    setDraftLoading(true);
    setDraftError(null);
    setEditorErrors([]);
    setSaveNotice(null);
    setConfirmDeleteOpen(false);
    setLinkError(null);
    setLinkNotice(null);

    const tok = tokenRef.current || readSessionEditToken(cleanSlug);
    try {
      const [{ data, error }, settings] = await Promise.all([
        supabase.rpc('irg_get_greeting_for_edit', {
          p_slug: cleanSlug,
          p_token: tok || null,
        }),
        fetchPublicWebsiteAndCalendar().catch(() => null),
      ]);
      if (settings) {
        setEnabledLanguages(settings.website.enabledLanguages);
        setEnabledThemes(settings.website.enabledThemes);
      }
      if (error) {
        setDraftError(friendlyGreetingRpcError(error));
        setDraftLoading(false);
        return;
      }
      const rec = (data ?? null) as Record<string, unknown> | null;
      if (!rec || !rec.id || !rec.snapshot || typeof rec.snapshot !== 'object') {
        setDraftError(
          'We could not verify editing permission for this letter. Use the exact private edit link you received when publishing (`/letter/' +
            cleanSlug +
            '#edit=...`) or sign in to the owner email account.',
        );
        setDraftLoading(false);
        return;
      }
      const snap = rec.snapshot as Record<string, unknown>;
      const personal = (snap.personal && typeof snap.personal === 'object' ? snap.personal : {}) as Record<string, unknown>;
      const recName = String(rec.recipientName || personal.recipientName || '').trim();
      const sndName = String(rec.senderName || personal.senderName || '').trim();
      const langCandidate = personal.language || snap.language || 'en';
      const rawLang: GreetingLanguage = isGreetingLang(langCandidate) ? langCandidate : 'en';

      const langs = settings?.website.enabledLanguages ?? ['ar', 'ur', 'en'];
      const startLang = langs.includes(rawLang) ? rawLang : langs[0] || 'en';

      setDraft({
        id: String(rec.id),
        recipientName: recName,
        senderName: sndName,
        messageLang: startLang,
        lineAr: String(snap.lineAr || ''),
        lineUr: String(snap.lineUr || ''),
        lineEn: String(snap.lineEn || ''),
        theme: isValidTheme(snap.theme) ? snap.theme : 'royal-emerald',
        motif: isValidMotif(snap.motif) ? snap.motif : 'shamsa',
        isPublished: rec.isPublished !== false,
        sealedTitle: String(snap.sealedTitle || 'A Special Message Awaits You'),
        templateId: (rec.templateId as string | null | undefined) ?? (snap.templateId as string | null | undefined) ?? null,
      });
      setDraftLoading(false);
    } catch (err) {
      setDraftError(friendlyGreetingRpcError(err));
      setDraftLoading(false);
    }
  }, [cleanSlug]);

  // Lock body scroll & close on Escape only while editor modal is mounted (ShareStudio is unmounted while editorOpen)
  useEffect(() => {
    if (!editorOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const timer = window.setTimeout(() => {
      const firstInput = editorRef.current?.querySelector<HTMLElement>('[data-testid="edit-recipient-name"]');
      firstInput?.focus();
    }, 60);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setEditorOpen(false);
        setStudioOpen(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.clearTimeout(timer);
      document.body.style.overflow = prevOverflow;
    };
  }, [editorOpen]);

  const handleSave = async () => {
    if (!draft || saving) return;
    const errs: string[] = [];
    const rec = draft.recipientName.trim();
    const snd = draft.senderName.trim();
    if (rec.length < 2 || rec.length > 40) errs.push('Recipient name must be between 2 and 40 characters.');
    if (snd.length > 40) errs.push('Sender name must be 40 characters or fewer.');

    const validateLine = (val: string, lang: GreetingLanguage, label: string) => {
      const v = val.trim();
      if (v.length < LINE_MIN[lang] || v.length > LINE_MAX[lang]) {
        errs.push(`${label} must be ${LINE_MIN[lang]}–${LINE_MAX[lang]} characters.`);
      }
      if (lang !== 'en' && /[A-Za-z()[\]]/.test(v)) {
        errs.push(`${label} must not contain English letters or brackets.`);
      }
    };
    validateLine(draft.lineAr, 'ar', 'Arabic line');
    validateLine(draft.lineUr, 'ur', 'Urdu line');
    validateLine(draft.lineEn, 'en', 'English line');

    if (errs.length > 0) {
      setEditorErrors(errs);
      editorRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    setSaving(true);
    setEditorErrors([]);
    setSaveNotice(null);
    try {
      const tok = tokenRef.current || readSessionEditToken(cleanSlug) || '';
      const { data, error } = await supabase.rpc('irg_update_public_greeting', {
        p_id: draft.id,
        p_token: tok || null,
        p_recipient_name: rec,
        p_sender_name: snd, // '' clears sender name cleanly in SQL (coalesce(''...) = '')
        p_custom_message: null, // CRITICAL: never '' — explicit p_line_ar/ur/en carry the lines and are never wiped
        p_message_lang: draft.messageLang,
        p_line_ar: draft.lineAr.trim(),
        p_line_ur: draft.lineUr.trim(),
        p_line_en: draft.lineEn.trim(),
        p_theme: draft.theme,
        p_motif: draft.motif,
        p_is_published: draft.isPublished,
        p_sealed_title: draft.sealedTitle.trim() || null,
        p_template_id: draft.templateId || null,
      });
      if (error) {
        setEditorErrors([friendlyGreetingRpcError(error)]);
        setSaving(false);
        return;
      }
      await refreshVmAfterSave(tok || null);
      const res = (data ?? {}) as { slug?: string };
      setSaveNotice(
        `Saved! Your link never changes: ${window.location.origin}/letter/${res.slug || cleanSlug}`,
      );
    } catch (err) {
      setEditorErrors([friendlyGreetingRpcError(err)]);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!draft || deleting) return;
    setDeleting(true);
    setEditorErrors([]);
    try {
      const tok = tokenRef.current || readSessionEditToken(cleanSlug) || '';
      const { data, error } = await supabase.rpc('irg_delete_public_greeting', {
        p_id: draft.id,
        p_token: tok || null,
      });
      if (error) {
        setEditorErrors([friendlyGreetingRpcError(error)]);
        setDeleting(false);
        return;
      }
      if (data !== true) {
        setEditorErrors(['Could not delete this letter — your edit key or owner session was not accepted.']);
        setDeleting(false);
        return;
      }
      clearSessionEditToken(cleanSlug);
      setSessionEditTokenState(null);
      tokenRef.current = null;
      setEditorOpen(false);
      setDraft(null);
      setDeleting(false);
      setState({ status: 'unavailable' });
    } catch (err) {
      setEditorErrors([friendlyGreetingRpcError(err)]);
      setDeleting(false);
    }
  };

  const handleClaim = async () => {
    if (!draft || linkBusy) return;
    setLinkBusy(true);
    setLinkError(null);
    setLinkNotice(null);
    try {
      const { data: sessData } = await supabase.auth.getSession();
      const activeToken = tokenRef.current || readSessionEditToken(cleanSlug) || '';
      if (!sessData.session) {
        setLinkError('Please sign in to your email account below first before linking this letter.');
        setLinkBusy(false);
        return;
      }
      const { data, error } = await supabase.rpc('irg_claim_greeting', {
        p_id: draft.id,
        p_token: activeToken || null,
      });
      if (error) throw error;
      if (data !== true) {
        throw new Error('Server did not confirm linking. Make sure you have the correct private edit key.');
      }
      setLinkNotice(
        'Letter linked to your account. Signing in with this email always unlocks editing — even if you lose the secret edit key.',
      );
      await refreshVmAfterSave(activeToken || null);
      await openEditor();
    } catch (err) {
      setLinkError(friendlyGreetingRpcError(err));
    } finally {
      setLinkBusy(false);
    }
  };

  const handleEditorAuthSubmit = async () => {
    if (authBusy) return;
    setLinkError(null);
    setAuthNotice(null);
    const email = authEmail.trim().toLowerCase();
    if (!email.includes('@')) {
      setLinkError('Enter a valid email address.');
      return;
    }
    if (authPassword.length < 6) {
      setLinkError('Password must be at least 6 characters.');
      return;
    }
    setAuthBusy(true);
    try {
      if (authMode === 'signIn') {
        const { error } = await supabase.auth.signInWithPassword({ email, password: authPassword });
        if (error) throw error;
        setAuthPassword('');
        setAuthNotice(`Signed in as ${email}. If this letter belongs to your account (or you link it below), you can edit it directly.`);
      } else {
        const { data, error } = await supabase.auth.signUp({ email, password: authPassword });
        if (error) throw error;
        setAuthPassword('');
        if (!data.session) {
          // mailer_autoconfirm is false on this project — be honest that confirmation email is required
          setAuthNotice(
            'Account created! Please check your inbox and click the confirmation link sent to your email before signing in. Email confirmation is required on this site.',
          );
        } else {
          setAuthNotice(`Account created and signed in as ${email}.`);
        }
      }
    } catch (err) {
      setLinkError(err instanceof Error ? err.message : String(err));
    } finally {
      setAuthBusy(false);
    }
  };

  const initialLangForStudio: GreetingLanguage = vm?.snap.personal?.language || 'en';
  const whatsappCleanText = useMemo(() => (vm ? buildLetterWhatsAppText(vm.cfg) : ''), [vm]);

  return (
    <>
      {/* Floating owner controls while ShareStudio is open — sit at top-left away from top-right close X */}
      {vm && canEdit && !editorOpen && (
        <div className="lr-owner-bar" dir="ltr" data-testid="letter-owner-bar">
          <button
            type="button"
            className="lr-owner-edit-btn"
            onClick={() => void openEditor()}
            data-testid="letter-edit-btn"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M12 20h9M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4Z" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            Edit greeting
          </button>
          {!vm.isPublished && (
            <span className="lr-unpub-pill" data-testid="letter-unpublished-pill">Unpublished (visible to you only)</span>
          )}
        </div>
      )}

      {/* Standard public letter viewer (full-screen cinematic ShareStudio) */}
      {!editorOpen && vm && studioOpen && (
        <div className="irg-letter-route" data-letter-slug={vm.slug}>
          <ShareStudio
            open={true}
            initialLang={initialLangForStudio}
            onClose={handleCloseStudio}
            letterConfig={vm.cfg}
          />
        </div>
      )}

      {/* Tasteful landing card when studio was closed */}
      {!editorOpen && vm && !studioOpen && (
        <main className="irg-letter-screen" data-testid="letter-sealed-again" dir="ltr">
          <div className="irg-letter-state-card irg-letter-state-card--framed">
            <div className="irg-letter-state-kicker">Royal Letter · Wiladat</div>
            <h1>Your sealed Wiladat letter</h1>
            <p>
              {vm.rowRecipient ? `A Wiladat greeting for ${vm.rowRecipient}.` : vm.snap.titleEn}
              {!vm.isPublished ? ' This letter is currently unpublished — only you (its owner) can see this.' : ''}
            </p>
            <div className="irg-letter-state-actions">
              <button
                type="button"
                className="irg-letter-home-link"
                style={{ border: 'none' }}
                onClick={() => setStudioOpen(true)}
                data-testid="letter-open-again-btn"
              >
                Open Letter
              </button>
              {canEdit && (
                <button
                  type="button"
                  className="irg-letter-retry-btn"
                  onClick={() => void openEditor()}
                  data-testid="letter-edit-btn-closed"
                >
                  Edit greeting
                </button>
              )}
              <button
                type="button"
                className="irg-letter-retry-btn"
                onClick={() => shareOnWhatsApp(whatsappCleanText)}
                data-testid="letter-landing-share-btn"
              >
                Share on WhatsApp
              </button>
              <Link to="/" className="irg-letter-retry-btn">
                Home
              </Link>
            </div>
          </div>
        </main>
      )}

      {/* Loading state */}
      {state.status === 'loading' && !editorOpen && (
        <main className="irg-letter-screen irg-letter-screen--loading" data-testid="letter-loading" dir="ltr">
          <div className="irg-letter-state-card">
            <div className="irg-letter-state-kicker">Royal Letter · Wiladat</div>
            <h1>Preparing your letter…</h1>
            <p>Fetching the sealed envelope from published Wiladat greetings.</p>
          </div>
        </main>
      )}

      {/* Unavailable / non-Wiladat / deleted state */}
      {state.status === 'unavailable' && !editorOpen && (
        <main className="irg-letter-screen" data-testid="letter-unavailable" dir="ltr">
          <div className="irg-letter-state-card irg-letter-state-card--framed">
            <div className="irg-letter-state-kicker">Royal Letter · Universal Wiladat</div>
            <h1>This letter is unavailable</h1>
            <p>
              This link may be unpublished, deleted, or not an active Wiladat greeting. Only published Wiladat letters open publicly — drafts and hidden letters stay private.
            </p>
            <div className="irg-letter-state-actions">
              <Link to="/" className="irg-letter-home-link" data-testid="letter-home-link">
                Return home
              </Link>
              <Link to="/create" className="irg-letter-retry-btn" data-testid="letter-unavailable-create">
                Create your own letter
              </Link>
              <button
                type="button"
                className="irg-letter-retry-btn"
                onClick={() => setReloadNonce((n) => n + 1)}
              >
                Check again
              </button>
            </div>
          </div>
        </main>
      )}

      {/* Owner / edit-key editor overlay */}
      {editorOpen && (
        <div className="lr-editor-shell" dir="ltr" data-testid="letter-editor">
          <div className="lr-editor-modal" role="dialog" aria-modal="true" aria-label="Edit greeting" ref={editorRef}>
            <div className="lr-editor-header">
              <div>
                <span className="lr-editor-kicker">Royal Letter · Edit Greeting</span>
                <h2>Update your letter — same link</h2>
              </div>
              <button
                type="button"
                className="lr-editor-close"
                onClick={() => {
                  setEditorOpen(false);
                  setStudioOpen(true);
                }}
                aria-label="Close editor"
                data-testid="letter-editor-close"
              >
                ✕
              </button>
            </div>

            {draftLoading && (
              <p className="lr-editor-muted" data-testid="letter-editor-loading">Loading your letter from the server…</p>
            )}

            {draftError && !draftLoading && (
              <div className="lr-editor-errors" role="alert" data-testid="letter-editor-auth-error">
                <p style={{ margin: 0 }}>{draftError}</p>
              </div>
            )}

            {editorErrors.length > 0 && (
              <div className="lr-editor-errors" role="alert" data-testid="letter-editor-errors">
                <strong>Please review:</strong>
                <ul>
                  {editorErrors.map((m, i) => (
                    <li key={i}>{m}</li>
                  ))}
                </ul>
              </div>
            )}

            {saveNotice && (
              <div className="lr-editor-success" role="status" data-testid="letter-editor-saved">
                {saveNotice}
              </div>
            )}

            {draft && !draftLoading && (
              <>
                <div className="lr-editor-body">
                  <div className="lr-editor-col">
                    <div className="lr-ed-grid2">
                      <label className="lr-ed-field">
                        <span>Recipient name * ({draft.recipientName.trim().length}/40)</span>
                        <input
                          type="text"
                          minLength={2}
                          maxLength={40}
                          value={draft.recipientName}
                          onChange={(e) => setDraft({ ...draft, recipientName: e.target.value })}
                          data-testid="edit-recipient-name"
                        />
                      </label>
                      <label className="lr-ed-field">
                        <span>Sender name ({draft.senderName.trim().length}/40)</span>
                        <input
                          type="text"
                          maxLength={40}
                          placeholder="Leave blank for no sender signature"
                          value={draft.senderName}
                          onChange={(e) => setDraft({ ...draft, senderName: e.target.value })}
                          data-testid="edit-sender-name"
                        />
                      </label>
                    </div>

                    <label className="lr-ed-field">
                      <span>Greeting language</span>
                      <select
                        value={draft.messageLang}
                        onChange={(e) => {
                          const v = e.target.value as GreetingLanguage;
                          if (GREETING_LANGUAGES.includes(v)) setDraft({ ...draft, messageLang: v });
                        }}
                        data-testid="edit-message-lang"
                      >
                        {enabledLanguages.map((l) => (
                          <option key={l} value={l}>
                            {l === 'ar' ? 'العربية (Arabic)' : l === 'ur' ? 'اردو (Urdu)' : 'English'}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="lr-ed-field">
                      <span>Arabic handwritten line ({draft.lineAr.trim().length}/56)</span>
                      <input
                        type="text"
                        dir="rtl"
                        lang="ar"
                        className="lr-ed-ar"
                        maxLength={56}
                        value={draft.lineAr}
                        onChange={(e) => setDraft({ ...draft, lineAr: e.target.value })}
                        data-testid="edit-line-ar"
                      />
                    </label>
                    <label className="lr-ed-field">
                      <span>Urdu handwritten line ({draft.lineUr.trim().length}/62)</span>
                      <input
                        type="text"
                        dir="rtl"
                        lang="ur"
                        className="lr-ed-ur"
                        maxLength={62}
                        value={draft.lineUr}
                        onChange={(e) => setDraft({ ...draft, lineUr: e.target.value })}
                        data-testid="edit-line-ur"
                      />
                    </label>
                    <label className="lr-ed-field">
                      <span>English handwritten line ({draft.lineEn.trim().length}/64)</span>
                      <input
                        type="text"
                        dir="ltr"
                        lang="en"
                        className="lr-ed-en"
                        maxLength={64}
                        value={draft.lineEn}
                        onChange={(e) => setDraft({ ...draft, lineEn: e.target.value })}
                        data-testid="edit-line-en"
                      />
                    </label>

                    <label className="lr-ed-field">
                      <span>Theme</span>
                      <select
                        value={draft.theme}
                        onChange={(e) => setDraft({ ...draft, theme: e.target.value as EventThemeId })}
                        data-testid="edit-theme"
                      >
                        {EVENT_THEME_LIST.filter(
                          (t) => enabledThemes.includes(t.id) || t.id === draft.theme,
                        ).map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.label}
                            {!enabledThemes.includes(t.id) ? ' (disabled for new — keeping unchanged is allowed)' : ''}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="lr-ed-field">
                      <span>Motif</span>
                      <select
                        value={draft.motif}
                        onChange={(e) => setDraft({ ...draft, motif: e.target.value as MotifId })}
                        data-testid="edit-motif"
                      >
                        {MOTIF_LIST.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.label}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="lr-ed-field">
                      <span>Sealed envelope title</span>
                      <input
                        type="text"
                        maxLength={80}
                        value={draft.sealedTitle}
                        onChange={(e) => setDraft({ ...draft, sealedTitle: e.target.value })}
                        data-testid="edit-sealed-title"
                      />
                    </label>

                    <label className="lr-ed-check">
                      <input
                        type="checkbox"
                        checked={draft.isPublished}
                        onChange={(e) => setDraft({ ...draft, isPublished: e.target.checked })}
                        data-testid="edit-is-published"
                      />
                      <span>
                        Published — anyone with the public link can open this letter. Untick to unpublish (you can still view & edit it here).
                      </span>
                    </label>

                    <div className="lr-editor-actions">
                      <button
                        type="button"
                        className="irg-letter-home-link"
                        style={{ border: 'none' }}
                        disabled={saving}
                        onClick={() => void handleSave()}
                        data-testid="letter-editor-save"
                      >
                        {saving ? 'Saving changes…' : 'Save changes'}
                      </button>
                      <button
                        type="button"
                        className="irg-letter-retry-btn"
                        onClick={() => {
                          setEditorOpen(false);
                          setStudioOpen(true);
                        }}
                        data-testid="letter-editor-done-preview"
                      >
                        Back to letter preview
                      </button>
                    </div>

                    <div className="lr-editor-danger">
                      {!confirmDeleteOpen ? (
                        <button
                          type="button"
                          className="lr-ed-delete-btn"
                          onClick={() => setConfirmDeleteOpen(true)}
                          data-testid="letter-editor-delete-btn"
                        >
                          Delete this letter permanently
                        </button>
                      ) : (
                        <div className="lr-ed-confirm">
                          <p style={{ marginTop: 0 }}>
                            Permanently delete this letter and its link? This cannot be undone.
                          </p>
                          <div className="lr-editor-actions" style={{ margin: 0 }}>
                            <button
                              type="button"
                              className="lr-ed-delete-btn"
                              style={{ background: '#a52323', color: '#fff', borderColor: '#ffb3b3' }}
                              disabled={deleting}
                              onClick={() => void handleDelete()}
                              data-testid="letter-editor-delete-confirm"
                            >
                              {deleting ? 'Deleting…' : 'Yes, delete permanently'}
                            </button>
                            <button
                              type="button"
                              className="irg-letter-retry-btn"
                              onClick={() => setConfirmDeleteOpen(false)}
                              data-testid="letter-editor-delete-cancel"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Side column: mini preview + account linking */}
                  <div className="lr-editor-col">
                    <div className="lr-editor-preview" data-testid="letter-editor-preview">
                      <div className="lr-editor-preview-head">Live preview</div>
                      <div className="lr-ed-p-line lr-ed-ar" dir="rtl" lang="ar">{draft.lineAr}</div>
                      <div className="lr-ed-p-line lr-ed-ur" dir="rtl" lang="ur">{draft.lineUr}</div>
                      <div className="lr-ed-p-line lr-ed-en" dir="ltr" lang="en">{draft.lineEn}</div>
                      {(draft.recipientName.trim() || draft.senderName.trim()) && (
                        <div className="lr-ed-p-ded">
                          {draft.recipientName.trim() && (
                            <span>
                              {draft.messageLang === 'ar'
                                ? `إلى ${draft.recipientName.trim()}`
                                : draft.messageLang === 'ur'
                                  ? `برائے ${draft.recipientName.trim()}`
                                  : `For ${draft.recipientName.trim()}`}
                            </span>
                          )}
                          {draft.recipientName.trim() && draft.senderName.trim() && (
                            <svg width="7" height="7" viewBox="0 0 10 10" aria-hidden="true">
                              <path d="M5 1 L9 5 L5 9 L1 5 Z" fill="#B8892D" />
                            </svg>
                          )}
                          {draft.senderName.trim() && (
                            <span>
                              {draft.messageLang === 'ar'
                                ? `من ${draft.senderName.trim()}`
                                : draft.messageLang === 'ur'
                                  ? `${draft.senderName.trim()} کی جانب سے`
                                  : `From ${draft.senderName.trim()}`}
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="lr-editor-account">
                      <h3>Protect with an optional email account</h3>
                      {session?.user ? (
                        <div>
                          <p className="lr-editor-muted">
                            Signed in as <strong>{session.user.email}</strong>.
                          </p>
                          {isOwnerByAuth || vm?.ownerId === session.user.id ? (
                            <p className="lr-editor-muted">
                              This letter is linked to your account — signing in always lets you edit it.
                            </p>
                          ) : (
                            <button
                              type="button"
                              className="irg-letter-retry-btn"
                              disabled={linkBusy}
                              onClick={() => void handleClaim()}
                              data-testid="letter-claim-btn"
                            >
                              {linkBusy ? 'Linking…' : 'Link this letter to my account'}
                            </button>
                          )}
                          <button
                            type="button"
                            className="irg-letter-retry-btn"
                            style={{ marginLeft: 8 }}
                            onClick={() => void supabase.auth.signOut()}
                            data-testid="letter-editor-signout"
                          >
                            Sign out
                          </button>
                        </div>
                      ) : (
                        <div>
                          <p className="lr-editor-muted">
                            Optional: sign in or create an account so you can recover editing access with your email (or link this letter via the private key panel). You can also keep using your edit key.
                          </p>
                          <div className="lr-auth-tabs">
                            <button
                              type="button"
                              className={`lr-auth-tab${authMode === 'signIn' ? ' is-active' : ''}`}
                              onClick={() => setAuthMode('signIn')}
                              data-testid="letter-auth-tab-signin"
                            >
                              Sign in
                            </button>
                            <button
                              type="button"
                              className={`lr-auth-tab${authMode === 'signUp' ? ' is-active' : ''}`}
                              onClick={() => setAuthMode('signUp')}
                              data-testid="letter-auth-tab-signup"
                            >
                              Sign up
                            </button>
                          </div>
                          <label className="lr-ed-field">
                            <span>Email</span>
                            <input
                              type="email"
                              value={authEmail}
                              onChange={(e) => setAuthEmail(e.target.value)}
                              placeholder="you@example.com"
                              data-testid="letter-auth-email"
                            />
                          </label>
                          <label className="lr-ed-field">
                            <span>Password</span>
                            <input
                              type="password"
                              value={authPassword}
                              onChange={(e) => setAuthPassword(e.target.value)}
                              placeholder="At least 6 characters"
                              data-testid="letter-auth-password"
                            />
                          </label>
                          <button
                            type="button"
                            className="irg-letter-retry-btn"
                            disabled={authBusy}
                            onClick={() => void handleEditorAuthSubmit()}
                            data-testid="letter-auth-submit"
                          >
                            {authBusy ? 'Please wait…' : authMode === 'signIn' ? 'Sign in' : 'Create account'}
                          </button>
                        </div>
                      )}

                      {linkError && (
                        <div className="lr-editor-errors" style={{ marginTop: 10, marginBottom: 0 }} role="alert" data-testid="letter-link-error">
                          {linkError}
                        </div>
                      )}
                      {(linkNotice || authNotice) && (
                        <div className="lr-editor-success" style={{ marginTop: 10, marginBottom: 0 }} role="status" data-testid="letter-link-notice">
                          {linkNotice || authNotice}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
