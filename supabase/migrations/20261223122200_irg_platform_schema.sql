-- Universal Shia Islamic Events Greeting Platform — core schema, RLS & DB input validation
-- Safe, isolated `irg_*` tables (never touches birthday_surprises, agentguard_*, or other schemas' data).

-- 1. Admin allowlist check function (SECURITY DEFINER so RLS on admin_users never recurses)
CREATE TABLE IF NOT EXISTS public.irg_admin_users (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE OR REPLACE FUNCTION public.irg_is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.irg_admin_users a
    WHERE a.user_id = auth.uid()
  );
$$;

REVOKE ALL ON FUNCTION public.irg_is_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.irg_is_admin() TO anon, authenticated, service_role;

-- Prevent deleting the last remaining admin (avoids locking yourself out)
CREATE OR REPLACE FUNCTION public.irg_guard_last_admin()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  IF (SELECT count(*) FROM public.irg_admin_users) <= 1 THEN
    RAISE EXCEPTION 'Cannot remove the last remaining platform admin'
      USING ERRCODE = '23514';
  END IF;
  RETURN OLD;
END;
$$;

DROP TRIGGER IF EXISTS irg_guard_last_admin_trg ON public.irg_admin_users;
CREATE TRIGGER irg_guard_last_admin_trg
  BEFORE DELETE ON public.irg_admin_users
  FOR EACH ROW EXECUTE FUNCTION public.irg_guard_last_admin();

-- 2. Islamic Events master table (all 12 Hijri months, editable, never fixed Gregorian)
CREATE TABLE IF NOT EXISTS public.irg_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  hijri_month smallint NOT NULL,
  hijri_day smallint NOT NULL,
  category text NOT NULL,
  title_en text NOT NULL,
  title_ur text NOT NULL,
  title_ar text NOT NULL,
  line_ar text NOT NULL,
  line_ur text NOT NULL,
  line_en text NOT NULL,
  calligraphy_ar text NOT NULL DEFAULT '',
  share_text text NOT NULL DEFAULT '',
  description text NOT NULL DEFAULT '',
  source_notes text NOT NULL DEFAULT '',
  theme text NOT NULL DEFAULT 'royal-emerald',
  motif text NOT NULL DEFAULT 'shamsa',
  show_motes boolean NOT NULL DEFAULT true,
  animation_speed numeric(4,2) NOT NULL DEFAULT 1.00,
  typography jsonb NOT NULL DEFAULT '{"arScale":1,"urScale":1,"enScale":1,"lineHeightScale":1}'::jsonb,
  is_enabled boolean NOT NULL DEFAULT true,
  is_seed boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT irg_events_slug_fmt CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' AND char_length(slug) BETWEEN 2 AND 80),
  CONSTRAINT irg_events_hm_chk CHECK (hijri_month BETWEEN 1 AND 12),
  CONSTRAINT irg_events_hd_chk CHECK (hijri_day BETWEEN 1 AND 30),
  CONSTRAINT irg_events_category_chk CHECK (category IN ('Wiladat', 'Shahadat', 'Islamic Occasion', 'Special Night')),
  CONSTRAINT irg_events_title_en_chk CHECK (char_length(btrim(title_en)) BETWEEN 3 AND 120),
  CONSTRAINT irg_events_title_ur_chk CHECK (char_length(btrim(title_ur)) BETWEEN 2 AND 160),
  CONSTRAINT irg_events_title_ar_chk CHECK (char_length(btrim(title_ar)) BETWEEN 2 AND 140),
  CONSTRAINT irg_events_line_ar_chk CHECK (char_length(btrim(line_ar)) BETWEEN 4 AND 56),
  CONSTRAINT irg_events_line_ur_chk CHECK (char_length(btrim(line_ur)) BETWEEN 6 AND 62),
  CONSTRAINT irg_events_line_en_chk CHECK (char_length(btrim(line_en)) BETWEEN 8 AND 64),
  CONSTRAINT irg_events_callig_chk CHECK (char_length(calligraphy_ar) <= 60),
  CONSTRAINT irg_events_share_text_chk CHECK (char_length(share_text) <= 700),
  CONSTRAINT irg_events_desc_chk CHECK (char_length(description) <= 700),
  CONSTRAINT irg_events_notes_chk CHECK (char_length(source_notes) <= 1500),
  CONSTRAINT irg_events_theme_chk CHECK (theme IN ('royal-emerald', 'mourning-obsidian', 'celestial-sapphire', 'royal-burgundy', 'sacred-crimson', 'ivory-emerald')),
  CONSTRAINT irg_events_motif_chk CHECK (motif IN ('shamsa', 'khatam', 'star12', 'lattice')),
  CONSTRAINT irg_events_speed_chk CHECK (animation_speed BETWEEN 0.5 AND 2.0)
);

CREATE INDEX IF NOT EXISTS irg_events_hijri_idx ON public.irg_events (hijri_month, hijri_day);
CREATE INDEX IF NOT EXISTS irg_events_enabled_idx ON public.irg_events (is_enabled);

-- 3. Greeting templates
CREATE TABLE IF NOT EXISTS public.irg_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  category text NOT NULL,
  theme text NOT NULL DEFAULT 'royal-emerald',
  motif text NOT NULL DEFAULT 'shamsa',
  line_ar text NOT NULL,
  line_ur text NOT NULL,
  line_en text NOT NULL,
  calligraphy_ar text NOT NULL DEFAULT '',
  share_text text NOT NULL DEFAULT '',
  typography jsonb NOT NULL DEFAULT '{"arScale":1,"urScale":1,"enScale":1,"lineHeightScale":1}'::jsonb,
  animation_speed numeric(4,2) NOT NULL DEFAULT 1.00,
  show_motes boolean NOT NULL DEFAULT true,
  is_builtin boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT irg_templates_name_chk CHECK (char_length(btrim(name)) BETWEEN 3 AND 80),
  CONSTRAINT irg_templates_cat_chk CHECK (category IN ('Wiladat', 'Shahadat', 'Islamic Occasion', 'Special Night')),
  CONSTRAINT irg_templates_theme_chk CHECK (theme IN ('royal-emerald', 'mourning-obsidian', 'celestial-sapphire', 'royal-burgundy', 'sacred-crimson', 'ivory-emerald')),
  CONSTRAINT irg_templates_motif_chk CHECK (motif IN ('shamsa', 'khatam', 'star12', 'lattice')),
  CONSTRAINT irg_templates_line_ar_chk CHECK (char_length(btrim(line_ar)) BETWEEN 4 AND 56),
  CONSTRAINT irg_templates_line_ur_chk CHECK (char_length(btrim(line_ur)) BETWEEN 6 AND 62),
  CONSTRAINT irg_templates_line_en_chk CHECK (char_length(btrim(line_en)) BETWEEN 8 AND 64),
  CONSTRAINT irg_templates_callig_chk CHECK (char_length(calligraphy_ar) <= 60),
  CONSTRAINT irg_templates_share_chk CHECK (char_length(share_text) <= 700),
  CONSTRAINT irg_templates_speed_chk CHECK (animation_speed BETWEEN 0.5 AND 2.0)
);

-- 4. Typography validation helper + CHECK constraints on events & templates
CREATE OR REPLACE FUNCTION public.irg_typography_valid(t jsonb)
RETURNS boolean
LANGUAGE plpgsql
IMMUTABLE
SET search_path = public, pg_temp
AS $$
BEGIN
  IF t IS NULL OR jsonb_typeof(t) <> 'object' THEN RETURN false; END IF;
  IF jsonb_typeof(t->'arScale') <> 'number' THEN RETURN false; END IF;
  IF (t->>'arScale')::numeric < 0.85 OR (t->>'arScale')::numeric > 1.15 THEN RETURN false; END IF;
  IF jsonb_typeof(t->'urScale') <> 'number' THEN RETURN false; END IF;
  IF (t->>'urScale')::numeric < 0.85 OR (t->>'urScale')::numeric > 1.15 THEN RETURN false; END IF;
  IF jsonb_typeof(t->'enScale') <> 'number' THEN RETURN false; END IF;
  IF (t->>'enScale')::numeric < 0.85 OR (t->>'enScale')::numeric > 1.15 THEN RETURN false; END IF;
  IF jsonb_typeof(t->'lineHeightScale') <> 'number' THEN RETURN false; END IF;
  IF (t->>'lineHeightScale')::numeric < 0.85 OR (t->>'lineHeightScale')::numeric > 1.15 THEN RETURN false; END IF;
  RETURN true;
END;
$$;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'irg_events_typo_chk') THEN
    ALTER TABLE public.irg_events ADD CONSTRAINT irg_events_typo_chk CHECK (public.irg_typography_valid(typography));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'irg_templates_typo_chk') THEN
    ALTER TABLE public.irg_templates ADD CONSTRAINT irg_templates_typo_chk CHECK (public.irg_typography_valid(typography));
  END IF;
END $$;

-- 5. Published Greeting Links with snapshot JSONB
CREATE TABLE IF NOT EXISTS public.irg_published_greetings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  event_id uuid REFERENCES public.irg_events(id) ON DELETE SET NULL,
  title text NOT NULL,
  snapshot jsonb NOT NULL,
  is_published boolean NOT NULL DEFAULT true,
  published_by uuid DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT irg_pub_slug_fmt CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' AND char_length(slug) BETWEEN 2 AND 80),
  CONSTRAINT irg_pub_title_chk CHECK (char_length(btrim(title)) BETWEEN 2 AND 140),
  CONSTRAINT irg_pub_snap_size_chk CHECK (jsonb_typeof(snapshot) = 'object' AND char_length(snapshot::text) <= 20000)
);

CREATE INDEX IF NOT EXISTS irg_pub_live_idx ON public.irg_published_greetings (is_published);

CREATE OR REPLACE FUNCTION public.irg_validate_snapshot()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
DECLARE
  s jsonb := NEW.snapshot;
BEGIN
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
  IF COALESCE(s->>'category', '') NOT IN ('Wiladat', 'Shahadat', 'Islamic Occasion', 'Special Night') THEN
    RAISE EXCEPTION 'Snapshot category invalid' USING ERRCODE = '23514';
  END IF;
  IF COALESCE(s->>'theme', '') NOT IN ('royal-emerald', 'mourning-obsidian', 'celestial-sapphire', 'royal-burgundy', 'sacred-crimson', 'ivory-emerald') THEN
    RAISE EXCEPTION 'Snapshot theme invalid' USING ERRCODE = '23514';
  END IF;
  IF COALESCE(s->>'motif', '') NOT IN ('shamsa', 'khatam', 'star12', 'lattice') THEN
    RAISE EXCEPTION 'Snapshot motif invalid' USING ERRCODE = '23514';
  END IF;
  IF COALESCE(s->>'hijriMonth', '') !~ '^[0-9]+$' THEN
    RAISE EXCEPTION 'Snapshot hijriMonth invalid' USING ERRCODE = '23514';
  END IF;
  IF (s->>'hijriMonth')::int NOT BETWEEN 1 AND 12 THEN
    RAISE EXCEPTION 'Snapshot hijriMonth invalid' USING ERRCODE = '23514';
  END IF;
  IF COALESCE(s->>'hijriDay', '') !~ '^[0-9]+$' THEN
    RAISE EXCEPTION 'Snapshot hijriDay invalid' USING ERRCODE = '23514';
  END IF;
  IF (s->>'hijriDay')::int NOT BETWEEN 1 AND 30 THEN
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

DROP TRIGGER IF EXISTS irg_pub_validate_trg ON public.irg_published_greetings;
CREATE TRIGGER irg_pub_validate_trg
  BEFORE INSERT OR UPDATE ON public.irg_published_greetings
  FOR EACH ROW EXECUTE FUNCTION public.irg_validate_snapshot();

-- 6. Settings singleton-style key/value rows (website, calendar, typography, animation)
CREATE TABLE IF NOT EXISTS public.irg_settings (
  key text PRIMARY KEY,
  value jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT irg_settings_key_chk CHECK (key IN ('website', 'calendar', 'typography', 'animation')),
  CONSTRAINT irg_settings_size_chk CHECK (char_length(value::text) <= 12000)
);

CREATE OR REPLACE FUNCTION public.irg_validate_setting_row()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
DECLARE
  k text;
  v text;
  m integer;
  d integer;
  yy integer;
  dt date;
BEGIN
  IF NEW.key = 'calendar' THEN
    IF COALESCE(NEW.value->>'convention', '') NOT IN ('umalqura', 'islamic', 'islamic-civil', 'islamic-tbla') THEN
      RAISE EXCEPTION 'Invalid calendar convention' USING ERRCODE = '23514';
    END IF;
    IF COALESCE(NEW.value->>'dayOffset', '') !~ '^-?[0-9]+$' THEN
      RAISE EXCEPTION 'dayOffset must be an integer between -2 and 2' USING ERRCODE = '23514';
    END IF;
    IF (NEW.value->>'dayOffset')::int NOT BETWEEN -2 AND 2 THEN
      RAISE EXCEPTION 'dayOffset must be an integer between -2 and 2' USING ERRCODE = '23514';
    END IF;
    IF NEW.value->'monthAdjustments' IS NOT NULL AND jsonb_typeof(NEW.value->'monthAdjustments') <> 'object' THEN
      RAISE EXCEPTION 'monthAdjustments must be an object' USING ERRCODE = '23514';
    END IF;
    FOR k, v IN SELECT * FROM jsonb_each_text(COALESCE(NEW.value->'monthAdjustments', '{}'::jsonb)) LOOP
      IF k !~ '^(1[0-2]|[1-9])$' OR v !~ '^-?[0-9]+$' THEN
        RAISE EXCEPTION 'monthAdjustments values must be -2..2' USING ERRCODE = '23514';
      END IF;
      IF v::int NOT BETWEEN -2 AND 2 THEN
        RAISE EXCEPTION 'monthAdjustments values must be -2..2' USING ERRCODE = '23514';
      END IF;
    END LOOP;
    IF NEW.value->'manualDates' IS NOT NULL AND jsonb_typeof(NEW.value->'manualDates') <> 'object' THEN
      RAISE EXCEPTION 'manualDates must be an object' USING ERRCODE = '23514';
    END IF;
    FOR k, v IN SELECT * FROM jsonb_each_text(COALESCE(NEW.value->'manualDates', '{}'::jsonb)) LOOP
      IF k !~ '^[0-9]{3,4}:(1[0-2]|[1-9]):([12]?[0-9]|30)$' THEN
        RAISE EXCEPTION 'Invalid manualDates key' USING ERRCODE = '23514';
      END IF;
      IF v !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' THEN
        RAISE EXCEPTION 'Invalid manual Gregorian date' USING ERRCODE = '23514';
      END IF;
      yy := split_part(v, '-', 1)::int;
      m := split_part(v, '-', 2)::int;
      d := split_part(v, '-', 3)::int;
      IF m < 1 OR m > 12 OR d < 1 OR d > 31 THEN
        RAISE EXCEPTION 'Invalid manual Gregorian date' USING ERRCODE = '23514';
      END IF;
      BEGIN
        dt := v::date;
      EXCEPTION WHEN OTHERS THEN
        RAISE EXCEPTION 'Invalid manual Gregorian date' USING ERRCODE = '23514';
      END;
      IF EXTRACT(YEAR FROM dt)::int <> yy OR EXTRACT(MONTH FROM dt)::int <> m OR EXTRACT(DAY FROM dt)::int <> d THEN
        RAISE EXCEPTION 'Invalid manual Gregorian date' USING ERRCODE = '23514';
      END IF;
    END LOOP;
  ELSIF NEW.key = 'typography' THEN
    IF NOT public.irg_typography_valid(NEW.value) THEN
      RAISE EXCEPTION 'Typography scale values must be between 0.85 and 1.15' USING ERRCODE = '23514';
    END IF;
  ELSIF NEW.key = 'animation' THEN
    IF jsonb_typeof(NEW.value->'speed') IS DISTINCT FROM 'number'
      OR (NEW.value->>'speed')::numeric NOT BETWEEN 0.5 AND 2.0 THEN
      RAISE EXCEPTION 'Animation speed must be between 0.5 and 2' USING ERRCODE = '23514';
    END IF;
  ELSIF NEW.key = 'website' THEN
    IF char_length(COALESCE(NEW.value->>'siteTitle', '')) NOT BETWEEN 3 AND 80
      OR char_length(COALESCE(NEW.value->>'defaultSealedTitle', '')) NOT BETWEEN 3 AND 80
      OR char_length(COALESCE(NEW.value->>'openButtonLabel', '')) NOT BETWEEN 3 AND 40
      OR char_length(COALESCE(NEW.value->>'shareFooterText', '')) > 140 THEN
      RAISE EXCEPTION 'Invalid website settings fields' USING ERRCODE = '23514';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS irg_settings_validate_trg ON public.irg_settings;
CREATE TRIGGER irg_settings_validate_trg
  BEFORE INSERT OR UPDATE ON public.irg_settings
  FOR EACH ROW EXECUTE FUNCTION public.irg_validate_setting_row();

-- 7. updated_at maintenance trigger
CREATE OR REPLACE FUNCTION public.irg_touch_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DO $$
DECLARE
  t text;
BEGIN
  FOR t IN SELECT unnest(ARRAY['irg_events', 'irg_templates', 'irg_published_greetings', 'irg_settings']) LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS irg_touch_updated_at_trg ON public.%I', t);
    EXECUTE format('CREATE TRIGGER irg_touch_updated_at_trg BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.irg_touch_updated_at()', t);
  END LOOP;
END $$;

-- 8. Row-Level Security — enabled on ALL platform tables
ALTER TABLE public.irg_admin_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.irg_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.irg_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.irg_published_greetings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.irg_settings ENABLE ROW LEVEL SECURITY;

-- Grants (RLS is the ultimate policy layer)
GRANT SELECT ON public.irg_admin_users, public.irg_events, public.irg_templates, public.irg_settings TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.irg_admin_users, public.irg_events, public.irg_templates, public.irg_settings TO authenticated;
GRANT SELECT ON public.irg_published_greetings TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.irg_published_greetings TO authenticated;

-- Admin allowlist: user sees ONLY their own row (non-admins get [] — zero rows exist for them)
DROP POLICY IF EXISTS irg_admin_self_read ON public.irg_admin_users;
CREATE POLICY irg_admin_self_read ON public.irg_admin_users
  FOR SELECT TO authenticated
  USING (user_id = auth.uid());
DROP POLICY IF EXISTS irg_admin_insert_admin_only ON public.irg_admin_users;
CREATE POLICY irg_admin_insert_admin_only ON public.irg_admin_users
  FOR INSERT TO authenticated
  WITH CHECK (public.irg_is_admin());
DROP POLICY IF EXISTS irg_admin_update_admin_only ON public.irg_admin_users;
CREATE POLICY irg_admin_update_admin_only ON public.irg_admin_users
  FOR UPDATE TO authenticated
  USING (public.irg_is_admin())
  WITH CHECK (public.irg_is_admin());
DROP POLICY IF EXISTS irg_admin_delete_admin_only ON public.irg_admin_users;
CREATE POLICY irg_admin_delete_admin_only ON public.irg_admin_users
  FOR DELETE TO authenticated
  USING (public.irg_is_admin());

-- Events, templates & settings: strictly admin-only for all operations
DO $$
DECLARE
  t text;
BEGIN
  FOR t IN SELECT unnest(ARRAY['irg_events', 'irg_templates', 'irg_settings']) LOOP
    EXECUTE format('DROP POLICY IF EXISTS irg_admin_only_all ON public.%I', t);
    EXECUTE format('CREATE POLICY irg_admin_only_all ON public.%I FOR ALL TO authenticated USING (public.irg_is_admin()) WITH CHECK (public.irg_is_admin())', t);
  END LOOP;
END $$;

-- Published greetings: public (anon & non-admin authenticated) sees ONLY is_published = true
DROP POLICY IF EXISTS irg_pub_public_select ON public.irg_published_greetings;
CREATE POLICY irg_pub_public_select ON public.irg_published_greetings
  FOR SELECT TO anon, authenticated
  USING (is_published = true);

DROP POLICY IF EXISTS irg_pub_admin_select ON public.irg_published_greetings;
CREATE POLICY irg_pub_admin_select ON public.irg_published_greetings
  FOR SELECT TO authenticated
  USING (public.irg_is_admin());

DROP POLICY IF EXISTS irg_pub_admin_insert ON public.irg_published_greetings;
CREATE POLICY irg_pub_admin_insert ON public.irg_published_greetings
  FOR INSERT TO authenticated
  WITH CHECK (public.irg_is_admin());

DROP POLICY IF EXISTS irg_pub_admin_update ON public.irg_published_greetings;
CREATE POLICY irg_pub_admin_update ON public.irg_published_greetings
  FOR UPDATE TO authenticated
  USING (public.irg_is_admin())
  WITH CHECK (public.irg_is_admin());

DROP POLICY IF EXISTS irg_pub_admin_delete ON public.irg_published_greetings;
CREATE POLICY irg_pub_admin_delete ON public.irg_published_greetings
  FOR DELETE TO authenticated
  USING (public.irg_is_admin());
