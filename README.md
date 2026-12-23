<div align="center">

# Universal Shia Islamic Events Greeting Platform
### Royal Letters · Shareable Frozen Snapshots · Calm Editorial Admin Studio

A cinematic **5-scene handwritten royal letter** experience built with **React 19, strict TypeScript, Vite 7, Supabase (PostgreSQL RLS + GoTrue Auth) and React Router 7**.

- **`/`** — the **unchanged 13 Rajab homepage** (`Wiladat-e-Mola Ali (A.S.) Mubarak`). Its `App.tsx` and homepage letter behaviour are byte-identical to the original.
- **`/letter/:slug`** — public permanent links backed **only** by frozen JSON snapshots in `irg_published_greetings` (`is_published = true`).
- **`/admin`** — an allowlist-protected, 8-module editorial workspace for Shia Islamic events across all 12 Hijri months, templates, publishing, Hijri calendar rules, typography/motion and website labels.

</div>

---

## Table of Contents

1. [Architecture & Code Map](#architecture--code-map)
2. [Routes & Frozen Snapshot Model](#routes--frozen-snapshot-model)
3. [Seed Library, Sources & Moon-Sighting Policy](#seed-library-sources--moon-sighting-policy)
4. [Environment Variables](#environment-variables)
5. [Database Schema, RLS, Triggers & RPCs](#database-schema-rls-triggers--rpcs)
6. [Admin Authentication & Bootstrap](#admin-authentication--bootstrap)
7. [The 8 Admin Modules](#the-8-admin-modules)
8. [ShareStudio Overrides & Homepage Invariants](#sharestudio-overrides--homepage-invariants)
9. [Local Commands & Deployment](#local-commands--deployment)
10. [Honest QA Results](#honest-qa-results)

---

## 1. Architecture & Code Map

```
src/
├── App.tsx                        # UNCHANGED homepage (git diff vs main == 0 bytes)
├── main.tsx                       # BrowserRouter: / , /letter/:slug (lazy), /admin (lazy)
├── components/
│   ├── ShareStudio.tsx            # 5-scene letter engine; optional letterConfig prop
│   └── ShareStudio.css            # Scoped styles for .royal-letter (not touched on /)
├── data/
│   ├── themes.ts                  # 6 palette definitions + getPalette(id) for letters
│   ├── content.ts                 # Homepage strings + getSiteUrl()
│   └── eventsSeed.ts              # OFFLINE SEED SOURCE ONLY — never imported in src/ UI
├── lib/
│   ├── supabase.ts                # Browser Supabase client (publishable key ONLY)
│   │                              #   + fetchPublishedGreetingBySlug(slug)
│   ├── snapshot.ts                # buildSnapshot, snapshotFromEvent, parseSnapshot,
│   │                              #   letterConfigFromSnapshot, letterConfigFromDraft,
│   │                              #   letterAbsoluteUrl, buildLetterWhatsAppText
│   └── hijri.ts                   # computeEventOccurrence, normalizeCalendarSettings,
│                                  #   getTodayHijri, getUpcomingEvents,
│                                  #   formatNextExpectedDate, isValidIsoDate,
│                                  #   MOON_SIGHTING_NOTE
├── routes/
│   ├── LetterRoute.tsx            # /letter/:slug public route
│   └── letterRoute.css            # Route wrapper, loading & unavailable screens
├── admin/
│   ├── AdminApp.tsx               # Gate + session + allowlist check + context provider
│   ├── context.ts                 # AdminContext (events, links, templates, settings)
│   ├── helpers.ts                 # draftFromEvent, draftFromTemplate, cleanCalendar…
│   ├── ui.tsx                     # ConfirmButton, useDraftPreview (keyed remount)
│   ├── admin.css                  # 100% scoped under .irg-admin
│   └── modules/
│       ├── OverviewModule.tsx
│       ├── EventsModule.tsx
│       ├── LinksModule.tsx
│       ├── TemplatesModule.tsx
│       ├── CalendarModule.tsx
│       ├── DesignModule.tsx
│       ├── WebsiteModule.tsx
│       ├── AdminsModule.tsx
│       └── swatches.ts            # Uses getPalette/THEME_PALETTES from data/themes.ts
├── types/platform.ts              # DbEvent, DbTemplate, LetterSnapshot, LetterConfig,
│                                  #   EventDraft, slugify, isValidSlug,
│                                  #   validateEventDraft, defaults, theme/motif lists
scripts/
└── generate-seed-sql.mjs          # Offline generator -> supabase/seed.sql (Node only)
supabase/
├── seed.sql                       # Canonical idempotent seed (63 events, 6 templates,
│                                  #   4 settings, 64 published links incl alias)
└── migrations/                    # 5 IRG migration files (match live Supabase versions)
vercel.json                        # UNCHANGED SPA rewrite to /index.html
```

**Strict separation of data sources**

- Public pages (`/` and `/letter/:slug`) **never** import `eventsSeed.ts` or `SEED_EVENTS`.
- Verified via grep (`ZERO imports of eventsSeed anywhere in src/`) and production bundle inspection (`NO event seed titles or slugs in any JS bundle in dist/assets/*.js`). `src/data/eventsSeed.ts` is used exclusively by `node scripts/generate-seed-sql.mjs` to produce `supabase/seed.sql` at development/seed time.
- `Templates` reads templates from `irg_templates` via Supabase (`is_builtin = true` rows live in Postgres) — **no `SEED_TEMPLATES` fallback** in UI code.
- Admin CSS is lazy-loaded with the `/admin` chunk and every rule is prefixed with `.irg-admin`, so even client-side navigating `/admin → /` afterwards leaves `.royal-letter` and homepage styling completely unaffected.

---

## 2. Routes & Frozen Snapshot Model

### `/` — 13 Rajab homepage (unchanged)
- `src/App.tsx` has **zero git diff** against `main` (`017a5f8`).
- It renders `<ShareStudio open={...} initialLang={...} onClose={...} />` **without** `letterConfig`.
- When `letterConfig` is omitted, `ShareStudio` uses its exact original strings (`A Special Message Awaits You`, `Open Letter`, the 3 original AR/UR/EN lines), original scene timings (`scaleMs` identity), original hand choreography, original palettes, original motif and original WhatsApp text builder.

### `/letter/:slug` — public published link
1. Reads `slug` from the URL, lowercases it, and calls **`fetchPublishedGreetingBySlug(slug)`** in `src/lib/supabase.ts`, which queries **only** `irg_published_greetings`:
   `select('id, slug, title, snapshot, is_published, updated_at').eq('slug', clean).eq('is_published', true).maybeSingle()`.
2. Never queries `irg_events`, `irg_templates` or `irg_settings` (all of those are admin-only under RLS anyway).
3. Parses with `parseSnapshot(data.snapshot, data.slug)` and converts to engine props with `letterConfigFromSnapshot(snap, window.location.origin)`.
4. Renders:
   ```tsx
   <ShareStudio open={true} initialLang="en" onClose={() => navigate('/')} letterConfig={cfg} />
   ```
   (`onClose` closes smoothly and navigates back to `/` via React Router `useNavigate`.)
5. **Loading state:** calm "Preparing your letter…" screen.
6. **Unavailable / unpublished / non-existent slug state:** dignified framed message ("This letter is unavailable — this letter link does not exist, has been unpublished by its sender, or is no longer available") with **Return to home** link to `/` and a **Check again** retry button.
7. Direct loads, browser refreshes and deep links work on Vercel / `vite preview` thanks to the unchanged SPA rewrite in `vercel.json` (`/(.*)` → `/index.html`).

### Why snapshots are frozen
Publishing stores a self-contained JSON `LetterSnapshot` inside `irg_published_greetings.snapshot`. Editing a draft in `irg_events`, changing global website labels, or changing global typography/calendar defaults **does not** change any already-published link until an admin clicks **Republish** (or publishes to that slug again). Unpublishing (`is_published = false`) immediately hides the link from public readers (both UI filter and PostgreSQL RLS). Deleting an event in `irg_events` uses `ON DELETE SET NULL` on `irg_published_greetings.event_id` — published snapshots remain live with their content intact.

---

## 3. Seed Library, Sources & Moon-Sighting Policy

### Seed totals (live on Supabase `zjddgzzdtbgpaufzwvmx`)
- **63 events** (`is_seed = true`, `is_enabled = true`) spanning **all 12 Hijri months**.
- **6 built-in templates** (`is_builtin = true`).
- **4 settings rows** (`website`, `calendar`, `typography`, `animation`) at their defaults.
- **64 published links** (`is_published = true`) — one for each of the 63 seed event slugs plus the **`/letter/21-ramadan` alias** link (its `snapshot.slug` is `'21-ramadan'`).

### Month & category distribution
Month names match `HIJRI_MONTH_NAMES` in `src/types/platform.ts`. Occasions store **Hijri `hijri_month` (1–12) and `hijri_day` (1–30) only** — there is **no Gregorian date column on events** (`computeEventOccurrence` in `src/lib/hijri.ts` computes expected Gregorian dates on demand using `Intl.DateTimeFormat` Islamic calendars).

| # | Hijri month (`HIJRI_MONTH_NAMES`) | Events |
|---|---|---|
| 1 | Muharram | 7 |
| 2 | Safar | 6 |
| 3 | Rabi-ul-Awwal | 5 |
| 4 | Rabi-us-Sani | 2 |
| 5 | Jamadi-ul-Awwal | 2 |
| 6 | Jamadi-us-Sani | 3 |
| 7 | Rajab | 8 |
| 8 | Shaban | 7 |
| 9 | Ramadan | 6 |
| 10 | Shawwal | 3 |
| 11 | Zilqad | 4 |
| 12 | Zilhajj | 10 |
| **Σ** | **Total (12 months)** | **63** |

Categories: **Wiladat 19 · Shahadat 17 · Islamic Occasion 23 · Special Night 4** (exactly the four allowed categories).

### Explicit user-mandated dates & designations (preserved in DB)
| Slug (`irg_events.slug`) | Hijri month / day | Category | Preserved details |
|---|---|---|---|
| `13-rajab` | 13 Rajab (`7 / 13`) | `Wiladat` | `title_en` = `Wiladat of Imam Ali (A.S.) — 13 Rajab` |
| `15-rajab` | 15 Rajab (`7 / 15`) | `Shahadat` | **Shahadat of Bibi Zainab (S.A.) on 15 Rajab** per explicit user instruction. `title_en` = `Shahadat Bibi Zainab (S.A.)`, `title_ar` = `شَهَادَةُ السَّيِّدَةِ زَيْنَب` (**Shahadat** wording, **not** `ذِكْرَى` remembrance), `title_ur`/`line_ur` use `شہادت` Shahadat wording; differing narrations/accounts are respectfully noted in `source_notes`. |
| `15-shaban` | 15 Shaban (`8 / 15`) | `Wiladat` | Wiladat of Imam Mahdi (A.J.T.F.) — `Wiladat` category |
| `21-ramzan` | 21 Ramadan (`9 / 21`) | `Shahadat` | Shahadat of Imam Ali (A.S.) — `title_en` `Shahadat of Imam Ali (A.S.) — 21 Ramadan` |
| `/letter/21-ramadan` | (link row) | `Shahadat` | Additional **published alias link** sharing `21-ramzan` content, with its own `snapshot.slug = '21-ramadan'` and `is_published = true` (`event_id` points to the `21-ramzan` event) |
| `3-shaban` | 3 Shaban (`8 / 3`) | `Wiladat` | Wiladat of Imam Hussain (A.S.) |
| `4-shaban` | 4 Shaban (`8 / 4`) | `Wiladat` | Wiladat of Hazrat Abbas (A.S.) |
| `5-shaban` | 5 Shaban (`8 / 5`) | `Wiladat` | Wiladat of Imam Zain-ul-Abideen (Imam Sajjad) (A.S.) |
| `11-shaban` | 11 Shaban (`8 / 11`) | `Wiladat` | Wiladat of Hazrat Ali Akbar (A.S.) |
| `29-zilqad` | 29 Zilqad (`11 / 29`) | `Shahadat` | Shahadat of Imam Muhammad al-Jawad (A.S.) on **29 Zilqad**; `source_notes` explains the 29 vs 30 Zilqad / month-length variation |
| `4-rabi-ul-awwal` | 4 Rabi-ul-Awwal (`3 / 4`) | `Islamic Occasion` | **Retained** (`Wafat of Bibi Fatima Masooma (S.A.) (4 Rabi-ul-Awwal)`); `source_notes` notes South Asian calendars vs 10/10–12 Rabi-us-Sani narrations, with a separate entry kept for 10 Rabi-us-Sani |

### Sources recorded honestly (`source_notes`)
Each event's `source_notes` records reference compilations/calendars and specific date variations where traditions differ. Sources cited in the seed's `source_notes` include:
- **IMAM-US** (`imam-us.org` — official Islamic Education Center / Imam Al-Khoei Benevolent Foundation Islamic calendar & martyrdom/Wiladat notices, URLs recorded in notes)
- **duas.org** / `www.duas.org` (Shia event dates and maqtal/dua references)
- **ShiaLinks Islamic calendar** (`shialinks.blogspot.com` — Shia months & key dates list)
- **al-shia.org** (Shia reference content)
- **masoumeen.wordpress.com** (Shia calendar reference compilation)
- Mentions by name of **Heydarion Islamic Calendar**, **maqtal chronologies**, and **South Asian Shia calendar charts** where relevant.

The Events Library admin UI displays `source_notes` and character budgets for every event so editors see provenance notes and date variants at a glance.

### Moon-sighting policy (`MOON_SIGHTING_NOTE`)
Every occurrence preview, Overview card and Calendar module always displays:

> **`Expected date — subject to local moon sighting`** (`MOON_SIGHTING_NOTE` in `src/lib/hijri.ts`)

Hijri-to-Gregorian computation (`computeEventOccurrence(hijriMonth, hijriDay, hijriYear, settings)`) works in priority order:
1. **Manual date override** (`manualDates["<hy>:<hm>:<hd>"]` — e.g. `"1448:7:13"` — unpadded `${hy}:${hm}:${hd}` keys with a 3–4 digit year): returns that exact `YYYY-MM-DD` Gregorian date and **bypasses** `dayOffset` and `monthAdjustments` completely.
2. **Convention baseline** — one of `HIJRI_CONVENTIONS`:
   - `umalqura` (Umm al-Qura, default)
   - `islamic` (Islamic tabular arithmetic via Intl)
   - `islamic-civil`
   - `islamic-tbla`
3. **Global `dayOffset`** — integer between **-2 and +2**.
4. **Per-month `monthAdjustments`** — JSON keys `'1'` through `'12'` with integer values `-2..2` (applied on top of `dayOffset` for non-manual dates).
5. **Day-30 month-length fallback** — if a 29-day Hijri month has no day 30, `computeEventOccurrence` resolves the month's last valid day according to its documented rules (see `src/lib/hijri.ts`).

`isValidIsoDate` validates `YYYY-MM-DD` real calendar dates in years `1900–2200` (e.g. rejecting `2027-02-30`), matching DB trigger validation.

---

## 4. Environment Variables

Only **browser-safe publishable** Supabase credentials belong in `VITE_*` variables:

| Variable | Where | Purpose |
|---|---|---|
| `VITE_SUPABASE_URL` | `.env` (browser) | Supabase project URL (`https://<project-ref>.supabase.co`) |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | `.env` (browser) | Supabase **publishable** key (`sb_publishable_...` or anon public key) — safe for browser because RLS protects every table |
| `IRG_ADMIN_EMAIL` / `IRG_ADMIN_PASSWORD` | `.env.local` (**local dev/reference only**) | Convenience credentials for the local operator to sign in at `/admin`; **not** prefixed with `VITE_`, **never** bundled into client JS, `.env.local` is gitignored |

`.env.example` contains placeholders only:

```env
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_your_key_here
```

**Hard security rules**
- `service_role` / `sb_secret` keys are **never** placed in `.env`, any `VITE_*` variable, browser code, git, or workspace files. They were used **only in memory / transient SQL `extensions.http`** during account bootstrap (see below).
- `.env` and `.env.local` are ignored by `.gitignore` (`git check-ignore` verified).
- `src/lib/supabase.ts` creates a single client with `storageKey: 'irg-platform-auth'`, `persistSession: true`, `detectSessionInUrl: false`.

---

## 5. Database Schema, RLS, Triggers & RPCs

### Tables
| Table | Purpose | Public (`anon` or non-allowlisted) | Admin (on `irg_admin_users` allowlist) |
|---|---|---|---|
| `irg_events` | Master event library: Hijri month/day, category, 3 script titles, 3 handwritten lines, `calligraphy_ar`, `share_text`, `description`, `source_notes`, theme, motif, `show_motes`, `animation_speed`, `typography` jsonb, `is_enabled`, `is_seed` | `SELECT` returns `200 []` (RLS hides all rows); all writes denied (`42501`) | Full CRUD |
| `irg_templates` | 6 `is_builtin=true` templates + custom user templates | `SELECT` returns `[]`; writes denied | Full CRUD (UI asks explicit confirmation to overwrite a built-in; built-ins duplicated as `is_builtin=false`) |
| `irg_published_greetings` | Public link rows: `slug` (unique, `^[a-z0-9]+(-[a-z0-9]+)*$`, 2–80 chars), `event_id` (nullable FK → `irg_events.id` `ON DELETE SET NULL`, **non-unique** so multiple links can share an event!), `title`, `snapshot` jsonb, `is_published` | **`SELECT` sees ONLY `is_published = true` rows**; writes denied | Full CRUD + upsert `onConflict: 'slug'` |
| `irg_settings` | 4 rows keyed by `key`: `'website'`, `'calendar'`, `'typography'`, `'animation'` | `SELECT` returns `[]` (admin-only — this is why `/letter/:slug` must read `irg_published_greetings` snapshots and never settings!) | `SELECT` + upsert `{key, value}` with `onConflict: 'key'` |
| `irg_admin_users` | Admin allowlist (`user_id` PK FK → `auth.users.id`) | `SELECT` returns `[]`; writes denied | Delete via `.from('irg_admin_users').delete().eq('user_id', uid)`; adds via `irg_add_admin_by_email` RPC |

Pre-existing unrelated tables in this shared Supabase project (`birthday_surprises` — 3 rows, and `agentguard_*` tables) were **left completely untouched**.

### Triggers & CHECK constraints (enforced server-side even if a browser bypasses UI validation)
- `irg_guard_last_admin_trg` (BEFORE DELETE on `irg_admin_users`): raises SQLSTATE **`23514`** (`Cannot remove the last remaining platform admin`) if deleting would leave ≤ 0 admins. Cannot be bypassed by removing yourself when you are the only admin.
- `irg_validate_snapshot()` trigger (`BEFORE INSERT OR UPDATE` on `irg_published_greetings`):
  - `snapshot.lineAr` trimmed length **4–56**
  - `snapshot.lineUr` trimmed length **6–62**
  - `snapshot.lineEn` trimmed length **8–64**
  - `snapshot.titleEn` trimmed length **3–140**
  - `category` ∈ `Wiladat | Shahadat | Islamic Occasion | Special Night`
  - `theme` ∈ the 6 `EVENT_THEME_LIST` ids (`royal-emerald`, `mourning-obsidian`, `celestial-sapphire`, `royal-burgundy`, `sacred-crimson`, `ivory-emerald`)
  - `motif` ∈ `shamsa | khatam | star12 | lattice`
  - `hijriMonth` 1–12, `hijriDay` 1–30
  - `typography` passes `irg_typography_valid` (all 4 numeric scales `arScale`, `urScale`, `enScale`, `lineHeightScale` **0.85–1.15**)
  - `animationSpeed` numeric **0.5–2.0**
  - Size guard: `snapshot` serialized length ≤ 20,000 chars.
- `irg_validate_setting_row()` trigger on `irg_settings`:
  - `calendar`: `convention` allowed id, `dayOffset` integer `-2..2`, `monthAdjustments` keys `'1'..'12'` ints `-2..2`, `manualDates` keys matching `^[0-9]{3,4}:(1[0-2]|[1-9]):([12]?[0-9]|30)$` mapping to real `YYYY-MM-DD` dates.
  - `typography`: all 4 keys 0.85–1.15.
  - `animation`: `speed` numeric 0.5–2.0 (`showMotes` boolean stored alongside).
  - `website`: `siteTitle` 3–80, `defaultSealedTitle` 3–80, `openButtonLabel` 3–40 (`char_length` — untrimmed!), `shareFooterText` ≤ 140 (`char_length`).
- `irg_events` / `irg_templates` CHECK constraints match `validateEventDraft` in `src/types/platform.ts`:
  - `title_en` 3–120, `title_ur` 2–160, `title_ar` 2–140 (trimmed char length)
  - `line_ar` 4–56, `line_ur` 6–62, `line_en` 8–64
  - `calligraphy_ar` ≤ 60, `share_text` ≤ 700, `description` ≤ 700, `source_notes` ≤ 1500
  - Slug format `^[a-z0-9]+(-[a-z0-9]+)*$`, length 2–80 (`slugify` in UI produces valid slugs)
  - `validateEventDraft` also forbids Latin letters and brackets `[A-Za-z()\[\]]` in `line_ar`, `line_ur` and `calligraphy_ar` so honorifics like `(A.S.)` belong only on the English line (use words like `علیہ السلام` in Arabic/Urdu). Self-hosted Amiri 700, Noto Nastaliq Urdu 400 and Cormorant italic WOFF2 fonts were glyph-checked against **all** seed AR/UR/EN/calligraphy strings with **0 missing glyphs**.

### RPCs (SECURITY DEFINER where noted, explicit `irg_is_admin()` guard inside every admin RPC)
- `irg_is_admin()` → `boolean`: true iff `auth.uid()` is in `public.irg_admin_users`. Used by RLS policies and by `/admin` gate (`data === true && !error`).
- `irg_admin_list()` (`SECURITY DEFINER`): returns `{user_id, email, created_at}[]` for allowlisted users by joining `auth.users`; raises `42501` for non-admins (`REVOKE` from `anon`).
- `irg_add_admin_by_email(p_email text)` (`SECURITY DEFINER`): checks `irg_is_admin()` (`42501` otherwise); looks up existing user in `auth.users` case-insensitively — raises **`22023`** (`No auth account found for that email...`) if missing; otherwise inserts into `irg_admin_users` (`ON CONFLICT (user_id) DO NOTHING`) and returns `user_id`. Never sends email or calls `auth.admin.createUser` from browser.

### Migration history alignment
Live Supabase `list_migrations` (6 versions):

| Version | Name | In `supabase/migrations/`? | Notes |
|---|---|---|---|
| `20261222121334` | `create_birthday_surprises` | No (pre-existing project table) | Belongs to existing `birthday_surprises` table; left untouched |
| `20261223120920` | `irg_enable_http_helper` | Yes (`20261223120920_irg_enable_http_helper.sql`) | `CREATE EXTENSION IF NOT EXISTS http WITH SCHEMA extensions` (used for bootstrap & server-side QA; browser app never uses it) |
| `20261223122200` | `irg_platform_schema` | Yes (`20261223122200_irg_platform_schema.sql`) | Tables, RLS policies, triggers, `irg_is_admin` |
| `20261223122336` | `irg_platform_seed` | Yes (`20261223122336_irg_platform_seed.sql`) | Exact copy of `supabase/seed.sql` at seed time |
| `20261223123340` | `irg_seed_reconcile` | Yes (`20261223123340_irg_seed_reconcile.sql`) | Reconciles seed columns + published snapshot integrity without disturbing defaults |
| `20261223123406` | `irg_admin_rpcs` | Yes (`20261223123406_irg_admin_rpcs.sql`) | `irg_admin_list` and `irg_add_admin_by_email` |

`supabase/seed.sql` is kept equal to `supabase/migrations/20261223122336_irg_platform_seed.sql` (`node scripts/generate-seed-sql.mjs` regenerates `supabase/seed.sql` deterministically from `src/data/eventsSeed.ts` and `src/types/platform.ts`).

---

## 6. Admin Authentication & Bootstrap

### Browser gate (`src/admin/AdminApp.tsx`)
- Calls `supabase.auth.getSession()` and subscribes via `supabase.auth.onAuthStateChange(...)`.
- Sign-in uses **`supabase.auth.signInWithPassword({ email, password })` ONLY**.
  - **No `signUp`, no OTP, no magic link, no password recovery, and no emails triggered from UI or tests.**
  - Project auth setting `mailer_autoconfirm` stays `false` (`get_auth_config` verified — never called `update_auth_config`).
- A signed-in user becomes admin **iff** `supabase.rpc('irg_is_admin')` resolves with **`data === true` and `error == null`**.
  - While loading or checking, shows a neutral "Verifying access…" screen.
  - If signed in but not allowlisted (`irg_is_admin` false/error): renders a dedicated screen explaining the account is **not on the admin allowlist**, displaying their **email** and a **Sign out** button. **Dashboard tabs are never rendered and admin tables (`irg_events`, `irg_templates`, `irg_settings`, `irg_admin_users`) are never requested until `irg_is_admin` returns true.** (Verified in browser E2E by counting network requests!)
  - Even if a non-admin forged a request from the console, PostgreSQL RLS returns `[]` on SELECTs and rejects writes/RPCs with `42501`.

### Initial admin account created for this environment
- Email: **`irg.admin@example.com`** (account is in `auth.users` with `email_confirmed_at` set via GoTrue Admin API `email_confirm: true`, and its `user_id` `f91ce7ae-a705-4229-900c-717d51df2f24` is in `public.irg_admin_users`).
- Password was saved locally only in gitignored `.env.local` (`IRG_ADMIN_PASSWORD`) during setup; change it from Supabase Dashboard if deploying publicly.
- Created via GoTrue Admin API with **`email_confirm: true`** so **no confirmation email was sent** and `mailer_autoconfirm` remained `false`.

### How to bootstrap or add more admins without emails

#### Option A — Simplest via Supabase Dashboard (zero service_role needed in scripts)
1. In Supabase Dashboard go to **Authentication → Users → Add user → Create new user**.
2. Enter email + password and toggle **Auto Confirm user** ON in the dashboard form (that dashboard option confirms the user immediately without relying on global `mailer_autoconfirm` and **sends no confirmation email**).
3. Sign in to `/admin` with an existing admin and open the **Admins** tab, enter that email, and click **Add to admin allowlist** (`rpc('irg_add_admin_by_email', { p_email })`).
   - If the person is **not** an `auth.users` user yet, the RPC raises SQLSTATE **`22023`**. The UI explains this exact code and directs you to **Supabase Dashboard → Authentication → Users → Add user** (Auto Confirm on). The UI never calls `signUp` and never sends invites.

#### Option B — Bootstrap when the allowlist is still empty (via GoTrue Admin API through SQL `extensions.http`)
Because `/admin` is locked until someone is in `irg_admin_users`, an empty allowlist on a brand-new project can be seeded by an operator using GoTrue's Admin API (`POST /auth/v1/admin/users` with `email_confirm: true`) called **from inside Postgres `extensions.http`**. Keep `service_role` ONLY inside a transient local SQL variable in memory (never write it to tables, files, `.env`, git, or browser code) and never log `content` of token calls.

`extensions.http` returns a composite `(status, content, headers, content_type)` row; the clean pattern that ran live in this project (adapted to placeholders) is:

```sql
-- Pattern verified live in this project (adapted to placeholders):
DO $$
DECLARE
  k text := '<SERVICE_ROLE_KEY_IN_MEMORY_ONLY>';
  sc int;
  content text;
  new_uid uuid;
BEGIN
  SELECT h.status, h.content INTO sc, content
  FROM extensions.http(
    ROW('POST'::extensions.http_method,
        'https://<project-ref>.supabase.co/auth/v1/admin/users',
        ARRAY[extensions.http_header('apikey', k),
              extensions.http_header('Authorization', 'Bearer ' || k)]::extensions.http_header[],
        'application/json'::varchar,
        jsonb_build_object('email','you@example.com','password','<STRONG_PASSWORD>','email_confirm',true)::text
    )::extensions.http_request
  ) AS h;
  IF sc NOT IN (200, 201) THEN
    RAISE EXCEPTION 'GoTrue create user failed (HTTP %): %', sc, content;
  END IF;
  new_uid := (content::jsonb)->>'id';
  INSERT INTO public.irg_admin_users (user_id) VALUES (new_uid) ON CONFLICT (user_id) DO NOTHING;
END $$;
```

Alternatively, create the user in **Supabase Dashboard → Authentication → Users → Add user** (Auto Confirm ON), then run:
`INSERT INTO public.irg_admin_users (user_id) SELECT id FROM auth.users WHERE email = 'you@example.com';` via SQL.

After bootstrap, `service_role` is no longer needed for adding admins — existing admin users manage the allowlist in the browser through `irg_add_admin_by_email`. `extensions.http` is **not** needed by the running website (`/`, `/letter/:slug`, `/admin`) and can remain enabled (harmless — not exposed to browser PostgREST) or be dropped once operators are done using it.

### Removing admins
- UI calls `supabase.from('irg_admin_users').delete().eq('user_id', uid)` after a two-click confirmation (`ConfirmButton`).
- Removing yourself is allowed **provided at least one other admin remains** (the gate immediately re-checks `irg_is_admin` after you delete your own allowlist row and switches to the “not on the admin allowlist” screen with your email — your auth login stays intact). Removing the **last** admin raises `23514` and the UI shows a friendly message: *"Cannot remove the last remaining administrator. Add another admin first so nobody is locked out."*
- Removing an admin from the allowlist does not delete their `auth.users` login — they simply see the "not on admin allowlist" screen at `/admin`.

---

## 7. The 8 Admin Modules

All 8 modules share a calm, high-legibility editorial aesthetic: ivory/linen workspace (`#f4efe3` / `#fbf8f0`), deep emerald accents, **Cinzel Variable** headings and **Manrope Variable** body text, English UI labels, and **`dir="rtl"` with Amiri / Noto Nastaliq** fonts on all Arabic and Urdu inputs and text previews. All CSS is prefixed `.irg-admin`.

1. **Overview** — counts for total/enabled events, live vs total/unpublished link records, templates (incl. built-in count) and administrators (`irg_admin_list`); `getTodayHijri` today in Hijri (`14 Rajab 1448 AH` at test time) with calendar convention & `dayOffset`; `MOON_SIGHTING_NOTE`; `getUpcomingEvents` next 10 upcoming occasions with Hijri date, computed expected Gregorian date (`shortDateLabel` / `formatNextExpectedDate`), manual-override badges and direct `/letter/:slug` links for live slugs; links to `/` (homepage), Events, Links, Calendar and Admins.
2. **Events Library** — full CRUD on `irg_events` with search (title/slug/lines), Hijri month filter (all 12), category filter (4 categories), enabled/disabled/published status filter and quick `is_enabled` toggle button on each card. Edits every `EventDraft` field with live char counters and exact DB/`validateEventDraft` limits (`slugify` helper button + `isValidSlug` & `validateEventDraft` enforced before saving, 0 errors required to write). Locks seed slugs to protect existing links (custom slugs editable; **Duplicate as new** to fork under a new slug). Displays `source_notes`, `description`, `share_text`, expected Gregorian date + `MOON_SIGHTING_NOTE`, and non-blocking font-subset hints for Arabic/Urdu lines. **Apply template** selector merges template lines/theme/typography into the draft while keeping title/date. Live preview opens `<ShareStudio key={previewKey} open={true} initialLang="en" onClose={close} letterConfig={memoizedCfg} />` (fresh `previewKey` counter per click, `useMemo` config, `useCallback` close). **Save** saves only draft; **Save & Publish** saves and upserts `irg_published_greetings` via `snapshotFromEvent(...)` with `slug = event.slug` and `event_id = event.id`. Delete uses two-click confirmation.
3. **Publish & Links** — publish from any library event under its standard slug **or** a custom `linkSlug` (builds snapshot via `snapshotFromEvent` with that `linkSlug` so `snapshot.slug === linkSlug` and `event_id` stays the source event's id — non-unique FK allows multiple links per event); **or** publish a **brand-new custom link from scratch** (`event_id = null`, custom Hijri date, category, 3 lines, theme, motif, optional WhatsApp note). Toggle `is_published` (**Unpublish** / **Set live again**), **Republish** to freeze the latest saved draft from `irg_events` onto that link slug, and **Delete link** (confirm). Shows **Live / Unpublished** chips and a **Draft edited · snapshot frozen** vs **Snapshot up to date** indicator comparing the frozen snapshot with the linked current `irg_events` row. Actions: **Open ↗** (`<a target="_blank" rel="noopener noreferrer">`), **Copy link** (`copyText(letterAbsoluteUrl(slug))`), **WhatsApp** (`shareOnWhatsApp(buildLetterWhatsAppText(letterConfigFromSnapshot(snap, origin)))`), and **Preview this snapshot in ShareStudio**.
4. **Templates** — reads templates from `irg_templates` (`is_builtin` flag from DB; 6 builtin rows in DB; no `SEED_TEMPLATES` fallback). Shows all built-in and custom cards with script lines and color swatches. **Use for new event** creates an unsaved `EventDraft` prefilled from the template (fresh non-colliding slug, `is_seed: false`) and switches to Events Library. **Duplicate** (builtin or custom — always allowed, no confirm needed) copies into a new unsaved Custom form (`is_builtin: false`). **New custom template** builds from scratch. Editing/saving an **existing built-in** template always requires the explicit confirmation box with three choices: *Confirm save built-in*, *Save as custom copy*, or *Cancel*. Validation enforces name 3–80 and `validateEventDraft` line rules (`line_ar` 4–56, `line_ur` 6–62, `line_en` 8–64, `calligraphy_ar` ≤ 60, and no `[A-Za-z()\[\]]` in Arabic/Urdu/calligraphy). Includes **Preview animated letter** in ShareStudio.
5. **Hijri Calendar** — edits `irg_settings` row `key = 'calendar'` (`onConflict: 'key'` upsert). Choose convention from the 4 `HIJRI_CONVENTIONS` (`umalqura`, `islamic`, `islamic-civil`, `islamic-tbla`); global `dayOffset` pills `-2..-1..0..+1..+2`; 12 per-month `monthAdjustments` selects `'1'..'12'` (integer JSON numbers, zeros omitted cleanly); manual overrides with unpadded `"${hy}:${hm}:${hd}"` keys (`hy` 3–4 digit year, e.g. `"1448:7:13"`) → validated real `YYYY-MM-DD` date via `isValidIsoDate`. Explicitly explains manual dates bypass `dayOffset` & `monthAdjustments` and demonstrates it in the live **Test any Hijri date** preview box + upcoming occasions table that update **before saving**. Always shows `MOON_SIGHTING_NOTE`. Never stores Gregorian dates on `irg_events`.
6. **Typography & Animation** — upserts `typography` (`arScale`, `urScale`, `enScale`, `lineHeightScale` — all four numeric 0.85–1.15) and `animation` (`speed` numeric 0.5–2, `showMotes` boolean). Live ShareStudio preview reflects exact `typography` scales (`font-size` scaling), `animationSpeed` (scene timers scaled by `1 / speed`) and `showMotes` (ambient/final `.rl-dust-mote` / `.rl-final-mote` count = 0 when off). Explains global defaults vs per-event values frozen at publish. Includes an optional **"Apply global defaults to this draft only"** button in the Events Library editor that applies current global scales/motes/speed only to the selected unsaved form draft — never overwriting all seed rows in `irg_events`.
7. **Website & Share** — upserts `website` settings (`siteTitle` 3–80, `defaultSealedTitle` 3–80, `openButtonLabel` 3–40, `shareFooterText` 0–140 measured with `.length` untrimmed to match DB `char_length`). `buildSnapshot` maps `defaultSealedTitle → sealedTitle`, `openButtonLabel → openLabel` and `shareFooterText → shareFooterText` in snapshots. Live ShareStudio Scene 1 preview shows the sealed title heading and Open button text immediately. Explains that public `/letter/:slug` reads the frozen snapshot's `sealedTitle`/`openLabel`/`shareFooterText` because **`irg_settings` is admin-only under RLS** and public pages must not read it; changes apply on future publishes or explicit Republish.
8. **Admins** — lists admins via `rpc('irg_admin_list')` showing email, user ID, added date and a **You** chip on yourself. Adds existing auth users via `rpc('irg_add_admin_by_email', { p_email })` (handles `22023` with full instructions: owner must create the account in **Supabase Dashboard → Authentication → Users → Add user** with Auto Confirm ON; UI never calls `signUp` and sends no emails). Removes via `.from('irg_admin_users').delete().eq('user_id', uid)` with two-click confirmation (also shown when removing yourself — removing self works when another admin exists and logs you out of `/admin` automatically via RLS/session checks, while `23514` blocks removing the last admin with a friendly message). Never uses or references `service_role` in browser requests.

---

## 8. ShareStudio Overrides & Homepage Invariants

`src/components/ShareStudio.tsx` has a single additive change: optional prop `letterConfig?: LetterConfig`.

| Feature | When `letterConfig` omitted (on `/`) | When `letterConfig` passed (previews & `/letter/:slug`) |
|---|---|---|
| 3 lines | Original `سَلَامٌ عَلَيْكَ يَا أَمِيرَ الْمُؤْمِنِينَ` / Urdu / English strings, unchanged heights | `cfg.lines.ar / ur / en` — always whole strings in one `.rl-ink` span per line (cursive shaping preserved, `letter-spacing: normal`, `clipPath: none` at Scene 5, auto-fit inside gold hairlines) |
| Scene 1 text | `'A Special Message Awaits You'` & `'Open Letter'` | `cfg.sealedTitle` & `cfg.openLabel` (fallback to defaults) |
| Timings | Identity `scaleMs(ms) = ms` | `Math.round(ms / animationSpeed)` with `animationSpeed` clamped `0.5..2` (`1` = original timing) |
| Motes | Always shown (unless reduced motion) | `cfg.showMotes` controls motes (off = zero `.rl-dust-mote` / `.rl-final-mote`) |
| Typography | `1` scales, original Urdu line-height ratio (`≈ 2.35`) | `typography` scales `arScale`, `urScale`, `enScale`, `lineHeightScale` (`0.85..1.15`) |
| Envelope & atmosphere palette | Original hard-coded homepage hex stops | `getPalette(cfg.theme)` from the 6 `EVENT_THEME_LIST` palettes |
| Decorative emblem | Original Shamsa rosette | Selected motif from `MOTIF_LIST` (`shamsa`, `khatam`, `star12`, `lattice`) |
| Envelope pocket calligraphy | None added on `/` | Optional engraved line when `cfg.calligraphyAr` non-empty |
| WhatsApp text & tab title | Original homepage share builder & document title unchanged | Built from snapshot/config via `buildLetterWhatsAppText` + `cfg.shareUrl` (`/letter/:slug`) and `document.title` set to occasion title (restored on close) |

Because every branch is gated on `hasLetterConfig = letterConfig != null`, homepage behaviour is identical to before (verified by the unmodified QA suites below).

---

## 9. Local Commands & Deployment

```bash
npm install
npm run dev        # Vite dev server
npm run typecheck  # tsc --noEmit (strict, noUnusedLocals, noUnusedParameters)
npm run build      # tsc -b && vite build -> dist/
npm run preview    # Serves production build (SPA fallback for /letter/:slug and /admin)
```

Regenerating `supabase/seed.sql` from the offline TypeScript seed source (never needed at app runtime):
```bash
node scripts/generate-seed-sql.mjs
```

Deployment on Vercel (not run from this session — kept ready via config):
- `vercel.json` is **unchanged** and contains the SPA rewrite `{ "source": "/(.*)", "destination": "/index.html" }`, which ensures direct hits/refreshes of `/letter/13-rajab`, `/letter/21-ramadan` and `/admin` serve `index.html` for React Router.
- Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` in Vercel project env vars. Never put `service_role` there.

---

## 10. Honest QA Results

### A. Build, typecheck & homepage regression suites (passed 100%)
- `npm run typecheck` and `npm run build` — clean, exit 0.
- **`/home/user/qa-tools/shots.mjs all`** — run **completely UNMODIFIED** against `npm run preview` at `http://localhost:4173/` (`QA_URL` default): **ALL QA PASSED**. Verified Scene 1 exact strings, hand tip tracking RTL/LTR, 3 single-node `.rl-ink` lines (`dir` rtl/rtl/ltr via computed style, `letter-spacing: normal`, `clipPath: none`, `data-progress = 1` at Scene 5), Urdu line-height ratio `2.350`, Amiri/Nastaliq/Cormorant font families, WhatsApp popup opens once with exact URL, Replay, focus trap, Escape/close removing `.royal-letter`, reduced motion.
- **`/home/user/qa-tools/sweep.mjs`** — run **completely UNMODIFIED** across all 8 viewports (including `390×844` mobile and `568×320` short landscape): **ALL SWEEP CHECKS PASSED**.
- Font glyph check with Python `fontTools` against self-hosted WOFF2 fonts (`Amiri` 700, `Noto Nastaliq Urdu` 400, `Cormorant Garamond` italic) over all 63 events' and 6 templates' `line_ar`, `line_ur`, `line_en` and `calligraphy_ar` strings: **0 missing characters**.
- Seed integrity: all 63 events are `is_seed = true` & `is_enabled = true`, cover months 1–12, categories restricted to the 4 valid categories, 64 published rows all `is_published = true` including `21-ramadan` (`snapshot.slug = '21-ramadan'`).

### B. PGlite offline database tests (RLS, CHECK constraints, RPC error codes)
Rehearsed `supabase/migrations/20261223122200_irg_platform_schema.sql`, `supabase/seed.sql`, `20261223123340_irg_seed_reconcile.sql` and `20261223123406_irg_admin_rpcs.sql` inside PGlite (stubbing `auth` role helpers; skipped only the `extensions.http` extension file `120920` because PGlite cannot load Supabase's `http` binary extension):
- Seed counts 63 / 6 / 64 live / 4 settings; anon reads 0 `irg_events`, reads `21-ramzan`, anon INSERT blocked (`42501`); non-admin `irg_is_admin` false, 0 `irg_events`, 0 `irg_admin_users`, 64 published links; non-admin event INSERT blocked by RLS; self-insert into `irg_admin_users` blocked; admin `irg_is_admin` true and 63 events returned.
- CHECK/validation blocks bad category, uppercase slug, `hijri_month = 13`, `calendar.dayOffset = 9`, impossible manual date `2027-02-30`, invalid snapshot theme, `typography` scale > 1.15.
- Custom published link visible to anon → after setting `is_published = false`, anon SELECT returns 0 immediately.
- RPC rehearsal verified `42501` for anon/non-admin callers of `irg_admin_list`/`irg_add_admin_by_email`, `22023` for nonexistent email, and `23514` guard for deleting the last admin.
- TS helper validation against all 63 DB events and 64 published snapshots (`snapshotFromEvent`, `parseSnapshot`, `letterConfigFromSnapshot`, `validateEventDraft`, `letterConfigFromDraft`, `buildLetterWhatsAppText`): all 63 drafts validate with **0 errors**, all 64 live snapshots parse and map cleanly, custom slug override sets `snapshot.slug` to custom link slug, and 12 negative validation cases (short/long AR/UR/EN lines, Latin letters in Arabic, brackets in Urdu, calligraphy >60, uppercase/double-hyphen slug, month 0, day 31, title length, share text >700, source notes >1500) all correctly raise field errors.

### C. LIVE Supabase tests (real GoTrue password-grant JWTs & PostgREST over real HTTP)
Performed via Postgres `extensions.http` inside SQL (`execute_query`) — requests that execute from **Supabase's own server** to `https://zjddgzzdtbgpaufzwvmx.supabase.co/...` with real `apikey` headers and real JWTs issued by GoTrue `POST /auth/v1/token?grant_type=password`:

1. **Admin JWT & RPC**: password grant HTTP 200, `rpc/irg_is_admin` HTTP 200 `true`.
2. **Custom slug publish + public read + unpublish + republish** (all on live PostgREST):
   - Upsert (`POST .../irg_published_greetings?on_conflict=slug` with `Prefer: resolution=merge-duplicates,return=representation`) published slug `qa-proof-salam-13` with `snapshot.slug = 'qa-proof-salam-13'` → HTTP 201.
   - Anonymous public GET (publishable `apikey` header **only**, no user token) `?slug=eq.qa-proof-salam-13&is_published=eq.true` → HTTP 200, 1 row, exact `lineEn` `'Live custom letter snapshot proof (A.S.)'`.
   - Unpublish `PATCH {is_published: false}` → HTTP 200 `is_published=false`; **immediately** anon GET → **HTTP 200 `[]`** (0 rows — RLS + `is_published` filter).
   - Republish with updated frozen snapshot `lineEn = 'Republished fresh snapshot line (A.S.)'` and `is_published: true` → HTTP 200; **anon GET** → HTTP 200 showing that updated line.
   - Delete link → HTTP 204; 0 remaining rows for `qa-proof-salam-13`.
3. **Non-admin enforcement (real JWT for temp auth account `irg.nonadmin.qa@example.com` NOT in allowlist)**:
   - Password grant HTTP 200; `rpc/irg_is_admin` returns `false` (`200`).
   - `GET /rest/v1/irg_events?select=slug` returns **HTTP 200 `[]`** (RLS hides all 63 drafts).
   - `POST /rest/v1/irg_events` blocked with SQLSTATE **`42501`**.
   - `POST /rest/v1/rpc/irg_add_admin_by_email` attempting self-elevation blocked with **`42501`**.
4. **Admin allowlist RPCs on live PostgREST**:
   - Admin `rpc/irg_admin_list` → HTTP 200 listing `irg.admin@example.com`.
   - Admin `rpc/irg_add_admin_by_email` with nonexistent email → SQLSTATE **`22023`** (`'No auth account found for that email...'`).
5. **Events CRUD, frozen snapshots & `ON DELETE SET NULL` (live PostgREST)**:
   - Inserted custom `is_seed=false` event `qa-tmp-custom-wiladat` → HTTP 201; published `qa-tmp-linked` pointing to its `event_id` → 201.
   - Edited draft's `line_en` and toggled `is_enabled=false` via `PATCH` → HTTP 200, verified `is_enabled=false` and updated `line_en`.
   - Public GET of `qa-tmp-linked` → `snapshot.lineEn` **unchanged** (`'Draft original greeting (A.S.)'`) — proved frozen snapshot is untouched by draft edits on the real database!
   - Deleted the event via PostgREST `DELETE` → HTTP 204; published link row survived with `event_id IS NULL` and `is_published = true` (`ON DELETE SET NULL` verified live). Link then deleted cleanly.
6. **Templates CRUD & website settings upsert (live PostgREST)**:
   - Inserted custom template (`is_builtin=false`) → 201, updated its line → 200, deleted it cleanly; `is_builtin = true` count remained **6**.
   - Upserted `website` settings (`on_conflict=key`) with custom labels → success, then restored exact default `website` value.
7. **Triggers on live Postgres (inside rolled-back PL/pgSQL subtransactions so nothing was lost)**:
   - Deleting last admin raised **`23514`**, admin count remained 1 afterwards.
   - Manual key with zero-padding `'01448:07:13'` rejected by settings validation trigger.

**Live cleanup & pristine final state (verified by SQL `SELECT` after tests):**
- Temporary auth user `irg.nonadmin.qa@example.com` deleted via GoTrue `DELETE /auth/v1/admin/users/<uid>` using `service_role` **only in transient SQL (`extensions.http`)** → HTTP 200, then confirmed `auth.users` contains **only** `irg.admin@example.com` (`auth.users` total = 1, `irg_admin_users` = 1).
- Final live counts: **`irg_events` = 63 (all 63 seeds, all enabled)**, **`irg_published_greetings` = 64 (all 64 `is_published = true`)**, **`irg_templates` builtin = 6**, **`irg_settings` = 4** with `settings_md5 = 87773bbf4f7d89d8db6ba3096fcba9b6` (byte-identical defaults), `pub_full_md5 = 05dd8d93727623d9a301f5dbcc4bb01f` (all 64 snapshots byte-identical to seeded snapshots).
- Auth settings unchanged: `get_auth_config` shows **`mailer_autoconfirm: false`**, `rate_limit_email_sent: 2` (the 2-emails/hour budget was **never consumed — 0 emails sent**, no OTP/magic link/signUp ever called).
- Pre-existing `birthday_surprises` table still has its **3 rows**, untouched.

### D. Browser QA — transparent explanation of `page.route` and sandbox network limitation

**What failed in this sandbox:** Outbound HTTPS/TLS from this Linux sandbox to `*.supabase.co` is blocked at the sandbox network layer:
- Node `fetch` → `ECONNRESET`
- `curl` / `openssl` → `SSL_ERROR_SYSCALL`
- Headless Chromium (`@sparticuz/chromium` via `playwright-core`, even with `--ignore-certificate-errors`) → **`TypeError: Failed to fetch`** for both `/rest/v1/...` and `/auth/v1/token` (verified by `/home/user/qa-tools/probe-chrome-net.mjs`).
- There are no proxy environment variables. Only Postgres `extensions.http` (which runs *inside Supabase's own cloud Postgres*, not on this machine) could reach Supabase's HTTPS REST and Auth servers — which is why section C above used it to prove real live behaviour.

**What was tested in real Chromium:** Because browser `fetch` to `supabase.co` cannot complete inside this sandbox, browser UI E2E for `/letter/:slug` and `/admin` used **Playwright `page.route`** on requests to `https://zjddgzzdtbgpaufzwvmx.supabase.co/**` — **written only inside `/home/user/qa-tools/*.mjs` external QA scripts outside the repo**.
- **Initial data was real, MD5-verified against live:** The exact repo migrations + `supabase/seed.sql` were loaded into PGlite and compared via Postgres `md5()` checksums with live Supabase — `pub_full_md5 = 05dd8d93727623d9a301f5dbcc4bb01f`, `settings_md5 = 87773bbf4f7d89d8db6ba3096fcba9b6`, `ev_md5 = 54f34ba6e74cad889d47a1c1860767c4` matched live **exactly**. Snapshots and event rows fed to `/letter/:slug` are byte-identical to live rows.
- **Admin write interactions** ran against a stateful, in-memory simulator inside the external QA script that mirrored live PostgREST conventions (`Accept: application/vnd.pgrst.object+json` for `.single()`, upsert `Prefer: resolution=merge-duplicates`, CORS preflight handling, RLS hiding non-published rows from public, admin-only tables returning `[]` to non-admins, real SQLSTATEs `22023`/`23514`/`42501` for RPC/last-admin cases). All live mutations and RLS rules themselves were independently proven on the real live database in section C. Also note that in the mock HTTP simulator only routing rules are local to QA — no app code was changed or instrumented for tests (`dist/` bundles were verified to contain zero event seeds and zero mock logic).
- **Zero mocks or fake persistence exist in `src/`.** All application code makes genuine `supabase-js` / `fetch` calls (`src/lib/supabase.ts`, `src/routes/LetterRoute.tsx`, `src/admin/`). On a network that can reach `*.supabase.co` (a normal user's browser or production deployment), those exact calls hit live Supabase with RLS enforced — proven in section C.

**Browser E2E results (`/home/user/qa-tools/e2e-browser.mjs` run against `vite preview` build): 146 assertions — 100% PASSED:**
- `/letter/:slug` at desktop `1440×900` and mobile `390×844`: direct load auto-opens ShareStudio with frozen `sealedTitle` and `openLabel`; Open Letter → Skip lands at Scene 5 with exact AR/UR/EN strings, `dir` `rtl`/`rtl`/`ltr`, single unbroken text nodes, `letter-spacing: normal`, `clipPath: none`; refresh on deep link reloads letter; `/letter/15-rajab` shows Shahadat Bibi Zainab snapshot (`title_ar = شَهَادَةُ السَّيِّدَةِ زَيْنَب`, category `Shahadat`, 15 Rajab); `/letter/21-ramadan` alias opens with `snapshot.slug = '21-ramadan'` and WhatsApp share includes `/letter/21-ramadan`; non-existent slug shows unavailable screen whose Return-to-home link goes to `/`; verified requests hit **only** `/rest/v1/irg_published_greetings` (0 hits to `irg_events` / `irg_settings` / `irg_templates`).
- `/admin` gate: signed-out shows sign-in and **0** admin-table requests; wrong password shows error (`0` admin-table requests); non-admin sign-in renders allowlist screen with their email, **0 dashboard tabs**, and **0 admin-table requests** even after network settling, and Sign out works; admin password login calls `rpc('irg_is_admin')` and fetches admin tables **only after** it returns `true`; 8 tabs render; **0** calls to `signUp`, OTP, magic-link or password recovery endpoints throughout the whole session.
- All 8 modules exercised end-to-end through the real UI (forms, buttons, previews, tabs): Overview counts/Hijri/upcoming; Events search/month/category filters, Shahadat wording, `source_notes` & moon note, `validateEventDraft` rejection with 0 network writes, `slugify` button, live preview mount & Escape close, create custom event + Save & Publish + `is_enabled` toggle + edit draft + confirmed delete back to 63; frozen-vs-republish proof where public `/letter/<custom>` showed old snapshot before Republish and updated snapshot right after Republish, Unpublish made `/letter/<slug>` show unavailable and Set-live-again restored it, Copy link wrote exact URL to clipboard, WhatsApp shared frozen text + link; custom slug link (`snapshot.slug === linkSlug`) and from-scratch link (`event_id = null`); Templates 6 builtin, duplicate saved as custom (`is_builtin=false`), builtin edit blocked until confirm box then saved on confirm, Arabic Latin-letter validation, template preview, Use-for-new-event prefill, custom template delete; Calendar 4 conventions, moon note, manual override `2027-03-19` for `1448:7:13` stayed fixed when `dayOffset` changed to `+2` (proving bypass in live preview) and saved `dayOffset: 2` (integer) and unpadded key `'1448:7:13'`; Design typography `arScale=1.12` within 0.85–1.15, `speed=1.5` & `showMotes=false` saved, preview rendered **0** `.rl-dust-mote` elements, and global-defaults button changed only the draft form without touching stored seeds; Website `openButtonLabel` 2-char rejected, valid custom labels saved and shown in Scene 1 preview; Admins table loaded from `irg_admin_list`, `22023` banner gave `Authentication → Add user` guidance without adding anyone, existing `colleague@example.com` added (2 rows) then removed back to 1 via confirmed `.from('irg_admin_users').delete()`, and last-admin `23514` blocked removing the sole admin with the friendly message; finally self-removal (while a second admin existed) immediately switched `/admin` to the allowlist screen showing the admin's email with zero dashboard tabs.
- Mobile `/admin` at `390×844` had `0px` horizontal overflow.
- Navigated client-side from `/admin` (after `.irg-admin` CSS was loaded) back to `/` and opened homepage letter: exact original `'A Special Message Awaits You'` and 3 lines intact — proving scoped CSS isolation on the live page.
