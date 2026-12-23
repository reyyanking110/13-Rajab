import { useEffect, useMemo, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { DEFAULT_CALENDAR_SETTINGS, HIJRI_CONVENTIONS, HIJRI_MONTH_NAMES, type HijriCalendarSettings, type HijriConventionId } from '../../types/platform';
import { computeEventOccurrence, getTodayHijri, MOON_SIGHTING_NOTE, isValidIsoDate } from '../../lib/hijri';
import { useAdmin } from '../context';
import { cleanCalendarForSave } from '../helpers';

const OFFSET_OPTIONS = [-2, -1, 0, 1, 2];

export function CalendarModule() {
  const { calendar, events, reloadSettings, notify } = useAdmin();
  const [cal, setCal] = useState<HijriCalendarSettings>(calendar);
  const [busy, setBusy] = useState(false);

  const [manHy, setManHy] = useState(1448);
  const [manHm, setManHm] = useState(7);
  const [manHd, setManHd] = useState(13);
  const [manIso, setManIso] = useState('');
  const [manError, setManError] = useState<string | null>(null);

  const [testHy, setTestHy] = useState(1448);
  const [testHm, setTestHm] = useState(7);
  const [testHd, setTestHd] = useState(13);

  useEffect(() => {
    setCal(calendar);
  }, [calendar]);

  const todayH = useMemo(() => getTodayHijri(cal.convention), [cal.convention]);
  const baseYear = todayH?.year ?? testHy;

  useEffect(() => {
    if (todayH && testHy === 1448 && testHm === 7) {
      setTestHy(todayH.year);
    }
  }, [todayH, testHy, testHm]);

  const testOcc = useMemo(
    () => computeEventOccurrence(testHm, testHd, testHy, cal),
    [testHm, testHd, testHy, cal],
  );

  const previewEvents = useMemo(() => {
    const list = events.filter((e) => e.is_enabled).slice(0, 10);
    return list
      .map((ev) => ({
        ev,
        occ: computeEventOccurrence(Number(ev.hijri_month), Number(ev.hijri_day), baseYear, cal) ??
          computeEventOccurrence(Number(ev.hijri_month), Number(ev.hijri_day), baseYear + 1, cal),
      }))
      .filter((x): x is { ev: typeof list[number]; occ: NonNullable<ReturnType<typeof computeEventOccurrence>> } => Boolean(x.occ))
      .sort((a, b) => a.occ.iso.localeCompare(b.occ.iso));
  }, [events, baseYear, cal]);

  const manualEntries = useMemo(() => Object.entries(cal.manualDates ?? {}).sort(([a], [b]) => a.localeCompare(b)), [cal.manualDates]);

  const addManual = () => {
    setManError(null);
    if (!isValidIsoDate(manIso)) {
      setManError('Enter a real Gregorian date in YYYY-MM-DD format (between 1900 and 2200).');
      return;
    }
    const key = `${manHy}:${manHm}:${manHd}`;
    setCal((prev) => ({
      ...prev,
      manualDates: { ...(prev.manualDates ?? {}), [key]: manIso },
    }));
    notify(`Manual override staged for ${key} AH → ${manIso} (bypasses offsets once saved).`, 'info');
  };

  const removeManual = (key: string) => {
    setCal((prev) => {
      const next = { ...(prev.manualDates ?? {}) };
      delete next[key];
      return { ...prev, manualDates: next };
    });
  };

  const setMonthAdj = (month: number, val: number) => {
    setCal((prev) => {
      const next = { ...(prev.monthAdjustments ?? {}) };
      if (val === 0) delete next[String(month)];
      else next[String(month)] = val;
      return { ...prev, monthAdjustments: next };
    });
  };

  const handleSave = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const cleaned = cleanCalendarForSave(cal);
      const { error } = await supabase
        .from('irg_settings')
        .upsert({ key: 'calendar', value: cleaned }, { onConflict: 'key' });
      if (error) throw new Error(error.message);
      setCal(cleaned);
      await reloadSettings();
      notify('Hijri calendar settings saved — upcoming dates in Overview and future publishes now use them.');
    } catch (err) {
      notify(err instanceof Error ? err.message : String(err), 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="irg-module" data-testid="module-calendar">
      <div className="irg-section-head">
        <div>
          <h2>Hijri Calendar Settings</h2>
          <p className="irg-muted">Configure the lunar calendar convention and local moon-sighting adjustments. Occasions are stored by Hijri month &amp; day — never fixed Gregorian dates.</p>
        </div>
        <div className="irg-btn-row">
          <button type="button" className="irg-btn irg-btn-ghost irg-btn-small" onClick={() => setCal({ ...DEFAULT_CALENDAR_SETTINGS, monthAdjustments: {}, manualDates: {} })}>
            Reset draft to defaults
          </button>
          <button type="button" className="irg-btn irg-btn-primary" disabled={busy} onClick={() => void handleSave()} data-testid="cal-save-btn">
            {busy ? 'Saving…' : 'Save calendar settings'}
          </button>
        </div>
      </div>

      <p className="irg-sighting-banner" data-testid="moon-sighting-note">{MOON_SIGHTING_NOTE}</p>

      <div className="irg-card">
        <div className="irg-card-head">
          <h3>1. Hijri calendar convention</h3>
          <span className="irg-muted">Backed by Intl.DateTimeFormat calendar tables</span>
        </div>
        <div className="irg-conv-grid" role="radiogroup" aria-label="Hijri convention">
          {HIJRI_CONVENTIONS.map((c) => (
            <button
              key={c.id}
              type="button"
              className={`irg-conv-card${cal.convention === c.id ? ' is-active' : ''}`}
              onClick={() => setCal({ ...cal, convention: c.id as HijriConventionId })}
              aria-pressed={cal.convention === c.id}
              data-convention={c.id}
            >
              <strong>{c.label}</strong>
              <span>{c.description}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="irg-two-col">
        <div className="irg-card">
          <div className="irg-card-head">
            <h3>2. Global moon-sighting offset</h3>
          </div>
          <p className="irg-muted">Added to computed dates (-2, -1, 0, +1 or +2 days) when no manual override exists.</p>
          <div className="irg-btn-row">
            {OFFSET_OPTIONS.map((o) => (
              <button
                key={o}
                type="button"
                className={`irg-pill-btn${cal.dayOffset === o ? ' is-active' : ''}`}
                onClick={() => setCal({ ...cal, dayOffset: o })}
                data-day-offset={o}
              >
                {o > 0 ? `+${o}` : String(o)}
              </button>
            ))}
          </div>
          <div className="irg-occ-preview">
            Today on {cal.convention}:{' '}
            <strong data-testid="today-hijri-cal">
              {todayH ? `${todayH.day} ${HIJRI_MONTH_NAMES[todayH.month - 1]} ${todayH.year} AH` : '—'}
            </strong>
          </div>
        </div>

        <div className="irg-card">
          <div className="irg-card-head">
            <h3>Test any Hijri date</h3>
          </div>
          <div className="irg-grid-3">
            <label className="irg-field">
              <span>Year (AH)</span>
              <input type="number" className="irg-input" value={testHy} onChange={(e) => setTestHy(Number(e.target.value))} min={1300} max={1600} />
            </label>
            <label className="irg-field">
              <span>Month</span>
              <select className="irg-select" value={testHm} onChange={(e) => setTestHm(Number(e.target.value))}>
                {HIJRI_MONTH_NAMES.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
              </select>
            </label>
            <label className="irg-field">
              <span>Day</span>
              <select className="irg-select" value={testHd} onChange={(e) => setTestHd(Number(e.target.value))}>
                {Array.from({ length: 30 }, (_, i) => i + 1).map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
            </label>
          </div>
          <div className="irg-occ-preview" data-testid="cal-test-result">
            {testOcc ? (
              <>
                <strong>{testOcc.dateLabel}</strong>
                <div className="irg-small-text irg-muted">ISO: {testOcc.iso} · {testOcc.isManual ? 'Manual override active (bypasses offsets)' : 'Convention + global + month offsets'}</div>
              </>
            ) : (
              'No computed date for this combination (e.g. 30 in a 29-day month).'
            )}
          </div>
        </div>
      </div>

      <div className="irg-card">
        <div className="irg-card-head">
          <h3>3. Per-month local start adjustments</h3>
          <span className="irg-muted">Adjust specific Hijri months independently (-2 to +2 days)</span>
        </div>
        <div className="irg-month-adj-grid">
          {HIJRI_MONTH_NAMES.map((name, idx) => {
            const m = idx + 1;
            const val = cal.monthAdjustments?.[String(m)] ?? 0;
            return (
              <label key={m} className="irg-field">
                <span>{m}. {name}</span>
                <select className="irg-select" value={val} onChange={(e) => setMonthAdj(m, Number(e.target.value))} data-month-adj={m}>
                  {OFFSET_OPTIONS.map((o) => (
                    <option key={o} value={o}>{o > 0 ? `+${o}` : String(o)}</option>
                  ))}
                </select>
              </label>
            );
          })}
        </div>
      </div>

      <div className="irg-card">
        <div className="irg-card-head">
          <h3>4. Manual Gregorian date overrides (by exact Hijri year)</h3>
          <span className="irg-muted">Highest priority — bypasses dayOffset &amp; monthAdjustments</span>
        </div>
        <p className="irg-muted">
          Key format is <code>year:month:day</code> (e.g. <code>1448:7:13</code>). Set the exact Gregorian date for that specific Hijri year's occurrence.
        </p>
        <div className="irg-grid-4">
          <label className="irg-field">
            <span>Hijri year (AH)</span>
            <input type="number" className="irg-input" min={100} max={9999} value={manHy} onChange={(e) => setManHy(Number(e.target.value))} data-testid="manual-hy" />
          </label>
          <label className="irg-field">
            <span>Hijri month</span>
            <select className="irg-select" value={manHm} onChange={(e) => setManHm(Number(e.target.value))} data-testid="manual-hm">
              {HIJRI_MONTH_NAMES.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
            </select>
          </label>
          <label className="irg-field">
            <span>Hijri day</span>
            <select className="irg-select" value={manHd} onChange={(e) => setManHd(Number(e.target.value))} data-testid="manual-hd">
              {Array.from({ length: 30 }, (_, i) => i + 1).map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
          </label>
          <label className="irg-field">
            <span>Gregorian date</span>
            <input type="date" className="irg-input" min="1900-01-01" max="2200-12-31" value={manIso} onChange={(e) => setManIso(e.target.value)} data-testid="manual-iso" />
          </label>
        </div>
        {manError && <p className="irg-err-text">{manError}</p>}
        <div className="irg-btn-row">
          <button type="button" className="irg-btn irg-btn-outline" onClick={addManual} data-testid="manual-add-btn">Add manual override</button>
        </div>

        {manualEntries.length > 0 ? (
          <div className="irg-table-wrap">
            <table className="irg-table" data-testid="manual-table">
              <thead>
                <tr><th>Key (AH:month:day)</th><th>Exact Gregorian date</th><th></th></tr>
              </thead>
              <tbody>
                {manualEntries.map(([k, v]) => (
                  <tr key={k} data-manual-row={k}>
                    <td><code>{k}</code></td>
                    <td>{v}</td>
                    <td><button type="button" className="irg-btn irg-btn-small irg-btn-danger-outline" onClick={() => removeManual(k)}>Remove</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="irg-muted">No manual overrides saved yet.</p>
        )}
      </div>

      <div className="irg-card">
        <div className="irg-card-head">
          <h3>Upcoming preview for Hijri year {baseYear} AH</h3>
          <span className="irg-muted">Live computation with the draft settings above (even before saving)</span>
        </div>
        <div className="irg-table-wrap">
          <table className="irg-table">
            <thead>
              <tr><th>Occasion</th><th>Hijri</th><th>Expected Gregorian</th><th>Rule</th></tr>
            </thead>
            <tbody>
              {previewEvents.map(({ ev, occ }) => (
                <tr key={ev.id}>
                  <td>{ev.title_en}</td>
                  <td>{occ.hijriDay} {occ.monthLabel} {occ.hijriYear} AH</td>
                  <td>{occ.dateLabel.split(' · ')[1] || occ.shortDateLabel} <code className="irg-small-text">({occ.iso})</code></td>
                  <td>{occ.isManual ? <span className="irg-chip irg-chip-gold">Manual</span> : <span className="irg-chip irg-chip-soft">Convention + offsets</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="irg-sighting-note">{MOON_SIGHTING_NOTE}</p>
      </div>
    </section>
  );
}
