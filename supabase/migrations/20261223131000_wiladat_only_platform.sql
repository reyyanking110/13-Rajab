-- Wiladat-only platform migration: removes all non-Wiladat events, links and template categories,
-- recoverably archiving every removed row in locked (RLS-enabled, non-public) archive tables.
-- Adds category = 'Wiladat' CHECK constraints on irg_events, irg_templates, irg_published_greetings,
-- and enforces Wiladat-only publishing in irg_validate_snapshot() trigger.
-- Preserves all 19 existing Wiladat events & links (13-rajab, 15-shaban, etc.), adds verified 29-shawwal
-- (Wiladat of Hazrat Abu Talib A.S., 29 Shawwal — duas.org Shawaal page & Ziyarat page).
-- Muharram (month 1) intentionally gets 0 entries: consulted Shia calendars record no established Wiladat there.
-- Never touches: irg_admin_users, auth, irg_settings, birthday_surprises, agentguard_*.
-- Full 20-row fresh-database seed lives in supabase/seed.sql (generated from src/data/eventsSeed.ts).
BEGIN;

-- 1. Locked-down recovery archive tables (RLS enabled; NO SELECT grant to PUBLIC/anon/authenticated)
CREATE TABLE IF NOT EXISTS public.irg_archive_removed_events (
  slug text PRIMARY KEY,
  archived_at timestamptz NOT NULL DEFAULT now(),
  row_data jsonb NOT NULL
);
CREATE TABLE IF NOT EXISTS public.irg_archive_removed_links (
  slug text PRIMARY KEY,
  archived_at timestamptz NOT NULL DEFAULT now(),
  row_data jsonb NOT NULL
);
CREATE TABLE IF NOT EXISTS public.irg_archive_removed_templates (
  row_id uuid PRIMARY KEY,
  archived_at timestamptz NOT NULL DEFAULT now(),
  row_data jsonb NOT NULL
);

ALTER TABLE public.irg_archive_removed_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.irg_archive_removed_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.irg_archive_removed_templates ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.irg_archive_removed_events FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.irg_archive_removed_links FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.irg_archive_removed_templates FROM PUBLIC, anon, authenticated;

-- 2. Archive then delete non-Wiladat published links first (FK SET NULL would otherwise orphan them)
INSERT INTO public.irg_archive_removed_links (slug, row_data)
SELECT p.slug, to_jsonb(p)
FROM public.irg_published_greetings p
WHERE COALESCE(p.snapshot->>'category', '') <> 'Wiladat'
   OR (p.event_id IS NOT NULL AND p.event_id IN (SELECT id FROM public.irg_events WHERE category <> 'Wiladat'))
ON CONFLICT (slug) DO NOTHING;

DELETE FROM public.irg_published_greetings p
WHERE COALESCE(p.snapshot->>'category', '') <> 'Wiladat'
   OR (p.event_id IS NOT NULL AND p.event_id IN (SELECT id FROM public.irg_events WHERE category <> 'Wiladat'));

-- 3. Archive then delete non-Wiladat events
INSERT INTO public.irg_archive_removed_events (slug, row_data)
SELECT e.slug, to_jsonb(e)
FROM public.irg_events e
WHERE e.category <> 'Wiladat'
ON CONFLICT (slug) DO NOTHING;

DELETE FROM public.irg_events e
WHERE e.category <> 'Wiladat';

-- 4. Archive then delete non-Wiladat or mourning-palette templates
INSERT INTO public.irg_archive_removed_templates (row_id, row_data)
SELECT t.id, to_jsonb(t)
FROM public.irg_templates t
WHERE t.category <> 'Wiladat' OR t.theme NOT IN ('royal-emerald', 'celestial-sapphire', 'royal-burgundy', 'sacred-crimson', 'ivory-emerald')
ON CONFLICT (row_id) DO NOTHING;

DELETE FROM public.irg_templates t
WHERE t.category <> 'Wiladat' OR t.theme NOT IN ('royal-emerald', 'celestial-sapphire', 'royal-burgundy', 'sacred-crimson', 'ivory-emerald');

-- 5. Insert the new verified Wiladat for month 10 (29 Shawwal, Abu Talib) — preserves existing 19 rows
INSERT INTO public.irg_events (
  id, slug, hijri_month, hijri_day, category, title_en, title_ur, title_ar,
  line_ar, line_ur, line_en, calligraphy_ar, share_text, description, source_notes,
  theme, motif, show_motes, animation_speed, typography, is_enabled, is_seed
) VALUES
  ('29000000-0000-4000-8000-000000000029', '29-shawwal', 10, 29, 'Wiladat', 'Wiladat of Hazrat Abu Talib (A.S.) — 29 Shawwal', 'ولادت باسعادت حضرت ابو طالب علیہ السلام', 'وِلَادَةُ أَبِي طَالِبٍ عَلَيْهِ السَّلَام', 'اَلسَّلَامُ عَلَيْكَ يَا أَبَا الْمُرْتَضَى', 'ولادت حضرت ابو طالب علیہ السلام مبارک', 'Wiladat of Hazrat Abu Talib (A.S.) Mubarak', 'عَمُّ الْمُصْطَفَى', 'Joyful greetings on the blessed Wiladat of Hazrat Abu Talib (A.S.), father of Imam Ali (A.S.) — 29 Shawwal!', 'Joyful celebration of the blessed Wiladat (birth) of Hazrat Abu Talib (A.S.), father of Imam Ali (A.S.), on 29 Shawwal.', '29 Shawwal birth of Hazrat Abu Talib (A.S.), father of Imam Ali (A.S.), confirmed on duas.org Shawaal month page (duas.org/Shawaal.htm: "29th Shawal Birth of Hz Abu Talib (as) father of Imam Ali (as)") and duas.org/abutalibas.htm ("Born on 29 Shawwal"); Mahdiyyah USA (mahdiyyahusa.com) also commemorates his birth citing Bihar al-Anwar. Salam line adapted from the duas.org Ziyarat of Hazrat Abu Talib. Birth-year/month narrations in early sira works differ; 29 Shawwal is the commonly observed date.', 'royal-emerald', 'khatam', true, 1.00, '{"arScale":1,"urScale":1,"enScale":1,"lineHeightScale":1}'::jsonb, true, true)
ON CONFLICT (slug) DO NOTHING;

-- Clean birth-celebration descriptions & enrich narrated-variant source notes
UPDATE public.irg_events AS e
SET description = v.new_desc
FROM (VALUES
  ('5-jamadi-ul-awwal', 'Celebrating the blessed birth (Wiladat) of Lady Zainab bint Ali (S.A.), daughter of Imam Ali (A.S.) and Lady Fatima Zahra (S.A.), on 5 Jamadi-ul-Awwal according to IMAM-US.'),
  ('7-shaban', 'Celebrating the joyful birth (Wiladat) of Hazrat Qasim ibn Imam Hasan (A.S.), son of Imam Hasan al-Mujtaba (A.S.), observed on 7 Shaban in Shia calendars.'),
  ('15-zilhajj', 'Celebrating the blessed Wiladat of the tenth Imam, Imam Ali ibn Muhammad al-Naqi (al-Hadi) (A.S.), born near Madinah and remembered with immense joy and devotion.')
) AS v(slug, new_desc)
WHERE e.slug = v.slug AND e.category = 'Wiladat';
UPDATE public.irg_events AS e
SET source_notes = CASE
  WHEN position(v.note_txt IN e.source_notes) > 0 THEN e.source_notes
  ELSE left(e.source_notes || ' ' || v.note_txt, 1500)
END
FROM (VALUES
  ('20-jamadi-us-sani', 'Birth-year chronology also differs among early scholars: al-Kulayni (al-Kafi) reports the 5th year after Bi’that while Shaykh al-Mufid reports 2 years after Bi’that; Shaykh al-Tusi mentions both.'),
  ('10-rajab', '10 Rajab (195 AH) is the widely observed date (tradition cited from Shaykh al-Tusi’s Misbah al-Mutahajjid, documented by shiaqurantutors.com); some early biographical works also mention alternative dates such as 15 or 19 Ramadan.'),
  ('1-zilqad', 'Birth year is cited as 173 AH in narrations reported by Shaykh al-Namazi and Mulla Muhsin Fayd (al-shia.org), while duas.org/months.htm lists 183 AH — variant documented respectfully.'),
  ('15-ramadan', 'Birth year is cited as 3 AH by IMAM-US and Shia calendars, while duas.org/months.htm notes 2 AH — both birth-year reports documented.'),
  ('1-rajab', '1 Rajab (57 AH) is the established birth date (duas.org, IMAM-US); duas.org also notes 3 Safar as a disputed alternative birth date, not used as a separate link here.'),
  ('4-shaban', '4 Shaban is the established birth day; year is given as 26 AH on duas.org and 28 AH in several chronologies — variants noted.')
) AS v(slug, note_txt)
WHERE e.slug = v.slug AND e.category = 'Wiladat';
UPDATE public.irg_events SET source_notes = replace(source_notes, 'https://imam-us.org/martyrdom-imam-musa-al-kadhim-p', 'IMAM-US biography of Imam Musa al-Kazim (imam-us.org)') WHERE slug = '7-safar';

-- Sync cleaned descriptions into frozen snapshots (greeting lines & user settings untouched)
UPDATE public.irg_published_greetings p
SET snapshot = jsonb_set(p.snapshot, '{description}', to_jsonb(e.description))
FROM public.irg_events e
WHERE p.event_id = e.id
  AND e.category = 'Wiladat'
  AND p.snapshot->>'category' = 'Wiladat'
  AND (p.snapshot->>'description') IS DISTINCT FROM e.description;

-- Publish missing Wiladat links (on live DB this adds 29-shawwal; all 19 existing links are untouched)
INSERT INTO public.irg_published_greetings (slug, event_id, title, snapshot, is_published)
SELECT e.slug, e.id, e.title_en,
  jsonb_build_object('version', 1, 'slug', e.slug, 'eventId', e.id::text, 'category', 'Wiladat', 'hijriMonth', e.hijri_month, 'hijriDay', e.hijri_day, 'titleEn', e.title_en, 'titleUr', e.title_ur, 'titleAr', e.title_ar, 'description', e.description, 'theme', e.theme, 'motif', e.motif, 'lineAr', e.line_ar, 'lineUr', e.line_ur, 'lineEn', e.line_en, 'calligraphyAr', e.calligraphy_ar, 'shareText', e.share_text, 'shareFooterText', COALESCE((SELECT value->>'shareFooterText' FROM public.irg_settings WHERE key = 'website'), ''), 'showMotes', e.show_motes, 'animationSpeed', e.animation_speed, 'sealedTitle', COALESCE((SELECT value->>'defaultSealedTitle' FROM public.irg_settings WHERE key = 'website'), 'A Special Message Awaits You'), 'openLabel', COALESCE((SELECT value->>'openButtonLabel' FROM public.irg_settings WHERE key = 'website'), 'Open Letter'), 'typography', e.typography, 'calendar', jsonb_build_object('convention', 'umalqura', 'dayOffset', 0)), true
FROM public.irg_events e WHERE e.is_seed = true AND e.category = 'Wiladat'
ON CONFLICT (slug) DO NOTHING;

-- 6. Six joyful Wiladat-only builtin templates (replaces old non-Wiladat built-ins archived above)
INSERT INTO public.irg_templates (id, name, category, theme, motif, line_ar, line_ur, line_en, calligraphy_ar, share_text, typography, animation_speed, show_motes, is_builtin) VALUES
  ('11111111-1111-4111-8111-000000000001', 'Royal Wiladat Emerald', 'Wiladat', 'royal-emerald', 'shamsa', 'سَلَامٌ عَلَيْكَ يَا أَهْلَ الْبَيْتِ', 'ولادت باسعادت اہل بیت علیہم السلام مبارک', 'Wiladat of Ahlul Bayt Mubarak', 'أَهْلُ الْبَيْت', 'Sending you warmest Wiladat greetings in the love of Ahlul Bayt (A.S.)!', '{"arScale":1,"urScale":1,"enScale":1,"lineHeightScale":1}'::jsonb, 1.00, true, true),
  ('11111111-1111-4111-8111-000000000002', 'Mola Ali Wiladat Emerald', 'Wiladat', 'royal-emerald', 'khatam', 'سَلَامٌ عَلَيْكَ يَا أَمِيرَ الْمُؤْمِنِينَ', 'ولادتِ باسعادت حضرت امام علی علیہ السلام مبارک', 'Wiladat-e-Mola Ali (A.S.) Mubarak', 'أَمِيرُ الْمُؤْمِنِين', 'Wiladat-e-Mola Ali (A.S.) Mubarak! May his courage and justice inspire us always.', '{"arScale":1,"urScale":1,"enScale":1,"lineHeightScale":1}'::jsonb, 1.00, true, true),
  ('11111111-1111-4111-8111-000000000003', 'Fatima Zahra Ivory Bloom', 'Wiladat', 'ivory-emerald', 'shamsa', 'السَّلَامُ عَلَيْكِ يَا فَاطِمَةُ', 'ولادت بی بی زہرا سلام اللہ علیہا مبارک', 'Wiladat of Bibi Fatima Mubarak', 'سَيِّدَةُ الْكَوْن', 'Heartfelt greetings on the Wiladat of Bibi Fatima Zahra (S.A.)!', '{"arScale":1,"urScale":1,"enScale":1,"lineHeightScale":1}'::jsonb, 1.00, true, true),
  ('11111111-1111-4111-8111-000000000004', 'Hussaini Shaban Burgundy', 'Wiladat', 'royal-burgundy', 'shamsa', 'سَلَامٌ عَلَيْكَ يَا أَبَا عَبْدِ اللَّهِ', 'ولادت باسعادت امام حسین علیہ السلام مبارک', 'Wiladat-e-Imam Hussain Mubarak', 'سَيِّدُ الشُّهَدَاء', 'Wiladat of our beloved Mola Hussain (A.S.) Mubarak to you and your family!', '{"arScale":1,"urScale":1,"enScale":1,"lineHeightScale":1}'::jsonb, 1.00, true, true),
  ('11111111-1111-4111-8111-000000000005', 'Milad-un-Nabi Celestial Joy', 'Wiladat', 'celestial-sapphire', 'star12', 'سَلَامٌ عَلَيْكَ يَا رَسُولَ اللَّهِ', 'ولادت رسول اللہ صلی اللہ علیہ وسلم مبارک', 'Milad of the Holy Prophet Mubarak', 'مُحَمَّدٌ رَسُولُ اللَّه', 'Salawat and greetings on the blessed birth of Prophet Muhammad (S.A.W.W.)!', '{"arScale":1,"urScale":1,"enScale":1,"lineHeightScale":1}'::jsonb, 1.00, true, true),
  ('11111111-1111-4111-8111-000000000006', 'Crimson Shaban Abbas Gold', 'Wiladat', 'sacred-crimson', 'lattice', 'سَلَامٌ عَلَيْكَ يَا أَبَا الْفَضْلِ', 'ولادت باسعادت حضرت عباس علیہ السلام مبارک', 'Wiladat-e-Hazrat Abbas Mubarak', 'قَمَرُ بَنِي هَاشِم', 'Wiladat-e-Hazrat Abbas (A.S.) Mubarak! Salam Ya Qamar Bani Hashim.', '{"arScale":1,"urScale":1,"enScale":1,"lineHeightScale":1}'::jsonb, 1.00, true, true)
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  category = 'Wiladat',
  theme = EXCLUDED.theme,
  motif = EXCLUDED.motif,
  line_ar = EXCLUDED.line_ar,
  line_ur = EXCLUDED.line_ur,
  line_en = EXCLUDED.line_en,
  calligraphy_ar = EXCLUDED.calligraphy_ar,
  share_text = EXCLUDED.share_text;

-- 7. Hard category & celebratory-theme CHECK constraints
ALTER TABLE public.irg_events DROP CONSTRAINT IF EXISTS irg_events_category_chk;
ALTER TABLE public.irg_events ADD CONSTRAINT irg_events_category_chk CHECK (category = 'Wiladat');
ALTER TABLE public.irg_templates DROP CONSTRAINT IF EXISTS irg_templates_cat_chk;
ALTER TABLE public.irg_templates ADD CONSTRAINT irg_templates_cat_chk CHECK (category = 'Wiladat');
ALTER TABLE public.irg_published_greetings DROP CONSTRAINT IF EXISTS irg_pub_category_chk;
ALTER TABLE public.irg_published_greetings ADD CONSTRAINT irg_pub_category_chk CHECK (snapshot->>'category' = 'Wiladat');

ALTER TABLE public.irg_events DROP CONSTRAINT IF EXISTS irg_events_theme_chk;
ALTER TABLE public.irg_events ADD CONSTRAINT irg_events_theme_chk CHECK (theme IN ('royal-emerald', 'celestial-sapphire', 'royal-burgundy', 'sacred-crimson', 'ivory-emerald'));
ALTER TABLE public.irg_templates DROP CONSTRAINT IF EXISTS irg_templates_theme_chk;
ALTER TABLE public.irg_templates ADD CONSTRAINT irg_templates_theme_chk CHECK (theme IN ('royal-emerald', 'celestial-sapphire', 'royal-burgundy', 'sacred-crimson', 'ivory-emerald'));

-- 8. Published snapshot trigger — Wiladat-only + celebratory theme list
CREATE OR REPLACE FUNCTION public.irg_validate_snapshot()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
DECLARE
  s jsonb := NEW.snapshot;
BEGIN
  IF COALESCE(s->>'category', '') <> 'Wiladat' THEN
    RAISE EXCEPTION 'Only Wiladat snapshots may be published' USING ERRCODE = '23514';
  END IF;
  IF jsonb_typeof(s->'lineAr') IS DISTINCT FROM 'string'
    OR char_length(COALESCE(btrim(s->>'lineAr'), '')) NOT BETWEEN 4 AND 56 THEN
    RAISE EXCEPTION 'Snapshot lineAr must be 4..56 characters' USING ERRCODE = '23514';
  END IF;
  IF jsonb_typeof(s->'lineUr') IS DISTINCT FROM 'string'
    OR char_length(COALESCE(btrim(s->>'lineUr'), '')) NOT BETWEEN 6 AND 62 THEN
    RAISE EXCEPTION 'Snapshot lineUr must be 6..62 characters' USING ERRCODE = '23514';
  END IF;
  IF jsonb_typeof(s->'lineEn') IS DISTINCT FROM 'string'
    OR char_length(COALESCE(btrim(s->>'lineEn'), '')) NOT BETWEEN 8 AND 64 THEN
    RAISE EXCEPTION 'Snapshot lineEn must be 8..64 characters' USING ERRCODE = '23514';
  END IF;
  IF jsonb_typeof(s->'titleEn') IS DISTINCT FROM 'string'
    OR COALESCE(char_length(btrim(s->>'titleEn')), 0) < 3 OR char_length(s->>'titleEn') > 140 THEN
    RAISE EXCEPTION 'Snapshot titleEn invalid' USING ERRCODE = '23514';
  END IF;
  IF COALESCE(s->>'theme', '') NOT IN ('royal-emerald', 'celestial-sapphire', 'royal-burgundy', 'sacred-crimson', 'ivory-emerald') THEN
    RAISE EXCEPTION 'Snapshot theme invalid' USING ERRCODE = '23514';
  END IF;
  IF COALESCE(s->>'motif', '') NOT IN ('shamsa', 'khatam', 'star12', 'lattice') THEN
    RAISE EXCEPTION 'Snapshot motif invalid' USING ERRCODE = '23514';
  END IF;
  IF COALESCE(s->>'hijriMonth', '') !~ '^[0-9]+$' OR (s->>'hijriMonth')::int NOT BETWEEN 1 AND 12 THEN
    RAISE EXCEPTION 'Snapshot hijriMonth invalid' USING ERRCODE = '23514';
  END IF;
  IF COALESCE(s->>'hijriDay', '') !~ '^[0-9]+$' OR (s->>'hijriDay')::int NOT BETWEEN 1 AND 30 THEN
    RAISE EXCEPTION 'Snapshot hijriDay invalid' USING ERRCODE = '23514';
  END IF;
  IF NOT public.irg_typography_valid(s->'typography') THEN
    RAISE EXCEPTION 'Snapshot typography invalid' USING ERRCODE = '23514';
  END IF;
  IF jsonb_typeof(s->'animationSpeed') <> 'number' THEN
    RAISE EXCEPTION 'Snapshot animationSpeed invalid' USING ERRCODE = '23514';
  END IF;
  IF (s->>'animationSpeed')::numeric NOT BETWEEN 0.5 AND 2.0 THEN
    RAISE EXCEPTION 'Snapshot animationSpeed invalid' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END;
$$;

COMMIT;
