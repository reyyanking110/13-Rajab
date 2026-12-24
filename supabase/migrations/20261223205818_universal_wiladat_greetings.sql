-- Universal Wiladat Greeting Platform — additive upgrade on existing Royal Letter Wiladat schema
-- Preserves all protected baseline rows and constraints:
--   * 20 Wiladat events (category='Wiladat', hijri_month 2..12, Muharram excluded)
--   * 20 legacy published Wiladat links (owner_id = NULL -> never editable/deletable by public)
--   * 6 builtin Wiladat templates (builtin delete protection untouched)
--   * 4 irg_settings rows ('website', 'calendar', 'typography', 'animation') — only extends website value via validated keys
--   * irg_admin_users allowlist (1 admin), locked irg_archive_removed_* tables, auth configuration, and non-irg tables.

-- 1. Additive columns on existing tables ---------------------------------------------
ALTER TABLE public.irg_events
  ADD COLUMN IF NOT EXISTS is_archived boolean NOT NULL DEFAULT false;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'irg_events_wiladat_months_chk') THEN
    ALTER TABLE public.irg_events
      ADD CONSTRAINT irg_events_wiladat_months_chk CHECK (hijri_month BETWEEN 2 AND 12);
  END IF;
END $$;

ALTER TABLE public.irg_templates
  ADD COLUMN IF NOT EXISTS is_published boolean NOT NULL DEFAULT true;

ALTER TABLE public.irg_published_greetings
  ADD COLUMN IF NOT EXISTS owner_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS recipient_name text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS sender_name text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS template_id uuid REFERENCES public.irg_templates(id) ON DELETE SET NULL;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'irg_pub_recipient_len_chk') THEN
    ALTER TABLE public.irg_published_greetings
      ADD CONSTRAINT irg_pub_recipient_len_chk CHECK (char_length(recipient_name) <= 60);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'irg_pub_sender_len_chk') THEN
    ALTER TABLE public.irg_published_greetings
      ADD CONSTRAINT irg_pub_sender_len_chk CHECK (char_length(sender_name) <= 60);
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS irg_pub_owner_idx ON public.irg_published_greetings (owner_id) WHERE owner_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS irg_events_archived_idx ON public.irg_events (is_archived);

-- Private secret-token table: RLS ON with ZERO policies and ZERO grants to public roles.
-- Even though published rows are publicly readable, token hashes NEVER live on irg_published_greetings.
CREATE TABLE IF NOT EXISTS public.irg_greeting_edit_tokens (
  greeting_id uuid PRIMARY KEY REFERENCES public.irg_published_greetings(id) ON DELETE CASCADE,
  token_hash text NOT NULL CHECK (token_hash ~ '^[0-9a-f]{64}$'),
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.irg_greeting_edit_tokens ENABLE ROW LEVEL SECURITY;

-- Private abuse-rate ledger: RLS ON with ZERO policies and ZERO grants to public roles.
CREATE TABLE IF NOT EXISTS public.irg_public_rate_events (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  actor_key text NOT NULL,
  action text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS irg_rate_lookup_idx ON public.irg_public_rate_events (actor_key, action, created_at);
ALTER TABLE public.irg_public_rate_events ENABLE ROW LEVEL SECURITY;

-- Table privileges (RLS governs row access; TRUNCATE is not governed by RLS so revoke it).
REVOKE TRUNCATE, REFERENCES, TRIGGER ON public.irg_events, public.irg_templates, public.irg_settings,
  public.irg_published_greetings, public.irg_admin_users FROM anon, authenticated;

REVOKE ALL ON public.irg_greeting_edit_tokens FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.irg_public_rate_events FROM PUBLIC, anon, authenticated;

GRANT SELECT ON public.irg_events, public.irg_templates, public.irg_settings, public.irg_published_greetings TO anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.irg_published_greetings FROM anon;
GRANT UPDATE, DELETE ON public.irg_published_greetings TO authenticated;

-- 2. RLS policies (additive; existing admin policies and public published SELECT remain) --
DROP POLICY IF EXISTS irg_events_public_select ON public.irg_events;
CREATE POLICY irg_events_public_select ON public.irg_events
  FOR SELECT TO anon, authenticated
  USING (category = 'Wiladat' AND is_enabled = true AND is_archived = false);

DROP POLICY IF EXISTS irg_templates_public_select ON public.irg_templates;
CREATE POLICY irg_templates_public_select ON public.irg_templates
  FOR SELECT TO anon, authenticated
  USING (category = 'Wiladat' AND is_published = true);

DROP POLICY IF EXISTS irg_settings_public_select ON public.irg_settings;
CREATE POLICY irg_settings_public_select ON public.irg_settings
  FOR SELECT TO anon, authenticated
  USING (key IN ('website', 'calendar'));

DROP POLICY IF EXISTS irg_pub_owner_select ON public.irg_published_greetings;
CREATE POLICY irg_pub_owner_select ON public.irg_published_greetings
  FOR SELECT TO authenticated
  USING (owner_id IS NOT NULL AND owner_id = auth.uid());

DROP POLICY IF EXISTS irg_pub_owner_update ON public.irg_published_greetings;
CREATE POLICY irg_pub_owner_update ON public.irg_published_greetings
  FOR UPDATE TO authenticated
  USING (owner_id IS NOT NULL AND owner_id = auth.uid())
  WITH CHECK (owner_id IS NOT NULL AND owner_id = auth.uid());

DROP POLICY IF EXISTS irg_pub_owner_delete ON public.irg_published_greetings;
CREATE POLICY irg_pub_owner_delete ON public.irg_published_greetings
  FOR DELETE TO authenticated
  USING (owner_id IS NOT NULL AND owner_id = auth.uid());

-- Ownership integrity trigger for direct PostgREST UPDATE/DELETE (SECURITY DEFINER RPCs run as postgres and pass).
CREATE OR REPLACE FUNCTION public.irg_guard_greeting_ownership()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  IF public.irg_is_admin() OR current_user NOT IN ('anon', 'authenticated') THEN
    IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
    RETURN NEW;
  END IF;

  IF TG_OP = 'DELETE' THEN
    IF auth.uid() IS NULL OR OLD.owner_id IS NULL OR OLD.owner_id <> auth.uid() THEN
      RAISE EXCEPTION 'You can only delete your own greetings' USING ERRCODE = '42501';
    END IF;
    RETURN OLD;
  END IF;

  IF auth.uid() IS NULL OR OLD.owner_id IS NULL OR OLD.owner_id <> auth.uid() THEN
    RAISE EXCEPTION 'You can only edit your own greetings' USING ERRCODE = '42501';
  END IF;
  IF NEW.owner_id IS DISTINCT FROM OLD.owner_id THEN
    RAISE EXCEPTION 'Ownership cannot be transferred by direct update' USING ERRCODE = '42501';
  END IF;
  IF NEW.id IS DISTINCT FROM OLD.id OR NEW.slug IS DISTINCT FROM OLD.slug THEN
    RAISE EXCEPTION 'Greeting id and published link slug cannot be changed on edit' USING ERRCODE = '42501';
  END IF;
  IF NEW.event_id IS DISTINCT FROM OLD.event_id OR NEW.template_id IS DISTINCT FROM OLD.template_id THEN
    RAISE EXCEPTION 'Source event and template bindings cannot be reassigned directly' USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS irg_guard_greeting_ownership_trg ON public.irg_published_greetings;
CREATE TRIGGER irg_guard_greeting_ownership_trg
  BEFORE UPDATE OR DELETE ON public.irg_published_greetings
  FOR EACH ROW EXECUTE FUNCTION public.irg_guard_greeting_ownership();

-- 3. Validators (Wiladat-only, Muharram excluded on snapshots, optional personal metadata) --
CREATE OR REPLACE FUNCTION public.irg_validate_snapshot()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  IF COALESCE(NEW.snapshot->>'category', '') <> 'Wiladat' THEN
    RAISE EXCEPTION 'Only Wiladat snapshots may be published' USING ERRCODE = '23514';
  END IF;
  IF jsonb_typeof(NEW.snapshot->'lineAr') IS DISTINCT FROM 'string'
    OR char_length(COALESCE(btrim(NEW.snapshot->>'lineAr'), '')) NOT BETWEEN 4 AND 56 THEN
    RAISE EXCEPTION 'Snapshot lineAr must be 4..56 characters' USING ERRCODE = '23514';
  END IF;
  IF jsonb_typeof(NEW.snapshot->'lineUr') IS DISTINCT FROM 'string'
    OR char_length(COALESCE(btrim(NEW.snapshot->>'lineUr'), '')) NOT BETWEEN 6 AND 62 THEN
    RAISE EXCEPTION 'Snapshot lineUr must be 6..62 characters' USING ERRCODE = '23514';
  END IF;
  IF jsonb_typeof(NEW.snapshot->'lineEn') IS DISTINCT FROM 'string'
    OR char_length(COALESCE(btrim(NEW.snapshot->>'lineEn'), '')) NOT BETWEEN 8 AND 64 THEN
    RAISE EXCEPTION 'Snapshot lineEn must be 8..64 characters' USING ERRCODE = '23514';
  END IF;
  IF jsonb_typeof(NEW.snapshot->'titleEn') IS DISTINCT FROM 'string'
    OR COALESCE(char_length(btrim(NEW.snapshot->>'titleEn')), 0) < 3 OR char_length(NEW.snapshot->>'titleEn') > 140 THEN
    RAISE EXCEPTION 'Snapshot titleEn invalid' USING ERRCODE = '23514';
  END IF;
  IF COALESCE(NEW.snapshot->>'theme', '') NOT IN ('royal-emerald', 'celestial-sapphire', 'royal-burgundy', 'sacred-crimson', 'ivory-emerald') THEN
    RAISE EXCEPTION 'Snapshot theme invalid' USING ERRCODE = '23514';
  END IF;
  IF COALESCE(NEW.snapshot->>'motif', '') NOT IN ('shamsa', 'khatam', 'star12', 'lattice') THEN
    RAISE EXCEPTION 'Snapshot motif invalid' USING ERRCODE = '23514';
  END IF;
  IF COALESCE(NEW.snapshot->>'hijriMonth', '') !~ '^[0-9]+$' OR (NEW.snapshot->>'hijriMonth')::int NOT BETWEEN 2 AND 12 THEN
    RAISE EXCEPTION 'Snapshot hijriMonth must be between 2 and 12 (Wiladat months; Muharram excluded)' USING ERRCODE = '23514';
  END IF;
  IF COALESCE(NEW.snapshot->>'hijriDay', '') !~ '^[0-9]+$' OR (NEW.snapshot->>'hijriDay')::int NOT BETWEEN 1 AND 30 THEN
    RAISE EXCEPTION 'Snapshot hijriDay invalid' USING ERRCODE = '23514';
  END IF;
  IF NOT public.irg_typography_valid(NEW.snapshot->'typography') THEN
    RAISE EXCEPTION 'Snapshot typography invalid' USING ERRCODE = '23514';
  END IF;
  IF jsonb_typeof(NEW.snapshot->'animationSpeed') <> 'number'
    OR (NEW.snapshot->>'animationSpeed')::numeric NOT BETWEEN 0.5 AND 2.0 THEN
    RAISE EXCEPTION 'Snapshot animationSpeed invalid' USING ERRCODE = '23514';
  END IF;
  IF NEW.snapshot ? 'personal' THEN
    IF jsonb_typeof(NEW.snapshot->'personal') <> 'object' THEN
      RAISE EXCEPTION 'Snapshot personal must be an object' USING ERRCODE = '23514';
    END IF;
    IF char_length(COALESCE(NEW.snapshot->'personal'->>'recipientName', '')) > 60
      OR char_length(COALESCE(NEW.snapshot->'personal'->>'senderName', '')) > 60 THEN
      RAISE EXCEPTION 'Personal names must be at most 60 characters' USING ERRCODE = '23514';
    END IF;
    IF NEW.snapshot->'personal' ? 'language' AND COALESCE(NEW.snapshot->'personal'->>'language', '') NOT IN ('ar', 'ur', 'en') THEN
      RAISE EXCEPTION 'Personal language must be ar, ur or en' USING ERRCODE = '23514';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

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
  lang text;
  theme text;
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
    IF NEW.value ? 'heroTitle' AND (jsonb_typeof(NEW.value->'heroTitle') <> 'string' OR char_length(btrim(NEW.value->>'heroTitle')) NOT BETWEEN 3 AND 90) THEN
      RAISE EXCEPTION 'heroTitle must be 3-90 characters' USING ERRCODE = '23514';
    END IF;
    IF NEW.value ? 'heroSubtitle' AND (jsonb_typeof(NEW.value->'heroSubtitle') <> 'string' OR char_length(btrim(NEW.value->>'heroSubtitle')) NOT BETWEEN 3 AND 220) THEN
      RAISE EXCEPTION 'heroSubtitle must be 3-220 characters' USING ERRCODE = '23514';
    END IF;
    IF NEW.value ? 'introText' AND (jsonb_typeof(NEW.value->'introText') <> 'string' OR char_length(NEW.value->>'introText') > 360) THEN
      RAISE EXCEPTION 'introText must be at most 360 characters' USING ERRCODE = '23514';
    END IF;
    IF NEW.value ? 'footerText' AND (jsonb_typeof(NEW.value->'footerText') <> 'string' OR char_length(NEW.value->>'footerText') > 120) THEN
      RAISE EXCEPTION 'footerText must be at most 120 characters' USING ERRCODE = '23514';
    END IF;
    IF NEW.value ? 'enabledLanguages' THEN
      IF jsonb_typeof(NEW.value->'enabledLanguages') <> 'array'
        OR jsonb_array_length(NEW.value->'enabledLanguages') NOT BETWEEN 1 AND 3 THEN
        RAISE EXCEPTION 'enabledLanguages must be a non-empty array of ar, ur, en' USING ERRCODE = '23514';
      END IF;
      FOR lang IN SELECT jsonb_array_elements_text(NEW.value->'enabledLanguages') LOOP
        IF lang NOT IN ('ar', 'ur', 'en') THEN
          RAISE EXCEPTION 'enabledLanguages entries must be ar, ur or en' USING ERRCODE = '23514';
        END IF;
      END LOOP;
    END IF;
    IF NEW.value ? 'enabledThemes' THEN
      IF jsonb_typeof(NEW.value->'enabledThemes') <> 'array'
        OR jsonb_array_length(NEW.value->'enabledThemes') NOT BETWEEN 1 AND 5 THEN
        RAISE EXCEPTION 'enabledThemes must be a non-empty array of valid theme ids' USING ERRCODE = '23514';
      END IF;
      FOR theme IN SELECT jsonb_array_elements_text(NEW.value->'enabledThemes') LOOP
        IF theme NOT IN ('royal-emerald', 'celestial-sapphire', 'royal-burgundy', 'sacred-crimson', 'ivory-emerald') THEN
          RAISE EXCEPTION 'enabledThemes contains an invalid theme' USING ERRCODE = '23514';
        END IF;
      END LOOP;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

-- 4. Rate limiting helpers (SECURITY DEFINER -> write private ledger; callers cannot touch it directly)
CREATE OR REPLACE FUNCTION public.irg_request_actor_key(p_prefix text DEFAULT 'req')
RETURNS text
LANGUAGE plpgsql
STABLE
SET search_path = public, pg_temp
AS $$
DECLARE
  v_hdr text := current_setting('request.headers', true);
  v_ip text := '';
  v_hdrs jsonb := '{}'::jsonb;
BEGIN
  IF auth.uid() IS NOT NULL THEN
    RETURN 'user:' || auth.uid()::text;
  END IF;
  IF v_hdr IS NOT NULL AND btrim(v_hdr) <> '' THEN
    BEGIN
      v_hdrs := v_hdr::jsonb;
    EXCEPTION WHEN OTHERS THEN
      v_hdrs := '{}'::jsonb;
    END;
  END IF;
  v_ip := btrim(split_part(coalesce(v_hdrs->>'x-forwarded-for', v_hdrs->>'x-real-ip', ''), ',', 1));
  IF v_ip = '' THEN
    v_ip := coalesce(inet_client_addr()::text, 'local');
  END IF;
  RETURN p_prefix || ':' || left(v_ip, 80);
END;
$$;

CREATE OR REPLACE FUNCTION public.irg_enforce_rate_limit(p_actor text, p_action text, p_max integer, p_window interval)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_count integer;
BEGIN
  DELETE FROM public.irg_public_rate_events WHERE created_at < now() - interval '2 days';
  SELECT count(*) INTO v_count
  FROM public.irg_public_rate_events
  WHERE actor_key = left(p_actor, 180) AND action = p_action AND created_at > now() - p_window;
  IF v_count >= p_max THEN
    RAISE EXCEPTION 'RATE_LIMIT: Too many requests right now. Please wait a few minutes and try again.' USING ERRCODE = 'P0001';
  END IF;
  INSERT INTO public.irg_public_rate_events (actor_key, action) VALUES (left(p_actor, 180), left(p_action, 48));
END;
$$;

REVOKE ALL ON FUNCTION public.irg_request_actor_key(text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.irg_enforce_rate_limit(text, text, integer, interval) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.irg_validate_handwritten_lines(p_ar text, p_ur text, p_en text)
RETURNS void
LANGUAGE plpgsql
IMMUTABLE
SET search_path = public, pg_temp
AS $$
BEGIN
  IF char_length(btrim(coalesce(p_ar, ''))) NOT BETWEEN 4 AND 56 OR p_ar ~ '[A-Za-z]' THEN
    RAISE EXCEPTION 'Arabic line must be 4-56 characters in Arabic script (no English/Latin letters)' USING ERRCODE = '23514';
  END IF;
  IF char_length(btrim(coalesce(p_ur, ''))) NOT BETWEEN 6 AND 62 OR p_ur ~ '[A-Za-z]' THEN
    RAISE EXCEPTION 'Urdu line must be 6-62 characters in Urdu script (no English/Latin letters)' USING ERRCODE = '23514';
  END IF;
  IF char_length(btrim(coalesce(p_en, ''))) NOT BETWEEN 8 AND 64 THEN
    RAISE EXCEPTION 'English line must be 8-64 characters' USING ERRCODE = '23514';
  END IF;
END;
$$;
REVOKE ALL ON FUNCTION public.irg_validate_handwritten_lines(text, text, text) FROM PUBLIC, anon, authenticated;

-- 5. Slug availability check (public; returns boolean, never any row data) --------------
CREATE OR REPLACE FUNCTION public.irg_is_slug_available(p_slug text, p_exclude_id uuid DEFAULT NULL)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT CASE
    WHEN lower(btrim(coalesce(p_slug, ''))) !~ '^[a-z0-9]+(-[a-z0-9]+)*$'
      OR char_length(lower(btrim(coalesce(p_slug, '')))) NOT BETWEEN 2 AND 80
      THEN false
    ELSE NOT EXISTS (
      SELECT 1 FROM public.irg_published_greetings g
      WHERE g.slug = lower(btrim(coalesce(p_slug, '')))
        AND (p_exclude_id IS NULL OR g.id <> p_exclude_id)
    )
  END;
$$;
REVOKE ALL ON FUNCTION public.irg_is_slug_available(text, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.irg_is_slug_available(text, uuid) TO anon, authenticated;

-- 6. Create public greeting (anonymous welcome; immediate publish) ----------------------
CREATE OR REPLACE FUNCTION public.irg_create_public_greeting(
  p_event_id uuid,
  p_recipient_name text,
  p_sender_name text DEFAULT '',
  p_custom_message text DEFAULT NULL,
  p_message_lang text DEFAULT 'en',
  p_line_ar text DEFAULT NULL,
  p_line_ur text DEFAULT NULL,
  p_line_en text DEFAULT NULL,
  p_theme text DEFAULT NULL,
  p_motif text DEFAULT NULL,
  p_template_id uuid DEFAULT NULL,
  p_slug text DEFAULT NULL,
  p_auto_suffix boolean DEFAULT true,
  p_sealed_title text DEFAULT NULL,
  p_show_motes boolean DEFAULT NULL,
  p_animation_speed numeric DEFAULT NULL,
  p_typography jsonb DEFAULT NULL,
  p_owner_token text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_ev public.irg_events%ROWTYPE;
  v_tpl public.irg_templates%ROWTYPE;
  v_web_value jsonb;
  v_cal_value jsonb;
  v_recipient text;
  v_sender text;
  v_lang text;
  v_ar text;
  v_ur text;
  v_en text;
  v_custom text;
  v_theme text;
  v_motif text;
  v_en_langs jsonb;
  v_en_themes jsonb;
  v_typo jsonb;
  v_speed numeric;
  v_motes boolean;
  v_callig text;
  v_sealed text;
  v_share text;
  v_title text;
  v_title_en text;
  v_token_hash text := NULL;
  v_owner uuid := auth.uid();
  v_base text;
  v_slug text := '';
  v_new_id uuid := NULL;
  v_i integer;
  v_cand text;
  v_snap jsonb;
  v_conv text;
  v_dayoff int;
  v_actor text;
  v_rec_ascii text;
BEGIN
  v_actor := public.irg_request_actor_key('create');
  PERFORM public.irg_enforce_rate_limit(v_actor, 'create', 8, interval '10 minutes');
  PERFORM public.irg_enforce_rate_limit('global-create', 'create_all', 90, interval '5 minutes');

  SELECT * INTO v_ev FROM public.irg_events e
  WHERE e.id = p_event_id AND e.category = 'Wiladat' AND e.is_enabled = true AND e.is_archived = false;
  IF v_ev.id IS NULL OR v_ev.hijri_month NOT BETWEEN 2 AND 12 THEN
    RAISE EXCEPTION 'This Wiladat occasion is not currently available' USING ERRCODE = '22023';
  END IF;

  SELECT value INTO v_web_value FROM public.irg_settings WHERE key = 'website';
  SELECT value INTO v_cal_value FROM public.irg_settings WHERE key = 'calendar';
  v_web_value := coalesce(v_web_value, '{}'::jsonb);
  v_cal_value := coalesce(v_cal_value, '{}'::jsonb);

  IF p_template_id IS NOT NULL THEN
    SELECT * INTO v_tpl FROM public.irg_templates t
    WHERE t.id = p_template_id AND t.category = 'Wiladat' AND t.is_published = true;
    IF v_tpl.id IS NULL THEN
      RAISE EXCEPTION 'Selected template is not available for public greetings' USING ERRCODE = '22023';
    END IF;
  END IF;

  v_recipient := left(btrim(regexp_replace(regexp_replace(coalesce(p_recipient_name, ''), '[[:cntrl:]]', '', 'g'), '\s+', ' ', 'g')), 41);
  v_sender := left(btrim(regexp_replace(regexp_replace(coalesce(p_sender_name, ''), '[[:cntrl:]]', '', 'g'), '\s+', ' ', 'g')), 41);
  IF char_length(v_recipient) NOT BETWEEN 2 AND 40 THEN
    RAISE EXCEPTION 'Recipient name must be between 2 and 40 characters' USING ERRCODE = '22023';
  END IF;
  IF char_length(v_sender) > 40 THEN
    RAISE EXCEPTION 'Sender name must be at most 40 characters' USING ERRCODE = '22023';
  END IF;

  v_lang := lower(btrim(coalesce(p_message_lang, 'en')));
  IF v_lang NOT IN ('ar', 'ur', 'en') THEN
    RAISE EXCEPTION 'Message language must be ar, ur or en' USING ERRCODE = '22023';
  END IF;
  v_en_langs := v_web_value->'enabledLanguages';
  IF jsonb_typeof(v_en_langs) = 'array' AND NOT (v_en_langs ? v_lang) THEN
    RAISE EXCEPTION 'This greeting language is currently disabled by the site administrator' USING ERRCODE = '22023';
  END IF;

  v_theme := lower(btrim(coalesce(nullif(btrim(coalesce(p_theme, '')), ''), v_tpl.theme, v_ev.theme)));
  IF v_theme NOT IN ('royal-emerald', 'celestial-sapphire', 'royal-burgundy', 'sacred-crimson', 'ivory-emerald') THEN
    RAISE EXCEPTION 'Choose a valid visual theme' USING ERRCODE = '23514';
  END IF;
  v_en_themes := v_web_value->'enabledThemes';
  IF jsonb_typeof(v_en_themes) = 'array' AND NOT (v_en_themes ? v_theme) THEN
    RAISE EXCEPTION 'Selected theme is currently disabled by the site administrator' USING ERRCODE = '22023';
  END IF;

  v_motif := lower(btrim(coalesce(nullif(btrim(coalesce(p_motif, '')), ''), v_tpl.motif, v_ev.motif)));
  IF v_motif NOT IN ('shamsa', 'khatam', 'star12', 'lattice') THEN
    RAISE EXCEPTION 'Choose a valid motif' USING ERRCODE = '23514';
  END IF;

  v_ar := btrim(regexp_replace(coalesce(nullif(btrim(coalesce(p_line_ar, '')), ''), v_tpl.line_ar, v_ev.line_ar), '\s+', ' ', 'g'));
  v_ur := btrim(regexp_replace(coalesce(nullif(btrim(coalesce(p_line_ur, '')), ''), v_tpl.line_ur, v_ev.line_ur), '\s+', ' ', 'g'));
  v_en := btrim(regexp_replace(coalesce(nullif(btrim(coalesce(p_line_en, '')), ''), v_tpl.line_en, v_ev.line_en), '\s+', ' ', 'g'));

  IF p_custom_message IS NOT NULL AND btrim(p_custom_message) <> '' THEN
    v_custom := btrim(regexp_replace(p_custom_message, '\s+', ' ', 'g'));
    IF v_lang = 'ar' THEN v_ar := v_custom; ELSIF v_lang = 'ur' THEN v_ur := v_custom; ELSE v_en := v_custom; END IF;
  END IF;
  PERFORM public.irg_validate_handwritten_lines(v_ar, v_ur, v_en);

  v_typo := coalesce(p_typography, v_tpl.typography, v_ev.typography, '{"arScale":1,"urScale":1,"enScale":1,"lineHeightScale":1}'::jsonb);
  IF NOT public.irg_typography_valid(v_typo) THEN
    RAISE EXCEPTION 'Typography scales must be between 0.85 and 1.15' USING ERRCODE = '23514';
  END IF;
  v_speed := LEAST(2, GREATEST(0.5, coalesce(p_animation_speed, v_tpl.animation_speed, v_ev.animation_speed, 1)));
  v_motes := coalesce(p_show_motes, v_tpl.show_motes, v_ev.show_motes, true);
  v_callig := left(coalesce(NULLIF(v_tpl.calligraphy_ar, ''), NULLIF(v_ev.calligraphy_ar, ''), ''), 60);

  v_sealed := btrim(regexp_replace(coalesce(nullif(btrim(coalesce(p_sealed_title, '')), ''), v_web_value->>'defaultSealedTitle', 'A Special Message Awaits You'), '\s+', ' ', 'g'));
  IF char_length(v_sealed) > 80 THEN v_sealed := btrim(left(v_sealed, 80)); END IF;
  IF char_length(v_sealed) < 3 THEN v_sealed := 'A Special Message Awaits You'; END IF;

  v_title_en := left(btrim(v_ev.title_en), 140);
  IF char_length(v_title_en) < 3 THEN v_title_en := 'Wiladat Mubarak'; END IF;
  v_title := btrim(left(v_title_en || ' - ' || v_recipient, 140));
  IF char_length(v_title) < 2 THEN v_title := left(v_title_en, 120); END IF;

  IF v_lang = 'ar' THEN
    v_share := v_ar || CASE WHEN v_sender <> '' THEN ' - من ' || v_sender ELSE '' END;
  ELSIF v_lang = 'ur' THEN
    v_share := v_ur || CASE WHEN v_sender <> '' THEN ' — ' || v_sender || ' کی جانب سے' ELSE '' END;
  ELSE
    v_share := v_en || CASE WHEN v_sender <> '' THEN ' — With love, ' || v_sender ELSE '' END;
  END IF;
  IF v_recipient <> '' THEN
    v_share := left('For ' || v_recipient || ': ' || v_share, 400);
  END IF;

  IF p_owner_token IS NOT NULL AND btrim(p_owner_token) <> '' THEN
    IF char_length(p_owner_token) < 32 OR char_length(p_owner_token) > 160 THEN
      RAISE EXCEPTION 'Invalid owner edit token' USING ERRCODE = '22023';
    END IF;
    v_token_hash := encode(sha256(convert_to(p_owner_token, 'UTF8')), 'hex');
  END IF;

  v_conv := CASE WHEN v_cal_value->>'convention' IN ('umalqura', 'islamic', 'islamic-civil', 'islamic-tbla') THEN v_cal_value->>'convention' ELSE 'umalqura' END;
  v_dayoff := CASE WHEN coalesce(v_cal_value->>'dayOffset', '') ~ '^-?[0-9]+$' THEN LEAST(2, GREATEST(-2, (v_cal_value->>'dayOffset')::int)) ELSE 0 END;

  IF p_slug IS NOT NULL AND btrim(p_slug) <> '' THEN
    v_base := lower(btrim(p_slug));
    IF v_base !~ '^[a-z0-9]+(-[a-z0-9]+)*$' OR char_length(v_base) NOT BETWEEN 2 AND 80 THEN
      RAISE EXCEPTION 'SLUG_INVALID: Link slug must be 2-80 lowercase letters, numbers and single hyphens' USING ERRCODE = '22023';
    END IF;
    v_base := left(v_base, 68);
  ELSE
    v_rec_ascii := lower(regexp_replace(v_recipient, '[^a-zA-Z0-9]+', '-', 'g'));
    v_rec_ascii := regexp_replace(v_rec_ascii, '^-+|-+$', '', 'g');
    v_base := left(v_ev.slug || CASE WHEN char_length(v_rec_ascii) >= 2 THEN '-' || v_rec_ascii ELSE '' END, 64);
    v_base := regexp_replace(v_base, '[^a-z0-9-]+', '-', 'g');
    v_base := left(regexp_replace(v_base, '-{2,}', '-', 'g'), 68);
  END IF;

  FOR v_i IN 0..40 LOOP
    IF v_i = 0 THEN
      v_cand := v_base;
    ELSE
      v_cand := left(v_base, 70) || '-' || (v_i + 1)::text;
    END IF;

    v_snap := jsonb_build_object(
      'version', 1,
      'slug', v_cand,
      'eventId', v_ev.id,
      'category', 'Wiladat',
      'hijriMonth', v_ev.hijri_month,
      'hijriDay', v_ev.hijri_day,
      'titleEn', v_title_en,
      'titleUr', v_ev.title_ur,
      'titleAr', v_ev.title_ar,
      'description', left(coalesce(v_ev.description, ''), 700),
      'theme', v_theme,
      'motif', v_motif,
      'lineAr', v_ar,
      'lineUr', v_ur,
      'lineEn', v_en,
      'calligraphyAr', v_callig,
      'shareText', v_share,
      'shareFooterText', left(coalesce(v_web_value->>'shareFooterText', ''), 140),
      'showMotes', v_motes,
      'animationSpeed', v_speed,
      'sealedTitle', v_sealed,
      'openLabel', left(coalesce(NULLIF(btrim(coalesce(v_web_value->>'openButtonLabel', '')), ''), 'Open Letter'), 40),
      'typography', v_typo,
      'calendar', jsonb_build_object('convention', v_conv, 'dayOffset', v_dayoff),
      'templateId', p_template_id,
      'personal', jsonb_build_object(
        'recipientName', v_recipient,
        'senderName', v_sender,
        'customMessage', CASE v_lang WHEN 'ar' THEN v_ar WHEN 'ur' THEN v_ur ELSE v_en END,
        'language', v_lang
      )
    );

    INSERT INTO public.irg_published_greetings (
      slug, event_id, title, snapshot, is_published, published_by,
      owner_id, recipient_name, sender_name, template_id
    ) VALUES (
      v_cand, v_ev.id, v_title, v_snap, true, v_owner,
      v_owner, v_recipient, v_sender, p_template_id
    )
    ON CONFLICT (slug) DO NOTHING
    RETURNING id INTO v_new_id;

    EXIT WHEN v_new_id IS NOT NULL;
    IF NOT p_auto_suffix THEN EXIT; END IF;
  END LOOP;

  IF v_new_id IS NULL THEN
    IF NOT p_auto_suffix THEN
      RAISE EXCEPTION 'SLUG_TAKEN: This link is already taken. Please choose another link name.' USING ERRCODE = '23505';
    END IF;
    RAISE EXCEPTION 'Could not allocate a unique link right now. Please try again.' USING ERRCODE = '23505';
  END IF;

  IF v_token_hash IS NOT NULL THEN
    INSERT INTO public.irg_greeting_edit_tokens (greeting_id, token_hash)
    VALUES (v_new_id, v_token_hash)
    ON CONFLICT (greeting_id) DO UPDATE SET token_hash = EXCLUDED.token_hash;
  END IF;

  SELECT slug INTO v_slug FROM public.irg_published_greetings WHERE id = v_new_id;

  RETURN jsonb_build_object(
    'id', v_new_id,
    'slug', v_slug,
    'ownerId', v_owner,
    'urlPath', '/letter/' || v_slug,
    'isPublished', true,
    'isClaimable', (v_owner IS NULL AND v_token_hash IS NOT NULL)
  );
END;
$$;

REVOKE ALL ON FUNCTION public.irg_create_public_greeting(uuid, text, text, text, text, text, text, text, text, text, uuid, text, boolean, text, boolean, numeric, jsonb, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.irg_create_public_greeting(uuid, text, text, text, text, text, text, text, text, text, uuid, text, boolean, text, boolean, numeric, jsonb, text) TO anon, authenticated;

-- 7. Read editable draft (only verified owner via session OR matching secret edit token) --
CREATE OR REPLACE FUNCTION public.irg_get_greeting_for_edit(p_slug text, p_token text DEFAULT NULL)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  r public.irg_published_greetings%ROWTYPE;
  v_hash text;
  v_ok boolean := false;
BEGIN
  SELECT * INTO r FROM public.irg_published_greetings g WHERE g.slug = lower(btrim(coalesce(p_slug, ''))) LIMIT 1;
  IF r.id IS NULL THEN RETURN NULL; END IF;

  IF public.irg_is_admin() THEN
    v_ok := true;
  ELSIF auth.uid() IS NOT NULL AND r.owner_id IS NOT NULL AND r.owner_id = auth.uid() THEN
    v_ok := true;
  ELSIF p_token IS NOT NULL AND char_length(p_token) >= 32 THEN
    SELECT t.token_hash INTO v_hash FROM public.irg_greeting_edit_tokens t WHERE t.greeting_id = r.id;
    IF v_hash IS NOT NULL AND v_hash = encode(sha256(convert_to(p_token, 'UTF8')), 'hex') THEN
      v_ok := true;
    END IF;
  END IF;

  IF NOT v_ok THEN RETURN NULL; END IF;

  RETURN jsonb_build_object(
    'id', r.id,
    'slug', r.slug,
    'eventId', r.event_id,
    'title', r.title,
    'isPublished', r.is_published,
    'ownerId', r.owner_id,
    'recipientName', r.recipient_name,
    'senderName', r.sender_name,
    'templateId', r.template_id,
    'updatedAt', r.updated_at,
    'snapshot', r.snapshot
  );
END;
$$;
REVOKE ALL ON FUNCTION public.irg_get_greeting_for_edit(text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.irg_get_greeting_for_edit(text, text) TO anon, authenticated;

-- 8. Update public greeting (ONLY that single row; slug and owner_id stay unchanged) ------
CREATE OR REPLACE FUNCTION public.irg_update_public_greeting(
  p_id uuid,
  p_token text DEFAULT NULL,
  p_recipient_name text DEFAULT NULL,
  p_sender_name text DEFAULT NULL,
  p_custom_message text DEFAULT NULL,
  p_message_lang text DEFAULT NULL,
  p_line_ar text DEFAULT NULL,
  p_line_ur text DEFAULT NULL,
  p_line_en text DEFAULT NULL,
  p_theme text DEFAULT NULL,
  p_motif text DEFAULT NULL,
  p_is_published boolean DEFAULT NULL,
  p_sealed_title text DEFAULT NULL,
  p_template_id uuid DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  r public.irg_published_greetings%ROWTYPE;
  v_hash text;
  v_ev_title text;
  v_ev_id uuid;
  v_web_value jsonb;
  v_en_langs jsonb;
  v_en_themes jsonb;
  v_recipient text;
  v_sender text;
  v_lang text;
  v_ar text;
  v_ur text;
  v_en text;
  v_custom text;
  v_theme text;
  v_motif text;
  v_sealed text;
  v_share text;
  v_title text;
  v_title_en text;
  v_snap jsonb;
BEGIN
  SELECT * INTO r FROM public.irg_published_greetings g WHERE g.id = p_id FOR UPDATE;
  IF r.id IS NULL THEN
    RAISE EXCEPTION 'Greeting not found' USING ERRCODE = '22023';
  END IF;

  IF p_token IS NOT NULL AND char_length(p_token) >= 32 THEN
    SELECT t.token_hash INTO v_hash FROM public.irg_greeting_edit_tokens t WHERE t.greeting_id = r.id;
  END IF;

  IF NOT (
    public.irg_is_admin()
    OR (auth.uid() IS NOT NULL AND r.owner_id IS NOT NULL AND r.owner_id = auth.uid())
    OR (v_hash IS NOT NULL AND v_hash = encode(sha256(convert_to(p_token, 'UTF8')), 'hex'))
  ) THEN
    RAISE EXCEPTION 'You are not allowed to edit this greeting' USING ERRCODE = '42501';
  END IF;

  PERFORM public.irg_enforce_rate_limit('greet:' || p_id::text, 'update', 20, interval '10 minutes');

  v_recipient := left(btrim(regexp_replace(regexp_replace(coalesce(nullif(btrim(coalesce(p_recipient_name, '')), ''), r.recipient_name), '[[:cntrl:]]', '', 'g'), '\s+', ' ', 'g')), 41);
  v_sender := left(btrim(regexp_replace(regexp_replace(coalesce(p_sender_name, r.sender_name), '[[:cntrl:]]', '', 'g'), '\s+', ' ', 'g')), 41);
  IF char_length(v_recipient) NOT BETWEEN 2 AND 40 THEN
    RAISE EXCEPTION 'Recipient name must be between 2 and 40 characters' USING ERRCODE = '22023';
  END IF;
  IF char_length(v_sender) > 40 THEN
    RAISE EXCEPTION 'Sender name must be at most 40 characters' USING ERRCODE = '22023';
  END IF;

  v_lang := lower(btrim(coalesce(nullif(btrim(coalesce(p_message_lang, '')), ''), r.snapshot->'personal'->>'language', 'en')));
  SELECT value INTO v_web_value FROM public.irg_settings WHERE key = 'website';
  v_web_value := coalesce(v_web_value, '{}'::jsonb);
  v_en_langs := v_web_value->'enabledLanguages';
  IF v_lang NOT IN ('ar', 'ur', 'en') THEN
    RAISE EXCEPTION 'Message language must be ar, ur or en' USING ERRCODE = '22023';
  END IF;
  IF jsonb_typeof(v_en_langs) = 'array' AND NOT (v_en_langs ? v_lang) THEN
    RAISE EXCEPTION 'This greeting language is currently disabled by the site administrator' USING ERRCODE = '22023';
  END IF;

  v_theme := lower(btrim(coalesce(nullif(btrim(coalesce(p_theme, '')), ''), r.snapshot->>'theme')));
  IF v_theme NOT IN ('royal-emerald', 'celestial-sapphire', 'royal-burgundy', 'sacred-crimson', 'ivory-emerald') THEN
    RAISE EXCEPTION 'Choose a valid visual theme' USING ERRCODE = '23514';
  END IF;
  v_en_themes := v_web_value->'enabledThemes';
  IF jsonb_typeof(v_en_themes) = 'array' AND NOT (v_en_themes ? v_theme) AND v_theme IS DISTINCT FROM (r.snapshot->>'theme') THEN
    RAISE EXCEPTION 'Selected theme is currently disabled by the site administrator' USING ERRCODE = '22023';
  END IF;

  v_motif := lower(btrim(coalesce(nullif(btrim(coalesce(p_motif, '')), ''), r.snapshot->>'motif')));
  IF v_motif NOT IN ('shamsa', 'khatam', 'star12', 'lattice') THEN
    RAISE EXCEPTION 'Choose a valid motif' USING ERRCODE = '23514';
  END IF;

  v_ar := btrim(regexp_replace(coalesce(nullif(btrim(coalesce(p_line_ar, '')), ''), r.snapshot->>'lineAr'), '\s+', ' ', 'g'));
  v_ur := btrim(regexp_replace(coalesce(nullif(btrim(coalesce(p_line_ur, '')), ''), r.snapshot->>'lineUr'), '\s+', ' ', 'g'));
  v_en := btrim(regexp_replace(coalesce(nullif(btrim(coalesce(p_line_en, '')), ''), r.snapshot->>'lineEn'), '\s+', ' ', 'g'));
  IF p_custom_message IS NOT NULL THEN
    v_custom := btrim(regexp_replace(p_custom_message, '\s+', ' ', 'g'));
    IF v_lang = 'ar' THEN v_ar := v_custom; ELSIF v_lang = 'ur' THEN v_ur := v_custom; ELSE v_en := v_custom; END IF;
  END IF;
  PERFORM public.irg_validate_handwritten_lines(v_ar, v_ur, v_en);

  v_sealed := btrim(coalesce(nullif(btrim(coalesce(p_sealed_title, '')), ''), r.snapshot->>'sealedTitle', 'A Special Message Awaits You'));
  IF char_length(v_sealed) > 80 THEN v_sealed := btrim(left(v_sealed, 80)); END IF;
  IF char_length(v_sealed) < 3 THEN v_sealed := 'A Special Message Awaits You'; END IF;

  v_ev_title := r.snapshot->>'titleEn';
  v_ev_id := r.event_id;
  IF r.event_id IS NOT NULL THEN
    SELECT e.title_en INTO v_ev_title FROM public.irg_events e WHERE e.id = r.event_id AND e.category = 'Wiladat';
  END IF;
  v_title_en := left(btrim(coalesce(nullif(v_ev_title, ''), r.snapshot->>'titleEn', r.snapshot->>'lineEn')), 140);
  IF char_length(v_title_en) < 3 THEN v_title_en := 'Wiladat Mubarak'; END IF;
  v_title := btrim(left(v_title_en || ' - ' || v_recipient, 140));

  IF v_lang = 'ar' THEN
    v_share := v_ar || CASE WHEN v_sender <> '' THEN ' - من ' || v_sender ELSE '' END;
  ELSIF v_lang = 'ur' THEN
    v_share := v_ur || CASE WHEN v_sender <> '' THEN ' — ' || v_sender || ' کی جانب سے' ELSE '' END;
  ELSE
    v_share := v_en || CASE WHEN v_sender <> '' THEN ' — With love, ' || v_sender ELSE '' END;
  END IF;
  v_share := left('For ' || v_recipient || ': ' || v_share, 400);

  v_snap := jsonb_build_object(
    'version', 1,
    'slug', r.slug,
    'eventId', v_ev_id,
    'category', 'Wiladat',
    'hijriMonth', coalesce((r.snapshot->>'hijriMonth')::int, 7),
    'hijriDay', coalesce((r.snapshot->>'hijriDay')::int, 1),
    'titleEn', v_title_en,
    'titleUr', r.snapshot->>'titleUr',
    'titleAr', r.snapshot->>'titleAr',
    'description', left(coalesce(r.snapshot->>'description', ''), 700),
    'theme', v_theme,
    'motif', v_motif,
    'lineAr', v_ar,
    'lineUr', v_ur,
    'lineEn', v_en,
    'calligraphyAr', left(coalesce(r.snapshot->>'calligraphyAr', ''), 60),
    'shareText', v_share,
    'shareFooterText', left(coalesce(r.snapshot->>'shareFooterText', ''), 140),
    'showMotes', coalesce((r.snapshot->>'showMotes')::boolean, true),
    'animationSpeed', least(2, greatest(0.5, coalesce((r.snapshot->>'animationSpeed')::numeric, 1))),
    'sealedTitle', v_sealed,
    'openLabel', left(coalesce(r.snapshot->>'openLabel', 'Open Letter'), 40),
    'typography', r.snapshot->'typography',
    'calendar', coalesce(r.snapshot->'calendar', '{"convention":"umalqura","dayOffset":0}'::jsonb),
    'templateId', coalesce(p_template_id, r.template_id),
    'personal', jsonb_build_object(
      'recipientName', v_recipient,
      'senderName', v_sender,
      'customMessage', CASE v_lang WHEN 'ar' THEN v_ar WHEN 'ur' THEN v_ur ELSE v_en END,
      'language', v_lang
    )
  );

  UPDATE public.irg_published_greetings
  SET title = v_title,
      recipient_name = v_recipient,
      sender_name = v_sender,
      template_id = coalesce(p_template_id, template_id),
      is_published = coalesce(p_is_published, is_published),
      snapshot = v_snap
  WHERE id = p_id;

  RETURN jsonb_build_object('id', p_id, 'slug', r.slug, 'urlPath', '/letter/' || r.slug, 'isPublished', coalesce(p_is_published, r.is_published), 'updatedAt', now());
END;
$$;

REVOKE ALL ON FUNCTION public.irg_update_public_greeting(uuid, text, text, text, text, text, text, text, text, text, text, boolean, text, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.irg_update_public_greeting(uuid, text, text, text, text, text, text, text, text, text, text, boolean, text, uuid) TO anon, authenticated;

-- 9. Delete public greeting (only that single row, by verified owner or token) -----------
CREATE OR REPLACE FUNCTION public.irg_delete_public_greeting(p_id uuid, p_token text DEFAULT NULL)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  r public.irg_published_greetings%ROWTYPE;
  v_hash text;
BEGIN
  SELECT * INTO r FROM public.irg_published_greetings g WHERE g.id = p_id;
  IF r.id IS NULL THEN RETURN false; END IF;

  IF p_token IS NOT NULL AND char_length(p_token) >= 32 THEN
    SELECT t.token_hash INTO v_hash FROM public.irg_greeting_edit_tokens t WHERE t.greeting_id = r.id;
  END IF;

  IF NOT (
    public.irg_is_admin()
    OR (auth.uid() IS NOT NULL AND r.owner_id IS NOT NULL AND r.owner_id = auth.uid())
    OR (v_hash IS NOT NULL AND v_hash = encode(sha256(convert_to(p_token, 'UTF8')), 'hex'))
  ) THEN
    RAISE EXCEPTION 'You are not allowed to delete this greeting' USING ERRCODE = '42501';
  END IF;
  PERFORM public.irg_enforce_rate_limit('greet:' || p_id::text, 'delete', 10, interval '10 minutes');
  DELETE FROM public.irg_published_greetings WHERE id = p_id;
  RETURN true;
END;
$$;
REVOKE ALL ON FUNCTION public.irg_delete_public_greeting(uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.irg_delete_public_greeting(uuid, text) TO anon, authenticated;

-- 10. Claim greeting to Supabase Auth account (links ownership; never touches other rows) -
CREATE OR REPLACE FUNCTION public.irg_claim_greeting(p_id uuid, p_token text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  r public.irg_published_greetings%ROWTYPE;
  v_hash text;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Please sign in to your account before linking a letter.' USING ERRCODE = '42501';
  END IF;
  SELECT * INTO r FROM public.irg_published_greetings g WHERE g.id = p_id FOR UPDATE;
  IF r.id IS NULL THEN RAISE EXCEPTION 'Greeting not found' USING ERRCODE = '22023'; END IF;
  IF r.owner_id = auth.uid() THEN RETURN true; END IF;
  IF r.owner_id IS NOT NULL THEN
    RAISE EXCEPTION 'This letter is already linked to a different owner account.' USING ERRCODE = '42501';
  END IF;

  IF p_token IS NOT NULL AND char_length(p_token) >= 32 THEN
    SELECT t.token_hash INTO v_hash FROM public.irg_greeting_edit_tokens t WHERE t.greeting_id = r.id;
  END IF;
  IF v_hash IS NULL OR char_length(coalesce(p_token, '')) < 32
    OR v_hash <> encode(sha256(convert_to(p_token, 'UTF8')), 'hex') THEN
    RAISE EXCEPTION 'Invalid owner edit key for this letter.' USING ERRCODE = '42501';
  END IF;
  PERFORM public.irg_enforce_rate_limit('user:' || auth.uid()::text, 'claim', 30, interval '1 hour');
  UPDATE public.irg_published_greetings SET owner_id = auth.uid() WHERE id = p_id;
  RETURN true;
END;
$$;
REVOKE ALL ON FUNCTION public.irg_claim_greeting(uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.irg_claim_greeting(uuid, text) TO authenticated;

-- PostgREST schema cache refresh
NOTIFY pgrst, 'reload schema';
