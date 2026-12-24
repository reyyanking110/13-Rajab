import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { useAdmin } from '../context';
import { getTodayHijri, getUpcomingEvents, MOON_SIGHTING_NOTE } from '../../lib/hijri';
import { HIJRI_MONTH_NAMES, hijriMonthName } from '../../types/platform';

export function OverviewModule() {
  const { events, templates, links, calendar, setActiveTab, loadingData, reloadAll } = useAdmin();
  const [adminsCount, setAdminsCount] = useState<number | null>(null);
  useEffect(() => {
    let active = true;
    supabase.rpc('irg_admin_list').then(({ data, error }) => {
      if (active && !error && Array.isArray(data)) setAdminsCount(data.length);
    });
    return () => {
      active = false;
    };
  }, []);

  const todayHijri = useMemo(() => getTodayHijri(calendar.convention), [calendar.convention]);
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
  const upcoming = useMemo(
    () =>
      getUpcomingEvents(
        wiladatEvents.filter((e) => e.is_enabled && !e.is_archived),
        calendar,
        { limit: 10 },
      ),
    [wiladatEvents, calendar],
  );
  const liveLinks = links.filter((l) => l.is_published).length;
  const unpublishedLinks = links.filter((l) => !l.is_published).length;
  const enabledEvents = wiladatEvents.filter((e) => e.is_enabled && !e.is_archived).length;
  const monthCounts = useMemo(() => {
    return Array.from({ length: 11 }, (_, i) => {
      const month = i + 2; // Wiladat months 2..12 only
      return {
        month,
        count: wiladatEvents.filter((e) => Number(e.hijri_month) === month).length,
      };
    });
  }, [wiladatEvents]);

  return (
    <section className="irg-module" data-testid="module-overview">
      <div className="irg-section-head">
        <div>
          <h2>Overview</h2>
          <p className="irg-muted">A live view of your Wiladat occasions library, published letter links and Hijri calendar.</p>
        </div>
        <button type="button" className="irg-btn irg-btn-outline irg-btn-small" onClick={() => void reloadAll()}>
          Refresh data
        </button>
      </div>

      <div className="irg-stat-grid irg-stat-grid--five">
        <div className="irg-stat-card">
          <span className="irg-stat-label">Wiladat occasions in library</span>
          <strong className="irg-stat-value" data-testid="stat-events">{wiladatEvents.length}</strong>
          <span className="irg-stat-sub">{enabledEvents} enabled &amp; live on homepage · months 2–12</span>
        </div>
        <div className="irg-stat-card">
          <span className="irg-stat-label">Live published links</span>
          <strong className="irg-stat-value" data-testid="stat-live">{liveLinks}</strong>
          <span className="irg-stat-sub">Open at /letter/:slug</span>
        </div>
        <div className="irg-stat-card">
          <span className="irg-stat-label">Total link records</span>
          <strong className="irg-stat-value">{links.length}</strong>
          <span className="irg-stat-sub">{unpublishedLinks} unpublished</span>
        </div>
        <div className="irg-stat-card">
          <span className="irg-stat-label">Greeting templates</span>
          <strong className="irg-stat-value">{templates.length}</strong>
          <span className="irg-stat-sub">{templates.filter((t) => t.is_builtin).length} built-in</span>
        </div>
        <div className="irg-stat-card">
          <span className="irg-stat-label">Administrators</span>
          <strong className="irg-stat-value" data-testid="stat-admins">{adminsCount ?? '—'}</strong>
          <span className="irg-stat-sub">Allowlist accounts</span>
        </div>
      </div>

      <div className="irg-two-col">
        <div className="irg-card">
          <div className="irg-card-head">
            <h3>Today &amp; calendar convention</h3>
          </div>
          <p className="irg-big-date" data-testid="today-hijri">
            {todayHijri
              ? `${todayHijri.day} ${hijriMonthName(todayHijri.month)} ${todayHijri.year} AH`
              : 'Hijri date unavailable in this browser'}
          </p>
          <p className="irg-muted">
            Convention: <strong>{calendar.convention}</strong> · Global offset: <strong>{calendar.dayOffset > 0 ? `+${calendar.dayOffset}` : calendar.dayOffset}</strong> day(s)
          </p>
          <p className="irg-sighting-note">{MOON_SIGHTING_NOTE}</p>
          <div className="irg-btn-row">
            <button type="button" className="irg-btn irg-btn-outline irg-btn-small" onClick={() => setActiveTab('calendar')}>
              Adjust Hijri calendar
            </button>
            <button type="button" className="irg-btn irg-btn-outline irg-btn-small" onClick={() => setActiveTab('links')}>
              Manage published links
            </button>
            <button type="button" className="irg-btn irg-btn-outline irg-btn-small" onClick={() => setActiveTab('admins')}>
              Admins ({adminsCount ?? '…'})
            </button>
            <Link to="/" target="_blank" rel="noopener noreferrer" className="irg-btn irg-btn-outline irg-btn-small" data-testid="overview-home-link">
              Homepage ↗
            </Link>
          </div>
        </div>

        <div className="irg-card">
          <div className="irg-card-head">
            <h3>Quick actions</h3>
          </div>
          <p className="irg-muted">Every share link opens a frozen snapshot of the letter at publish time.</p>
          <ul className="irg-clean-list">
            <li>Draft a Wiladat occasion in <strong>Events Library</strong> and preview it live in the 5-scene ShareStudio.</li>
            <li>Publish once (or use a custom slug) in <strong>Publish &amp; Links</strong>.</li>
            <li>Visitors publish personalized letters on <strong>/create</strong> — Republish only touches platform/library links (<code>owner_id</code> is null), never personal letters.</li>
          </ul>
          <div className="irg-btn-row">
            <button type="button" className="irg-btn irg-btn-primary irg-btn-small" onClick={() => setActiveTab('events')}>
              Open Events Library
            </button>
            <button type="button" className="irg-btn irg-btn-outline irg-btn-small" onClick={() => setActiveTab('templates')}>
              Browse templates
            </button>
          </div>
        </div>
      </div>

      <div className="irg-card">
        <div className="irg-card-head">
          <h3>Upcoming occasions</h3>
          <span className="irg-muted">{loadingData ? 'Loading…' : `Computed with ${calendar.convention}`}</span>
        </div>
        {upcoming.length === 0 ? (
          <p className="irg-muted">No enabled upcoming occasions found for the current settings.</p>
        ) : (
          <div className="irg-table-wrap">
            <table className="irg-table" data-testid="upcoming-table">
              <thead>
                <tr>
                  <th>Occasion</th>
                  <th>Hijri date</th>
                  <th>Next expected Gregorian</th>
                  <th>Days</th>
                </tr>
              </thead>
              <tbody>
                {upcoming.map((u) => (
                  <tr key={u.item.id}>
                    <td>
                      <div className="irg-strong">{u.item.title_en}</div>
                      <div className="irg-muted irg-small-text">
                        {u.item.category} ·{' '}
                        {links.some((l) => l.slug === u.item.slug && l.is_published) ? (
                          <a href={`/letter/${encodeURIComponent(u.item.slug)}`} target="_blank" rel="noopener noreferrer" className="irg-inline-link" data-upcoming-link={u.item.slug}>
                            /letter/{u.item.slug} ↗
                          </a>
                        ) : (
                          <span>/letter/{u.item.slug}</span>
                        )}
                      </div>
                    </td>
                    <td>{u.item.hijri_day} {u.occurrence.monthLabel} {u.occurrence.hijriYear} AH</td>
                    <td>
                      {u.occurrence.shortDateLabel}
                      {u.occurrence.isManual && <span className="irg-chip irg-chip-gold">Manual override</span>}
                      <div className="irg-small-text irg-muted">{MOON_SIGHTING_NOTE}</div>
                    </td>
                    <td>{u.isToday ? <span className="irg-chip irg-chip-green">Today</span> : `${u.daysUntil}d`}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="irg-card">
        <div className="irg-card-head">
          <h3>Wiladat occasions by Hijri month (2–12)</h3>
        </div>
        <div className="irg-month-grid">
          {monthCounts.map((m) => (
            <div key={m.month} className="irg-month-tile">
              <span>{HIJRI_MONTH_NAMES[m.month - 1]}</span>
              <strong>{m.count}</strong>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
