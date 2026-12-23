/**
 * Generates supabase/seed.sql deterministically from the verified Wiladat-only TypeScript
 * library (src/data/eventsSeed.ts). Initial published snapshots are materialized
 * directly from irg_events by SQL jsonb_build_object using the exact LetterSnapshot schema.
 * Run from repo root: node scripts/generate-seed-sql.mjs
 *
 * Note: apply migrations (supabase/migrations/*) before seed.sql — they enforce
 * category = 'Wiladat' on irg_events, irg_templates and irg_published_greetings.
 */
import { buildSync } from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const tmpEntry = `/tmp/irg-seed-entry-${process.pid}.ts`;
const tmpOut = `/tmp/irg-seed-entry-${process.pid}.mjs`;

fs.writeFileSync(
  tmpEntry,
  `export { SEED_EVENTS, SEED_TEMPLATES } from '${path.join(root, 'src/data/eventsSeed.ts')}';
export { DEFAULT_WEBSITE_SETTINGS, DEFAULT_CALENDAR_SETTINGS, DEFAULT_ANIMATION, DEFAULT_TYPOGRAPHY } from '${path.join(root, 'src/types/platform.ts')}';`,
);
buildSync({
  entryPoints: [tmpEntry],
  bundle: true,
  platform: 'node',
  format: 'esm',
  outfile: tmpOut,
  logLevel: 'silent',
});
const mod = await import(pathToFileURL(tmpOut).href);
fs.unlinkSync(tmpEntry);
fs.unlinkSync(tmpOut);

const { SEED_EVENTS, SEED_TEMPLATES } = mod;
if (SEED_EVENTS.some((e) => e.category !== 'Wiladat') || SEED_TEMPLATES.some((t) => t.category !== 'Wiladat')) {
  throw new Error('Refusing to generate seed.sql with non-Wiladat rows.');
}

function q(val) {
  if (val === null || val === undefined) return 'NULL';
  return `'${String(val).replace(/'/g, "''")}'`;
}
function qj(obj) {
  return `${q(JSON.stringify(obj))}::jsonb`;
}

const lines = [];
lines.push(`-- Seed data for the Wiladat-only Shia Greeting Platform (generated from src/data/eventsSeed.ts)`);
lines.push(`-- ${SEED_EVENTS.length} verified Wiladat (birth) events across 11 Hijri months (Muharram month 1 intentionally has no verified Wiladat), ${SEED_TEMPLATES.length} Wiladat templates.`);
lines.push(`-- ON CONFLICT DO NOTHING preserves edits made later. Dates are Hijri month/day only — never fixed Gregorian dates.`);
lines.push(`-- Requires Wiladat-only migrations to be applied first (category CHECK = 'Wiladat').`);
lines.push('');
lines.push(`INSERT INTO public.irg_settings (key, value) VALUES`);
lines.push(`  ('website', ${qj(mod.DEFAULT_WEBSITE_SETTINGS)}),`);
lines.push(`  ('calendar', ${qj(mod.DEFAULT_CALENDAR_SETTINGS)}),`);
lines.push(`  ('typography', ${qj(mod.DEFAULT_TYPOGRAPHY)}),`);
lines.push(`  ('animation', ${qj(mod.DEFAULT_ANIMATION)})`);
lines.push(`ON CONFLICT (key) DO NOTHING;`);
lines.push('');

lines.push(`INSERT INTO public.irg_templates (id, name, category, theme, motif, line_ar, line_ur, line_en, calligraphy_ar, share_text, typography, animation_speed, show_motes, is_builtin) VALUES`);
SEED_TEMPLATES.forEach((t, i) => {
  lines.push(
    `  (${q(t.id)}, ${q(t.name)}, ${q(t.category)}, ${q(t.theme)}, ${q(t.motif)}, ${q(t.line_ar)}, ${q(t.line_ur)}, ${q(t.line_en)}, ${q(t.calligraphy_ar)}, ${q(t.share_text)}, ${qj(t.typography)}, ${Number(t.animation_speed).toFixed(2)}, ${t.show_motes}, true)${i < SEED_TEMPLATES.length - 1 ? ',' : ''}`,
  );
});
lines.push(`ON CONFLICT (name) DO NOTHING;`);
lines.push('');

lines.push(`INSERT INTO public.irg_events (id, slug, hijri_month, hijri_day, category, title_en, title_ur, title_ar, line_ar, line_ur, line_en, calligraphy_ar, share_text, description, source_notes, theme, motif, show_motes, animation_speed, typography, is_enabled, is_seed) VALUES`);
SEED_EVENTS.forEach((e, i) => {
  lines.push(
    `  (${q(e.id)}, ${q(e.slug)}, ${e.hijri_month}, ${e.hijri_day}, ${q(e.category)}, ${q(e.title_en)}, ${q(e.title_ur)}, ${q(e.title_ar)}, ${q(e.line_ar)}, ${q(e.line_ur)}, ${q(e.line_en)}, ${q(e.calligraphy_ar)}, ${q(e.share_text)}, ${q(e.description)}, ${q(e.source_notes)}, ${q(e.theme)}, ${q(e.motif)}, ${e.show_motes}, ${Number(e.animation_speed).toFixed(2)}, ${qj(e.typography)}, true, true)${i < SEED_EVENTS.length - 1 ? ',' : ''}`,
  );
});
lines.push(`ON CONFLICT (slug) DO NOTHING;`);
lines.push('');

const snapshotExpr = (slugExpr) =>
  `jsonb_build_object(` +
  `'version', 1, ` +
  `'slug', ${slugExpr}, ` +
  `'eventId', e.id::text, ` +
  `'category', 'Wiladat', ` +
  `'hijriMonth', e.hijri_month, ` +
  `'hijriDay', e.hijri_day, ` +
  `'titleEn', e.title_en, ` +
  `'titleUr', e.title_ur, ` +
  `'titleAr', e.title_ar, ` +
  `'description', e.description, ` +
  `'theme', e.theme, ` +
  `'motif', e.motif, ` +
  `'lineAr', e.line_ar, ` +
  `'lineUr', e.line_ur, ` +
  `'lineEn', e.line_en, ` +
  `'calligraphyAr', e.calligraphy_ar, ` +
  `'shareText', e.share_text, ` +
  `'shareFooterText', COALESCE((SELECT value->>'shareFooterText' FROM public.irg_settings WHERE key = 'website'), ''), ` +
  `'showMotes', e.show_motes, ` +
  `'animationSpeed', e.animation_speed, ` +
  `'sealedTitle', COALESCE((SELECT value->>'defaultSealedTitle' FROM public.irg_settings WHERE key = 'website'), 'A Special Message Awaits You'), ` +
  `'openLabel', COALESCE((SELECT value->>'openButtonLabel' FROM public.irg_settings WHERE key = 'website'), 'Open Letter'), ` +
  `'typography', e.typography, ` +
  `'calendar', jsonb_build_object('convention', 'umalqura', 'dayOffset', 0)` +
  `)`;

lines.push(`INSERT INTO public.irg_published_greetings (slug, event_id, title, snapshot, is_published)`);
lines.push(`SELECT e.slug, e.id, e.title_en, ${snapshotExpr('e.slug')}, true`);
lines.push(`FROM public.irg_events e WHERE e.is_seed = true AND e.category = 'Wiladat'`);
lines.push(`ON CONFLICT (slug) DO NOTHING;`);
lines.push('');

const outPath = path.join(root, 'supabase/seed.sql');
fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, lines.join('\n'), 'utf8');
console.log(
  `Wrote ${outPath} (${Buffer.byteLength(lines.join('\n'))} bytes, ${SEED_EVENTS.length} Wiladat events, ${SEED_TEMPLATES.length} Wiladat templates, ${SEED_EVENTS.length} published Wiladat links).`,
);
