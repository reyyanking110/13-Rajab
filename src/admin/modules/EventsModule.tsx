import { useEffect, useMemo, useRef, useState } from 'react';
import { supabase } from '../../lib/supabase';
import {
  EVENT_THEME_LIST,
  HIJRI_MONTH_NAMES,
  MOTIF_LIST,
  TYPOGRAPHY_MAX,
  TYPOGRAPHY_MIN,
  hijriMonthName,
  normalizeTypography,
  slugify,
  validateEventDraft,
  type DbEvent,
  type EventDraft,
  type EventThemeId,
  type MotifId,
  type TypographyConfig,
} from '../../types/platform';
import { formatNextExpectedDate, MOON_SIGHTING_NOTE } from '../../lib/hijri';
import { letterAbsoluteUrl } from '../../lib/snapshot';
import { useAdmin } from '../context';
import {
  buildEventWritePayload,
  draftFromEvent,
  emptyEventDraft,
  fontSubsetHint,
  snapshotFromDraftWithSettings,
} from '../helpers';
import { ConfirmButton, useDraftPreview } from '../ui';
import { THEMES_SWATCH_PREVIEW } from './swatches';

export function EventsModule() {
  const {
    events,
    templates,
    links,
    calendar,
    website,
    typography,
    animation,
    setDraftPrefill,
    draftPrefill,
    reloadEvents,
    reloadLinks,
    notify,
  } = useAdmin();

  const [draft, setDraft] = useState<EventDraft>(() => emptyEventDraft(typography, animation));
  const [isNewDraft, setIsNewDraft] = useState(true);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [showErrors, setShowErrors] = useState(false);
  const [busy, setBusy] = useState(false);

  const [search, setSearch] = useState('');
  const [monthFilter, setMonthFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [templateToApply, setTemplateToApply] = useState('');

  const initializedRef = useRef(false);
  const { previewEl, showPreview } = useDraftPreview(draft, website);

  useEffect(() => {
    if (initializedRef.current) return;
    if (events.length === 0) return;
    initializedRef.current = true;
    const initial = events.find((e) => e.slug === '13-rajab') ?? events[0];
    setDraft(draftFromEvent(initial));
    setIsNewDraft(false);
  }, [events]);

  // Consume prefilled drafts coming from Templates ("Use template") or Links
  useEffect(() => {
    if (!draftPrefill) return;
    setDraft({ ...draftPrefill, id: undefined });
    setIsNewDraft(true);
    setErrors({});
    setShowErrors(false);
    initializedRef.current = true;
    setDraftPrefill(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [draftPrefill, setDraftPrefill]);

  const publishedSlugs = useMemo(
    () => new Set(links.filter((l) => l.is_published).map((l) => l.slug)),
    [links],
  );
  const allLinkSlugs = useMemo(() => new Set(links.map((l) => l.slug)), [links]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return events.filter((ev) => {
      if (ev.category !== 'Wiladat' || Number(ev.hijri_month) < 2 || Number(ev.hijri_month) > 12) return false;
      if (monthFilter !== 'all' && Number(ev.hijri_month) !== Number(monthFilter)) return false;
      if (statusFilter === 'enabled' && (!ev.is_enabled || ev.is_archived)) return false;
      if (statusFilter === 'disabled' && (ev.is_enabled || ev.is_archived)) return false;
      if (statusFilter === 'archived' && !ev.is_archived) return false;
      if (statusFilter === 'live-public' && (!ev.is_enabled || ev.is_archived)) return false;
      if (statusFilter === 'published' && !publishedSlugs.has(ev.slug)) return false;
      if (statusFilter === 'unpublished' && allLinkSlugs.has(ev.slug) && !publishedSlugs.has(ev.slug)) return false;
      if (statusFilter === 'no-link' && allLinkSlugs.has(ev.slug)) return false;
      if (q) {
        const hay = `${ev.title_en} ${ev.slug} ${ev.line_en} ${ev.category} ${ev.title_ur}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [events, search, monthFilter, statusFilter, publishedSlugs, allLinkSlugs]);

  const nextOcc = useMemo(
    () => formatNextExpectedDate(Number(draft.hijri_month), Number(draft.hijri_day), calendar),
    [draft.hijri_month, draft.hijri_day, calendar],
  );

  const liveLinkForDraft = useMemo(
    () => links.find((l) => l.slug === draft.slug.trim() && l.is_published) ?? null,
    [links, draft.slug],
  );

  const updateField = <K extends keyof EventDraft>(key: K, value: EventDraft[K]) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
  };

  const updateTypo = (key: keyof TypographyConfig, val: number) => {
    const next = normalizeTypography({ ...(draft.typography ?? {}), [key]: val });
    updateField('typography', next);
  };

  const selectEvent = (ev: DbEvent) => {
    setDraft(draftFromEvent(ev));
    setIsNewDraft(false);
    setErrors({});
    setShowErrors(false);
  };

  const quickToggleEnabled = async (ev: DbEvent) => {
    const nextState = !ev.is_enabled;
    const patch: Record<string, unknown> = nextState
      ? { is_enabled: true, is_archived: false }
      : { is_enabled: false };
    try {
      const { error } = await supabase.from('irg_events').update(patch).eq('id', ev.id);
      if (error) throw new Error(error.message);
      if (draft.id === ev.id) setDraft((prev) => ({ ...prev, ...patch }));
      await reloadEvents();
      notify(`"${ev.title_en}" is now ${nextState ? 'enabled and visible on the public homepage' : 'disabled in the library'}.`);
    } catch (err) {
      notify(err instanceof Error ? err.message : String(err), 'error');
    }
  };

  const toggleArchiveEvent = async (ev: DbEvent) => {
    const archiving = !ev.is_archived;
    const patch = archiving
      ? { is_enabled: false, is_archived: true }
      : { is_archived: false, is_enabled: true };
    try {
      const { error } = await supabase.from('irg_events').update(patch).eq('id', ev.id);
      if (error) throw new Error(error.message);
      if (draft.id === ev.id) {
        setDraft((prev) => ({ ...prev, ...patch }));
      }
      await reloadEvents();
      notify(
        archiving
          ? `Archived "${ev.title_en}" (is_enabled = false, is_archived = true) — hidden from the homepage and /create.`
          : `Restored "${ev.title_en}" from archive — enabled and available again.`,
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : String(err), 'error');
    }
  };

  const startNewEvent = () => {
    setDraft(emptyEventDraft(typography, animation));
    setIsNewDraft(true);
    setErrors({});
    setShowErrors(false);
  };

  const duplicateDraft = () => {
    const base = slugify(`${draft.slug || draft.title_en || 'event'}-custom`).slice(0, 60) || 'custom-event';
    const used = new Set(events.map((e) => e.slug));
    let s = base;
    let n = 2;
    while (used.has(s)) {
      s = `${base}-${n}`;
      n += 1;
    }
    const copy: EventDraft = {
      ...draft,
      id: undefined,
      slug: s,
      is_seed: false,
      title_en: `${draft.title_en.replace(/ \(Copy\)$/, '')} (${draft.hijri_day} ${hijriMonthName(Number(draft.hijri_month))})`.slice(0, 120),
    };
    setDraft(copy);
    setIsNewDraft(true);
    setErrors({});
    setShowErrors(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    notify(`Duplicated draft with new link slug "${s}" — click Save to add it to the library.`, 'info');
  };

  const applyTemplateToCurrentDraft = () => {
    const tpl = templates.find((t) => t.id === templateToApply);
    if (!tpl) return;
    setDraft((prev) => ({
      ...prev,
      category: 'Wiladat',
      line_ar: tpl.line_ar,
      line_ur: tpl.line_ur,
      line_en: tpl.line_en,
      calligraphy_ar: tpl.calligraphy_ar,
      share_text: tpl.share_text,
      theme: tpl.theme,
      motif: tpl.motif,
      show_motes: tpl.show_motes,
      animation_speed: Number(tpl.animation_speed),
      typography: normalizeTypography(tpl.typography),
    }));
    setTemplateToApply('');
    notify(`Applied "${tpl.name}" styling and lines to the current draft (title & Hijri date kept).`, 'info');
  };

  const persistEventDraft = async (): Promise<DbEvent | null> => {
    const v = validateEventDraft(draft);
    setErrors(v);
    setShowErrors(Object.keys(v).length > 0);
    if (Object.keys(v).length > 0) {
      notify(`Please fix ${Object.keys(v).length} validation issue(s) highlighted in the form before saving.`, 'error');
      return null;
    }

    const full = buildEventWritePayload(draft);
    const cols: Record<string, unknown> = { ...full };
    delete cols.is_seed;

    if (!isNewDraft && draft.id) {
      const { data, error } = await supabase
        .from('irg_events')
        .update(cols)
        .eq('id', draft.id)
        .select('*')
        .single();
      if (error) throw new Error(error.message);
      const row = data as DbEvent;
      setDraft(draftFromEvent(row));
      await reloadEvents();
      return row;
    }

    const { data, error } = await supabase
      .from('irg_events')
      .insert({ ...cols, is_seed: false })
      .select('*')
      .single();
    if (error) {
      if (error.code === '23505') throw new Error(`Link slug "${cols.slug}" is already used by another event. Choose a unique slug (or use Duplicate).`);
      throw new Error(error.message);
    }
    const row = data as DbEvent;
    setDraft(draftFromEvent(row));
    setIsNewDraft(false);
    await reloadEvents();
    return row;
  };

  const handleSaveOnly = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const row = await persistEventDraft();
      if (row) {
        notify(`Saved "${row.title_en}" to the Events Library (${row.hijri_day} ${hijriMonthName(row.hijri_month)}). Live published snapshots are unchanged until you republish.`);
      }
    } catch (err) {
      notify(err instanceof Error ? err.message : String(err), 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveAndPublish = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const row = await persistEventDraft();
      if (!row) return;

      // Publishing a Wiladat occasion explicitly enables it and clears archive status
      // in Events Library so public RLS (`category='Wiladat' AND is_enabled AND NOT is_archived`) shows it.
      const { data: enabledRow, error: enableErr } = await supabase
        .from('irg_events')
        .update({ is_enabled: true, is_archived: false })
        .eq('id', row.id)
        .select('*')
        .single();
      if (enableErr) throw new Error(enableErr.message);
      const activeEvent = (enabledRow as DbEvent | null) ?? row;
      const cleanDraft = draftFromEvent(activeEvent);
      setDraft(cleanDraft);
      setIsNewDraft(false);

      const snap = snapshotFromDraftWithSettings(cleanDraft, activeEvent.slug, { website, calendar, animation });
      const title = activeEvent.title_en.trim().slice(0, 140);
      // INSERT only — never upsert on slug, so visitors' personalized letters on the same slug are NEVER clobbered.
      const { error } = await supabase
        .from('irg_published_greetings')
        .insert({
          slug: activeEvent.slug,
          event_id: activeEvent.id,
          title,
          snapshot: snap,
          is_published: true,
        });

      await Promise.all([reloadEvents(), reloadLinks()]);

      if (error) {
        if (error.code === '23505') {
          notify(
            `"${activeEvent.title_en}" is enabled & visible in the Wiladat occasions library, but /letter/${activeEvent.slug} already has a link record — it was NOT overwritten (it may belong to a user!). Open Publish & Links to Republish an admin link or choose a different slug.`,
            'info',
          );
          return;
        }
        throw new Error(`Publish failed: ${error.message}`);
      }
      notify(`Published at /letter/${activeEvent.slug} and enabled in library (is_enabled = true, is_archived = false).`);
    } catch (err) {
      notify(err instanceof Error ? err.message : String(err), 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteEvent = async () => {
    if (!draft.id) return;
    try {
      const { error } = await supabase.from('irg_events').delete().eq('id', draft.id);
      if (error) throw new Error(error.message);
      await reloadEvents();
      notify(`Deleted "${draft.title_en}" from Events Library. Any already-published snapshot links remain intact with event link detached.`);
      startNewEvent();
    } catch (err) {
      notify(err instanceof Error ? err.message : String(err), 'error');
    }
  };

  const arFontHint = fontSubsetHint(draft.line_ar);
  const urFontHint = fontSubsetHint(draft.line_ur);
  const calFontHint = draft.calligraphy_ar ? fontSubsetHint(draft.calligraphy_ar) : null;

  return (
    <section className="irg-module" data-testid="module-events">
      <div className="irg-section-head">
        <div>
          <h2>Wiladat Events Library</h2>
          <p className="irg-muted">
            Edit joyful Wiladat occasions across Hijri months 2–12 (Safar to Zilhajj). Public visitors see an occasion only when it is enabled and not archived. Dates are Hijri month &amp; day — Gregorian dates are computed from calendar settings, never fixed.
          </p>
        </div>
        <button type="button" className="irg-btn irg-btn-primary" onClick={startNewEvent} data-testid="ev-new-btn">
          + New event
        </button>
      </div>

      <div className="irg-events-layout">
        <aside className="irg-card irg-library-pane" aria-label="Events list">
          <div className="irg-filters">
            <input
              type="search"
              className="irg-input"
              placeholder="Search title, slug, Urdu…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              data-testid="ev-search"
              aria-label="Search events"
            />
            <div className="irg-filter-grid">
              <select className="irg-select" value={monthFilter} onChange={(e) => setMonthFilter(e.target.value)} aria-label="Filter by month">
                <option value="all">All Wiladat months (2–12)</option>
                {HIJRI_MONTH_NAMES.slice(1).map((m, i) => (
                  <option key={m} value={String(i + 2)}>{i + 2}. {m}</option>
                ))}
              </select>
              <div className="irg-select" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'default' }} aria-label="Category filter">Category: Wiladat</div>
            </div>
            <select className="irg-select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} aria-label="Filter by link status" data-testid="ev-status-filter">
              <option value="all">All statuses (incl. archived)</option>
              <option value="live-public">Visible on public homepage</option>
              <option value="enabled">Enabled (unarchived)</option>
              <option value="disabled">Disabled (unarchived)</option>
              <option value="archived">Archived</option>
              <option value="published">Live published slug</option>
              <option value="no-link">No link record yet</option>
            </select>
          </div>

          <div className="irg-list-meta">
            Showing {filtered.length} of {events.length} Wiladat occasions
          </div>

          <div className="irg-ev-list" data-testid="ev-list">
            {filtered.map((ev) => {
              const active = draft.id === ev.id;
              const isLive = publishedSlugs.has(ev.slug);
              return (
                <div key={ev.id} className={`irg-ev-item-wrap${active ? ' is-active' : ''}`}>
                  <button
                    type="button"
                    className={`irg-ev-item${active ? ' is-active' : ''}`}
                    onClick={() => selectEvent(ev)}
                    data-event-slug={ev.slug}
                  >
                    <div className="irg-ev-item-top">
                      <span className="irg-pill-date">{ev.hijri_day} {hijriMonthName(ev.hijri_month)}</span>
                      <span className={`irg-cat-chip irg-cat-${ev.category.replace(/\s+/g, '-').toLowerCase()}`}>{ev.category}</span>
                      {isLive && <span className="irg-dot-live" title="Published link live">Live</span>}
                      {ev.is_archived && <span className="irg-chip irg-chip-muted" data-archived-badge={ev.slug}>Archived</span>}
                    </div>
                    <div className="irg-ev-item-title">{ev.title_en}</div>
                    <div className="irg-ev-item-sub">
                      <code>{ev.slug}</code>
                    </div>
                  </button>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                    <button
                      type="button"
                      className={`irg-pill-btn irg-ev-toggle-btn${ev.is_enabled && !ev.is_archived ? ' is-active' : ''}`}
                      onClick={() => void quickToggleEnabled(ev)}
                      aria-label={`Toggle enabled for ${ev.slug}`}
                      data-toggle-enabled={ev.slug}
                    >
                      {ev.is_enabled && !ev.is_archived ? 'Enabled' : 'Disabled'}
                    </button>
                    <button
                      type="button"
                      className={`irg-pill-btn irg-ev-toggle-btn${ev.is_archived ? ' is-active' : ''}`}
                      onClick={() => void toggleArchiveEvent(ev)}
                      aria-label={`${ev.is_archived ? 'Unarchive' : 'Archive'} ${ev.slug}`}
                      data-archive-slug={!ev.is_archived ? ev.slug : undefined}
                      data-unarchive-slug={ev.is_archived ? ev.slug : undefined}
                      data-testid={`ev-archive-${ev.slug}`}
                    >
                      {ev.is_archived ? 'Unarchive / Restore' : 'Archive'}
                    </button>
                  </div>
                </div>
              );
            })}
            {filtered.length === 0 && <p className="irg-muted irg-pad">No events match these filters.</p>}
          </div>
        </aside>

        <div className="irg-editor-pane" data-testid="ev-editor">
          <div className="irg-card irg-editor-card">
            <div className="irg-editor-header">
              <div>
                <div className="irg-editor-kicker">
                  {isNewDraft ? 'New event draft (not saved yet)' : draft.is_seed ? 'Seed library event' : 'Custom library event'}
                </div>
                <h3>{draft.title_en.trim() || 'Untitled occasion'}</h3>
              </div>
              <div className="irg-btn-row">
                <button type="button" className="irg-btn irg-btn-outline irg-btn-small" onClick={duplicateDraft} data-testid="ev-duplicate-btn">
                  Duplicate as new
                </button>
              </div>
            </div>

            {showErrors && Object.keys(errors).length > 0 && (
              <div className="irg-validation-box" role="alert" data-testid="ev-validation-errors">
                <strong>Fix these before saving:</strong>
                <ul>
                  {Object.entries(errors).map(([k, msg]) => (
                    <li key={k}>{msg}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="irg-form-section">
              <h4>Occasion, Hijri date &amp; share slug</h4>
              <div className="irg-grid-3">
                <label className="irg-field">
                  <span>Hijri month</span>
                  <select
                    className="irg-select"
                    value={draft.hijri_month}
                    onChange={(e) => {
                      const m = Number(e.target.value);
                      if (m >= 2 && m <= 12) updateField('hijri_month', m);
                    }}
                    data-testid="ev-month"
                  >
                    {HIJRI_MONTH_NAMES.slice(1).map((m, i) => (
                      <option key={m} value={i + 2}>{m} ({i + 2})</option>
                    ))}
                  </select>
                </label>
                <label className="irg-field">
                  <span>Hijri day (1–30)</span>
                  <input
                    type="number"
                    className="irg-input"
                    min={1}
                    max={30}
                    value={draft.hijri_day}
                    onChange={(e) => updateField('hijri_day', Number(e.target.value))}
                    data-testid="ev-day"
                  />
                </label>
                <label className="irg-field">
                  <span>Category</span>
                  <select
                    className="irg-select"
                    value="Wiladat"
                    onChange={() => updateField('category', 'Wiladat')}
                    data-testid="ev-category"
                    aria-label="Category (Wiladat only)"
                  >
                    <option value="Wiladat">Wiladat</option>
                  </select>
                </label>
              </div>

              <div className="irg-occ-preview" data-testid="ev-next-occurrence">
                {nextOcc ? (
                  <>
                    Next expected: <strong>{nextOcc.dateLabel}</strong>{nextOcc.isManual ? ' (manual override)' : ''}
                    <span className="irg-sighting-note-inline">{MOON_SIGHTING_NOTE}</span>
                  </>
                ) : (
                  'Select a valid Hijri month (2–12) and day (1–30).'
                )}
              </div>

              <div className="irg-field">
                <span>Link slug (used in /letter/your-slug)</span>
                <div className="irg-slug-row">
                  <input
                    type="text"
                    className="irg-input irg-mono"
                    dir="ltr"
                    disabled={!isNewDraft && draft.is_seed}
                    value={draft.slug}
                    onChange={(e) => updateField('slug', e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
                    placeholder="e.g. 15-shaban or my-special-dua"
                    data-testid="ev-slug"
                  />
                  <button
                    type="button"
                    className="irg-btn irg-btn-outline irg-btn-small"
                    disabled={!isNewDraft && draft.is_seed}
                    onClick={() => {
                      const nextSlug = slugify(draft.title_en || draft.line_en || 'islamic-occasion').slice(0, 80);
                      updateField('slug', nextSlug || 'islamic-occasion');
                    }}
                    data-testid="ev-slugify-btn"
                  >
                    Slugify title
                  </button>
                </div>
                {errors.slug && <small className="irg-err-text" data-testid="ev-slug-error">{errors.slug}</small>}
                <small className="irg-help">
                  {(isNewDraft || !draft.is_seed)
                    ? '2–80 lowercase letters, numbers and single hyphens (isValidSlug). Seed slug stays locked; custom slugs can be changed freely.'
                    : 'Seed slug is kept stable for shared links. To publish this design under another slug, click “Duplicate as new” or use Publish & Links → custom slug.'}
                </small>
              </div>

              <div className="irg-field">
                <span>Enabled in library</span>
                <label className="irg-check-row">
                  <input
                    type="checkbox"
                    checked={draft.is_enabled}
                    onChange={(e) => {
                      updateField('is_enabled', e.target.checked);
                      if (e.target.checked) updateField('is_archived', false);
                    }}
                  />
                  Enabled on public homepage &amp; /create (when not archived)
                </label>
                {draft.id && (
                  <label className="irg-check-row" style={{ marginTop: 6 }}>
                    <input
                      type="checkbox"
                      checked={Boolean(draft.is_archived)}
                      onChange={(e) => {
                        updateField('is_archived', e.target.checked);
                        if (e.target.checked) updateField('is_enabled', false);
                      }}
                      data-testid="ev-is-archived"
                    />
                    Archived (hidden from public occasions until restored/unarchived)
                  </label>
                )}
              </div>
            </div>

            <div className="irg-form-section">
              <h4>The three handwritten lines (written by the hand in Scene 4)</h4>
              <p className="irg-small-text irg-muted">
                Each renders as one unbroken calligraphic line on ivory cotton paper. Urdu &amp; Arabic stay in script (write honorifics as words like علیہ السلام, never “A.S.” on Arabic/Urdu lines — “(A.S.)” belongs on the English line only).
              </p>

              <label className="irg-field">
                <span>Arabic line <em className={draft.line_ar.length > 50 ? 'irg-warn-count' : 'irg-count'}>{draft.line_ar.length}/56</em></span>
                <input
                  type="text"
                  dir="rtl"
                  lang="ar"
                  className="irg-input irg-rtl-input irg-font-ar"
                  value={draft.line_ar}
                  onChange={(e) => updateField('line_ar', e.target.value)}
                  data-testid="ev-line-ar"
                />
                {errors.line_ar && <small className="irg-err-text">{errors.line_ar}</small>}
                {arFontHint && <small className="irg-hint-warn">{arFontHint}</small>}
              </label>

              <label className="irg-field">
                <span>Urdu line (Nastaliq) <em className={draft.line_ur.length > 55 ? 'irg-warn-count' : 'irg-count'}>{draft.line_ur.length}/62</em></span>
                <input
                  type="text"
                  dir="rtl"
                  lang="ur"
                  className="irg-input irg-rtl-input irg-font-ur"
                  value={draft.line_ur}
                  onChange={(e) => updateField('line_ur', e.target.value)}
                  data-testid="ev-line-ur"
                />
                {errors.line_ur && <small className="irg-err-text">{errors.line_ur}</small>}
                {urFontHint && <small className="irg-hint-warn">{urFontHint}</small>}
              </label>

              <label className="irg-field">
                <span>English line (Cormorant italic) <em className={draft.line_en.length > 60 ? 'irg-warn-count' : 'irg-count'}>{draft.line_en.length}/64</em></span>
                <input
                  type="text"
                  dir="ltr"
                  lang="en"
                  className="irg-input irg-font-en"
                  value={draft.line_en}
                  onChange={(e) => updateField('line_en', e.target.value)}
                  data-testid="ev-line-en"
                />
                {errors.line_en && <small className="irg-err-text">{errors.line_en}</small>}
              </label>
            </div>

            <div className="irg-form-section">
              <div className="irg-section-inline-head">
                <h4>Titles, envelope calligraphy &amp; sharing</h4>
                <div className="irg-inline-template-pick">
                  <select
                    className="irg-select irg-select-sm"
                    value={templateToApply}
                    onChange={(e) => setTemplateToApply(e.target.value)}
                    aria-label="Choose template to apply"
                    data-testid="ev-apply-template-select"
                  >
                    <option value="">Apply template lines &amp; theme…</option>
                    {templates.map((t) => (
                      <option key={t.id} value={t.id}>{t.name}</option>
                    ))}
                  </select>
                  <button type="button" className="irg-btn irg-btn-outline irg-btn-small" disabled={!templateToApply} onClick={applyTemplateToCurrentDraft}>
                    Apply
                  </button>
                </div>
              </div>

              <div className="irg-field">
                <span>English title <em className="irg-count">{draft.title_en.length}/120</em></span>
                <input type="text" dir="ltr" className="irg-input" value={draft.title_en} onChange={(e) => updateField('title_en', e.target.value)} data-testid="ev-title-en" />
                {errors.title_en && <small className="irg-err-text">{errors.title_en}</small>}
              </div>
              <div className="irg-grid-2">
                <label className="irg-field">
                  <span>Urdu title <em className="irg-count">{draft.title_ur.length}/160</em></span>
                  <input type="text" dir="rtl" lang="ur" className="irg-input irg-font-ur" value={draft.title_ur} onChange={(e) => updateField('title_ur', e.target.value)} data-testid="ev-title-ur" />
                </label>
                <label className="irg-field">
                  <span>Arabic title <em className="irg-count">{draft.title_ar.length}/140</em></span>
                  <input type="text" dir="rtl" lang="ar" className="irg-input irg-font-ar" value={draft.title_ar} onChange={(e) => updateField('title_ar', e.target.value)} data-testid="ev-title-ar" />
                </label>
              </div>

              <div className="irg-field">
                <span>Envelope calligraphy phrase (engraved on the envelope pocket) <em className="irg-count">{draft.calligraphy_ar.length}/60</em></span>
                <input type="text" dir="rtl" lang="ar" className="irg-input irg-font-ar" value={draft.calligraphy_ar} onChange={(e) => updateField('calligraphy_ar', e.target.value)} placeholder="مثلاً أَمِيرُ الْمُؤْمِنِين" />
                {errors.calligraphy_ar && <small className="irg-err-text">{errors.calligraphy_ar}</small>}
                {calFontHint && <small className="irg-hint-warn">{calFontHint}</small>}
              </div>

              <label className="irg-field">
                <span>Extra WhatsApp share note (optional) <em className="irg-count">{draft.share_text.length}/700</em></span>
                <textarea rows={2} className="irg-textarea" value={draft.share_text} onChange={(e) => updateField('share_text', e.target.value)} />
                {errors.share_text && <small className="irg-err-text">{errors.share_text}</small>}
              </label>
              <label className="irg-field">
                <span>Description <em className="irg-count">{draft.description.length}/700</em></span>
                <textarea rows={2} className="irg-textarea" value={draft.description} onChange={(e) => updateField('description', e.target.value)} />
              </label>
              <label className="irg-field">
                <span>Source notes &amp; narrated date variants (recorded honestly, e.g. 8 or 10 Rabi-us-Sani) <em className="irg-count">{draft.source_notes.length}/1500</em></span>
                <textarea rows={2} className="irg-textarea" value={draft.source_notes} onChange={(e) => updateField('source_notes', e.target.value)} />
              </label>
            </div>

            <div className="irg-form-section">
              <h4>Visual theme &amp; motif</h4>
              <div className="irg-theme-grid">
                {EVENT_THEME_LIST.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    className={`irg-theme-card${draft.theme === t.id ? ' is-active' : ''}`}
                    onClick={() => updateField('theme', t.id as EventThemeId)}
                    data-theme-pick={t.id}
                    title={t.note}
                  >
                    <span className="irg-theme-swatch" style={THEMES_SWATCH_PREVIEW[t.id].pocketStyle}>
                      <span className="irg-theme-swatch-inner" style={{ background: THEMES_SWATCH_PREVIEW[t.id].innerCss }} />
                      <span className="irg-theme-seal" style={{ background: THEMES_SWATCH_PREVIEW[t.id].waxCss }} />
                    </span>
                    <span className="irg-theme-name">{t.label}</span>
                  </button>
                ))}
              </div>

              <div className="irg-motif-row">
                <span>Motif:</span>
                {MOTIF_LIST.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    className={`irg-pill-btn${draft.motif === m.id ? ' is-active' : ''}`}
                    onClick={() => updateField('motif', m.id as MotifId)}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="irg-form-section">
              <div className="irg-section-inline-head">
                <h4>Motion &amp; typography scales</h4>
                <button
                  type="button"
                  className="irg-btn irg-btn-outline irg-btn-small"
                  onClick={() => {
                    setDraft((prev) => ({
                      ...prev,
                      typography: normalizeTypography(typography),
                      animation_speed: animation.speed,
                      show_motes: animation.showMotes,
                    }));
                    notify('Applied current global design defaults to THIS draft form only — not saved until you click Save, and other events are untouched.', 'info');
                  }}
                  data-testid="ev-apply-global-design-btn"
                >
                  Apply global defaults to this draft only
                </button>
              </div>
              <div className="irg-grid-2">
                <label className="irg-check-row">
                  <input type="checkbox" checked={draft.show_motes} onChange={(e) => updateField('show_motes', e.target.checked)} />
                  Show golden ambient motes
                </label>
                <label className="irg-field">
                  <span>Animation speed: {Number(draft.animation_speed).toFixed(2)}× (0.5–2)</span>
                  <input type="range" min={0.5} max={2} step={0.05} value={draft.animation_speed} onChange={(e) => updateField('animation_speed', Number(e.target.value))} />
                </label>
              </div>
              <div className="irg-grid-2">
                {([
                  ['arScale', 'Arabic scale'],
                  ['urScale', 'Urdu scale'],
                  ['enScale', 'English scale'],
                  ['lineHeightScale', 'Line-height scale'],
                ] as Array<[keyof TypographyConfig, string]>).map(([key, label]) => {
                  const t = normalizeTypography(draft.typography);
                  return (
                    <label key={key} className="irg-field">
                      <span>{label}: {t[key].toFixed(2)} ({TYPOGRAPHY_MIN}–{TYPOGRAPHY_MAX})</span>
                      <input
                        type="range"
                        min={TYPOGRAPHY_MIN}
                        max={TYPOGRAPHY_MAX}
                        step={0.01}
                        value={t[key]}
                        onChange={(e) => updateTypo(key, Number(e.target.value))}
                      />
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="irg-sticky-actions">
              <div className="irg-btn-row">
                <button type="button" className="irg-btn irg-btn-gold" onClick={showPreview} data-testid="ev-preview-btn">
                  Preview letter (live animation)
                </button>
                <button type="button" className="irg-btn irg-btn-outline" disabled={busy} onClick={() => void handleSaveOnly()} data-testid="ev-save-btn">
                  {busy ? 'Saving…' : 'Save draft to library'}
                </button>
                <button type="button" className="irg-btn irg-btn-primary" disabled={busy} onClick={() => void handleSaveAndPublish()} data-testid="ev-save-publish-btn">
                  {busy ? 'Working…' : 'Save & Publish'}
                </button>
              </div>
              <div className="irg-btn-row irg-row-between">
                {liveLinkForDraft ? (
                  <a className="irg-link-btn" href={`/letter/${encodeURIComponent(liveLinkForDraft.slug)}`} target="_blank" rel="noopener noreferrer" data-testid="ev-open-live">
                    Open live letter ↗ ({letterAbsoluteUrl(liveLinkForDraft.slug, window.location.origin)})
                  </a>
                ) : (
                  <span className="irg-muted irg-small-text">Not published yet at slug “{draft.slug || '…'}” (or unpublished).</span>
                )}
                {!isNewDraft && draft.id && (
                  <ConfirmButton
                    label="Delete from library"
                    confirmLabel="Confirm delete"
                    onConfirm={handleDeleteEvent}
                    testId="ev-delete-btn"
                  />
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {previewEl}
    </section>
  );
}
