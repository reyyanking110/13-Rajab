import { useEffect, useMemo, useRef, useState } from 'react';
import { supabase } from '../../lib/supabase';
import {
  EVENT_THEME_LIST,
  MOTIF_LIST,
  isValidCategory,
  isValidMotif,
  isValidTheme,
  normalizeTypography,
  slugify,
  validateEventDraft,
  type DbTemplate,
  type EventCategory,
  type EventThemeId,
  type LetterConfig,
  type MotifId,
  type TypographyConfig,
} from '../../types/platform';
import { useAdmin } from '../context';
import { THEMES_SWATCH_PREVIEW } from './swatches';
import { draftFromTemplate } from '../helpers';
import { ConfirmButton } from '../ui';
import { ShareStudio } from '../../components/ShareStudio';

interface TemplateFormState {
  id?: string;
  is_builtin: boolean;
  name: string;
  category: EventCategory;
  theme: EventThemeId;
  motif: MotifId;
  line_ar: string;
  line_ur: string;
  line_en: string;
  calligraphy_ar: string;
  share_text: string;
  typography: TypographyConfig;
  animation_speed: number;
  show_motes: boolean;
  is_published: boolean;
}

function tplToForm(t: DbTemplate): TemplateFormState {
  return {
    id: t.id,
    is_builtin: t.is_builtin,
    name: t.name,
    category: 'Wiladat',
    theme: t.theme,
    motif: t.motif,
    line_ar: t.line_ar,
    line_ur: t.line_ur,
    line_en: t.line_en,
    calligraphy_ar: t.calligraphy_ar ?? '',
    share_text: t.share_text ?? '',
    typography: normalizeTypography(t.typography),
    animation_speed: Number(t.animation_speed),
    show_motes: Boolean(t.show_motes),
    is_published: t.is_published !== false,
  };
}

function emptyTemplateForm(): TemplateFormState {
  return {
    is_builtin: false,
    name: '',
    category: 'Wiladat',
    theme: 'royal-emerald',
    motif: 'shamsa',
    line_ar: 'سَلَامٌ عَلَيْكَ يَا أَمِيرَ الْمُؤْمِنِينَ',
    line_ur: 'ولادتِ باسعادت حضرت امام علی علیہ السلام مبارک',
    line_en: 'Wiladat-e-Mola Ali (A.S.) Mubarak',
    calligraphy_ar: 'أَمِيرُ الْمُؤْمِنِين',
    share_text: 'Wiladat Mubarak to you and your family!',
    typography: { arScale: 1, urScale: 1, enScale: 1, lineHeightScale: 1 },
    animation_speed: 1,
    show_motes: true,
    is_published: true,
  };
}

export function TemplatesModule() {
  const { templates, events, typography, animation, website, reloadTemplates, setDraftPrefill, setActiveTab, notify } = useAdmin();
  const [form, setForm] = useState<TemplateFormState>(() => {
    const first = templates.find((t) => t.is_builtin) ?? templates[0];
    return first ? tplToForm(first) : emptyTemplateForm();
  });
  const [isEditingExisting, setIsEditingExisting] = useState(true);
  const [confirmBuiltin, setConfirmBuiltin] = useState(false);
  const [tplErrors, setTplErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [previewCfg, setPreviewCfg] = useState<LetterConfig | null>(null);

  const initRef = useRef(false);
  const touchedFormRef = useRef(false);
  useEffect(() => {
    if (initRef.current || touchedFormRef.current || templates.length === 0) return;
    initRef.current = true;
    const first = templates.find((t) => t.is_builtin) ?? templates[0];
    setForm(tplToForm(first));
    setIsEditingExisting(true);
  }, [templates]);

  const builtinsCount = templates.filter((t) => t.is_builtin).length;

  const validateForm = (f: TemplateFormState): Record<string, string> => {
    const errs: Record<string, string> = {};
    const name = f.name.trim();
    if (name.length < 3 || name.length > 80) errs.name = 'Template name must be 3–80 characters.';
    if (!isValidCategory(f.category)) errs.category = 'Choose a valid category.';
    if (!isValidTheme(f.theme)) errs.theme = 'Choose a valid theme.';
    if (!isValidMotif(f.motif)) errs.motif = 'Choose a valid motif.';
    const lineCheck = validateEventDraft({
      line_ar: f.line_ar,
      line_ur: f.line_ur,
      line_en: f.line_en,
      calligraphy_ar: f.calligraphy_ar ?? '',
    });
    for (const k of ['line_ar', 'line_ur', 'line_en', 'calligraphy_ar']) {
      if (lineCheck[k]) errs[k] = lineCheck[k];
    }
    if ((f.share_text ?? '').length > 700) errs.share_text = 'Share text must be 700 characters or fewer.';
    if (!Number.isFinite(Number(f.animation_speed)) || f.animation_speed < 0.5 || f.animation_speed > 2) {
      errs.animation_speed = 'Animation speed must be between 0.5 and 2.';
    }
    return errs;
  };

  const openEdit = (t: DbTemplate) => {
    touchedFormRef.current = true;
    setForm(tplToForm(t));
    setIsEditingExisting(true);
    setConfirmBuiltin(false);
    setTplErrors({});
  };

  const openDuplicateForm = (t: DbTemplate) => {
    const names = new Set(templates.map((x) => x.name.toLowerCase()));
    let nm = `${t.name} Copy`.slice(0, 80);
    let n = 2;
    while (names.has(nm.toLowerCase())) {
      nm = `${t.name} Copy ${n}`.slice(0, 80);
      n += 1;
    }
    setForm({ ...tplToForm(t), id: undefined, is_builtin: false, name: nm });
    setIsEditingExisting(false);
    setConfirmBuiltin(false);
    setTplErrors({});
  };

  const openNewCustom = () => {
    touchedFormRef.current = true;
    setForm({ ...emptyTemplateForm(), name: 'My Custom Greeting Template' });
    setIsEditingExisting(false);
    setConfirmBuiltin(false);
    setTplErrors({});
  };

  const writeTemplate = async (asCopy: boolean) => {
    const errs = validateForm(form);
    setTplErrors(errs);
    if (Object.keys(errs).length > 0) {
      notify('Please fix the highlighted template fields.', 'error');
      return;
    }
    setBusy(true);
    try {
      const payload = {
        name: form.name.trim(),
        category: 'Wiladat',
        theme: form.theme,
        motif: form.motif,
        line_ar: form.line_ar.trim(),
        line_ur: form.line_ur.trim(),
        line_en: form.line_en.trim(),
        calligraphy_ar: form.calligraphy_ar.trim(),
        share_text: form.share_text.trim(),
        typography: normalizeTypography(form.typography),
        animation_speed: Math.round(form.animation_speed * 100) / 100,
        show_motes: form.show_motes,
        is_published: Boolean(form.is_published),
      };

      if (isEditingExisting && form.id && !asCopy) {
        const { error } = await supabase.from('irg_templates').update(payload).eq('id', form.id);
        if (error) {
          if (error.code === '23505') throw new Error(`Template name "${payload.name}" already exists — pick a different name.`);
          throw new Error(error.message);
        }
        notify(`Saved template "${payload.name}".`);
      } else {
        let insertName = payload.name;
        const names = new Set(templates.map((t) => t.name.toLowerCase()));
        if (asCopy || names.has(insertName.toLowerCase())) {
          const baseName = `${payload.name.replace(/ \(Custom\)$/, '')} (Custom)`.slice(0, 80);
          insertName = baseName;
          let i = 2;
          while (names.has(insertName.toLowerCase())) {
            insertName = `${baseName.slice(0, 72)} ${i}`.slice(0, 80);
            i += 1;
          }
        }
        const { error } = await supabase.from('irg_templates').insert({ ...payload, name: insertName, is_builtin: false, is_published: Boolean(form.is_published) });
        if (error) throw new Error(error.message);
        notify(`Created custom template "${insertName}".`);
      }
      await reloadTemplates();
      setConfirmBuiltin(false);
    } catch (err) {
      notify(err instanceof Error ? err.message : String(err), 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveClick = () => {
    if (isEditingExisting && form.is_builtin) {
      const errs = validateForm(form);
      setTplErrors(errs);
      if (Object.keys(errs).length === 0) setConfirmBuiltin(true);
      else notify('Please fix validation issues in template fields.', 'error');
      return;
    }
    void writeTemplate(false);
  };

  const quickToggleTemplatePublished = async (t: DbTemplate) => {
    const nextPublished = !(t.is_published !== false);
    try {
      const { error } = await supabase
        .from('irg_templates')
        .update({ is_published: nextPublished })
        .eq('id', t.id);
      if (error) throw new Error(error.message);
      if (form.id === t.id) setForm((prev) => ({ ...prev, is_published: nextPublished }));
      await reloadTemplates();
      notify(
        nextPublished
          ? `"${t.name}" is now published and visible in the /create template picker.`
          : `"${t.name}" is now unpublished — hidden from /create (admin library still lists it).`,
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : String(err), 'error');
    }
  };

  const deleteCustom = async (t: DbTemplate) => {
    if (t.is_builtin) {
      notify('Built-in templates cannot be deleted — duplicate them to make custom variants.', 'info');
      return;
    }
    try {
      const { error } = await supabase.from('irg_templates').delete().eq('id', t.id);
      if (error) throw new Error(error.message);
      await reloadTemplates();
      notify(`Deleted custom template "${t.name}".`);
      if (form.id === t.id) openNewCustom();
    } catch (err) {
      notify(err instanceof Error ? err.message : String(err), 'error');
    }
  };

  const useTemplateForEvent = (t: DbTemplate) => {
    const used = new Set(events.map((e) => e.slug));
    const d = draftFromTemplate(t, used, { typography, animation });
    setDraftPrefill(d);
    setActiveTab('events');
    notify(`Loaded "${t.name}" into a new event draft — choose Hijri date, slug and titles, then Save & Publish.`, 'info');
  };

  const openPreview = (src: { line_ar: string; line_ur: string; line_en: string; theme: EventThemeId; motif: MotifId; show_motes: boolean; animation_speed: number | string; calligraphy_ar: string | null; typography: Partial<TypographyConfig> | null | undefined; name: string }) => {
    const cfg: LetterConfig = {
      lines: { ar: src.line_ar.trim(), ur: src.line_ur.trim(), en: src.line_en.trim() },
      titleEn: `${src.name} — template preview`,
      sealedTitle: website.defaultSealedTitle,
      openLabel: website.openButtonLabel,
      calligraphyAr: src.calligraphy_ar ?? '',
      theme: src.theme,
      motif: src.motif,
      showMotes: src.show_motes,
      animationSpeed: Number(src.animation_speed) || 1,
      typography: normalizeTypography(src.typography),
      shareUrl: `${window.location.origin}/`,
      shareText: '',
    };
    setPreviewCfg(cfg);
  };

  const previewTemplateFromForm = useMemo(() => ({
    name: form.name || 'Template preview',
    line_ar: form.line_ar,
    line_ur: form.line_ur,
    line_en: form.line_en,
    theme: form.theme,
    motif: form.motif,
    show_motes: form.show_motes,
    animation_speed: Number(form.animation_speed) || 1,
    calligraphy_ar: form.calligraphy_ar,
    typography: form.typography,
  }), [form.name, form.line_ar, form.line_ur, form.line_en, form.theme, form.motif, form.show_motes, form.animation_speed, form.calligraphy_ar, form.typography]);

  const slugifiedPreview = slugify(form.name || 'template');

  return (
    <section className="irg-module" data-testid="module-templates">
      <div className="irg-section-head">
        <div>
          <h2>Templates</h2>
          <p className="irg-muted">
            Reusable Wiladat letter designs with three handwritten lines, theme and motion. Only templates with <code>is_published = true</code> appear in the public <code>/create</code> picker (RLS enforced). Built-in templates ({builtinsCount}) can be used, duplicated, or overwritten after confirmation.
          </p>
        </div>
        <button type="button" className="irg-btn irg-btn-primary" onClick={openNewCustom} data-testid="tpl-new-btn">
          + New custom template
        </button>
      </div>

      <div className="irg-tpl-grid">
        {templates.map((t) => (
          <div key={t.id} className={`irg-card irg-tpl-card${t.is_builtin ? ' is-builtin' : ''}`} data-template-name={t.name}>
            <div className="irg-tpl-card-top">
              <span
                className="irg-tpl-dot"
                title={THEMES_SWATCH_PREVIEW[t.theme]?.innerCss}
                style={{ background: THEMES_SWATCH_PREVIEW[t.theme]?.innerCss }}
              />
              <span className="irg-cat-chip irg-cat-generic">{t.category}</span>
              {t.is_builtin ? <span className="irg-chip irg-chip-gold">Built-in</span> : <span className="irg-chip irg-chip-soft">Custom</span>}
              {t.is_published !== false ? (
                <span className="irg-chip irg-chip-green" data-tpl-status={t.id}>Published</span>
              ) : (
                <span className="irg-chip irg-chip-muted" data-tpl-status={t.id}>Hidden</span>
              )}
            </div>
            <h3>{t.name}</h3>
            <div dir="rtl" lang="ar" className="irg-prev-line irg-font-ar">{t.line_ar}</div>
            <div dir="rtl" lang="ur" className="irg-prev-line irg-font-ur">{t.line_ur}</div>
            <div dir="ltr" lang="en" className="irg-prev-line irg-font-en">{t.line_en}</div>
            <div className="irg-btn-row irg-tpl-btn-wrap">
              <button type="button" className="irg-btn irg-btn-small irg-btn-primary" onClick={() => useTemplateForEvent(t)} data-use-tpl={t.id}>
                Use for new event
              </button>
              <button type="button" className="irg-btn irg-btn-small irg-btn-outline" onClick={() => openEdit(t)}>
                Edit
              </button>
              <button type="button" className="irg-btn irg-btn-small irg-btn-outline" onClick={() => openDuplicateForm(t)} data-dup-tpl={t.name}>
                Duplicate
              </button>
              <button type="button" className="irg-btn irg-btn-small irg-btn-ghost" onClick={() => openPreview(t)}>
                Preview
              </button>
              <button
                type="button"
                className={`irg-btn irg-btn-small ${t.is_published !== false ? 'irg-btn-outline' : 'irg-btn-gold'}`}
                onClick={() => void quickToggleTemplatePublished(t)}
                data-testid={`tpl-publish-toggle-${t.id}`}
                data-toggle-tpl-published={t.id}
              >
                {t.is_published !== false ? 'Unpublish from /create' : 'Publish to /create'}
              </button>
              {!t.is_builtin && (
                <ConfirmButton label="Delete" confirmLabel="Confirm delete" onConfirm={() => deleteCustom(t)} />
              )}
            </div>
          </div>
        ))}
      </div>

      <div className="irg-card irg-tpl-editor" data-testid="tpl-editor">
        <div className="irg-card-head">
          <h3>
            {isEditingExisting
              ? `Edit template: ${form.name}`
              : 'New custom template (not saved yet)'}
          </h3>
          <span className="irg-small-text irg-muted">Preview slug style example: {slugifiedPreview || 'template'}</span>
        </div>

        {Object.keys(tplErrors).length > 0 && (
          <div className="irg-validation-box" role="alert">
            <ul>{Object.entries(tplErrors).map(([k, v]) => <li key={k}>{v}</li>)}</ul>
          </div>
        )}

        <div className="irg-grid-3">
          <label className="irg-field">
            <span>Template name</span>
            <input type="text" className="irg-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} data-testid="tpl-name-input" />
          </label>
          <label className="irg-field">
            <span>Category</span>
            <select className="irg-select" value="Wiladat" onChange={() => setForm({ ...form, category: 'Wiladat' })}>
              <option value="Wiladat">Wiladat</option>
            </select>
          </label>
          <label className="irg-field">
            <span>Theme</span>
            <select className="irg-select" value={form.theme} onChange={(e) => setForm({ ...form, theme: e.target.value as EventThemeId })}>
              {EVENT_THEME_LIST.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
            </select>
          </label>
        </div>

        <label className="irg-field">
          <span>Arabic line ({form.line_ar.length}/56)</span>
          <input type="text" dir="rtl" lang="ar" className="irg-input irg-font-ar" value={form.line_ar} onChange={(e) => setForm({ ...form, line_ar: e.target.value })} data-testid="tpl-line-ar" />
        </label>
        <label className="irg-field">
          <span>Urdu line ({form.line_ur.length}/62)</span>
          <input type="text" dir="rtl" lang="ur" className="irg-input irg-font-ur" value={form.line_ur} onChange={(e) => setForm({ ...form, line_ur: e.target.value })} data-testid="tpl-line-ur" />
        </label>
        <label className="irg-field">
          <span>English line ({form.line_en.length}/64)</span>
          <input type="text" dir="ltr" className="irg-input irg-font-en" value={form.line_en} onChange={(e) => setForm({ ...form, line_en: e.target.value })} data-testid="tpl-line-en" />
        </label>

        <div className="irg-grid-3">
          <label className="irg-field">
            <span>Envelope calligraphy (AR, ≤60)</span>
            <input type="text" dir="rtl" lang="ar" className="irg-input irg-font-ar" value={form.calligraphy_ar} onChange={(e) => setForm({ ...form, calligraphy_ar: e.target.value })} />
          </label>
          <label className="irg-field">
            <span>Motif</span>
            <select className="irg-select" value={form.motif} onChange={(e) => setForm({ ...form, motif: e.target.value as MotifId })}>
              {MOTIF_LIST.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
            </select>
          </label>
          <label className="irg-field">
            <span>Animation speed ({Number(form.animation_speed).toFixed(2)}×)</span>
            <input type="range" min={0.5} max={2} step={0.05} value={form.animation_speed} onChange={(e) => setForm({ ...form, animation_speed: Number(e.target.value) })} />
          </label>
        </div>

        <label className="irg-field">
          <span>Extra WhatsApp share note</span>
          <textarea rows={2} className="irg-textarea" value={form.share_text} onChange={(e) => setForm({ ...form, share_text: e.target.value })} />
        </label>

        <label className="irg-check-row">
          <input type="checkbox" checked={form.show_motes} onChange={(e) => setForm({ ...form, show_motes: e.target.checked })} />
          Show golden motes for templates using these settings
        </label>

        <label className="irg-check-row">
          <input
            type="checkbox"
            checked={form.is_published}
            onChange={(e) => setForm({ ...form, is_published: e.target.checked })}
            data-testid="tpl-is-published"
          />
          Published on <code>/create</code> (public visitors see and can use this Wiladat template)
        </label>

        {confirmBuiltin && (
          <div className="irg-confirm-box" role="alertdialog" aria-label="Confirm editing built-in template" data-testid="tpl-builtin-confirm">
            <p><strong>“{form.name}” is a built-in template.</strong> Confirm overwriting it, or save your edits as a separate custom copy instead.</p>
            <div className="irg-btn-row">
              <button type="button" className="irg-btn irg-btn-primary" disabled={busy} onClick={() => void writeTemplate(false)} data-testid="tpl-confirm-builtin-save">
                Confirm save built-in
              </button>
              <button type="button" className="irg-btn irg-btn-outline" disabled={busy} onClick={() => void writeTemplate(true)}>
                Save as custom copy
              </button>
              <button type="button" className="irg-btn irg-btn-ghost" onClick={() => setConfirmBuiltin(false)}>
                Cancel
              </button>
            </div>
          </div>
        )}

        <div className="irg-btn-row">
          <button type="button" className="irg-btn irg-btn-primary" disabled={busy} onClick={handleSaveClick} data-testid="tpl-save-btn">
            {isEditingExisting && form.is_builtin ? 'Save changes (asks confirmation)' : 'Save template'}
          </button>
          <button type="button" className="irg-btn irg-btn-gold" onClick={() => openPreview(previewTemplateFromForm)} data-testid="tpl-preview-btn">
            Preview animated letter
          </button>
          {!isEditingExisting && <span className="irg-muted irg-small-text">New template will be marked Custom.</span>}
        </div>
      </div>

      {previewCfg && (
        <ShareStudio open={true} initialLang="en" onClose={() => setPreviewCfg(null)} letterConfig={previewCfg} />
      )}
    </section>
  );
}
