-- Reconcile seed rows & published snapshots from verified irg_events (run once as baseline)
WITH updated AS (
  SELECT e.* FROM public.irg_events e WHERE e.is_seed = true
), ins AS (
  INSERT INTO public.irg_published_greetings (slug, event_id, title, snapshot, is_published)
  SELECT e.slug, e.id, e.title_en, jsonb_build_object('version', 1, 'slug', e.slug, 'eventId', e.id::text, 'category', e.category, 'hijriMonth', e.hijri_month, 'hijriDay', e.hijri_day, 'titleEn', e.title_en, 'titleUr', e.title_ur, 'titleAr', e.title_ar, 'description', e.description, 'theme', e.theme, 'motif', e.motif, 'lineAr', e.line_ar, 'lineUr', e.line_ur, 'lineEn', e.line_en, 'calligraphyAr', e.calligraphy_ar, 'shareText', e.share_text, 'shareFooterText', '', 'showMotes', e.show_motes, 'animationSpeed', e.animation_speed, 'sealedTitle', 'A Special Message Awaits You', 'openLabel', 'Open Letter', 'typography', e.typography, 'calendar', jsonb_build_object('convention', 'umalqura', 'dayOffset', 0)), true
  FROM updated e
  ON CONFLICT (slug) DO UPDATE SET
    event_id = EXCLUDED.event_id, title = EXCLUDED.title, snapshot = EXCLUDED.snapshot, is_published = true
)
INSERT INTO public.irg_published_greetings (slug, event_id, title, snapshot, is_published)
SELECT '21-ramadan', e.id, 'Shahadat of Imam Ali (A.S.) (21 Ramadan)', jsonb_build_object('version', 1, 'slug', '21-ramadan', 'eventId', e.id::text, 'category', e.category, 'hijriMonth', e.hijri_month, 'hijriDay', e.hijri_day, 'titleEn', e.title_en, 'titleUr', e.title_ur, 'titleAr', e.title_ar, 'description', e.description, 'theme', e.theme, 'motif', e.motif, 'lineAr', e.line_ar, 'lineUr', e.line_ur, 'lineEn', e.line_en, 'calligraphyAr', e.calligraphy_ar, 'shareText', e.share_text, 'shareFooterText', '', 'showMotes', e.show_motes, 'animationSpeed', e.animation_speed, 'sealedTitle', 'A Special Message Awaits You', 'openLabel', 'Open Letter', 'typography', e.typography, 'calendar', jsonb_build_object('convention', 'umalqura', 'dayOffset', 0)), true
FROM public.irg_events e WHERE e.slug = '21-ramzan'
ON CONFLICT (slug) DO UPDATE SET
  event_id = EXCLUDED.event_id, title = EXCLUDED.title, snapshot = EXCLUDED.snapshot, is_published = true;
