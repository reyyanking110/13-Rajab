import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { DEFAULT_WEBSITE_SETTINGS, type LetterConfig, type WebsiteSettings } from '../../types/platform';
import { useAdmin } from '../context';
import { normalizeWebsiteValue } from '../helpers';
import { ShareStudio } from '../../components/ShareStudio';

export function WebsiteModule() {
  const { website, events, reloadSettings, notify } = useAdmin();
  const [web, setWeb] = useState<WebsiteSettings>(website);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [previewCfg, setPreviewCfg] = useState<LetterConfig | null>(null);

  useEffect(() => setWeb(website), [website]);

  const handleSave = async () => {
    const next = normalizeWebsiteValue(web);
    const errs: Record<string, string> = {};
    if (next.siteTitle.length < 3 || next.siteTitle.length > 80) errs.siteTitle = 'Site title must be 3–80 characters.';
    if (next.defaultSealedTitle.length < 3 || next.defaultSealedTitle.length > 80) errs.defaultSealedTitle = 'Default sealed title must be 3–80 characters.';
    if (next.openButtonLabel.length < 3 || next.openButtonLabel.length > 40) errs.openButtonLabel = 'Open button label must be 3–40 characters.';
    if (next.shareFooterText.length > 140) errs.shareFooterText = 'Share footer text can be at most 140 characters (0–140 allowed).';
    setErrors(errs);
    if (Object.keys(errs).length > 0) {
      notify('Please fix the website/share field lengths before saving.', 'error');
      return;
    }
    if (busy) return;
    setBusy(true);
    try {
      const { error } = await supabase
        .from('irg_settings')
        .upsert({ key: 'website', value: next }, { onConflict: 'key' });
      if (error) throw new Error(error.message);
      await reloadSettings();
      notify('Website & share settings saved. New publishes and republishes will embed the new labels and share footer.');
    } catch (err) {
      notify(err instanceof Error ? err.message : String(err), 'error');
    } finally {
      setBusy(false);
    }
  };

  const openPreview = () => {
    const sample = events.find((e) => e.slug === '13-rajab') ?? events[0];
    const cfg: LetterConfig = {
      lines: sample
        ? { ar: sample.line_ar, ur: sample.line_ur, en: sample.line_en }
        : { ar: 'سَلَامٌ عَلَيْكَ يَا أَمِيرَ الْمُؤْمِنِينَ', ur: 'ولادتِ باسعادت حضرت امام علی علیہ السلام مبارک', en: 'Wiladat-e-Mola Ali (A.S.) Mubarak' },
      titleEn: sample?.title_en ?? 'Sample Royal Letter',
      sealedTitle: web.defaultSealedTitle,
      openLabel: web.openButtonLabel,
      calligraphyAr: sample?.calligraphy_ar ?? '',
      theme: sample?.theme ?? 'royal-emerald',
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
          <h2>Website &amp; Share</h2>
          <p className="irg-muted">Customize the envelope's Scene 1 title and button label plus the footer line added to WhatsApp shares for published links.</p>
        </div>
        <div className="irg-btn-row">
          <button type="button" className="irg-btn irg-btn-ghost irg-btn-small" onClick={() => setWeb({ ...DEFAULT_WEBSITE_SETTINGS })}>
            Reset to platform defaults
          </button>
          <button type="button" className="irg-btn irg-btn-primary" disabled={busy} onClick={() => void handleSave()} data-testid="website-save-btn">
            {busy ? 'Saving…' : 'Save website & share settings'}
          </button>
        </div>
      </div>

      <div className="irg-two-col">
        <div className="irg-card">
          <div className="irg-card-head">
            <h3>Envelope &amp; share text</h3>
          </div>
          <label className="irg-field">
            <span>Platform site title ({web.siteTitle.length}/80)</span>
            <input type="text" className="irg-input" value={web.siteTitle} onChange={(e) => setWeb({ ...web, siteTitle: e.target.value })} data-testid="web-siteTitle" />
            {errors.siteTitle && <small className="irg-err-text">{errors.siteTitle}</small>}
          </label>

          <label className="irg-field">
            <span>Default sealed heading on Scene 1 ({web.defaultSealedTitle.length}/80)</span>
            <input type="text" className="irg-input" value={web.defaultSealedTitle} onChange={(e) => setWeb({ ...web, defaultSealedTitle: e.target.value })} data-testid="web-defaultSealedTitle" />
            <small className="irg-help">Default: “A Special Message Awaits You”. Appears above the Open Letter button.</small>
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
            <textarea rows={3} className="irg-textarea" value={web.shareFooterText} onChange={(e) => setWeb({ ...web, shareFooterText: e.target.value })} placeholder="e.g. With love and salam — 13 Rajab Royal Letters" data-testid="web-shareFooterText" />
            <small className="irg-help">Appended below your share note and above the link in WhatsApp messages shared from links published with this setting.</small>
            {errors.shareFooterText && <small className="irg-err-text">{errors.shareFooterText}</small>}
          </label>
        </div>

        <div className="irg-card">
          <div className="irg-card-head">
            <h3>How website settings apply</h3>
          </div>
          <p className="irg-muted">Published links are intentionally <strong>frozen</strong> for reliability. Changing these settings never edits an existing published snapshot silently.</p>
          <ul className="irg-clean-list">
            <li>New publishes and explicit <strong>Republish</strong> actions include these labels and WhatsApp footer text.</li>
            <li>Already-published links keep their current labels until republished in <strong>Publish &amp; Links</strong>.</li>
            <li>The public <code>/</code> homepage 13 Rajab modal always keeps its original homepage wording.</li>
          </ul>
          <button type="button" className="irg-btn irg-btn-gold irg-mt" onClick={openPreview} data-testid="website-preview-btn">
            Preview Scene 1 heading &amp; Open button
          </button>
        </div>
      </div>

      {previewCfg && (
        <ShareStudio open={true} initialLang="en" onClose={() => setPreviewCfg(null)} letterConfig={previewCfg} />
      )}
    </section>
  );
}
