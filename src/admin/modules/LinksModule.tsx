import { useCallback, useMemo, useState } from 'react';
import { supabase } from '../../lib/supabase';
import {
  EVENT_THEME_LIST,
  HIJRI_MONTH_NAMES,
  MOTIF_LIST,
  isValidSlug,
  slugify,
  validateEventDraft,
  type EventCategory,
  type EventThemeId,
  type EventDraft,
  type DbEvent,
  type DbPublishedGreeting,
  type LetterConfig,
  type LetterSnapshot,
  type MotifId,
} from '../../types/platform';
import {
  buildLetterWhatsAppText,
  letterAbsoluteUrl,
  letterConfigFromSnapshot,
  snapshotFromEvent,
} from '../../lib/snapshot';
import { copyText, shareOnWhatsApp } from '../../utils/share';
import { useAdmin } from '../context';
import { draftFromEvent, snapshotDiffersFromEvent } from '../helpers';
import { ConfirmButton } from '../ui';
import { ShareStudio } from '../../components/ShareStudio';
import { THEMES_SWATCH_PREVIEW } from './swatches';

type LinkFilterMode = 'all' | 'live' | 'hidden' | 'users' | 'platform';

function linkNames(row: DbPublishedGreeting): { recipient: string; sender: string } {
  const p = row.snapshot?.personal;
  const recipient = (row.recipient_name || '').trim() || (p?.recipientName || '').trim();
  const sender = (row.sender_name || '').trim() || (p?.senderName || '').trim();
  return { recipient, sender };
}

function hasPersonalData(row: DbPublishedGreeting): boolean {
  const { recipient, sender } = linkNames(row);
  return Boolean(recipient || sender || row.snapshot?.personal);
}

export function LinksModule() {
  const { events, links, website, calendar, reloadLinks, notify } = useAdmin();

  const [sourceEventId, setSourceEventId] = useState('');
  const [customSlug, setCustomSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [titleInput, setTitleInput] = useState('');
  const [titleTouched, setTitleTouched] = useState(false);
  const [linkFilter, setLinkFilter] = useState<LinkFilterMode>('all');
  const [search, setSearch] = useState('');
  const [busy, setBusy] = useState(false);

  const [previewKey, setPreviewKey] = useState(0);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [pendingPreview, setPendingPreview] = useState<LetterConfig | null>(null);
  const closePreview = useCallback(() => setPreviewOpen(false), []);

  // Brand-new standalone custom link draft (from scratch, not stored in irg_events)
  const [scratch, setScratch] = useState({
    slug: 'custom-wiladat-mubarak',
    titleEn: 'Custom Wiladat Mubarak Greeting',
    category: 'Wiladat' as EventCategory,
    hijri_month: 7,
    hijri_day: 13,
    line_ar: 'سَلَامٌ عَلَيْكَ يَا أَهْلَ الْبَيْتِ',
    line_ur: 'ولادت باسعادت پر خوشیاں مبارک ہوں',
    line_en: 'Joyful Wiladat Mubarak Greetings',
    theme: 'royal-emerald' as EventThemeId,
    motif: 'shamsa' as MotifId,
    shareText: 'A special greeting shared with you with love and duas.',
  });
  const [scratchBusy, setScratchBusy] = useState(false);

  const wiladatEvents = useMemo(
    () =>
      events.filter(
        (e) =>
          e.category === 'Wiladat' &&
          Number(e.hijri_month) >= 2 &&
          Number(e.hijri_month) <= 12,
      ),
    [events],
  );

  const sourceEvent = useMemo<DbEvent | null>(() => {
    if (wiladatEvents.length === 0) return null;
    return wiladatEvents.find((e) => e.id === sourceEventId) ?? wiladatEvents[0];
  }, [wiladatEvents, sourceEventId]);

  const linkSlug = (slugTouched ? customSlug : sourceEvent?.slug ?? customSlug).trim().toLowerCase();
  const linkTitle = (titleTouched ? titleInput : sourceEvent?.title_en ?? titleInput).trim();

  const handlePublishLink = async () => {
    if (busy) return;
    if (!sourceEvent) {
      notify('Choose a Wiladat occasion from the Events Library first.', 'error');
      return;
    }
    if (!isValidSlug(linkSlug)) {
      notify('Slug must be 2–80 characters: lowercase letters, numbers and single hyphens (e.g. special-salam-for-family).', 'error');
      return;
    }
    if (linkTitle.length < 2 || linkTitle.length > 140) {
      notify('Link title must be 2–140 characters.', 'error');
      return;
    }
    setBusy(true);
    try {
      const snap = snapshotFromEvent({ ...draftFromEvent(sourceEvent), slug: linkSlug }, { website, calendar });
      // INSERT only — NEVER upsert on slug (would overwrite visitors' personalized links or admin links silently)
      const { error } = await supabase
        .from('irg_published_greetings')
        .insert({
          slug: linkSlug,
          event_id: sourceEvent.id,
          title: linkTitle,
          snapshot: snap,
          is_published: true,
        });
      if (error) {
        if (error.code === '23505') {
          throw new Error(
            `A link already exists at /letter/${linkSlug} — we never overwrite an existing link (it may belong to a visitor!). Choose a different slug above, or click "Republish" on an existing platform link below to update only its own row.`,
          );
        }
        throw new Error(error.message);
      }
      await reloadLinks();
      notify(`Published brand-new link live at /letter/${linkSlug}.`);
    } catch (err) {
      notify(err instanceof Error ? err.message : String(err), 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleSetPublishedState = async (row: DbPublishedGreeting, nextState: boolean) => {
    try {
      const { error } = await supabase
        .from('irg_published_greetings')
        .update({ is_published: nextState })
        .eq('id', row.id); // Update strictly by row id (never by slug)
      if (error) throw new Error(error.message);
      await reloadLinks();
      notify(
        nextState
          ? `Link /letter/${row.slug} is live again (its snapshot and names are preserved).`
          : `Link /letter/${row.slug} is now unpublished — public visitors will see the unavailable screen.`,
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : String(err), 'error');
    }
  };

  const canRepublishFromLibrary = (row: DbPublishedGreeting): boolean => {
    // Republish ONLY admin/library rows with owner_id IS NULL and no personal names — never touch users' personal letters!
    return row.owner_id == null && !hasPersonalData(row);
  };

  const handleRepublishRow = async (row: DbPublishedGreeting) => {
    if (!canRepublishFromLibrary(row)) {
      notify(
        `Protected letter at /letter/${row.slug} (${row.owner_id ? 'owned by a user account' : 'has personal recipient/sender details'}) — Republish is disabled so personal lines and names are never overwritten.`,
        'info',
      );
      return;
    }
    const src = findSourceForLink(row);
    if (!src) {
      notify('Original library event was deleted — only standalone snapshots stay as they are.', 'error');
      return;
    }
    try {
      const freshSnap = snapshotFromEvent({ ...src, slug: row.slug }, { website, calendar });
      const { error } = await supabase
        .from('irg_published_greetings')
        .update({
          snapshot: freshSnap,
          event_id: src.id,
          title: row.slug === src.slug ? src.title_en.trim().slice(0, 140) : row.title,
          is_published: true,
        })
        .eq('id', row.id); // Update strictly by id — owner_id/recipient_name/sender_name untouched
      if (error) throw new Error(error.message);
      await reloadLinks();
      notify(`Republished platform link /letter/${row.slug} from the latest saved library draft.`);
    } catch (err) {
      notify(err instanceof Error ? err.message : String(err), 'error');
    }
  };

  const handleDeleteRow = async (row: DbPublishedGreeting) => {
    try {
      const { error } = await supabase.from('irg_published_greetings').delete().eq('id', row.id); // Delete by id
      if (error) throw new Error(error.message);
      await reloadLinks();
      notify(`Deleted link /letter/${row.slug}. Any library occasion itself is not deleted.`);
    } catch (err) {
      notify(err instanceof Error ? err.message : String(err), 'error');
    }
  };

  const handleCopy = async (slug: string) => {
    const ok = await copyText(letterAbsoluteUrl(slug));
    if (ok) {
      notify(`Copied ${letterAbsoluteUrl(slug)}`);
    } else {
      notify('Copy failed in this browser — open the link and copy its address bar URL.', 'error');
    }
  };

  const handleWhatsApp = (row: DbPublishedGreeting) => {
    const snap: LetterSnapshot = row.snapshot;
    const origin = window.location.origin;
    const { recipient, sender } = linkNames(row);
    const baseCfg = letterConfigFromSnapshot({ ...snap, slug: row.slug }, origin);
    const cfg: LetterConfig = {
      ...baseCfg,
      shareUrl: letterAbsoluteUrl(row.slug, origin), // clean URL, never includes edit tokens or hash
      recipientName: recipient || undefined,
      senderName: sender || undefined,
      personalLang: snap.personal?.language ?? baseCfg.personalLang,
    };
    shareOnWhatsApp(buildLetterWhatsAppText(cfg));
  };

  const findSourceForLink = (row: DbPublishedGreeting): DbEvent | null => {
    return wiladatEvents.find((e) => e.id === row.event_id) ?? null;
  };

  const handleScratchPublish = async () => {
    const candidate: EventDraft = {
      slug: scratch.slug.trim().toLowerCase(),
      hijri_month: scratch.hijri_month,
      hijri_day: scratch.hijri_day,
      category: 'Wiladat',
      title_en: scratch.titleEn.trim(),
      title_ur: scratch.line_ur.trim(),
      title_ar: scratch.line_ar.trim(),
      line_ar: scratch.line_ar.trim(),
      line_ur: scratch.line_ur.trim(),
      line_en: scratch.line_en.trim(),
      calligraphy_ar: '',
      share_text: scratch.shareText,
      description: 'Custom Wiladat greeting link created from scratch.',
      source_notes: '',
      theme: scratch.theme,
      motif: scratch.motif,
      show_motes: true,
      animation_speed: 1,
      typography: { arScale: 1, urScale: 1, enScale: 1, lineHeightScale: 1 },
      is_enabled: true,
      is_archived: false,
      is_seed: false,
    };
    const errs = validateEventDraft(candidate);
    if (Object.keys(errs).length > 0) {
      notify(`Check custom link fields: ${Object.values(errs)[0]}`, 'error');
      return;
    }
    setScratchBusy(true);
    try {
      const snap = snapshotFromEvent(candidate, { website, calendar });
      // INSERT only — never upsert over an existing link or personal letter
      const { error } = await supabase
        .from('irg_published_greetings')
        .insert({
          slug: candidate.slug,
          event_id: null,
          title: candidate.title_en.slice(0, 140),
          snapshot: snap,
          is_published: true,
        });
      if (error) {
        if (error.code === '23505') {
          throw new Error(`A link already exists at /letter/${candidate.slug} — pick a different slug. Existing links (including users' letters) are never overwritten.`);
        }
        throw new Error(error.message);
      }
      await reloadLinks();
      notify(`Brand-new standalone link published at /letter/${candidate.slug} (not tied to a library row).`);
    } catch (err) {
      notify(err instanceof Error ? err.message : String(err), 'error');
    } finally {
      setScratchBusy(false);
    }
  };

  const memoizedPreviewCfg = useMemo<LetterConfig | null>(() => pendingPreview, [pendingPreview]);

  const shownLinks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return links.filter((l) => {
      if (linkFilter === 'live' && !l.is_published) return false;
      if (linkFilter === 'hidden' && l.is_published) return false;
      if (linkFilter === 'users' && !(l.owner_id || hasPersonalData(l))) return false;
      if (linkFilter === 'platform' && (l.owner_id || hasPersonalData(l))) return false;

      if (q) {
        const { recipient, sender } = linkNames(l);
        const hay = [
          l.slug,
          l.title,
          l.recipient_name || '',
          l.sender_name || '',
          recipient,
          sender,
          l.owner_id || '',
          l.snapshot?.lineAr || '',
          l.snapshot?.lineUr || '',
          l.snapshot?.lineEn || '',
          l.is_published ? 'live published' : 'unpublished hidden',
          l.owner_id ? 'user' : 'platform',
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [links, linkFilter, search]);

  return (
    <section className="irg-module" data-testid="module-links">
      <div className="irg-section-head">
        <div>
          <h2>Publish &amp; Links</h2>
          <p className="irg-muted">
            Publish frozen Wiladat snapshots to permanent <code>/letter/:slug</code> URLs. All links are listed here — platform links and visitor-personalized links (with recipient &amp; sender names and <code>owner_id</code>). Publishing inserts a brand-new row only: it never overwrites an existing link at the same slug. Republish works only on platform/library links where <code>owner_id</code> is null.
          </p>
        </div>
        <button type="button" className="irg-btn irg-btn-outline irg-btn-small" onClick={() => void reloadLinks()}>
          Refresh links
        </button>
      </div>

      <div className="irg-card">
        <div className="irg-card-head">
          <h3>Publish a new link from an occasion (standard or custom slug)</h3>
        </div>
        <div className="irg-grid-3">
          <label className="irg-field">
            <span>Occasion from Events Library</span>
            <select
              className="irg-select"
              value={sourceEvent?.id ?? ''}
              onChange={(e) => {
                setSourceEventId(e.target.value);
                const ev = wiladatEvents.find((x) => x.id === e.target.value);
                if (ev) {
                  setCustomSlug(ev.slug);
                  setSlugTouched(true);
                  setTitleInput(ev.title_en);
                  setTitleTouched(true);
                }
              }}
              data-testid="pub-source-event"
            >
              {wiladatEvents.map((ev) => (
                <option key={ev.id} value={ev.id}>
                  {ev.hijri_day} {HIJRI_MONTH_NAMES[Number(ev.hijri_month) - 1]} — {ev.title_en} ({ev.slug})
                </option>
              ))}
            </select>
          </label>
          <label className="irg-field">
            <span>New link slug (must not already exist)</span>
            <input
              type="text"
              dir="ltr"
              className="irg-input irg-mono"
              value={linkSlug}
              onChange={(e) => {
                setCustomSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''));
                setSlugTouched(true);
              }}
              placeholder="e.g. wiladat-mubarak-family-1448"
              data-testid="pub-custom-slug"
            />
            <small className="irg-help">Lowercase letters, numbers and single hyphens (2–80 chars). Live at <code>/letter/{linkSlug || 'slug'}</code>.</small>
          </label>
          <label className="irg-field">
            <span>Link label (title)</span>
            <input
              type="text"
              className="irg-input"
              value={linkTitle}
              onChange={(e) => {
                setTitleInput(e.target.value);
                setTitleTouched(true);
              }}
              placeholder="Title for the links table"
              data-testid="pub-link-title"
            />
          </label>
        </div>

        {sourceEvent && (
          <div className="irg-snap-preview-box" data-testid="pub-snapshot-preview">
            <div className="irg-small-text irg-muted">Lines to be frozen into this snapshot (from latest saved library version of <code>{sourceEvent.slug}</code>):</div>
            <div dir="rtl" lang="ar" className="irg-prev-line irg-font-ar">{sourceEvent.line_ar}</div>
            <div dir="rtl" lang="ur" className="irg-prev-line irg-font-ur">{sourceEvent.line_ur}</div>
            <div dir="ltr" lang="en" className="irg-prev-line irg-font-en">{sourceEvent.line_en}</div>
          </div>
        )}

        <div className="irg-btn-row">
          <button type="button" className="irg-btn irg-btn-primary" disabled={busy} onClick={() => void handlePublishLink()} data-testid="pub-create-btn">
            {busy ? 'Publishing…' : 'Publish new link (insert)'}
          </button>
          <button
            type="button"
            className="irg-btn irg-btn-gold"
            onClick={() => {
              if (!sourceEvent || !linkSlug) return;
              const snap = snapshotFromEvent({ ...draftFromEvent(sourceEvent), slug: linkSlug }, { website, calendar });
              const baseCfg = letterConfigFromSnapshot({ ...snap, slug: linkSlug }, window.location.origin);
              setPendingPreview(baseCfg);
              setPreviewKey((k) => k + 1);
              setPreviewOpen(true);
            }}
            data-testid="pub-preview-btn"
          >
            Preview this snapshot in ShareStudio
          </button>
        </div>
      </div>

      <div className="irg-card">
        <div className="irg-card-head">
          <h3>Publish a brand-new custom link from scratch</h3>
          <span className="irg-muted">Creates a standalone Wiladat link without adding a row to Events Library</span>
        </div>
        <div className="irg-grid-3">
          <label className="irg-field">
            <span>Link slug</span>
            <div className="irg-slug-row">
              <input
                type="text"
                className="irg-input irg-mono"
                dir="ltr"
                value={scratch.slug}
                onChange={(e) => setScratch({ ...scratch, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '') })}
                data-testid="scratch-slug"
              />
              <button type="button" className="irg-btn irg-btn-outline irg-btn-small" onClick={() => setScratch({ ...scratch, slug: slugify(scratch.titleEn) })}>
                Slugify
              </button>
            </div>
          </label>
          <label className="irg-field">
            <span>English title</span>
            <input type="text" className="irg-input" value={scratch.titleEn} onChange={(e) => setScratch({ ...scratch, titleEn: e.target.value })} data-testid="scratch-title" />
          </label>
          <label className="irg-field">
            <span>Category</span>
            <select className="irg-select" value="Wiladat" onChange={() => setScratch({ ...scratch, category: 'Wiladat' })}>
              <option value="Wiladat">Wiladat</option>
            </select>
          </label>
        </div>
        <label className="irg-field">
          <span>Arabic line (4–56, script only)</span>
          <input type="text" dir="rtl" lang="ar" className="irg-input irg-font-ar" value={scratch.line_ar} onChange={(e) => setScratch({ ...scratch, line_ar: e.target.value })} data-testid="scratch-line-ar" />
        </label>
        <label className="irg-field">
          <span>Urdu line (6–62, script only)</span>
          <input type="text" dir="rtl" lang="ur" className="irg-input irg-font-ur" value={scratch.line_ur} onChange={(e) => setScratch({ ...scratch, line_ur: e.target.value })} data-testid="scratch-line-ur" />
        </label>
        <label className="irg-field">
          <span>English line (8–64)</span>
          <input type="text" dir="ltr" className="irg-input irg-font-en" value={scratch.line_en} onChange={(e) => setScratch({ ...scratch, line_en: e.target.value })} data-testid="scratch-line-en" />
        </label>
        <div className="irg-grid-4">
          <label className="irg-field">
            <span>Hijri month (2–12)</span>
            <select className="irg-select" value={scratch.hijri_month} onChange={(e) => setScratch({ ...scratch, hijri_month: Number(e.target.value) })} data-testid="scratch-month">
              {HIJRI_MONTH_NAMES.slice(1).map((m, i) => <option key={m} value={i + 2}>{m} ({i + 2})</option>)}
            </select>
          </label>
          <label className="irg-field">
            <span>Hijri day</span>
            <input type="number" min={1} max={30} className="irg-input" value={scratch.hijri_day} onChange={(e) => setScratch({ ...scratch, hijri_day: Number(e.target.value) })} />
          </label>
          <label className="irg-field">
            <span>Theme</span>
            <select className="irg-select" value={scratch.theme} onChange={(e) => setScratch({ ...scratch, theme: e.target.value as EventThemeId })}>
              {EVENT_THEME_LIST.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
            </select>
          </label>
          <label className="irg-field">
            <span>Motif</span>
            <select className="irg-select" value={scratch.motif} onChange={(e) => setScratch({ ...scratch, motif: e.target.value as MotifId })}>
              {MOTIF_LIST.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
            </select>
          </label>
        </div>
        <div className="irg-swatch-strip">
          {EVENT_THEME_LIST.map((t) => (
            <button
              key={t.id}
              type="button"
              title={t.label}
              onClick={() => setScratch({ ...scratch, theme: t.id })}
              className={`irg-swatch-chip${scratch.theme === t.id ? ' is-active' : ''}`}
              style={{ background: THEMES_SWATCH_PREVIEW[t.id].innerCss }}
            />
          ))}
        </div>
        <label className="irg-field">
          <span>Optional personal note for WhatsApp shares</span>
          <input type="text" className="irg-input" value={scratch.shareText} onChange={(e) => setScratch({ ...scratch, shareText: e.target.value })} />
        </label>
        <button type="button" className="irg-btn irg-btn-primary" disabled={scratchBusy} onClick={() => void handleScratchPublish()} data-testid="scratch-publish-btn">
          {scratchBusy ? 'Publishing…' : 'Publish custom link from scratch'}
        </button>
      </div>

      <div className="irg-card">
        <div className="irg-card-head">
          <h3>All link records ({links.length})</h3>
          <div className="irg-inline-filters" style={{ flexWrap: 'wrap' }}>
            <input
              type="search"
              className="irg-input irg-input-sm"
              placeholder="Search slug, title, recipient or sender…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Filter links"
              data-testid="links-search"
            />
            <select
              className="irg-select irg-select-sm"
              value={linkFilter}
              onChange={(e) => setLinkFilter(e.target.value as LinkFilterMode)}
              aria-label="Filter published status"
              data-testid="links-status-filter"
            >
              <option value="all">All links — live, unpublished &amp; user ({links.length})</option>
              <option value="live">Live only</option>
              <option value="hidden">Unpublished only</option>
              <option value="users">User / personalized letters</option>
              <option value="platform">Platform / library links (no personal data)</option>
            </select>
          </div>
        </div>

        <p className="irg-muted irg-small-text" style={{ marginTop: 0 }}>
          Showing {shownLinks.length} of {links.length} link records (all rows from <code>irg_published_greetings</code>, including unpublished and visitor-owned letters — admin RLS).
        </p>

        <div className="irg-links-list">
          {shownLinks.map((row) => {
            const src = findSourceForLink(row);
            const differs = src ? snapshotDiffersFromEvent(row.snapshot, src) : false;
            const { recipient, sender } = linkNames(row);
            const republishAllowed = canRepublishFromLibrary(row) && Boolean(src);
            return (
              <div
                key={row.id}
                className={`irg-link-row${row.is_published ? '' : ' is-unpublished'}`}
                data-link-slug={row.slug}
                data-row-id={row.id}
                data-owner-id={row.owner_id ?? ''}
                data-recipient={recipient}
                data-sender={sender}
              >
                <div className="irg-link-main">
                  <div className="irg-link-topline">
                    <code className="irg-link-code">/letter/{row.slug}</code>
                    {row.is_published ? (
                      <span className="irg-chip irg-chip-green" data-status="live">Live</span>
                    ) : (
                      <span className="irg-chip irg-chip-muted" data-status="unpublished">Unpublished</span>
                    )}
                    {row.owner_id ? (
                      <span className="irg-chip irg-chip-gold" data-user-owned="true">
                        User letter · owner {row.owner_id.slice(0, 8)}…
                      </span>
                    ) : (
                      <span className="irg-chip irg-chip-soft" data-user-owned="false">Ownerless / platform</span>
                    )}
                    {src ? (
                      differs ? (
                        <span className="irg-chip irg-chip-amber" data-frozen="differs">Draft edited · snapshot frozen</span>
                      ) : (
                        <span className="irg-chip irg-chip-soft">Snapshot up to date</span>
                      )
                    ) : (
                      <span className="irg-chip irg-chip-soft">Standalone snapshot</span>
                    )}
                  </div>
                  <div className="irg-strong">{row.title}</div>
                  {(recipient || sender || row.recipient_name || row.sender_name) && (
                    <div className="irg-small-text" data-testid={`link-names-${row.slug}`} style={{ margin: '4px 0', color: '#f3d98b' }}>
                      {recipient && <span>For: <strong>{recipient}</strong></span>}
                      {recipient && sender && <span> · </span>}
                      {sender && <span>From: <strong>{sender}</strong></span>}
                    </div>
                  )}
                  <div className="irg-mini-lines">
                    <span dir="rtl" lang="ar" className="irg-font-ar">{row.snapshot?.lineAr}</span>
                    <span dir="rtl" lang="ur" className="irg-font-ur">{row.snapshot?.lineUr}</span>
                    <span dir="ltr" lang="en" className="irg-font-en">{row.snapshot?.lineEn}</span>
                  </div>
                </div>
                <div className="irg-link-actions">
                  <a href={`/letter/${encodeURIComponent(row.slug)}`} target="_blank" rel="noopener noreferrer" className="irg-btn irg-btn-small irg-btn-outline">
                    Open ↗
                  </a>
                  <button type="button" className="irg-btn irg-btn-small irg-btn-outline" onClick={() => void handleCopy(row.slug)}>
                    Copy link
                  </button>
                  <button type="button" className="irg-btn irg-btn-small irg-btn-wa" data-wa-slug={row.slug} onClick={() => handleWhatsApp(row)}>
                    WhatsApp
                  </button>
                  <button
                    type="button"
                    className="irg-btn irg-btn-small irg-btn-primary"
                    disabled={!republishAllowed}
                    title={
                      republishAllowed
                        ? 'Replace snapshot with latest saved library draft and set live (admin/library rows only)'
                        : row.owner_id || hasPersonalData(row)
                          ? 'Protected personal/user letter — Republish only works on ownerless admin/library rows without personal data'
                          : 'Standalone link without a matching library occasion row'
                    }
                    onClick={() => void handleRepublishRow(row)}
                    data-republish-slug={row.slug}
                  >
                    Republish
                  </button>
                  {row.is_published ? (
                    <button type="button" className="irg-btn irg-btn-small irg-btn-outline" onClick={() => void handleSetPublishedState(row, false)} data-unpublish-slug={row.slug}>
                      Unpublish
                    </button>
                  ) : (
                    <button type="button" className="irg-btn irg-btn-small irg-btn-outline" onClick={() => void handleSetPublishedState(row, true)} data-restore-slug={row.slug}>
                      Set live again
                    </button>
                  )}
                  <ConfirmButton label="Delete link" confirmLabel="Confirm delete" onConfirm={() => handleDeleteRow(row)} testId={`delete-link-${row.slug}`} />
                </div>
              </div>
            );
          })}
          {shownLinks.length === 0 && <p className="irg-muted">No link records match.</p>}
        </div>
        <p className="irg-muted irg-mt-sm irg-small-text">
          Republish replaces a platform/library link’s frozen snapshot with the current saved draft in Events Library — and only when <code>owner_id</code> is null with no personal names, never touching user-owned letters. Unpublish, Restore and Delete always act on that exact row by its <code>id</code>. WhatsApp shares include clean <code>/letter/{'{slug}'}</code> links (no keys or hashes).
        </p>
      </div>

      {previewOpen && memoizedPreviewCfg && (
        <ShareStudio key={previewKey} open={true} initialLang="en" onClose={closePreview} letterConfig={memoizedPreviewCfg} />
      )}
    </section>
  );
}
