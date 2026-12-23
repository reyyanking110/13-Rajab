import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { DEFAULT_ANIMATION, DEFAULT_TYPOGRAPHY, TYPOGRAPHY_MAX, TYPOGRAPHY_MIN, normalizeTypography, type AnimationSettings, type LetterConfig, type TypographyConfig } from '../../types/platform';
import { useAdmin } from '../context';
import { normalizeAnimationValue } from '../helpers';
import { ShareStudio } from '../../components/ShareStudio';

export function DesignModule() {
  const { typography, animation, events, website, reloadSettings, notify } = useAdmin();
  const [typo, setTypo] = useState<TypographyConfig>(typography);
  const [anim, setAnim] = useState<AnimationSettings>(animation);
  const [busy, setBusy] = useState(false);
  const [previewCfg, setPreviewCfg] = useState<LetterConfig | null>(null);

  useEffect(() => setTypo(typography), [typography]);
  useEffect(() => setAnim(animation), [animation]);

  const setT = (key: keyof TypographyConfig, value: number) => {
    setTypo((prev) => ({ ...prev, [key]: Math.min(TYPOGRAPHY_MAX, Math.max(TYPOGRAPHY_MIN, Math.round(value * 100) / 100)) }));
  };

  const handleSave = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const tVal = normalizeTypography(typo);
      const aVal = normalizeAnimationValue(anim);
      const { error: e1 } = await supabase
        .from('irg_settings')
        .upsert({ key: 'typography', value: tVal }, { onConflict: 'key' });
      if (e1) throw new Error(e1.message);
      const { error: e2 } = await supabase
        .from('irg_settings')
        .upsert({ key: 'animation', value: aVal }, { onConflict: 'key' });
      if (e2) throw new Error(e2.message);
      await reloadSettings();
      notify('Typography and animation settings saved. They prefill new event drafts and template-based defaults.');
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
      titleEn: 'Typography & Animation Preview',
      calligraphyAr: sample?.calligraphy_ar ?? 'أَمِيرُ الْمُؤْمِنِين',
      theme: sample?.theme ?? 'royal-emerald',
      motif: sample?.motif ?? 'shamsa',
      sealedTitle: website.defaultSealedTitle,
      openLabel: website.openButtonLabel,
      showMotes: anim.showMotes,
      animationSpeed: anim.speed,
      typography: normalizeTypography(typo),
      shareUrl: `${window.location.origin}/`,
    };
    setPreviewCfg(cfg);
  };

  const sliders: Array<[keyof TypographyConfig, string]> = [
    ['arScale', 'Arabic calligraphy size scale'],
    ['urScale', 'Urdu Nastaliq size scale'],
    ['enScale', 'English verse size scale'],
    ['lineHeightScale', 'Line spacing / height scale'],
  ];

  return (
    <section className="irg-module" data-testid="module-design">
      <div className="irg-section-head">
        <div>
          <h2>Typography &amp; Animation</h2>
          <p className="irg-muted">Set default calligraphy scale, line height, writing speed and ambient golden motes for new letters and templates.</p>
        </div>
        <div className="irg-btn-row">
          <button
            type="button"
            className="irg-btn irg-btn-ghost irg-btn-small"
            onClick={() => {
              setTypo({ ...DEFAULT_TYPOGRAPHY });
              setAnim({ ...DEFAULT_ANIMATION });
            }}
          >
            Reset to 1× defaults
          </button>
          <button type="button" className="irg-btn irg-btn-primary" disabled={busy} onClick={() => void handleSave()} data-testid="design-save-btn">
            {busy ? 'Saving…' : 'Save design defaults'}
          </button>
        </div>
      </div>

      <div className="irg-two-col">
        <div className="irg-card">
          <div className="irg-card-head">
            <h3>Typography scales (0.85–1.15)</h3>
          </div>
          <p className="irg-muted">Lines still auto-fit inside the gold hairline so longer greetings never wrap or overflow. Individual events can override these in Events Library.</p>
          {sliders.map(([key, label]) => (
            <label key={key} className="irg-field">
              <span>{label}: <strong data-testid={`typo-val-${key}`}>{typo[key].toFixed(2)}</strong>×</span>
              <input
                type="range"
                min={TYPOGRAPHY_MIN}
                max={TYPOGRAPHY_MAX}
                step={0.01}
                value={typo[key]}
                onChange={(e) => setT(key, Number(e.target.value))}
                data-typo-range={key}
              />
            </label>
          ))}
        </div>

        <div className="irg-card">
          <div className="irg-card-head">
            <h3>Animation settings</h3>
          </div>
          <label className="irg-field">
            <span>Writing &amp; sequence speed: <strong data-testid="anim-speed-val">{Number(anim.speed).toFixed(2)}</strong>× (0.5–2)</span>
            <input
              type="range"
              min={0.5}
              max={2}
              step={0.05}
              value={anim.speed}
              onChange={(e) => setAnim({ ...anim, speed: Number(e.target.value) })}
              data-testid="anim-speed-range"
            />
            <small className="irg-help">0.5× is twice as slow, 1× is the cinematic default, 2× is twice as fast. At speed 1 every scene timing matches the homepage letter.</small>
          </label>

          <label className="irg-check-row irg-check-card">
            <input
              type="checkbox"
              checked={anim.showMotes}
              onChange={(e) => setAnim({ ...anim, showMotes: e.target.checked })}
              data-testid="anim-motes-toggle"
            />
            <div>
              <strong>Show floating golden motes</strong>
              <div className="irg-small-text irg-muted">Disable for Shahadat occasions or minimalist minimal-motion letters.</div>
            </div>
          </label>

          <div className="irg-occ-preview irg-mt">
            <strong>How settings flow:</strong>
            <ul className="irg-clean-list irg-mt-sm">
              <li>New events start with these global typography and motion defaults.</li>
              <li>Saved per-event typography and speed are frozen into the snapshot on Publish.</li>
              <li>Changing defaults later does not alter already-published links until republished.</li>
            </ul>
          </div>

          <button type="button" className="irg-btn irg-btn-gold irg-mt" onClick={openPreview} data-testid="design-preview-btn">
            Preview these settings in ShareStudio
          </button>
        </div>
      </div>

      {previewCfg && (
        <ShareStudio open={true} initialLang="en" onClose={() => setPreviewCfg(null)} letterConfig={previewCfg} />
      )}
    </section>
  );
}
