import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import {
  DEFAULT_WEBSITE_SETTINGS,
  EVENT_THEME_IDS,
  EVENT_THEME_LIST,
  GREETING_LANGUAGES,
  type EventThemeId,
  type GreetingLanguage,
  type LetterConfig,
  type WebsiteSettings,
} from '../../types/platform';
import { useAdmin } from '../context';
import { buildWebsiteSavePayload, normalizeWebsiteValue } from '../helpers';
import { ShareStudio } from '../../components/ShareStudio';

const LANG_LABELS: Record<GreetingLanguage, string> = {
  ar: 'العربية (Arabic)',
  ur: 'اردو (Urdu)',
  en: 'English',
};

export function WebsiteModule() {
  const { website, events, reloadSettings, notify } = useAdmin();
  const [web, setWeb] = useState<WebsiteSettings>(website);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [previewCfg, setPreviewCfg] = useState<LetterConfig | null>(null);

  useEffect(() => setWeb(website), [website]);

  const toggleLang = (l: GreetingLanguage) => {
    const has = web.enabledLanguages.includes(l);
    const next = has ? web.enabledLanguages.filter((x) => x !== l) : [...web.enabledLanguages, l];
    // Keep canonical display order ar, ur, en
    const ordered = GREETING_LANGUAGES.filter((g) => next.includes(g));
    setWeb({ ...web, enabledLanguages: ordered });
  };

  const toggleTheme = (id: EventThemeId) => {
    const has = web.enabledThemes.includes(id);
    const next = has ? web.enabledThemes.filter((x) => x !== id) : EVENT_THEME_IDS.filter((t) => [...web.enabledThemes, id].includes(t));
    setWeb({ ...web, enabledThemes: next });
  };

  const handleSave = async () => {
    const next = normalizeWebsiteValue(web);
    const errs: Record<string, string> = {};
    if (next.siteTitle.trim().length < 3 || next.siteTitle.trim().length > 80) {
      errs.siteTitle = 'Site title must be 3–80 characters.';
    }
    if (next.defaultSealedTitle.trim().length < 3 || next.defaultSealedTitle.trim().length > 80) {
      errs.defaultSealedTitle = 'Default sealed title must be 3–80 characters.';
    }
    if (next.openButtonLabel.trim().length < 3 || next.openButtonLabel.trim().length > 40) {
      errs.openButtonLabel = 'Open button label must be 3–40 characters.';
    }
    if (next.shareFooterText.length > 140) {
      errs.shareFooterText = 'Share footer text can be at most 140 characters (0–140 allowed).';
    }

    const ht = next.heroTitle.trim();
    const hs = next.heroSubtitle.trim();
    if (ht && (ht.length < 3 || ht.length > 90)) {
      errs.heroTitle = 'Hero title must be 3–90 characters when filled (or leave blank to use the default Wiladat headline).';
    }
    if (hs && (hs.length < 3 || hs.length > 220)) {
      errs.heroSubtitle = 'Hero subtitle must be 3–220 characters when filled (or leave blank to use the default Wiladat subtitle).';
    }
    if (next.introText.length > 360) {
      errs.introText = 'Intro text can be at most 360 characters.';
    }
    if (next.footerText.length > 120) {
      errs.footerText = 'Footer text can be at most 120 characters.';
    }
    if (next.enabledLanguages.length < 1 || next.enabledLanguages.length > 3) {
      errs.enabledLanguages = 'Choose between 1 and 3 enabled greeting languages.';
    }
    if (next.enabledThemes.length < 1 || next.enabledThemes.length > 5) {
      errs.enabledThemes = 'Choose between 1 and 5 enabled visual themes.';
    }

    setErrors(errs);
    if (Object.keys(errs).length > 0) {
      notify('Please fix the website/share settings highlighted below before saving.', 'error');
      return;
    }
    if (busy) return;
    setBusy(true);
    try {
      // Build payload that omits heroTitle/heroSubtitle when blank so DB trigger never rejects "".
      const valueToSave = buildWebsiteSavePayload(next);
      const { error } = await supabase
        .from('irg_settings')
        .upsert({ key: 'website', value: valueToSave }, { onConflict: 'key' });
      if (error) throw new Error(error.message);
      await reloadSettings();
      notify(
        'Website settings saved. Homepage hero copy, intro, footer and `/create` enabled languages/themes update from this live `website` row. Published letters keep their own snapshots.',
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : String(err), 'error');
    } finally {
      setBusy(false);
    }
  };

  const openPreview = () => {
    const sample = events.find((e) => e.hijri_month === 7 && e.is_enabled && !e.is_archived) ?? events[0];
    const cfg: LetterConfig = {
      lines: sample
        ? { ar: sample.line_ar, ur: sample.line_ur, en: sample.line_en }
        : { ar: 'سَلَامٌ عَلَيْكَ يَا أَمِيرَ الْمُؤْمِنِينَ', ur: 'ولادتِ باسعادت حضرت امام علی علیہ السلام مبارک', en: 'Wiladat-e-Mola Ali (A.S.) Mubarak' },
      titleEn: sample?.title_en ?? 'Wiladat Royal Letter Preview',
      sealedTitle: web.defaultSealedTitle.trim() || 'A Special Message Awaits You',
      openLabel: web.openButtonLabel.trim() || 'Open Letter',
      calligraphyAr: sample?.calligraphy_ar ?? '',
      theme: (web.enabledThemes.includes(sample?.theme as EventThemeId) ? sample?.theme : web.enabledThemes[0] ?? sample?.theme ?? 'royal-emerald') as EventThemeId,
      motif: sample?.motif ?? 'shamsa',
      shareUrl: `${window.location.origin}/letter/${sample?.slug ?? 'preview'}`,
      shareText: [sample?.share_text ?? '', web.shareFooterText].filter(Boolean).join('\n\n'),
    };
    setPreviewCfg(cfg);
  };

  return (
    <section className="irg-module" data-testid="module-website">
      <div className="irg-section-head">
        <div>
          <h2>Website &amp; Share Settings</h2>
          <p className="irg-muted">
            Controls the public <code>website</code> settings row: homepage hero/intro/footer text, enabled languages and enabled themes for visitor letters, plus Scene 1 envelope labels on newly published snapshots.
          </p>
        </div>
        <div className="irg-btn-row">
          <button type="button" className="irg-btn irg-btn-ghost irg-btn-small" onClick={() => setWeb({ ...DEFAULT_WEBSITE_SETTINGS })}>
            Reset form to defaults (unsaved)
          </button>
          <button type="button" className="irg-btn irg-btn-primary" disabled={busy} onClick={() => void handleSave()} data-testid="website-save-btn">
            {busy ? 'Saving…' : 'Save website & share settings'}
          </button>
        </div>
      </div>

      <div className="irg-two-col">
        <div className="irg-card">
          <div className="irg-card-head">
            <h3>Base envelope &amp; share fields</h3>
          </div>
          <label className="irg-field">
            <span>Platform site title ({web.siteTitle.length}/80)</span>
            <input type="text" className="irg-input" value={web.siteTitle} onChange={(e) => setWeb({ ...web, siteTitle: e.target.value })} data-testid="web-siteTitle" />
            {errors.siteTitle && <small className="irg-err-text">{errors.siteTitle}</small>}
          </label>

          <label className="irg-field">
            <span>Default sealed heading on Scene 1 ({web.defaultSealedTitle.length}/80)</span>
            <input type="text" className="irg-input" value={web.defaultSealedTitle} onChange={(e) => setWeb({ ...web, defaultSealedTitle: e.target.value })} data-testid="web-defaultSealedTitle" />
            <small className="irg-help">Default: “A Special Message Awaits You” (3–80 characters). Appears above the Open Letter button.</small>
            {errors.defaultSealedTitle && <small className="irg-err-text">{errors.defaultSealedTitle}</small>}
          </label>

          <label className="irg-field">
            <span>Open button label ({web.openButtonLabel.length}/40)</span>
            <input type="text" className="irg-input" value={web.openButtonLabel} onChange={(e) => setWeb({ ...web, openButtonLabel: e.target.value })} data-testid="web-openButtonLabel" />
            <small className="irg-help">Default: “Open Letter” (3–40 characters).</small>
            {errors.openButtonLabel && <small className="irg-err-text">{errors.openButtonLabel}</small>}
          </label>

          <label className="irg-field">
            <span>WhatsApp share footer (0–140 chars, optional)</span>
            <textarea rows={3} className="irg-textarea" value={web.shareFooterText} onChange={(e) => setWeb({ ...web, shareFooterText: e.target.value })} placeholder="e.g. With love and salam — Wiladat Royal Letters" data-testid="web-shareFooterText" />
            <small className="irg-help">Appended below library-link share notes on snapshots published or republished by an admin. Personal visitor letters always share just their greeting and clean link.</small>
            {errors.shareFooterText && <small className="irg-err-text">{errors.shareFooterText}</small>}
          </label>
        </div>

        <div className="irg-card">
          <div className="irg-card-head">
            <h3>Homepage hero, intro &amp; footer copy</h3>
          </div>
          <label className="irg-field">
            <span>Homepage hero title ({web.heroTitle.length}/90 — optional, 3–90 when filled)</span>
            <input type="text" className="irg-input" value={web.heroTitle} onChange={(e) => setWeb({ ...web, heroTitle: e.target.value })} placeholder="Leave blank for built-in multilingual Wiladat headline" data-testid="web-heroTitle" />
            <small className="irg-help">When left blank we omit this key from the saved JSON so the trigger allows it and the homepage shows its localized Wiladat headline.</small>
            {errors.heroTitle && <small className="irg-err-text">{errors.heroTitle}</small>}
          </label>

          <label className="irg-field">
            <span>Homepage hero subtitle ({web.heroSubtitle.length}/220 — optional, 3–220 when filled)</span>
            <textarea rows={3} className="irg-textarea" value={web.heroSubtitle} onChange={(e) => setWeb({ ...web, heroSubtitle: e.target.value })} placeholder="Leave blank for built-in Wiladat subtitle" data-testid="web-heroSubtitle" />
            {errors.heroSubtitle && <small className="irg-err-text">{errors.heroSubtitle}</small>}
          </label>

          <label className="irg-field">
            <span>Homepage intro text ({web.introText.length}/360)</span>
            <textarea rows={3} className="irg-textarea" value={web.introText} onChange={(e) => setWeb({ ...web, introText: e.target.value })} data-testid="web-introText" />
            {errors.introText && <small className="irg-err-text">{errors.introText}</small>}
          </label>

          <label className="irg-field">
            <span>Homepage footer text ({web.footerText.length}/120)</span>
            <input type="text" className="irg-input" value={web.footerText} onChange={(e) => setWeb({ ...web, footerText: e.target.value })} data-testid="web-footerText" />
            {errors.footerText && <small className="irg-err-text">{errors.footerText}</small>}
          </label>
        </div>
      </div>

      <div className="irg-two-col">
        <div className="irg-card">
          <div className="irg-card-head">
            <h3>Enabled greeting languages (1–3)</h3>
          </div>
          <p className="irg-muted">
            Shown on <code>/create</code> and enforced by the database when publishing letters.
          </p>
          <div className="irg-btn-row" style={{ flexWrap: 'wrap' }}>
            {GREETING_LANGUAGES.map((l) => (
              <label key={l} className={`irg-pill-btn${web.enabledLanguages.includes(l) ? ' is-active' : ''}`} style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer', padding: '8px 14px' }}>
                <input
                  type="checkbox"
                  checked={web.enabledLanguages.includes(l)}
                  onChange={() => toggleLang(l)}
                  data-testid={`web-lang-${l}`}
                  style={{ margin: 0 }}
                />
                {LANG_LABELS[l]}
              </label>
            ))}
          </div>
          {errors.enabledLanguages && <small className="irg-err-text" style={{ display: 'block', marginTop: 8 }}>{errors.enabledLanguages}</small>}
        </div>

        <div className="irg-card">
          <div className="irg-card-head">
            <h3>Enabled visual themes (1–5)</h3>
          </div>
          <p className="irg-muted">
            Visitors on <code>/create</code> can only choose from themes enabled here. Owners editing an existing letter can keep its current theme unchanged.
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {EVENT_THEME_LIST.map((t) => (
              <label key={t.id} className="irg-check-row" style={{ margin: 0 }}>
                <input
                  type="checkbox"
                  checked={web.enabledThemes.includes(t.id)}
                  onChange={() => toggleTheme(t.id)}
                  data-testid={`web-theme-${t.id}`}
                />
                <span>{t.label}</span>
              </label>
            ))}
          </div>
          {errors.enabledThemes && <small className="irg-err-text" style={{ display: 'block', marginTop: 8 }}>{errors.enabledThemes}</small>}
        </div>
      </div>

      <div className="irg-card">
        <div className="irg-card-head">
          <h3>How website settings apply</h3>
        </div>
        <p className="irg-muted">Homepage copy and <code>enabledLanguages</code> / <code>enabledThemes</code> are read live from the public <code>website</code> settings row. Existing published letters keep their frozen snapshot labels until explicitly updated.</p>
        <ul className="irg-clean-list">
          <li>Homepage shows your custom hero title/subtitle/intro/footer when non-empty, otherwise its built-in Wiladat copy.</li>
          <li><code>/create</code> and the publish RPC honor <code>enabledLanguages</code> and <code>enabledThemes</code> immediately after saving.</li>
          <li>Envelope &amp; button labels here apply to new snapshots published via Publish &amp; Links.</li>
        </ul>
        <button type="button" className="irg-btn irg-btn-gold irg-mt" onClick={openPreview} data-testid="website-preview-btn">
          Preview Scene 1 heading &amp; Open button
        </button>
      </div>

      {previewCfg && (
        <ShareStudio open={true} initialLang="en" onClose={() => setPreviewCfg(null)} letterConfig={previewCfg} />
      )}
    </section>
  );
}
