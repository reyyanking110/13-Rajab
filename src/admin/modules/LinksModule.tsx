import { useCallback, useMemo, useState } from 'react';
import { supabase } from '../../lib/supabase';
import {
  EVENT_CATEGORIES,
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

export function LinksModule() {
  const { events, links, website, calendar, reloadLinks, notify } = useAdmin();

  const [sourceEventId, setSourceEventId] = useState('');
  const [customSlug, setCustomSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [titleInput, setTitleInput] = useState('');
  const [titleTouched, setTitleTouched] = useState(false);
  const [linkFilter, setLinkFilter] = useState<'all' | 'live' | 'hidden'>('all');
  const [search, setSearch] = useState('');
  const [busy, setBusy] = useState(false);

  const [previewKey, setPreviewKey] = useState(0);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [pendingPreview, setPendingPreview] = useState<LetterConfig | null>(null);
  const closePreview = useCallback(() => setPreviewOpen(false), []);

  // Brand-new standalone custom link draft (from scratch, not stored in irg_events)
  const [scratch, setScratch] = useState({
    slug: 'special-dua-salam',
    titleEn: 'A Special Du\'a & Salamat Message',
    category: 'Islamic Occasion' as EventCategory,
    hijri_month: 7,
    hijri_day: 13,
    line_ar: 'اللَّهُمَّ أَلِفْ بَيْنَ قُلُوبِنَا بِالْمَوَدَّةِ',
    line_ur: 'اللہم ہمارے دلوں میں محبت اور اتحاد پیدا فرما',
    line_en: 'May peace and light fill your home always',
    theme: 'royal-emerald' as EventThemeId,
    motif: 'shamsa' as MotifId,
    shareText: 'A special greeting shared with you with love and duas.',
  });
  const [scratchBusy, setScratchBusy] = useState(false);

  const sourceEvent = useMemo<DbEvent | null>(() => {
    if (events.length === 0) return null;
    return events.find((e) => e.id === sourceEventId) ?? events.find((e) => e.slug === '13-rajab') ?? events[0];
  }, [events, sourceEventId]);

  const linkSlug = (slugTouched ? customSlug : sourceEvent?.slug ?? customSlug).trim().toLowerCase();
  const linkTitle = (titleTouched ? titleInput : sourceEvent?.title_en ?? titleInput).trim();

  const handlePublishLink = async () => {
    if (busy) return;
    if (!sourceEvent) {
      notify('Choose an occasion from the Events Library first.', 'error');
      return;
    }
    if (!isValidSlug(linkSlug)) {
      notify('Slug must be 2–80 characters: lowercase letters, numbers and single hyphens (e.g. mola-ali-13-rajab).', 'error');
      return;
    }
    if (linkTitle.length < 2 || linkTitle.length > 140) {
      notify('Link title must be 2–140 characters.', 'error');
      return;
    }
    setBusy(true);
    try {
      const snap = snapshotFromEvent({ ...draftFromEvent(sourceEvent), slug: linkSlug }, { website, calendar });
      const { error } = await supabase
        .from('irg_published_greetings')
        .upsert(
          {
            slug: linkSlug,
            event_id: sourceEvent.id,
            title: linkTitle,
            snapshot: snap,
            is_published: true,
          },
          { onConflict: 'slug' },
        );
      if (error) throw new Error(error.message);
      await reloadLinks();
      notify(`Published and live at /letter/${linkSlug}. Visitors only ever see this frozen snapshot until you Republish.`);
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
        .eq('id', row.id);
      if (error) throw new Error(error.message);
      await reloadLinks();
      notify(
        nextState
          ? `Link /letter/${row.slug} is live again (its existing snapshot is preserved).`
          : `Link /letter/${row.slug} is now unpublished — public visitors will see the unavailable screen.`,
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : String(err), 'error');
    }
  };

  const handleRepublishRow = async (row: DbPublishedGreeting) => {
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
        .eq('id', row.id);
      if (error) throw new Error(error.message);
      await reloadLinks();
      notify(`Republished /letter/${row.slug} from the latest saved library draft — live snapshot updated.`);
    } catch (err) {
      notify(err instanceof Error ? err.message : String(err), 'error');
    }
  };

  const handleDeleteRow = async (row: DbPublishedGreeting) => {
    try {
      const { error } = await supabase.from('irg_published_greetings').delete().eq('id', row.id);
      if (error) throw new Error(error.message);
      await reloadLinks();
      notify(`Deleted link /letter/${row.slug}. The library event itself is not deleted.`);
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
    const cfg = letterConfigFromSnapshot({ ...snap, slug: row.slug }, origin);
    shareOnWhatsApp(buildLetterWhatsAppText(cfg));
  };

  const findSourceForLink = (row: DbPublishedGreeting): DbEvent | null => {
    return events.find((e) => e.id === row.event_id) ?? null;
  };

  const handleScratchPublish = async () => {
    const candidate: EventDraft = {
      slug: scratch.slug.trim().toLowerCase(),
      hijri_month: scratch.hijri_month,
      hijri_day: scratch.hijri_day,
      category: scratch.category,
      title_en: scratch.titleEn.trim(),
      title_ur: scratch.line_ur.trim(),
      title_ar: scratch.line_ar.trim(),
      line_ar: scratch.line_ar.trim(),
      line_ur: scratch.line_ur.trim(),
      line_en: scratch.line_en.trim(),
      calligraphy_ar: '',
      share_text: scratch.shareText,
      description: 'Custom greeting link created from scratch.',
      source_notes: '',
      theme: scratch.theme,
      motif: scratch.motif,
      show_motes: true,
      animation_speed: 1,
      typography: { arScale: 1, urScale: 1, enScale: 1, lineHeightScale: 1 },
      is_enabled: true,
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
      const { error } = await supabase
        .from('irg_published_greetings')
        .upsert(
          {
            slug: candidate.slug,
            event_id: null,
            title: candidate.title_en.slice(0, 140),
            snapshot: snap,
            is_published: true,
          },
          { onConflict: 'slug' },
        );
      if (error) throw new Error(error.message);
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
      if (q && !`${l.slug} ${l.title}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [links, linkFilter, search]);

  return (
    <section className="irg-module" data-testid="module-links">
      <div className="irg-section-head">
        <div>
          <h2>Publish &amp; Links</h2>
          <p className="irg-muted">
            Publish frozen snapshots to permanent <code>/letter/:slug</code> URLs — standard occasion slugs, custom slugs from an event, or brand-new standalone links from scratch. Public pages read only <code>irg_published_greetings</code> where <code>is_published = true</code>.
          </p>
        </div>
        <button type="button" className="irg-btn irg-btn-outline irg-btn-small" onClick={() => void reloadLinks()}>
          Refresh links
        </button>
      </div>

      <div className="irg-card">
        <div className="irg-card-head">
          <h3>Publish from an event (standard or custom slug)</h3>
        </div>
        <div className="irg-grid-3">
          <label className="irg-field">
            <span>Occasion from Events Library</span>
            <select
              className="irg-select"
              value={sourceEvent?.id ?? ''}
              onChange={(e) => {
                setSourceEventId(e.target.value);
                const ev = events.find((x) => x.id === e.target.value);
                if (ev) {
                  setCustomSlug(ev.slug);
                  setSlugTouched(true);
                  setTitleInput(ev.title_en);
                  setTitleTouched(true);
                }
              }}
              data-testid="pub-source-event"
            >
              {events.map((ev) => (
                <option key={ev.id} value={ev.id}>
                  {ev.hijri_day} {HIJRI_MONTH_NAMES[ev.hijri_month - 1]} — {ev.title_en} ({ev.slug})
                </option>
              ))}
            </select>
          </label>
          <label className="irg-field">
            <span>Standard or custom link slug</span>
            <input
              type="text"
              dir="ltr"
              className="irg-input irg-mono"
              value={linkSlug}
              onChange={(e) => {
                setCustomSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''));
                setSlugTouched(true);
              }}
              placeholder="e.g. 13-rajab or special-salam-for-friends"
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
            {busy ? 'Publishing…' : 'Publish link (freeze current draft)'}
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
          <span className="irg-muted">Creates a standalone link without adding a row to Events Library</span>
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
            <select className="irg-select" value={scratch.category} onChange={(e) => setScratch({ ...scratch, category: e.target.value as EventCategory })}>
              {EVENT_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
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
            <span>Hijri month</span>
            <select className="irg-select" value={scratch.hijri_month} onChange={(e) => setScratch({ ...scratch, hijri_month: Number(e.target.value) })}>
              {HIJRI_MONTH_NAMES.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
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
          <h3>Published link records ({links.length})</h3>
          <div className="irg-inline-filters">
            <input type="search" className="irg-input irg-input-sm" placeholder="Filter by slug or title…" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Filter links" />
            <select className="irg-select irg-select-sm" value={linkFilter} onChange={(e) => setLinkFilter(e.target.value as 'all' | 'live' | 'hidden')} aria-label="Filter published status">
              <option value="all">All ({links.length})</option>
              <option value="live">Live only</option>
              <option value="hidden">Unpublished only</option>
            </select>
          </div>
        </div>

        <div className="irg-links-list">
          {shownLinks.map((row) => {
            const src = findSourceForLink(row);
            const differs = src ? snapshotDiffersFromEvent(row.snapshot, src) : false;
            return (
              <div key={row.id} className={`irg-link-row${row.is_published ? '' : ' is-unpublished'}`} data-link-slug={row.slug}>
                <div className="irg-link-main">
                  <div className="irg-link-topline">
                    <code className="irg-link-code">/letter/{row.slug}</code>
                    {row.is_published ? (
                      <span className="irg-chip irg-chip-green" data-status="live">Live</span>
                    ) : (
                      <span className="irg-chip irg-chip-muted" data-status="unpublished">Unpublished</span>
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
                    disabled={!src}
                    title={src ? 'Replace snapshot with latest saved draft and set live' : 'Standalone link without library row'}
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
          Republish replaces a link’s frozen snapshot with the current saved draft in Events Library. Editing drafts alone never changes what visitors see. WhatsApp shares include the frozen letter lines, personal note/footer and the exact <code>/letter/{'{slug}'}</code> link.
        </p>
      </div>

      {previewOpen && memoizedPreviewCfg && (
        <ShareStudio key={previewKey} open={true} initialLang="en" onClose={closePreview} letterConfig={memoizedPreviewCfg} />
      )}
    </section>
  );
}
