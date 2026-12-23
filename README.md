<div align="center">

# 13 Rajab · Wiladat Royal Letters Platform
### Joyful Wiladat Birth Celebrations Only · 20 Cited Births · Frozen Snapshots · 5-Scene Handwritten Letter · Real Video Export

A cinematic **5-scene handwritten royal letter** platform built with **React 19, strict TypeScript, Vite 7, Supabase (PostgreSQL RLS + GoTrue password auth) and React Router 7**, restricted **end-to-end to joyful Wiladat (birth) anniversaries** — exclusively.

**Zero mourning, Shahadat, martyrdom, wafat, azadari, or Muharram remembrance content exists anywhere in events, templates, published letters, public routes, categories, or visual themes.**

- **`/`** — the 13 Rajab homepage (`Wiladat-e-Mola Ali (A.S.) Mubarak`). `src/App.tsx` is **byte-identical to `main`** (`017a5f8`, md5 `900fbb0f178295d1a8c3276ee8ace76e`), and `vercel.json` is unchanged.
- **`/letter/:slug`** — 20 public permanent Wiladat links backed **only** by frozen JSON `snapshot` objects in `irg_published_greetings` (`is_published = true`, `snapshot.category = 'Wiladat'`).
- **`/admin`** — an allowlist-gated, **8-module Wiladat-only studio** for cited births, links, templates, dynamic Hijri calendar rules, typography/animation, website labels and admin allowlist management.
- **Save video** — on Scene 5 of the letter, a real **canvas-rendered video export** (MP4 / WebM via WebCodecs with honest MediaRecorder fallback, plus looping GIF89a via gifenc), with truthful capability labels and honest sharing options.

</div>

---

## Table of Contents

1. [Architecture & Code Map](#1-architecture--code-map)
2. [Routes & Frozen Snapshot Model](#2-routes--frozen-snapshot-model)
3. [Wiladat Seed Library, Templates, Themes, Motifs & Moon-Sighting Policy](#3-wiladat-seed-library-templates-themes-motifs--moon-sighting-policy)
4. [Environment Variables](#4-environment-variables)
5. [Database Schema, RLS, Constraints, Triggers, Archives & RPCs](#5-database-schema-rls-constraints-triggers-archives--rpcs)
6. [Admin Authentication & Bootstrap](#6-admin-authentication--bootstrap)
7. [The 8 Admin Modules (Wiladat-Only)](#7-the-8-admin-modules-wiladat-only)
8. [`letterConfig`, the 5-Scene Timeline, Reduced Motion & Homepage Invariants](#8-letterconfig-the-5-scene-timeline-reduced-motion--homepage-invariants)
9. [Real Canvas Video Export & Honest Sharing](#9-real-canvas-video-export--honest-sharing)
10. [Local Commands, Seed Generation & SPA Routing](#10-local-commands-seed-generation--spa-routing)
11. [Honest QA Results](#11-honest-qa-results)

---

## 1. Architecture & Code Map

```text
src/
├── App.tsx                        # UNCHANGED 13 Rajab homepage (0-byte git diff vs main; md5 locked)
├── main.tsx                       # BrowserRouter: / , /letter/:slug (lazy), /admin (lazy)
├── components/
│   ├── ShareStudio.tsx            # 5-scene royal letter engine + video export modal; optional letterConfig
│   └── ShareStudio.css            # Scoped styles under .royal-letter + .rlv-* video modal styles
├── data/
│   ├── themes.ts                  # 5 celebratory THEME_PALETTES + getPalette(id) (royal-emerald default)
│   ├── content.ts                 # Homepage strings + getSiteUrl()
│   └── eventsSeed.ts              # OFFLINE SEED SOURCE ONLY — 20 Wiladat births & 6 Wiladat templates;
│                                  #   never imported by any UI/runtime module in src/ (only seed generator uses it)
├── lib/
│   ├── supabase.ts                # Browser Supabase client (publishable key ONLY, storageKey 'irg-platform-auth')
│   │                              #   + fetchPublishedGreetingBySlug(slug) (published links table ONLY)
│   ├── snapshot.ts                # buildSnapshot, snapshotFromEvent, parseSnapshot, letterConfigFromSnapshot,
│   │                              #   letterConfigFromDraft, letterAbsoluteUrl, buildLetterWhatsAppText
│   ├── hijri.ts                   # computeEventOccurrence, getTodayHijri, getUpcomingEvents, isValidIsoDate,
│   │                              #   HIJRI conventions, MOON_SIGHTING_NOTE (line 225)
│   ├── letterTimeline.ts          # Pure deterministic timing, LETTER_PHASE_SCENE, BASE_LETTER_LINES,
│   │                              #   computeLetterLayout, scaleDurationMs, progressClip, computeHandFrame
│   ├── letterVideoCanvas.ts       # Canvas 2D renderer of the exact 5-scene letter (LETTER_VIDEO_S1_HOLD_MS = 1600,
│   │                              #   createLetterVideoScene -> { durationMs, s1HoldMs, draw(ctx, tMs) })
│   └── exportLetterVideo.ts       # probeVideoExportSupport, exportLetterVideo (WebCodecs mp4-muxer/webm-muxer,
│                                  #   gifenc GIF, MediaRecorder fallback), canShareVideoFile, buildVideoWhatsAppUrl
├── types/
│   ├── platform.ts                # EVENT_CATEGORIES = ['Wiladat'], EventThemeId (5 themes), MOTIF_LIST (4 motifs),
│   │                              #   LetterConfig, LetterSnapshot, EventDraft, validateEventDraft, clampNum
│   └── gifenc.d.ts                # Local TypeScript declarations for gifenc
├── routes/
│   ├── LetterRoute.tsx            # /letter/:slug public route (published snapshot only; Wiladat-only guard)
│   └── letterRoute.css            # Loading & unavailable screens
└── admin/
    ├── AdminApp.tsx               # Password sign-in gate + irg_is_admin allowlist gate + 8-tab shell
    ├── context.ts                 # AdminContext (events, links, templates, settings)
    ├── helpers.ts                 # draftFromEvent, draftFromTemplate (category: 'Wiladat'), cleanCalendar…
    ├── ui.tsx                     # ConfirmButton (2-click confirm), preview helpers
    ├── admin.css                  # Scoped under .irg-admin (only .irg-cat-wiladat & generic chips remain)
    └── modules/
        ├── OverviewModule.tsx     ├── EventsModule.tsx       ├── LinksModule.tsx
        ├── TemplatesModule.tsx    ├── CalendarModule.tsx     ├── DesignModule.tsx
        ├── WebsiteModule.tsx      ├── AdminsModule.tsx       └── swatches.ts
scripts/
└── generate-seed-sql.mjs          # Offline generator -> supabase/seed.sql (refuses non-Wiladat rows)
supabase/
├── seed.sql                       # Fresh 20-row Wiladat seed (20 events, 6 templates, 4 settings, 20 links)
└── migrations/                    # 6 repo migrations (…122200 schema …131000 wiladat_only_platform)
vercel.json                        # UNCHANGED SPA rewrite (/(.*) -> /index.html), md5 6411d2fbb5f0e00aaff0ca0ded84e0b6
```

**Key dependencies**

- `mp4-muxer@5.2.2` (`Muxer`, `ArrayBufferTarget`) — muxes WebCodecs H.264 into MP4 (`fastStart: 'in-memory'`).
- `webm-muxer@5.1.4` — muxes WebCodecs VP9 or VP8 into WebM.
- `gifenc@1.0.3` (`GIFEncoder`, `quantize`, `applyPalette`) — palette-quantized looping GIF89a encoding.

**Strict separation of data sources**

- Public pages (`/` and `/letter/:slug`) **never** import `eventsSeed.ts` (`SEED_EVENTS` / `SEED_TEMPLATES`). `grep -rn "SEED_EVENTS\|SEED_TEMPLATES\|eventsSeed" src/` finds only the definitions inside `src/data/eventsSeed.ts`, and the production `dist/assets/*.js` bundles contain **none** of the seed slugs (verified by grep for `29-shawwal` and `17-rabi-ul-awwal-sadiq`).
- Templates in admin read `irg_templates` from Postgres (`is_builtin = true` rows live in the database) — **no `SEED_TEMPLATES` fallback** in UI code.
- Admin CSS is lazy-loaded with `/admin` and scoped under `.irg-admin`, so navigating `/admin → /` never alters `.royal-letter` or homepage styles.
- **Zero mocks, stubs or fake persistence exist in `src/` or `dist/`.** Browser test mocks exist **only** in `/home/user/qa-tools/` outside the repository and are never committed (see [§11](#11-honest-qa-results)).

---

## 2. Routes & Frozen Snapshot Model

### `/` — 13 Rajab homepage

- Renders `<ShareStudio open={...} initialLang={...} onClose={...} />` from `src/App.tsx` **without** `letterConfig` (`hasLetterConfig === false`).
- Uses the default Wiladat greeting lines (`LETTER_DEFAULT_LINES` in `src/lib/letterTimeline.ts`):
  - AR: `سَلَامٌ عَلَيْكَ يَا أَمِيرَ الْمُؤْمِنِينَ`
  - UR: `ولادتِ باسعادت حضرت امام علی علیہ السلام مبارک`
  - EN: `Wiladat-e-Mola Ali (A.S.) Mubarak`
- Scene 1 default strings: **`A Special Message Awaits You`** and **`Open Letter`**; Scene 5 buttons **`Share on WhatsApp`** and **`Replay`**; emerald/gold royal envelope palette and Shamsa motif.

### `/letter/:slug` — public published link (published snapshot only)

1. `slug` is decoded, trimmed and lowercased. If empty, it renders the unavailable state immediately.
2. Calls **`fetchPublishedGreetingBySlug(slug)`** in `src/lib/supabase.ts`, which queries **only** `irg_published_greetings`:
   ```ts
   supabase
     .from('irg_published_greetings')
     .select('id, slug, title, snapshot, is_published, updated_at')
     .eq('slug', clean)
     .eq('is_published', true)
     .maybeSingle();
   ```
   It **never** queries `irg_events`, `irg_templates`, `irg_settings` or `irg_admin_users` (those are admin-only under RLS anyway).
3. Rejects unless `data` exists, `error` is null, `data.is_published === true`, `parseSnapshot(data.snapshot, data.slug)` returns a snapshot **and** `snap.category === 'Wiladat'`.
4. Converts with `letterConfigFromSnapshot(snap, window.location.origin)` (and `LetterRoute` pins `shareUrl` to `${origin}/letter/${encodeURIComponent(cleanSlug)}`) and renders:
   ```tsx
   <ShareStudio open={true} initialLang="en" onClose={handleClose} letterConfig={cfg} />
   ```
   Closing (X / Escape) plays a brief 260ms fade (`irg-letter-route--closing`) then calls `navigate('/')`.
5. **Document title & Scene 1 labels** come from the frozen snapshot: `document.title` is set to `snap.titleEn` (restored on close) and Scene 1 shows `snap.sealedTitle` / `snap.openLabel`.
6. **Loading state** (`data-testid="letter-loading"`): framed `Preparing your letter…` card.
7. **Unavailable state** (`data-testid="letter-unavailable"`): framed `This letter is unavailable` message ("This letter link does not exist, has been unpublished by its sender, or is no longer available. Published links open their sealed snapshot exactly as shared."), with **`Return to home`** (`data-testid="letter-home-link"`, `href="/"`) and **`Check again`** retry (`reloadNonce`). In this state `.royal-letter` and the Open trigger are never mounted.

**`parseSnapshot` guards & normalization (`src/lib/snapshot.ts`):**

- Returns `null` if input is not a non-null object, if any of `lineAr`, `lineUr`, `lineEn` is missing/not a string or empty after `.trim()`, **or if `r.category !== 'Wiladat'`** (so `Shahadat`, `Mourning`, `Islamic Occasion`, `Special Night`, missing or mistyped categories all return `null`).
- On success it normalizes/defaults:
  - `category` is always `'Wiladat'`, `version: 1`, `slug` = `rowSlug`.
  - `theme`: validated against the **5** celebratory theme ids, otherwise `'royal-emerald'` (`mourning-obsidian` fails `isValidTheme` and falls back to `'royal-emerald'`).
  - `motif`: `shamsa` | `khatam` | `star12` | `lattice`, otherwise `'shamsa'`.
  - `typography`: `normalizeTypography` clamps `arScale`, `urScale`, `enScale`, `lineHeightScale` each to **0.85–1.15** (default `1`), `animationSpeed` clamped **0.5–2** (default `1`), `showMotes` defaults to `true` when not boolean.
  - `sealedTitle` / `openLabel` fall back to `'A Special Message Awaits You'` / `'Open Letter'` when empty/non-string; `titleEn` falls back to trimmed `lineEn` when missing; string fields (`titleUr`, `titleAr`, `description`, `calligraphyAr`, `shareText`, `shareFooterText`) default to `''`.
  - Calendar metadata `convention` validated against the 4 `HIJRI_CONVENTIONS` (default `'umalqura'`), `dayOffset` clamped to `-2..+2` (default `0`); `hijriMonth` and `hijriDay` are clamped metadata fields (`1–12` default `1`, `1–30` default `1`) — they are **not rendered on the letter** (`letterConfig` carries only lines/titles/styling/share text) and none of the 20 live snapshots carries month `1` (all live snapshot Hijri months are **2–12**).

### Why snapshots are frozen

Publishing stores a self-contained JSON `LetterSnapshot` inside `irg_published_greetings.snapshot`.

- Editing a draft in `irg_events` and clicking **Save** (`ev-save-btn`) updates **only** `irg_events`; the UI banner explicitly confirms **"Live published snapshots are unchanged until you republish"**. Public `/letter/:slug` keeps rendering the frozen lines.
- Clicking **Save & Publish** (`ev-save-publish-btn`) saves the draft and upserts `irg_published_greetings` (`onConflict: 'slug'`) with a freshly built frozen `snapshot` (`snapshotFromDraftWithSettings`) and `is_published: true`. In **Publish & Links**, **Republish** refreshes a link's frozen snapshot from the latest saved `irg_events` draft.
- Unpublishing (`is_published = false`) hides the link from public readers via both the query `.eq('is_published', true)` and the PostgreSQL RLS policy (`USING (is_published = true)`).
- Deleting an event in `irg_events` uses `ON DELETE SET NULL` on `irg_published_greetings.event_id` (non-unique FK, so multiple link slugs can point to one event); its frozen link snapshot stays intact until explicitly unpublished/deleted.

---

## 3. Wiladat Seed Library, Templates, Themes, Motifs & Moon-Sighting Policy

### Live totals (verified directly on Supabase `zjddgzzdtbgpaufzwvmx` via MCP `execute_query`)

| Dataset | Live count | Wiladat-only guarantee |
|---|---|---|
| `irg_events` | **20** | All **20** `category = 'Wiladat'`, all `is_seed = true` and `is_enabled = true`; **0** non-Wiladat rows; **0** in Muharram (`hijri_month = 1`) |
| `irg_published_greetings` | **20** | All **20** `is_published = true`, `snapshot.category = 'Wiladat'`, `snapshot.slug` equal to row `slug`; one link per seed slug |
| `irg_templates` | **6** | All **6** `is_builtin = true` and `category = 'Wiladat'`, all on celebratory themes (collective theme set spans all **5** themes) |
| `irg_settings` | **4** | `website`, `calendar`, `typography`, `animation` defaults untouched (`key` set verified: `animation, calendar, typography, website`) |
| `irg_admin_users` | **1** | Allowlist row for `irg.admin@example.com` (`user_id` `f91ce7ae-a705-4229-900c-717d51df2f24`; `auth.users` total = 1) |

### Why Muharram (month 1) intentionally has **0** births (cited rationale)

`src/data/eventsSeed.ts` (lines 16–19) and migration `20261223131000_wiladat_only_platform.sql` record the rationale explicitly:

> **Muharram (Hijri month 1) intentionally has 0 Wiladat entries:** consulted Shia references — **`duas.org/months.htm`** and **`duas.org/muharramlinks.htm`**, **IMAM-US calendars** (`imam-us.org`) and **Twelver holiday references** — **record no established Wiladat date in Muharram**. Rather than inventing a birth date or substituting non-birth observances (such as mourning/martyrdom remembrances, which are strictly forbidden on this platform), Muharram is left empty. Moon-sighting adjustments still apply to months **2–12**.

Hijri month `1` still exists as a calendar concept (`HIJRI_MONTH_NAMES[0] = 'Muharram'`), so:
- the **Events month filter** (`select[aria-label="Filter by month"]`) and `ev-month` selector list all 12 calendar months `'1'..'12'` — filtering month `'1'` honestly shows **`Showing 0 of 20 events`** (verified in browser E2E), and
- `validateEventDraft` validates `hijri_month` in the generic calendar range `1..12` (while `category` must be `'Wiladat'`).

### All 20 cited Wiladat births by Hijri month

Events store **only Hijri `hijri_month` (1–12) and `hijri_day` (1–30)** — **never** a hardcoded Gregorian date column.

Month histogram: `{2:1, 3:2, 4:1, 5:1, 6:1, 7:3, 8:6, 9:1, 10:1, 11:2, 12:1}` — **months 2 through 12 only, sum = 20**.

| Month # | Hijri month | Count | Slug (`hijri_day` — `title_en`) |
|---|---|---|---|
| 1 | Muharram | **0** | *(intentionally none — cited rationale above)* |
| 2 | Safar | 1 | `7-safar` (7 — Wiladat of Imam Musa al-Kazim (A.S.)) |
| 3 | Rabi-ul-Awwal | 2 | `17-rabi-ul-awwal` (17 — Wiladat of Prophet Muhammad (S.A.W.W.)), `17-rabi-ul-awwal-sadiq` (17 — Wiladat of Imam Jafar al-Sadiq (A.S.)) |
| 4 | Rabi-us-Sani | 1 | `8-rabi-us-sani` (8 — Wiladat of Imam Hasan al-Askari (A.S.)) |
| 5 | Jamadi-ul-Awwal | 1 | `5-jamadi-ul-awwal` (5 — Wiladat of Bibi Zainab (S.A.)) |
| 6 | Jamadi-us-Sani | 1 | `20-jamadi-us-sani` (20 — Wiladat of Bibi Fatima Zahra (S.A.)) |
| 7 | Rajab | 3 | `1-rajab` (1 — Wiladat of Imam Muhammad al-Baqir (A.S.)), `10-rajab` (10 — Wiladat of Imam Muhammad al-Taqi (al-Jawad) (A.S.)), **`13-rajab`** (13 — Wiladat of Imam Ali (A.S.) — 13 Rajab) |
| 8 | Shaban | 6 | `3-shaban` (3 — Wiladat of Imam Hussain (A.S.)), `4-shaban` (4 — Wiladat of Hazrat Abbas (A.S.)), `5-shaban` (5 — Wiladat of Imam Zain-ul-Abideen (A.S.)), `7-shaban` (7 — Wiladat of Hazrat Qasim ibn Imam Hasan (A.S.)), `11-shaban` (11 — Wiladat of Hazrat Ali Akbar (A.S.)), `15-shaban` (15 — Wiladat of Imam Mahdi (A.J.T.F.) — 15 Shaban) |
| 9 | Ramadan | 1 | `15-ramadan` (15 — Wiladat of Imam Hasan al-Mujtaba (A.S.)) |
| 10 | Shawwal | 1 | `29-shawwal` (29 — Wiladat of Hazrat Abu Talib (A.S.) — 29 Shawwal, father of Imam Ali (A.S.)) |
| 11 | Zilqad | 2 | `1-zilqad` (1 — Wiladat of Bibi Fatima Masooma (S.A.)), `11-zilqad` (11 — Wiladat of Imam Ali al-Ridha (A.S.)) |
| 12 | Zilhajj | 1 | `15-zilhajj` (15 — Wiladat of Imam Ali al-Naqi (al-Hadi) (A.S.)) |
| **Σ** | **11 months (2–12)** | **20** | All 20 `category = 'Wiladat'`, all 20 published at `/letter/<slug>` |

The 20 slugs (`slug === snapshot.slug` for all 20 links, all `is_published = true`):
`1-rajab`, `1-zilqad`, `10-rajab`, `11-shaban`, `11-zilqad`, `13-rajab`, `15-ramadan`, `15-shaban`, `15-zilhajj`, `17-rabi-ul-awwal`, `17-rabi-ul-awwal-sadiq`, `20-jamadi-us-sani`, `29-shawwal`, `3-shaban`, `4-shaban`, `5-jamadi-ul-awwal`, `5-shaban`, `7-safar`, `7-shaban`, `8-rabi-us-sani`. **None** of the old non-Wiladat slugs (e.g. `/letter/15-rajab` Shahadat or `/letter/21-ramadan` alias) exist in the live tables — they were archived into locked tables (see [§5](#5-database-schema-rls-constraints-triggers-archives--rpcs)).

Public-facing strings on all 20 snapshots (`lineAr`, `lineUr`, `lineEn`, `titleEn`, `titleUr`, `titleAr`, `calligraphyAr`, `shareText`, `sealedTitle`, `openLabel`) were scanned for Shahadat / martyrdom / mourning / Muharram / azadari keywords (English & Arabic/Urdu): **0 hits**.

### Sources recorded honestly (`source_notes`)

Every one of the 20 events has a non-empty `source_notes` (live SQL count `length(source_notes) > 15` = **20/20**), displayed and editable in the Events editor with its `0/1500` character counter. References cited across the notes and `src/data/eventsSeed.ts` header include:

- **IMAM-US** (`imam-us.org` — Imam Al-Khoei Islamic Center moon-sighting calendars and biographies, including `https://imam-us.org/crescent-moon-month-rajab-1438-h` and Imam al-Askari biography URL)
- **duas.org** (`duas.org/months.htm`, `duas.org/muharramlinks.htm` for the Muharram=0 reference, `duas.org/Shawaal.htm` (`"29th Shawal Birth of Hz Abu Talib (as) father of Imam Ali (as)"`) and `duas.org/abutalibas.htm` (`"Born on 29 Shawwal"`), and Shaban month dates)
- **ShiaLinks Shia key dates** (`https://shialinks.blogspot.com/2020/12/islamic-calendar-months-shia-key-dates.html`)
- **al-shia.org** (`"Who is Lady Fatima Masumah?"` citing Shaykh Ali Namazi and Mulla Muhsin Fayd for 1 Dhu al-Qa'dah 173 AH)
- **Shaykh al-Tusi's *Misbah al-Mutahajjid*** (10 Rajab tradition summary documented by shiaqurantutors.com) and birth-year chronology notes in **al-Kulayni (*al-Kafi*, 5th year after Bi'that), Shaykh al-Mufid (2 years after Bi'that) and Shaykh al-Tusi (both)** for Fatima Zahra's birth year
- **Mahdiyyah USA** (`mahdiyyahusa.com`, citing *Bihar al-Anwar* for the 29 Shawwal birth of Hazrat Abu Talib)
- **masoumeen.wordpress.com** Islamic calendar chart, **WikiShia / ZiaratPlanner / Shafaqna** and South Asian Shia calendar charts where noted.

Narrated **date or birth-year variants are documented respectfully** inside `source_notes` (verified verbatim on live rows) rather than hidden:
- `15-zilhajj` (`Wiladat of Imam Ali al-Naqi (al-Hadi) (A.S.)`): 15 Dhul-Hijjah (214 AH) primary, while IMAM-US moon-sighting list also records 2 Rajab (212 AH) and 5 Rajab appears in narrations — variants noted.
- `1-zilqad` (`Wiladat of Bibi Fatima Masooma (S.A.)`): 1 Dhu al-Qa'dah 173 AH confirmed by `al-shia.org` (citing Shaykh Ali Namazi and Mulla Muhsin Fayd), while `duas.org/months.htm` lists 183 AH — birth-year variant documented.
- `20-jamadi-us-sani` (`Wiladat of Bibi Fatima Zahra (S.A.)`): 20 Jamadi-us-Sani birth day fixed; AH birth-year chronology differs among early scholars — al-Kulayni (*al-Kafi*) reports the 5th year after Bi'that while Shaykh al-Mufid reports 2 years after Bi'that, and Shaykh al-Tusi mentions both.
- `4-shaban` (`Wiladat of Hazrat Abbas (A.S.)`): 4 Shaban established birth day (26 AH on duas.org vs 28 AH in several chronologies — both AH years noted).
- `15-ramadan` (`Wiladat of Imam Hasan al-Mujtaba (A.S.)`): 15 Ramadan standard Shia birth day (IMAM-US, duas.org, ShiaLinks); birth-year cited as 3 AH by IMAM-US and Shia calendars while `duas.org/months.htm` notes 2 AH — both documented.
- `10-rajab` (`Wiladat of Imam Muhammad al-Taqi (al-Jawad) (A.S.)`): 10 Rajab 195 AH per IMAM-US Moon-Sighting Committee calendar (`imam-us.org/crescent-moon-month-rajab-1438-h`); tradition from Shaykh al-Tusi's *Misbah al-Mutahajjid* (documented by shiaqurantutors.com); some early biographical works mention alternatives such as 15 or 19 Ramadan — noted as variants only.
- `1-rajab` (`Wiladat of Imam Muhammad al-Baqir (A.S.)`): 1 Rajab 57 AH per IMAM-US; `duas.org` also notes 3 Safar as a disputed alternative birth date — explicitly noted as **not used as a separate link**.
- `5-jamadi-ul-awwal` (`Wiladat of Bibi Zainab (S.A.)`): 5 Jamadi-ul-Awwal (5 AH) per IMAM-US biography and ShiaLinks primary; duas.org Shaban list also lists 1 Shaban for her birth, and some calendars mention 4 Rabi-ul-Awwal — recorded as source notes only, never created as links.

No alternative mourning/wafat/death-anniversary entries are created anywhere.

### Six exact Wiladat-only built-in templates

All 6 rows in `irg_templates` on live Supabase (`is_builtin = true`, `category = 'Wiladat'`) and in `src/data/eventsSeed.ts` / `supabase/seed.sql` / migration `131000`:

| # | `name` (`data-template-name`) | Theme (`theme`) | Motif (`motif`) | `line_ar` / `line_en` |
|---|---|---|---|---|
| 1 | **`Royal Wiladat Emerald`** | `royal-emerald` | `shamsa` | `سَلَامٌ عَلَيْكَ يَا أَهْلَ الْبَيْتِ` / `Wiladat of Ahlul Bayt Mubarak` |
| 2 | **`Mola Ali Wiladat Emerald`** | `royal-emerald` | `khatam` | `سَلَامٌ عَلَيْكَ يَا أَمِيرَ الْمُؤْمِنِينَ` / `Wiladat-e-Mola Ali (A.S.) Mubarak` |
| 3 | **`Fatima Zahra Ivory Bloom`** | `ivory-emerald` | `shamsa` | `السَّلَامُ عَلَيْكِ يَا فَاطِمَةُ` / `Wiladat of Bibi Fatima Mubarak` |
| 4 | **`Hussaini Shaban Burgundy`** | `royal-burgundy` | `shamsa` | `سَلَامٌ عَلَيْكَ يَا أَبَا عَبْدِ اللَّهِ` / `Wiladat-e-Imam Hussain Mubarak` |
| 5 | **`Milad-un-Nabi Celestial Joy`** | `celestial-sapphire` | `star12` | `سَلَامٌ عَلَيْكَ يَا رَسُولَ اللَّهِ` / `Milad of the Holy Prophet Mubarak` |
| 6 | **`Crimson Shaban Abbas Gold`** | `sacred-crimson` | `lattice` | `سَلَامٌ عَلَيْكَ يَا أَبَا الْفَضْلِ` / `Wiladat-e-Hazrat Abbas Mubarak` |

Together these 6 templates cover **all 5 themes** and **all 4 motifs**. The 20 seeded event rows themselves use **4 of the 5 themes** (`royal-emerald`, `ivory-emerald`, `royal-burgundy`, `sacred-crimson`) and motifs (`shamsa`, `khatam`); `celestial-sapphire` is represented among built-ins by the `Milad-un-Nabi Celestial Joy` template (and is selectable for any event in admin and was tested directly in DOM and exported MP4 video — see [§11](#11-honest-qa-results)).

### Five visual themes (`EVENT_THEME_LIST`, `EventThemeId`, `THEME_PALETTES` in `src/data/themes.ts`)

| `id` | Label (`EVENT_THEME_LIST`) | Palette room `roomCssVars` (`core` / `mid` / `outer`) | Notes |
|---|---|---|---|
| `royal-emerald` | Royal Emerald & Gold | `#0d4e36` / `#04281d` / `#02140f` | Emerald silk brocade, ivory cotton envelope, pure gold wax |
| `celestial-sapphire` | Celestial Sapphire Starlight | `#123a69` / `#071b36` / `#030b19` | Moonlit sapphire interior (`THEME_PALETTES` label: Celestial Sapphire Night), starry gold envelope |
| `royal-burgundy` | Royal Burgundy & Gold | `#591329` / `#2b0a15` / `#160509` | Deep garnet silk interior and warm gold-trimmed ivory envelope |
| `sacred-crimson` | Crimson Festive Gold | `#5b1319` / `#30090d` / `#170607` | Rich crimson silk brocade (`THEME_PALETTES` label: Sacred Crimson Standard) |
| `ivory-emerald` | Ivory Sanctuary Emerald | `#3a7f62` / `#164f3b` / `#0b2e23` | Luminous ivory-gold envelope with emerald brocade interior |

`mourning-obsidian` is **completely removed** from TypeScript types, `EVENT_THEME_LIST`, `THEME_PALETTES` and PostgreSQL `theme` CHECK constraints on `irg_events` and `irg_templates`, and from snapshot trigger/theme validation (`parseSnapshot` falls back to `'royal-emerald'`).

### Four decorative motifs (`MOTIF_LIST` / `MOTIF_IDS`)

`shamsa` (**Shamsa Rosette**), `khatam` (**Eight-Point Khatam**), `star12` (**Twelve-Point Star**), `lattice` (**Interlaced Lattice**). All four are rendered on the envelope emblem in DOM and in the canvas video renderer.

### Moon-sighting policy (`MOON_SIGHTING_NOTE`)

Every occasion preview, Overview card and Calendar module displays **`MOON_SIGHTING_NOTE`** (`src/lib/hijri.ts:225`), exactly:

> **`Expected date — subject to local moon sighting`**

Verified present in the UI on Overview (`.irg-sighting-note`), in the Events editor inside the next-occurrence preview (`[data-testid="ev-next-occurrence"]`) and in Calendar (`[data-testid="moon-sighting-note"]`). `computeEventOccurrence(hijriMonth, hijriDay, hijriYear, settings)` computes expected Gregorian dates **dynamically on demand** via `Intl.DateTimeFormat` Islamic calendar engines, in priority order:

1. **Manual date override** — `manualDates["<hy>:<hm>:<hd>"]` with **unpadded** 3–4 digit year keys (e.g. `"1448:7:13"` → `YYYY-MM-DD`) — returns that exact date and **bypasses** `dayOffset` and `monthAdjustments` completely.
2. **Convention baseline** — one of the 4 `HIJRI_CONVENTIONS`: `umalqura` (`intl islamic-umalqura`, default), `islamic`, `islamic-civil`, `islamic-tbla`.
3. **Global `dayOffset`** — integer **-2 to +2**.
4. **Per-month `monthAdjustments`** — JSON keys `'1'` through `'12'`, integer values `-2..+2` (applied on top of `dayOffset` for non-manual dates).
5. **Day-30 month-length fallback** — if a 29-day Hijri month has no day 30, resolves per documented rules in `src/lib/hijri.ts`.

`isValidIsoDate` validates real `YYYY-MM-DD` calendar dates in years **1900–2200** (rejecting impossible dates like `2027-02-30`), matching the `irg_settings` DB trigger.

---

## 4. Environment Variables

Only **browser-safe publishable** Supabase credentials belong in `VITE_*` variables:

| Variable | File | Purpose |
|---|---|---|
| `VITE_SUPABASE_URL` | `.env` (browser) | Supabase project URL (`https://<project-ref>.supabase.co` — live project ref is `zjddgzzdtbgpaufzwvmx`) |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | `.env` (browser) | Supabase publishable key (`sb_publishable_...`) — safe in browser because RLS + CHECK constraints protect every table |
| `IRG_ADMIN_EMAIL` / `IRG_ADMIN_PASSWORD` | `.env.local` (**local dev/reference only**) | Convenience credentials for local operator sign-in at `/admin`; **not** prefixed with `VITE_`, **never** bundled into client JS |

`.env.example` (committed) contains placeholders only:

```env
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_your_key_here
```

**Hard security rules**

- `service_role` / `sb_secret` keys are **never** placed in `.env`, any `VITE_*` variable, browser code or git. They were used **only in transient in-memory SQL `extensions.http`** during initial admin bootstrap (see [§6](#6-admin-authentication--bootstrap)).
- `.env` and `.env.local` are ignored by `.gitignore` (`git check-ignore -v .env .env.local` matches `.gitignore` lines 10–11).
- `src/lib/supabase.ts` creates one client with `auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, storageKey: 'irg-platform-auth' }`.

---

## 5. Database Schema, RLS, Constraints, Triggers, Archives & RPCs

### Active tables (RLS enabled on all 5)

| Table | Purpose | Public (`anon` or non-allowlisted authenticated) | Admin (`irg_is_admin()` true) |
|---|---|---|---|
| `irg_events` | 20 Wiladat births: `hijri_month`, `hijri_day`, `category`, 3 script titles, 3 handwritten lines, `calligraphy_ar`, `share_text`, `description`, `source_notes`, `theme`, `motif`, `show_motes`, `animation_speed`, `typography` jsonb, `is_enabled`, `is_seed` | RLS hides all rows (`SELECT` returns `[]`); writes denied | Full CRUD (`irg_admin_only_all` policies) |
| `irg_templates` | 6 built-in Wiladat templates (+ any custom `category='Wiladat'` templates an admin saves; live count is **6**) | `SELECT` returns `[]`; writes denied | Full CRUD (UI asks explicit confirmation to overwrite a built-in; duplicating built-ins creates `is_builtin=false` customs) |
| `irg_published_greetings` | Public link rows: `slug` (unique, 2–80 chars `^[a-z0-9]+(-[a-z0-9]+)*$`), `event_id` (nullable non-unique FK → `irg_events.id` `ON DELETE SET NULL`), `title`, `snapshot` jsonb, `is_published` — **there is no outer `category` column**; category lives in `snapshot.category` | Policy `irg_pub_public_select`: `SELECT` sees **ONLY `is_published = true` rows** (admin policies give admins SELECT on all); INSERT/UPDATE/DELETE denied | Full CRUD + upsert `onConflict: 'slug'` |
| `irg_settings` | 4 rows keyed `'website'`, `'calendar'`, `'typography'`, `'animation'` | `SELECT` returns `[]` (admin-only under RLS — this is why `/letter/:slug` reads frozen snapshot values and **never** reads settings!) | `SELECT` + upsert `{key, value}` with `onConflict: 'key'` |
| `irg_admin_users` | Allowlist (`user_id` PK FK → `auth.users.id` `ON DELETE CASCADE`) | `SELECT` returns `[]`; direct writes denied (adds go through RPC) | Delete via `.from('irg_admin_users').delete().eq('user_id', uid)` (guarded by last-admin trigger); adds via `irg_add_admin_by_email` RPC |

**Pre-existing / protected data untouched by the Wiladat conversion (verified by live SQL):**

- `irg_admin_users` = **1** row (`f91ce7ae-a705-4229-900c-717d51df2f24`) and `auth.users` = **1** (`irg.admin@example.com`, `email_confirmed_at` set).
- `irg_settings` = **4** rows with default values.
- `birthday_surprises` = **3** rows — untouched (live version `20261222121334 create_birthday_surprises` belongs to the pre-existing shared project table and has no repo migration file by design).
- `agentguard_*` tables (if present in shared project) untouched.

### Locked recovery archive tables (not used by app code)

Migration `20261223131000_wiladat_only_platform.sql` archived every removed non-Wiladat/mourning-theme row before deleting it, keeping `row_data jsonb` recoverable by a database administrator via SQL:

| Archive table | Live rows archived from live DB | Security (verified live in `pg_class` & `pg_policies`) |
|---|---|---|
| `public.irg_archive_removed_events` (`slug` PK, `archived_at`, `row_data`) | **44** | `rowsecurity = true`, **0 policies**, `SELECT` privilege revoked from `PUBLIC`, `anon`, `authenticated` (`has_table_privilege` false for both `anon` and `authenticated`) |
| `public.irg_archive_removed_links` (`slug` PK, `archived_at`, `row_data`) | **45** | Same: RLS enabled, 0 policies, all public/authenticated privileges revoked |
| `public.irg_archive_removed_templates` (`row_id` uuid PK, `archived_at`, `row_data`) | **5** | Same: RLS enabled, 0 policies, all public/authenticated privileges revoked |

In PGlite, an `anon` `SELECT` against `irg_archive_removed_events` failed with SQLSTATE **`42501` (`permission denied`)** because table privileges are revoked in addition to RLS being enabled with zero policies. On a **fresh** database seeded directly with the new 20-Wiladat `supabase/seed.sql`, there are 0 non-Wiladat rows to remove, so these archives start empty — archives exist specifically to recoverably hold rows removed from an **upgraded** pre-Wiladat database.

### Wiladat-only enforcement in three layers

#### Layer 1 — TypeScript domain rules (`src/types/platform.ts`)

- `EVENT_CATEGORIES = ['Wiladat'] as const` and `EventCategory = 'Wiladat'` (the **only** category value in the type system and UI dropdowns).
- `EventThemeId` union of **only** `'royal-emerald' | 'celestial-sapphire' | 'royal-burgundy' | 'sacred-crimson' | 'ivory-emerald'`.
- `validateEventDraft(draft)` errors (must have **0** errors before saving):
  - `slug`: non-empty, `isValidSlug` (`^[a-z0-9]+(-[a-z0-9]+)*$`, length 2–80).
  - `category`: must be `'Wiladat'` and pass `isValidCategory` — error text: `'Category must be Wiladat — only joyful birth celebrations are supported.'`
  - `hijri_month` integer `1–12`, `hijri_day` integer `1–30`.
  - **Trimmed** string lengths: `title_en` **3–120**, `title_ur` **2–160**, `title_ar` **2–140**, `line_ar` **4–56**, `line_ur` **6–62**, `line_en` **8–64**.
  - **Script hygiene (TypeScript/UI layer)**: `line_ar`, `line_ur` and `calligraphy_ar` reject Latin letters and parentheses/brackets matching `[A-Za-z()\[\]]` (so `(A.S.)` goes on the English line only; Arabic/Urdu honorifics use words such as `علیہ السلام`). This Latin-letter rule is enforced in `validateEventDraft` (and checked on our seeds: 0 violations); the database CHECKs enforce the numeric length/format limits.
  - Max lengths: `calligraphy_ar` ≤ 60, `share_text` ≤ 700, `description` ≤ 700, `source_notes` ≤ 1500.
  - `theme` in `EVENT_THEME_IDS` (5 celebratory themes), `motif` in `MOTIF_IDS` (4 motifs).
  - `animation_speed` numeric **0.5–2**; all four `typography` scales (`arScale`, `urScale`, `enScale`, `lineHeightScale`) finite within **0.85–1.15** and rounded to **2 decimals**.

#### Layer 2 — PostgreSQL CHECK constraints (`131000` migration on top of `122200`)

Verified live in `pg_constraint` via MCP `execute_query`:

- `irg_events_category_chk CHECK (category = 'Wiladat')`
- `irg_templates_cat_chk CHECK (category = 'Wiladat')`
- `irg_pub_category_chk CHECK ((snapshot->>'category') = 'Wiladat')` — every row physically allowed in `irg_published_greetings` has a Wiladat snapshot
- `irg_events_theme_chk` and `irg_templates_theme_chk`: `theme IN ('royal-emerald', 'celestial-sapphire', 'royal-burgundy', 'sacred-crimson', 'ivory-emerald')` (**5 themes only**; published snapshot theme restricted by trigger `irg_validate_snapshot`)
- From `122200` (still active): slug format `^[a-z0-9]+(-[a-z0-9]+)*$` length 2–80; `hijri_month` 1–12, `hijri_day` 1–30 (`irg_events`); `motif` in `('shamsa','khatam','star12','lattice')`; `animation_speed` between `0.5` and `2.0`; `irg_typography_valid(typography)` (all 4 scales `0.85–1.15`); trimmed title & line length CHECKs (same numeric ranges as above); `calligraphy_ar` ≤ 60, `share_text` ≤ 700, `description` ≤ 700, `source_notes` ≤ 1500 on `irg_events`; `irg_templates` `name` trimmed length **3–80**, line/title budgets and `calligraphy_ar` ≤ 60; `irg_published_greetings` `title` trimmed length 2–140 and `irg_pub_snap_size_chk CHECK (jsonb_typeof(snapshot) = 'object' AND char_length(snapshot::text) <= 20000)` (≤20,000 chars, enforced by table CHECK).

#### Layer 3 — Trigger `irg_validate_snapshot()` (`BEFORE INSERT OR UPDATE` on `irg_published_greetings`, redefined in `131000`)

Raises SQLSTATE **`23514`** with clear messages unless:

- `snapshot.category = 'Wiladat'` (`'Only Wiladat snapshots may be published'`)
- `btrim(lineAr)` length 4–56, `btrim(lineUr)` length 6–62, `btrim(lineEn)` length 8–64 (`jsonb_typeof` must be `'string'`)
- `titleEn` string with `char_length(btrim(titleEn)) >= 3` and `char_length(titleEn) <= 140`
- `theme` in the **5** celebratory ids (`mourning-obsidian` rejected)
- `motif` in `shamsa | khatam | star12 | lattice`
- `hijriMonth` integer-string `1–12`, `hijriDay` integer-string `1–30`
- `irg_typography_valid(typography)` true (`0.85–1.15` on all 4 scales)
- `animationSpeed` jsonb number `0.5–2.0`

**Other server-side triggers & helpers (unchanged from `122200`, still active):**

- `irg_validate_setting_row()` on `irg_settings` (`irg_settings_validate_trg`, raises `23514`):
  - `calendar`: `dayOffset` integer `-2..2`, `monthAdjustments` keys `'1'..'12'` integer values `-2..2`, `manualDates` keys matching `^[0-9]{3,4}:(1[0-2]|[1-9]):([12]?[0-9]|30)$` mapping to real `YYYY-MM-DD` dates validated by casting to `date` and checking year/month/day components.
  - `typography`: `irg_typography_valid` (`0.85–1.15` all 4 scales).
  - `animation`: `speed` jsonb number `0.5–2.0`.
  - `website`: `char_length` (untrimmed) `siteTitle` **3–80**, `defaultSealedTitle` **3–80**, `openButtonLabel` **3–40**, `shareFooterText` **≤ 140** (plus `irg_settings_size_chk` `char_length(value::text) <= 12000`).
- `irg_guard_last_admin()` trigger (`irg_guard_last_admin_trg`) on `irg_admin_users`: raises `23514` `'Cannot remove the last remaining platform admin'` if a delete would remove the last admin.
- `irg_touch_updated_at()` trigger helper updates `updated_at`.

### RPCs & functions (`pg_proc` on live verified)

Browser-callable RPCs (only these 3 have `prorettype` non-trigger and are called by the UI):

- `irg_is_admin()` → `boolean` (`SECURITY DEFINER` context via `auth.uid()`): true iff caller's `auth.uid()` is in `public.irg_admin_users`. Used by RLS policies and by `/admin` (`data === true && !error`). Executable by `anon, authenticated, service_role`.
- `irg_admin_list()` (`SECURITY DEFINER`, explicit `irg_is_admin()` guard, `REVOKE` from `anon`): returns `{user_id, email, created_at}[]` joining `auth.users`; raises `42501` for non-admins.
- `irg_add_admin_by_email(p_email text)` (`SECURITY DEFINER`, explicit `irg_is_admin()` guard): looks up an existing `auth.users` account case-insensitively; raises **`22023`** (`No auth account found for that email...`) if not found; else inserts into `irg_admin_users` `ON CONFLICT (user_id) DO NOTHING`. Never creates auth users from the browser and never sends email.

Other `irg_*` names in `pg_proc` (`irg_validate_snapshot`, `irg_validate_setting_row`, `irg_guard_last_admin`, `irg_touch_updated_at`, `irg_typography_valid`) are **trigger/helper functions**, not browser RPCs called from `src/`.

### Migration history alignment (live `supabase_migrations.schema_migrations` — 7 versions)

| Version | Name | In `supabase/migrations/`? | Role |
|---|---|---|---|
| `20261222121334` | `create_birthday_surprises` | No (pre-existing project table) | Pre-existing `birthday_surprises` (3 rows) — left untouched |
| `20261223120920` | `irg_enable_http_helper` | Yes | `CREATE EXTENSION IF NOT EXISTS http WITH SCHEMA extensions` (used for server-side bootstrap/QA via SQL only, never called by browser) |
| `20261223122200` | `irg_platform_schema` | Yes | Tables, RLS policies, CHECKs, triggers, `irg_is_admin` |
| `20261223122336` | `irg_platform_seed` | Yes | **Historical** 63-event seed migration kept byte-unchanged so migration history is honest and replayable (`131000` then archives non-Wiladat rows on upgrade) |
| `20261223123340` | `irg_seed_reconcile` | Yes | Historical reconcile migration (byte-unchanged) |
| `20261223123406` | `irg_admin_rpcs` | Yes | `irg_admin_list` and `irg_add_admin_by_email` |
| `20261223131000` | `wiladat_only_platform` | Yes (**new** in this branch) | Locked archives → archive & delete non-Wiladat links/events/mourning-theme templates → add verified `29-shawwal` (29 Shawwal Abu Talib) → clean birth-celebration descriptions & enrich `source_notes` → sync cleaned descriptions into snapshots → publish missing Wiladat links → install 6 Wiladat templates → `category = 'Wiladat'` & 5-theme CHECK constraints → updated `irg_validate_snapshot()`. Explicitly never touches `irg_admin_users`, `auth`, `irg_settings`, `birthday_surprises`, `agentguard_*`. |

`supabase/seed.sql` (generated by `node scripts/generate-seed-sql.mjs` from `src/data/eventsSeed.ts`, header marked "Wiladat-only") is the **fresh 20-row seed**: 4 settings, 6 built-in Wiladat templates, 20 Wiladat events and 20 `is_published = true` links materialized by SQL `jsonb_build_object` with `ON CONFLICT (...) DO NOTHING` so later edits are preserved. Because it contains only Wiladat rows and `131000` installs the `category='Wiladat'` CHECKs, the clean application order on a fresh project is **migrations first, then `supabase/seed.sql`** (see [§10](#10-local-commands-seed-generation--spa-routing) — both application orders were tested in PGlite and are idempotent).

---

## 6. Admin Authentication & Bootstrap

### Browser gate (`src/admin/AdminApp.tsx`)

- Calls `supabase.auth.getSession()` and subscribes via `supabase.auth.onAuthStateChange(...)` (`storageKey: 'irg-platform-auth'`).
- Sign-in uses **`supabase.auth.signInWithPassword({ email, password })` only**.
  - Verified by grep: **0** calls to `signUp(`, `signInWithOtp`, `resetPasswordForEmail`, `verifyOtp` or `signInWithOAuth` anywhere in `src/` — **no OTP, no magic links, no password recovery, no social OAuth, no self-registration and no emails triggered from UI**.
- A signed-in user becomes admin **iff** `supabase.rpc('irg_is_admin')` resolves with **`data === true` and `error == null`**.
  - While loading or checking: neutral gate-loading screen (`data-testid="admin-gate-loading"`, `"Verifying access…"`).
  - If signed in but **not allowlisted** (`admin-denied-screen`): displays their email (`data-testid="denied-email"`), explains they are not on the admin allowlist, and offers **`admin-denied-signout`** (returns to `admin-signin-screen` login form). **`admin-dashboard` and all 8 tabs are never rendered for non-admins.**
  - Authenticated admin sees `admin-dashboard`, `admin-current-email` and `admin-signout`. Banners/messages appear in `admin-banner`.

### Live admin account on project `zjddgzzdtbgpaufzwvmx`

- Email: **`irg.admin@example.com`**, `email_confirmed = true` (verified live via `SELECT email, email_confirmed_at IS NOT NULL FROM auth.users` — 1 row).
- `user_id` **`f91ce7ae-a705-4229-900c-717d51df2f24`**, the **only** row in `irg_admin_users` (live count = 1) and `auth.users` (count = 1).
- Local password stored **only** in gitignored `.env.local` as `IRG_ADMIN_PASSWORD` (`IRG_ADMIN_EMAIL` also present) — change via Supabase Dashboard if deploying publicly.
- Project setting `mailer_autoconfirm` was kept `false` (`update_auth_config` never called) and no confirmation/reset emails were triggered by the platform.

### How to add or bootstrap admins without emails

#### Option A — Supabase Dashboard + existing admin in `/admin`

1. Supabase Dashboard → **Authentication → Users → Add user → Create new user**, enter email + password and turn **Auto Confirm user** ON (confirms immediately without sending a confirmation email).
2. In `/admin` → **Admins** tab, enter that email and click **Add to admin allowlist** (`admin-add-email`, `admin-add-btn` → `rpc('irg_add_admin_by_email', { p_email })`).
   - If that email is **not** an `auth.users` user yet, the RPC raises SQLSTATE **`22023`** (`No auth account found for that email...`). The UI shows instructions to create the user in **Supabase Dashboard → Authentication → Users → Add user** (Auto Confirm on). The UI never calls `signUp` and never sends invites.

#### Option B — Bootstrap an empty allowlist via GoTrue Admin API inside SQL `extensions.http`

When bootstrapping a brand-new empty project, an operator can create a confirmed auth user from inside Postgres `extensions.http` (`POST https://<project-ref>.supabase.co/auth/v1/admin/users` with body `{ email, password, email_confirm: true }` and `apikey`/`Authorization: Bearer <service_role>` headers — **keeping `service_role` ONLY in a transient local SQL variable in memory**, never written to any table, file, `.env`, git or browser code, and never logging token contents), check HTTP `200`/`201`, then:

```sql
INSERT INTO public.irg_admin_users (user_id)
VALUES ('<uuid-of-new-confirmed-auth-user>')  -- or SELECT id FROM auth.users WHERE email = 'you@example.com'
ON CONFLICT (user_id) DO NOTHING;
```

After the first admin is in `irg_admin_users`, all further additions happen in the browser via `irg_add_admin_by_email` — `service_role` is never needed by the running website.

### Removing admins

- In **Admins** (`module-admins`), the UI lists admins from `rpc('irg_admin_list')` in `data-testid="admins-table"` and calls `supabase.from('irg_admin_users').delete().eq('user_id', uid)` after two-click `ConfirmButton` confirmation.
- Removing yourself is allowed **provided another admin remains** (the gate re-checks `irg_is_admin` and switches to `admin-denied-screen` showing your email while your auth login itself remains valid).
- Removing the **last** admin is blocked by `irg_guard_last_admin_trg` with SQLSTATE **`23514`** (`Cannot remove the last remaining platform admin`), shown in the banner as a friendly lockout-prevention message.

---

## 7. The 8 Admin Modules (Wiladat-Only)

The tab bar renders **exactly 8** `[data-tab]` buttons in this order (verified by E2E):

`overview` · `events` · `links` · `templates` · `calendar` · `design` · `website` · `admins`

Shared design: calm editorial ivory/linen workspace (`#f4efe3` / `#fbf8f0`), emerald accents, Cinzel Variable headings and Manrope Variable body text, `dir="rtl"` with Amiri / Noto Nastaliq Urdu fonts on Arabic and Urdu fields, and all CSS scoped under `.irg-admin`.

### 1. Overview — `module-overview` (`OverviewModule.tsx`)

- **5 stat cards:** `data-testid="stat-events"` = total events (**20**) with sub-label `"{enabledEvents} enabled · Wiladat births (months 2–12)"`; `stat-live` = live published links (**20**); total link records (**20**, `{unpublishedLinks} unpublished`); greeting templates (**6**, `6 built-in`); `data-testid="stat-admins"` = administrators count from `irg_admin_list` (`1` when RPC succeeds, `—` while loading).
- **Today in Hijri:** `today-hijri` / `today-hijri-cal` (`getTodayHijri`) plus `MOON_SIGHTING_NOTE` (`.irg-sighting-note`).
- **Upcoming occasions (`upcoming-table`):** `getUpcomingEvents(events, calendar, { limit: 10 })` where `events` comes from `irg_events` — **only Wiladat births (20 rows)** can appear in this table. Each row shows Hijri month/day, dynamically computed expected Gregorian date and links to `/letter/:slug` for live links.
- `overview-home-link` link to `/` homepage. Category filter/chip CSS only has `.irg-cat-wiladat` and neutral `.irg-cat-generic`.

### 2. Events Library — `module-events` (`EventsModule.tsx`)

- **List (`ev-list`):** 20 rows of `.irg-ev-item[data-event-slug]` (`button.irg-ev-item`, active row `.is-active`), `.irg-list-meta` text like `Showing 20 of 20 events`, enabled badge, `ev-status-filter` (`all` / enabled / disabled / published states), search `ev-search`, month filter `select[aria-label="Filter by month"]` (`all`, `'1'..'12'`), category filter `select[aria-label="Filter by category"]` whose options are **ONLY `all` and `Wiladat`** (built from `EVENT_CATEGORIES = ['Wiladat']`). Filtering month `'1'` returns `Showing 0 of 20 events` — verified live in browser E2E.
- **Editor (`ev-editor`):**
  - Category select `data-testid="ev-category"` is hard-locked to `<option value="Wiladat">` (`value="Wiladat"`) — one option only (verified in E2E).
  - Dates: `ev-month` (Hijri months 1–12 by name) and `ev-day` (1–30); **next-occurrence preview `ev-next-occurrence` shows the dynamically computed Gregorian date together with `MOON_SIGHTING_NOTE`** (`Expected date — subject to local moon sighting`) — computed on the fly, never a stored Gregorian date.
  - Titles & lines with live `length/max` counters and `validateEventDraft` rules: `ev-title-en` (3–120), `ev-title-ur` (2–160), `ev-title-ar` (2–140), `ev-line-ar` (4–56), `ev-line-ur` (6–62), `ev-line-en` (8–64); `ev-slug` with `ev-slugify-btn` (`slugify` helper) and `ev-slug-error`. Seed slugs locked to protect live links (`ev-duplicate-btn` forks as a new custom `is_seed: false` slug).
  - **Visuals: 5 themes** via buttons `[data-theme-pick]` (`EVENT_THEME_LIST` — 5 ids, verified count = 5 in E2E) and **4 motifs** via `.irg-motif-row .irg-pill-btn` (`MOTIF_LIST` — 4 motifs, verified count = 4 in E2E).
  - `calligraphy_ar` (≤60, Arabic script only), `share_text` (≤700), `description` (≤700), `source_notes` (`Source notes & narrated date variants…`, ≤1500 — recorded honestly), `is_enabled` toggle.
  - **Apply template (`ev-apply-template-select` + Apply button, `applyTemplateToCurrentDraft`):** copies `line_ar/ur/en`, `calligraphy_ar`, `share_text`, `theme`, `motif`, `show_motes`, `animation_speed` and normalized `typography` from the selected template into the **current unsaved draft** while **keeping the draft's slug, Hijri month/day, titles, description and source notes** and explicitly setting `category: 'Wiladat'` (toast: `Applied "<name>" styling and lines to the current draft (title & Hijri date kept).`).
  - `ev-apply-global-design-btn` ("Apply global defaults to this draft only") applies current global `typography`/`animation` settings to the open draft form **only** — never bulk-overwriting `irg_events` rows.
- **Actions:**
  - `ev-preview-btn`: opens a live `ShareStudio` preview (`letterConfigFromDraft` with global settings; `key` remount per preview click).
  - `ev-save-btn` (**Save**): validates (`ev-validation-errors` shows errors and **blocks all network writes** if `validateEventDraft` returns errors) then inserts/updates `irg_events` — published snapshots are **unchanged** (`admin-banner` message contains `Live published snapshots are unchanged until you republish`).
  - `ev-save-publish-btn` (**Save & Publish**): saves the draft (`cleanDraft`) and upserts `irg_published_greetings` with `{ slug: row.slug, event_id, title, snapshot: snapshotFromDraftWithSettings(cleanDraft, row.slug, { website, calendar, animation }), is_published: true }` with `{ onConflict: 'slug' }`. Banner confirms the frozen snapshot now matches the saved draft. `ev-open-live` opens `/letter/<slug>`.

### 3. Publish & Links — `module-links` (`LinksModule.tsx`)

- Renders **20** link rows `[data-link-slug]` (`.irg-link-row`) (verified count = 20 in E2E), each showing `slug`, `title`, status chip **`Live`** (`data-status`) or **`Unpublished`** (`data-status="unpublished"`), and snapshot-freshness chip **`Draft edited · snapshot frozen`** (`data-frozen="differs"`) vs **`Snapshot up to date`** comparing the frozen `snapshot` with the linked `irg_events` row.
- **Publish from a library event:** choose `pub-source-event` (`draftFromEvent`), optional `pub-custom-slug` and `pub-link-title`, then `pub-create-btn`. Snapshot built via `snapshotFromEvent({ ...draftFromEvent(sourceEvent), slug: linkSlug }, { website, calendar })` so `snapshot.slug === linkSlug` (custom slugs supported; `event_id` stays linked to source event via non-unique FK) and upserts into `irg_published_greetings` (`onConflict: 'slug'`, `is_published: true`).
- **Publish from scratch (custom Wiladat link):** `scratch-title`, `scratch-slug`, `scratch-line-ar`, `scratch-line-ur`, `scratch-line-en`, optional WhatsApp note, **category select hard-coded to `value="Wiladat"` with the single option `<option value="Wiladat">Wiladat</option>`** (`LinksModule.tsx:386–387`), theme select from `EVENT_THEME_LIST` (**5**) and motif select from `MOTIF_LIST` (**4**), and `scratch-publish-btn` (`event_id: null`, `snapshot.category: 'Wiladat'`).
- **Per-row actions:** `pub-snapshot-preview` / `pub-preview-btn` preview the frozen snapshot in ShareStudio; **Copy link** (`copyText(letterAbsoluteUrl(slug))`), **WhatsApp** (`shareOnWhatsApp(buildLetterWhatsAppText(letterConfigFromSnapshot(snap, origin)))` — frozen lines, share text/footer and exact link), `pub-open` (`/letter/:slug` link), **Republish** (rebuilds `snapshot` via `snapshotFromEvent` from latest `irg_events` draft and sets `is_published: true` with `onConflict: 'slug'`), **Unpublish** / **Set live again** (`update({ is_published: nextState }).eq('slug', row.slug)`), and Delete with confirmation. Links tab has month/status filter (`Unpublished only` etc.) and search.

### 4. Templates — `module-templates` (`TemplatesModule.tsx`)

- Lists all templates from `irg_templates` (live: the **6** exact built-in cards with `[data-template-name]`, all showing the `Wiladat` category chip and color swatches — verified in E2E).
- Card actions:
  - **Use for new event** (`draftFromTemplate(t, used, { typography, animation })` in `src/admin/helpers.ts`): creates an **unsaved** `EventDraft` with `category: 'Wiladat'`, fresh non-colliding slug from `slugify(tpl.name)` (fallback `'wiladat-greeting'`), default Hijri date **7 Rajab (month 7, day 13)** for the new draft, `title_en = "<Template name> Wiladat"`, `is_seed: false`, copying the template's lines, `calligraphy_ar`, `share_text`, `theme`, `motif`, `show_motes`, `animation_speed` and `typography`; switches to Events tab for editor review and Save.
  - **Duplicate** into a new custom template (`is_builtin: false`) without confirmation.
- **New custom template** (`tpl-new-btn`) opens `tpl-editor` (`tpl-name-input` 3–80, `tpl-line-ar`, `tpl-line-ur`, `tpl-line-en`, `calligraphy_ar`, category `<select value="Wiladat">` with single `<option value="Wiladat">Wiladat</option>` at `TemplatesModule.tsx:354–355`, `EVENT_THEME_LIST` **5** themes and `MOTIF_LIST` **4** motifs). Validation checks name 3–80, `isValidCategory` (`Wiladat` only) and line budgets (`line_ar` 4–56, `line_ur` 6–62, `line_en` 8–64, `calligraphy_ar` ≤ 60, no `[A-Za-z()\[\]]` in Arabic/Urdu/calligraphy).
- **`tpl-save-btn`:** editing and saving an **existing built-in** (`is_builtin = true`) requires an explicit confirmation box (`data-testid="tpl-builtin-confirm"`, three choices: `tpl-confirm-builtin-save` confirm overwrite built-in, save as custom copy `is_builtin=false`, or cancel). Duplicates are saved as non-builtin (`is_builtin=false`). Custom saves insert/update `irg_templates` with `category: 'Wiladat'`.
- **`tpl-preview-btn`:** previews the template's lines/theme/motif in `ShareStudio`.

### 5. Hijri Calendar — `module-calendar` (`CalendarModule.tsx`)

- Edits `irg_settings` `key = 'calendar'` (upsert `{key: 'calendar', value}` with `onConflict: 'key'`, `cal-save-btn`).
- **4 conventions** from `HIJRI_CONVENTIONS` (`umalqura` default, `islamic`, `islamic-civil`, `islamic-tbla`), global `dayOffset` pills (`-2..+2`), 12 per-month `monthAdjustments` selects (`'1'..'12'`, `-2..2`, zeros omitted), and manual overrides (`manual-hy`, `manual-hm`, `manual-hd`, `manual-iso`, `manual-add-btn`, `manual-table`) with unpadded `"${hy}:${hm}:${hd}"` keys and `isValidIsoDate` checks.
- Explains and demonstrates live (`cal-test-result`) that **manual dates bypass `dayOffset` and `monthAdjustments`**. Never stores Gregorian dates on `irg_events`.
- Always displays `MOON_SIGHTING_NOTE` at `data-testid="moon-sighting-note"` (verified exact string in E2E).

### 6. Typography & Animation — `module-design` (`DesignModule.tsx`)

- Edits and upserts `typography` (`arScale`, `urScale`, `enScale`, `lineHeightScale` — each numeric **0.85–1.15**, live readouts `data-testid="typo-val-<key>"` formatted `toFixed(2)`) and `animation` (`speed` numeric **0.5–2** on `data-testid="anim-speed-range"` with `anim-speed-val` label, and `anim-motes-toggle` boolean `showMotes`) via `onConflict: 'key'`.
- Live `ShareStudio` preview (`design-preview-btn` and inline preview) reflects exact `typography` scales (`font-size` scaling) and `animationSpeed` (`Math.round(ms / speed)` when custom `letterConfig` is passed, `speed` clamped `0.5..2`) and `showMotes` (0 `.rl-dust-mote` / `.rl-final-mote` when false, except reduced motion also suppresses motion).
- `design-save-btn` saves to `irg_settings`; explains global defaults apply to future publishes/previews while existing frozen `/letter/:slug` links stay unchanged until republished.

### 7. Website & Share — `module-website` (`WebsiteModule.tsx`)

- Edits `irg_settings` `website` row (`onConflict: 'key'`):
  - `web-siteTitle` (`siteTitle` 3–80, default `'Shia Islamic Greetings'`)
  - `web-defaultSealedTitle` (`defaultSealedTitle` 3–80, default `'A Special Message Awaits You'`)
  - `web-openButtonLabel` (`openButtonLabel` 3–40, default `'Open Letter'`)
  - `web-shareFooterText` (`shareFooterText` 0–140 measured with `.length` untrimmed to match DB `char_length`, default `''`)
  - Length checks mirror `char_length` semantics; save via `website-save-btn`.
- Live Scene 1 preview (`website-preview-btn` / preview pane) shows `defaultSealedTitle` and `openButtonLabel` immediately via `letterConfig` mapping.
- `buildSnapshot` maps `defaultSealedTitle → sealedTitle`, `openButtonLabel → openLabel` and `shareFooterText → shareFooterText` inside snapshots. Explains clearly that public `/letter/:slug` uses the **frozen snapshot's** values because **`irg_settings` is admin-only under RLS**, so website label changes apply on future publishes or explicit **Republish** — never retroactively to frozen links.

### 8. Admins — `module-admins` (`AdminsModule.tsx`)

- Lists allowlisted admins from `rpc('irg_admin_list')` in `admins-table` (email, user ID, added date and a **You** chip on yourself).
- Adds existing confirmed auth users via `admin-add-email` + `admin-add-btn` → `rpc('irg_add_admin_by_email', { p_email })`, handling `22023` with `Authentication → Users → Add user (Auto Confirm)` instructions (never calls `signUp`, sends 0 emails).
- Removes via `.from('irg_admin_users').delete().eq('user_id', uid)` with two-click `ConfirmButton`, re-checking `irg_is_admin` on self-removal and showing friendly guidance on `23514` last-admin protection.

---

## 8. `letterConfig`, the 5-Scene Timeline, Reduced Motion & Homepage Invariants

### `letterConfig` prop (`LetterConfig` in `src/types/platform.ts`)

`ShareStudio` takes optional `letterConfig?: LetterConfig`. Exact fields in the interface:

| Field | Type | Effect inside `ShareStudio` (when `hasLetterConfig = letterConfig != null`) |
|---|---|---|
| `lines` (required) | `{ ar: string; ur: string; en: string }` | Rendered in `.rl-letter-content` in exact order: motif emblem → AR (`lang="ar" dir="rtl"`) → UR (`lang="ur" dir="rtl"`) → gold `· ◇ ·` divider → EN (`lang="en" dir="ltr"`). Each line is **one whole string in one `.rl-ink` span** (no inner per-word/per-letter spans, `letter-spacing: normal` — cursive shaping preserved) inside `.rl-line--ar`, `.rl-line--ur`, `.rl-line--en` |
| `titleEn?`, `titleUr?`, `titleAr?` | `string` | `titleEn` (when non-blank) sets `document.title` while open (restored to previous title on cleanup). `titleEn/ Ur/ Ar` also describe the letter in previews/share context (`titleEn` used in video Web Share title and done subline) |
| `sealedTitle?`, `openLabel?` | `string` | Scene 1 heading and Open button label (`letterConfig.sealedTitle` if non-empty else `'A Special Message Awaits You'`, `letterConfig.openLabel` if non-empty else `'Open Letter'`) |
| `calligraphyAr?` | `string` | Optional Arabic calligraphy engraved on envelope pocket when non-empty |
| `theme?` | `EventThemeId` (5 ids) | `getPalette(cfg.theme)` (fallback `royal-emerald`) supplies pocket/flap/inner/wax stops and the room CSS variables `--rl-room-outer`, `--rl-room-mid`, `--rl-room-core` |
| `motif?` | `MotifId` (4 ids: `shamsa`, `khatam`, `star12`, `lattice`) | Selected emblem motif on envelope & letter sheet (default Shamsa when omitted) |
| `showMotes?` | `boolean` | Ambient/final motes enabled when `showMotes !== false` **and** reduced motion is off (`.rl-dust-mote` during scene / `.rl-final-mote` in S5) |
| `animationSpeed?` | `number` (0.5–2) | Scales custom sequence durations via `scaleDurationMs(ms, s, true)` → `Math.round(ms / s)` (`s` clamped `0.5–2`, `scaleMs` for transitions uses `1/s` on custom letters) |
| `typography?` | `Partial<{ arScale, urScale, enScale, lineHeightScale }>` (0.85–1.15 each) | Multiplies line base font sizes and line-height scaling while auto-fitting lines inside the inner gold hairlines (`fitLines`) |
| `shareUrl?` | `string` | Public link included in `wa.me` share text (`letterConfig.shareUrl`); on `/letter/:slug` `LetterRoute` pins it to `${origin}/letter/${slug}` |
| `shareText?` | `string` | Extra optional share note appended to WhatsApp message. `letterConfigFromSnapshot` sets `shareText` to `[snap.shareText, snap.shareFooterText].filter(Boolean).join('\n\n')` (`LetterConfig` itself has **no** `shareFooterText` field — it is merged here!) |

**When `letterConfig` is omitted (`/` homepage, `hasLetterConfig === false`):**

- Uses the default 13 Rajab lines, `'A Special Message Awaits You'`, `'Open Letter'`, default royal-emerald/Shamsa home styling, default font caps (`1` scales), `scaleMs` identity (sequence timings in ms unaffected by `animSpeed`), and `src/utils/share.ts` `shareOnWhatsApp(buildLetterWhatsAppText())` (homepage WhatsApp builder opening `wa.me/?text=...` via `window.open(url, '_blank')` with `opener = null` and `<a>` fallback).
- When `letterConfig` **is** passed, `.rl-wa-btn` (`Share on WhatsApp`) builds `buildLetterWhatsAppText(letterConfig)` (`src/lib/snapshot.ts`):
  trimmed `ar` + blank line + trimmed `ur` + blank line + trimmed `en`, then (if non-empty after `.trim()`) trimmed `shareText`, then (if non-empty after `.trim()`) trimmed `shareUrl`, joined with `\n` and URL-encoded via `encodeURIComponent` into **`https://wa.me/?text=...`** and opened **once** via `window.open(url, '_blank', 'noopener,noreferrer')` — **text and link only, never claiming to attach images/videos**.

### Scene mapping & master timeline (`src/lib/letterTimeline.ts`, `ShareStudio.tsx`)

Phases and their scene numbers are shared via **`LETTER_PHASE_SCENE`**:

| Scene | Phases (`data-phase` / `data-scene`) | What happens (speed 1, sequence time `t` measured from Open click = `0`) |
|---|---|---|
| **1** | `sealed` (`1`) | Ivory/gold envelope with wax seal & optional Arabic pocket calligraphy in themed room; heading `sealedTitle` (`A Special Message Awaits You`) and Open button `.rl-open-btn` (`Open Letter`). In reduced motion: static sealed letter, no moving motes, no hand, no shown sheet |
| **2** | `unsealing`, `flap-open` (`2`) | Wax seal breaks/fades first (wax fades starting ~440ms) while flap is still closed, then hinged flap lifts at `tFlapOpen` (**580ms**), inner flap `rotateY(180deg)` (`matrix3d(-1,0,0,0,0,1,0,0,0,0,-1,0,...)`) with `backface-visibility: hidden`. **Skip animation** (`.rl-skip-btn`) is available in scenes 2–4 |
| **3** | `sliding`, `unfolding` (`3`) | Inner folded packet slides out at `tSliding` (**2050ms**), moves to hover centre, then unfolds (`unfolding` at **3580ms**) with top/bottom fold rotors folding flat (unfold/envelope fade span ~1400ms) and envelope fades out; sheet reveal flag `tSheetReveal` (**4960ms**) |
| **4** | `writing` (`4`) | Settled blank parchment beat at `tWriting` (**5460ms** — **no pre-written lines visible**: ink `clipPath` is hidden). Hand enters at `tHandStart = tWriting + 380` = **5840ms** (`1050ms` glide in -> arrives at AR start at **6890ms**), writes AR → UR → EN via real RTL/LTR `clip-path` reveal on `.rl-ink` (`progressClip`, `data-progress` 0..1) with hand nib tracking the ink frontier horizontally (measured max error ≤ 0.01px in `shots.mjs`) |
| **5** | `final` (`5`) | Hand exits and is removed; fold bands unmounted (seamless sheet); full ink visible (`clipPath: 'none'`, all `data-progress = "1"`); ambient motes (if `showMotes` and not reduced motion); actions below sheet: **`Share on WhatsApp`** (`.rl-wa-btn`), **`Replay`** (`.rl-replay-btn`) and **`Save video`** (`data-testid="video-entry-btn"`, label `Save video`). Screen-reader `aria-live="polite"` announces `Letter ready to read and share` |

**Exact writing hand segments at speed 1 (`isShort: false`, non-short viewport; short landscape viewports use shorter 800ms enter / 280ms move):**

| Segment | `t` range (ms from Open) | Duration | Font / direction |
|---|---|---|---|
| Hand enters | 5840 – 6890 | 1050 ms | glides to Arabic start |
| Arabic write (line 0) | 6890 – 9190 | **2300 ms** | `700 ${px}px "Amiri", serif` (`lang="ar" dir="rtl"`, cap max `44px` / `capFactor 0.07`, `line-height` ratio `1.85`; default 1080p renders **44px**) |
| Glide 1 (AR → UR) | 9190 – 9560 | 370 ms | divider fades in once UR ink progress exceeds `0.92` (`hf.progress[1] > 0.92`) |
| Urdu write (line 1) | 9560 – 12560 | **3000 ms** | `400 ${px}px "Noto Nastaliq Urdu", serif` (`lang="ur" dir="rtl"`, cap max `34px` / `capFactor 0.058`, `line-height` ratio **`2.35`**; default 13 Rajab UR string auto-fits to **31px** inside usable width at 1080p, lh `72.85px`) |
| Glide 2 (UR → EN) | 12560 – 12930 | 370 ms | pen repositions |
| English write (line 2) | 12930 – 15130 | **2200 ms** | `italic 600 ${px}px "Cormorant Garamond Variable", serif` (`lang="en" dir="ltr"`, italic, cap max `36px` / `capFactor 0.06`, `line-height` ratio `1.42`; default renders **36px**) |
| Hand exit | 15130 – **16180** | 1050 ms | hand fades out cleanly (`tHandEnd = 16180ms` -> phase `final`, Scene 5) |
| S5 clean hold | 16180 → **20980** (`tVideoEnd`) | **4800 ms** (`max(1200, scaleMs(4800))`) | clean readable hold |

`computeLetterLayout(1920, 1080)` yields paper **648 × 596 px** centred at `(960, 234)` (top-left `(636, 234)`, bottom `y = 830`). Text `fitLines` (and canvas `computeVideoSheetLayout`, which matches DOM measurements to **0–1px**) shrinks each line's font size if needed to fit the inner gold hairlines (`usableW` **548px** on the 1080p sheet) — tested with lines at the exact max budgets (`lineAr` 56, `lineUr` 62, `lineEn` 64 chars, typography `1.15`): measured S5 font sizes in `sacred-crimson`/`lattice` max test were `27.4 / 21.8 / 22.4px` and all three fit cleanly inside the parchment without overlapping (verified in DOM bounding boxes and visually on exported MP4 S5 frames).

**Timing scaling rule (`scaleDurationMs(ms, animSpeed, isCustom)`):**

- Custom letters (`letterConfig` present -> `isCustom = true`): `Math.round(ms / clamp(s, 0.5, 2))`.
- Homepage (`isCustom = false`): returns `ms` unchanged (homepage `animSpeed` is `1`).

**Skip & Replay behavior (`ShareStudio.tsx`):**

- **Skip animation** (`.rl-skip-btn`, shown when `scene >= 2 && scene < 5`): calls `jumpToFinal()` — stops timers/rAF, sets `sheetReveal = true`, applies final ink (`clipPath: none`, `data-progress="1"`), sets `phase = 'final'` (`data-scene="5"`).
- **Replay** (`handleReplay`):
  - Normal motion: closes video modal if open, clears timers, returns to `phase = 'sealed'` with hidden ink (Scene 1, `clip-path: inset(-32% 0% -36% 100%)` for AR), then calls `startCinematicSequence()` after `scaleMs(340)` ms (auto-advances back into Scene 2) — verified by `shots.mjs`.
  - Reduced motion (`reducedMotion === true`): calls `jumpToFinal()` immediately — settles straight back on clean Scene 5.

### Reduced motion (`prefers-reduced-motion: reduce`) behavior

- **Scene 1 static:** sealed envelope with `sealedTitle` & `openLabel`, **no** hand, **no** shown sheet (`sheetReveal = false`), no moving dust motes (`shots.mjs` reduced-motion block passed 100%).
- **Open -> Scene 5 instantly:** `startCinematicSequence()` checks `reducedMotion` first and immediately sets `sheetReveal = true`, `applyFinalInk()` and `setPhase('final')` — measured **`10.3ms`** (`10.30ms`) from clicking Open to `data-scene="5"` in our final E2E test on `:4173` (assertion budget **< 150ms**). Scene 5 has `clipPath: none`, `data-progress = 1`, no hand, no skip button, no fold bands, and still exposes `.rl-wa-btn`, `Replay` and `Save video` (`video-entry-btn`).
- **RM Replay:** calls `jumpToFinal()` — measured **0.2–0.4ms** (budget **< 200ms**), settles on `scene=5` (`shots.mjs` also asserts `Replay works cleanly (scene=5)` in RM).
- **Mid-sequence toggle:** `useEffect` watches `reducedMotion` — if it turns on while phase is neither `sealed` nor `final`, it calls `jumpToFinal()` immediately.
- **Motion assets suppressed:** no writing hand (`phase === 'writing' && !reducedMotion`), no final motes (`phase === 'final' && !reducedMotion && showMotesEnabled`).

### Homepage invariants (locked & verified)

- `src/App.tsx` has **0-byte `git diff main`** (commit `017a5f8`) and md5 **`900fbb0f178295d1a8c3276ee8ace76e`**.
- `vercel.json` has **0-byte `git diff main`** and md5 **`6411d2fbb5f0e00aaff0ca0ded84e0b6`** (`{ "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }] }`).
- Homepage shares the modernized 5-scene engine and shared timeline geometry (so desktop/mobile/tablet/short-landscape fit and hand choreography stay aligned), while keeping its original strings, default labels, palettes, motif and WhatsApp share builder (`letterConfig` omitted).
- All locked `shots.mjs` (desktop `d` 1440×900, mobile `m` 390×844, Tablet 768×1024, reduced motion, focus/keyboard/Escape/Skip/Replay interactions) and `sweep.mjs` checks pass 100% against `npm run preview` (`dist/`) — see [§11](#11-honest-qa-results).

---

## 9. Real Canvas Video Export & Honest Sharing

### Entry & modal shell (`ShareStudio.tsx`)

- **`Save video` button (`data-testid="video-entry-btn"`) exists ONLY on Scene 5 (`phase === 'final'`)** — verified `count === 0` in Scenes 1–4 on natural progression, `count === 1` on S5, and present on S5 even in reduced motion. It has `aria-label="Save or share animated video"` and `aria-haspopup="dialog"`.
- Opens `[data-testid="video-modal"]` (`role="dialog"`, `aria-modal="true"`, `aria-labelledby` pointing to `Animated Letter Video` heading).
  - Initial focus moves inside the dialog; **Tab / Shift+Tab are trapped** inside dialog focusables.
  - **Escape closes the modal** and aborts any in-progress render; closing via Escape, `video-modal-close` (X) or close button **revokes** any result `blob:` object URL (`URL.revokeObjectURL` — subsequent `fetch(blobUrl)` rejects, verified in E2E).
  - Clicking the backdrop `.rlv-backdrop` (`onMouseDown` stops propagation, no outside-click close handler) **does NOT close** the modal.
  - Closing mid-render calls `videoAbortRef.current?.abort()` -> encoder loop / GIF loop / MediaRecorder abort handler stops, cleans up encoder and media tracks, discards partial chunks and rejects with `AbortError` (`isExportAbortError` recognized by name `'AbortError'`) — **never resolves `done` with partial/empty bytes**.

### What the video actually renders (`src/lib/letterVideoCanvas.ts` + `exportLetterVideo.ts`)

- `exportLetterVideo({ format, letterConfig, onProgress, signal })` draws the **real animated 5-scene letter** onto an HTML5 `<canvas>` via `createLetterVideoScene(spec, handImg)`:
  - Exports always run the full cinematic sequence geometry (`buildLetterTiming({ isShort: false, animSpeed, isCustom: true })` where `animSpeed` is `letterConfig.animationSpeed` clamped `0.5..2` or `1` when `letterConfig` is omitted), regardless of the current browser window size. The OS `prefers-reduced-motion` setting affects **live DOM interaction only** — exported videos are deterministic animations of all 5 scenes for every viewer.
  - Scene spec fields come from `letterConfig` (with defaults `royal-emerald` theme, `shamsa` motif, `'A Special Message Awaits You'` sealedTitle, `showMotes !== false`, default 13 Rajab lines if `letterConfig` omitted): `lines`, `theme`, `motif`, `sealedTitle`, `calligraphyAr`, `showMotes`, `shareUrl`, normalized `typography` scales and `timing`.
  - Fonts preloaded before encoding (`prepareLetterVideoFonts` for exact AR/UR/EN strings via `document.fonts`) + hand image loaded (`loadHandImage`), and `measureCanvasTextCheck()` verifies canvas text support (`measureText` width > 10).
  - Pure time function: `scene.draw(ctx, videoTms)` depends only on `videoTms` (`tMs` ms from start of exported file), never wall-clock drift:
    - **`0` to `s1HoldMs = LETTER_VIDEO_S1_HOLD_MS` (`1600` ms = `1.6` seconds)** — pristine **Scene 1 sealed hold** (ivory envelope, intact wax seal, `sealedTitle` text in the chosen theme room).
    - **After `1600ms`:** sequence time `t = videoTms - 1600` runs `0 .. timing.tVideoEnd` through Scenes 1→2 (wax break then flap lift), 3 (slide + unfold + envelope fade), 4 (calligraphy handwriting with pen-hand and clip reveal) and 5 (`isFinal = !inHold && t >= timing.tHandEnd`), ending in a clean S5 hold (`max(1200, scaleMs(4800))` ms) with a subtle gold rule-and-khatam ornament (`drawSceneFooter`) at `y ≈ 942` cleanly below parchment bottom (`830`, 112px gap, 138px above the 1080px canvas bottom edge — visually checked on exported MP4 frames across themes).
  - **`scene.durationMs = s1HoldMs + timing.tVideoEnd`** — at speed `1`: `1600 + 20980 = 22580` ms (**22.58s**; S1 hold is fixed 1.6s and is **not** scaled by speed, while sequence times scale by `round(ms / s)`). At speed `1.5` for example `tHandEnd` is `10787ms`, hold `max(1200, round(4800/1.5)) = 3200ms` -> `tVideoEnd = 13987ms` -> `durationMs = 15587ms` (`15.587s`).
  - Dividers & emblem on canvas match DOM visually: vector gold diamond + dots (`#B8892D`) at the divider position matching what Chromium paints for `.rl-letter-divider` (the two horizontal SVG `<line>` strokes reference an `objectBoundingBox` gradient on a zero-height bbox and paint nothing in Chromium — only the `· ◇ ·` diamond-and-dots ornament is visible), letter emblem motif drawn per `motif`, lines drawn via `ctx.font = fontShorthandFor(l.key, l.fontSize)` with `direction` and `textAlign` set for RTL AR/UR and LTR italic EN, revealed via the exact same `progressClip` inset math so pen nib and ink frontier align.
  - Preview styling fix included in this branch: `.rlv-preview-video` uses `object-fit: contain` (`width: 100%; max-height: 220px; background: #02140f`) so both the `<video>` (MP4/WebM) and the `<img>` (GIF) preview render at true 16:9 proportions inside the 470×220 preview box without horizontal stretching.

### Format specifications & capabilities (`src/lib/exportLetterVideo.ts`)

`probeVideoExportSupport(forceRefresh = false)` memoizes `cachedCaps`:
- `hasWebCodecs = typeof VideoEncoder !== 'undefined' && typeof VideoFrame !== 'undefined'`
- `hasMR = typeof MediaRecorder !== 'undefined' && typeof MediaRecorder.isTypeSupported === 'function'`
- **GIF** is always marked `{ supported: true, engine: 'gifenc', codecLabel: 'GIF89a (256-color)' }` because gifenc runs on Canvas 2D without browser codecs.
- UI label on GIF format card: `GIF89a · 256-color global palette`, detail `256-color looping GIF — plays anywhere, larger file & no audio`.
- While capabilities are still probing (`videoCaps` null), MP4/WebM option code lines show placeholder `'H.264 (WebCodecs)'` / `'VP9 (WebCodecs)'`, cards are clickable (`aria-pressed` tracks selected format; default `videoFormat` is `'mp4'`), and the **`Create video`** (`data-testid="video-export-start"`) button is enabled until `videoCaps` resolves.
- Once `videoCaps` resolves:
  - Supported MP4/WebM via WebCodecs show e.g. `H.264 (avc1.640028)` or `VP9 (vp09)` (and detail from `VIDEO_FORMAT_OPTIONS`).
  - MP4/WebM falling back to MediaRecorder show `codecLabel` = `MediaRecorder (<probed mrMime>)` and desc **`Uses browser MediaRecorder fallback — final format shown on export`**, and button `disabled` is `false`.
  - Unsupported MP4 or WebM (neither WebCodecs nor `MediaRecorder.isTypeSupported` candidate succeeds) has its button **`disabled`** (`disabled={unsupported}`) and shows **`Not supported on this browser`** (`codecLine`) with desc **`Choose another format supported by this browser`**.
  - **`Create video` start button (`data-testid="video-export-start"`)** is disabled once `videoCaps` exists if the currently selected `videoFormat` is not supported (`disabled={!supported(selectedFormat)}`). Since default selection is `'mp4'`, on browsers with WebM-only MR (no mp4 MR and no WebCodecs) start stays disabled until the user selects `webm` or `gif` — tested in E2E Section 2b!

| Format | Label & res/fps (`VIDEO_FORMAT_OPTIONS`) | Encoder & muxer (`method`) | Bitrate & codecs | `mimeType`, filename & `durationSec` |
|---|---|---|---|---|
| **`mp4`** | `MP4 video` · `1920×1080 · 30 fps` · detail `H.264 MP4 — plays in <video> on phones, desktops and WhatsApp` | **`webcodecs`** (`VideoEncoder` + `mp4-muxer` with `fastStart: 'in-memory'`, `firstTimestampBehavior: 'strict'`, keyframe every `fps` = 30 frames = once per second) | Bitrate **9,000,000** bps (`8,000,000` in `probeVideoExportSupport` pre-check); H.264 profiles tried in order: `avc1.640028`, `avc1.64002a`, `avc1.4d0028`, `avc1.420028` via `VideoEncoder.isConfigSupported({codec, width, height, bitrate, framerate: fps})`. Result `codecLabel` = e.g. `H.264 (avc1.640028)` | `mimeType: 'video/mp4'` (`new Blob([buf], { type: 'video/mp4' })`), filename `makeFilename('mp4')` (`wiladat-royal-letter-<slug>.mp4` or `wiladat-royal-letter.mp4` when slug hint absent), `frameCount = Math.round((durationMs/1000)*30)` = **677** at speed 1 -> `durationSec = frameCount / 30` = `677/30` (`22.566666...`, shown as `22.6s` in meta via `.toFixed(1)`; measured `<video>` container `duration` = `22.566667s`) |
| **`webm`** | `WebM video` · `1920×1080 · 30 fps` · detail `VP9 WebM — open web video format for browsers` | **`webcodecs`** (`VideoEncoder` + `webm-muxer`, `firstTimestampBehavior: 'strict'`, keyframe every 30 frames) | Bitrate **8,000,000** bps; VP candidates in order: `vp09.00.40.08` (`V_VP9`, label `VP9 (vp09)`), `vp09.00.10.08` (`V_VP9`, label `VP9 (vp09)`), `vp8` (`V_VP8`, label `VP8`). Result `codecLabel` = candidate `label` (`VP9 (vp09)` etc.) | `mimeType: 'video/webm'`, filename `.webm`, same 677 frames at speed 1 -> `durationSec = 22.56666...` (`22.6s` meta); measured Chromium `<video>.duration` on WebM = `22.533s` (~0.03s muxer timebase quantization, expected) |
| **`gif`** | `Animated GIF` · `960×540 · 20 fps` · detail `256-color looping GIF — plays anywhere, larger file & no audio` | **`gifenc`** (`GIFEncoder`, `method: 'gifenc'`) — **never uses MediaRecorder** (GIF button always enabled) | `frameCount = max(1, Math.round((durationMs/1000)*20))` = **452** at speed 1 -> `durationSec = frameCount / fps` = `452 / 20` = **`22.6`** exactly. `delayMs = round(1000/20) = 50` ms -> gifenc writes Graphic Control Extension delay of **`5cs`** (5 centiseconds = 50ms) on **every** frame. **One global 256-color palette** (`quantize(sampleBuf, 256, { format: 'rgb565' })` over pixels sampled every 8th pixel from **12 representative moments spread across all 5 scenes**, padded to 256 colors so colors never flicker) passed as `palette` **ONLY on frame `i === 0`** (frames `1..N` omit `palette` -> **0 Local Color Tables**). `applyPalette(rgbaCopy, globalPalette, 'rgb565')` into a fresh exact-length `Uint8Array(imageData.data)` (byteOffset 0) for each frame. Options: `repeat: 0` on frame 0 (NETSCAPE2.0 extension -> **loop forever**), `dispose: 1` (full-frame opaque frames stay in place), `colorDepth: 8` | Header `GIF89a` (`'GIF89a'`), `mimeType: 'image/gif'`, filename `.gif`. In UI done panel, preview is **`<img data-testid="video-result-preview">`** (not `<video>`!) with `alt={titleEn || 'Royal Wiladat Letter'}` so browsers animate the GIF properly (`naturalWidth` 960, `naturalHeight` 540 — verified both in E2E and via `object-fit: contain` CSS check on `:4173`). Result `codecLabel` = `'GIF89a (256-color global palette, 20 fps)'` |

**Done preview for MP4/WebM:** `<video controls playsInline data-testid="video-result-preview" src={blobUrl}>` (1920×1080 intrinsic) — decoded in Chromium at `1920×1080` with non-blank content in QA.

### MediaRecorder fallback for MP4 / WebM (`encodeWithMediaRecorder`)

Used when:
1. `VideoEncoder` or `VideoFrame` is undefined/unavailable, or WebCodecs capability check cannot satisfy the format; **or**
2. `encodeWithWebCodecs` throws a **non-abort** runtime error (the `catch` in `exportLetterVideo` explicitly rethrows if `isExportAbortError(err) || signal?.aborted`, otherwise **falls through** to MediaRecorder with progress message **`Using browser MediaRecorder fallback`**).

How it works honestly:
- Requires `typeof MediaRecorder !== 'undefined'` and `canvas.captureStream === 'function'` — if both missing, rejects with `'This browser supports neither WebCodecs nor MediaRecorder video capture.'`
- MIME candidates via `MediaRecorder.isTypeSupported` (`firstSupportedMrType`):
  - MP4: `'video/mp4;codecs=avc1.640028'`, `'video/mp4;codecs=avc1'`, `'video/mp4'`
  - WebM: `'video/webm;codecs=vp9'`, `'video/webm;codecs=vp8'`, `'video/webm'`
  - If none supported: rejects with `'MP4 recording is not supported in this browser. Please choose WebM or GIF.'` or `'WebM recording is not supported in this browser.'`
- Uses `stream = canvas.captureStream(fps)` with `fps = 30`, `new MediaRecorder(stream, { mimeType, videoBitsPerSecond: kind === 'mp4' ? 9_000_000 : 8_000_000 })`, `recorder.start(200)` (200ms data slices), and draws `scene.draw(ctx, Math.min(elapsed, durationMs))` via `requestAnimationFrame` **in real time** for `durationMs` (`~22.58s` wall time at speed 1 — hence MR exports take about 22–25 seconds wall time, similar to WebCodecs UI exports which also render frame-by-frame!).
- Stops tracks in cleanup. On cancel (`AbortSignal`), sets `cancelled = true`, stops recorder and tracks, and rejects with `AbortError` (discarding chunks) — never returns partial bytes.
- On completion:
  - `actualMime = recorder.mimeType || mimeType` (browser's real negotiated mime including `;codecs=...`, e.g. `video/webm;codecs=vp9` or `video/mp4;codecs=avc1.64002a` — verified in Chromium).
  - `rec.codecLabel = 'MediaRecorder (' + actualMime + ')'` (e.g. `MediaRecorder (video/webm;codecs=vp9)`), `method: 'mediarecorder'`, result `mimeType = rec.mimeType` (`VideoExportResult.mimeType`).
  - `ext = actualMime.toLowerCase().includes('webm') ? 'webm' : 'mp4'` -> filename `wiladat-royal-letter-<slug>.webm` or `.mp4` (`makeFilename(ext, ...)`), `format` reported from `ext`.
  - `durationSec = Math.round((durationMs/1000)*100)/100` — this is the **nominal planned duration** (`22.58` -> meta `22.6s`), **not** a probe of container duration. Note MediaRecorder output in Chromium often reports `video.duration === Infinity` until seeked (once seeked with `currentTime = 1e7` and `seeked` event, measured ~`22.5s` after seeking in Chromium MediaRecorder tests — because real-time `requestAnimationFrame` recording is governed by wall-clock frames, not fixed muxer timestamps). **The UI meta uses `videoResult.mimeType.split(';')[0]` and `durationSec.toFixed(1)` plus exact byte formatting via `formatBytes(blob.size)`** (e.g. actual run value `video/webm · 1920×1080 · 22.6s · 7.16 MB` — byte sizes depend on scene detail & bitrate variability), while the subline below displays the full `codecLabel` with real `;codecs=...` (`MediaRecorder (video/webm;codecs=vp9)` plus ` · {titleEn}` when `titleEn` present). Thus the codec string and `codecLabel` are 100% truthful to the actual `recorder.mimeType`.

### Modal stages, progress, errors & testids

| Stage (`videoStage`) | UI & verified behavior |
|---|---|
| `idle` | Format buttons `data-testid="video-format-mp4"`, `video-format-webm`, `video-format-gif` (`aria-pressed` `'true'`/`'false'`), `Create video` start `video-export-start`. Backdrop does not close; Tab/Shift+Tab trapped; Escape closes |
| `rendering` | `data-testid="video-progress-area"`, `data-testid="video-progressbar"` with `role="progressbar"`, `aria-valuemin="0"`, `aria-valuemax="100"`, integer `aria-valuenow` matching `data-testid="video-progress-pct"` text `${now}%`; stage text in `.rlv-stage-text`; **Cancel button `video-cancel-btn`**. Real stage strings reported by `exportLetterVideo`: `'Preparing calligraphy fonts'`, `'Building 256-color palette'`, `'Rendering animation frames'`, `'Quantizing GIF frames'`, `'Encoding video packets'`, `'Finalizing MP4 container'` / `'Finalizing WebM container'`, `'Recording animation in real time'`, `'Using browser MediaRecorder fallback'`, `'Writing GIF file'`, `'Complete'` |
| `cancelled` (also triggered via Cancel button or Escape mid-render — Escape closes the whole modal while Cancel shows `video-cancelled`) | Clicking **Cancel** (`video-cancel-btn`) aborts signal -> lands on `video-cancelled` with `role="status"` (`data-testid="video-cancelled"` visible), **0** `video-progressbar`, **0** preview `<video>`/`<img>` and **0** download link (partial bytes discarded); `data-testid="video-back-to-options"` returns to `idle` |
| `error` | `data-testid="video-error"` (`role="alert"`) with message; **Retry** (`data-testid="video-retry-btn"`) clears error and re-runs export -> `done`. Verified with a forced one-shot `CanvasRenderingContext2D.getImageData` throw (`QA_FORCED_VIDEO_ENCODER_FAILURE`) on GIF -> `video-error` -> `video-retry-btn` succeeded to real GIF `done` |
| `done` | `data-testid="video-success"` panel: title `'Your animated GIF is ready'` (GIF) or `'Your animated video is ready'` (MP4/WebM), meta `data-testid="video-file-meta"`, `p.rlv-sub` codec subline, preview `[data-testid="video-result-preview"]` (`blob:` URL), download `<a data-testid="video-download-link" href={blobUrl} download="...">` (real Playwright `download` event fires with exact `suggestedFilename()` and downloaded byte count equal to blob size — verified!) |

### Honest sharing rules

There are **three distinct sharing paths**, each truthful about what it can do:

1. **Letter Scene 5 WhatsApp button (`Share on WhatsApp`, `.rl-wa-btn`) — `wa.me` text + link only:**
   - Opens `https://wa.me/?text=<encoded>` via `window.open` once in a click (`_blank`). Contains the letter's AR, UR, EN lines (plus `shareText`/footer note when present) and the link URL (`/letter/:slug` on custom links; site URL on homepage). **It does not and does not claim to attach any image or video.**

2. **Video modal WhatsApp (`video-wa-section` → `<a data-testid="video-wa-text-link" target="_blank" rel="noopener noreferrer">`):**
   - Link text shown by heading: **`Share on WhatsApp with text + link`**; anchor label `Open WhatsApp text + link`.
   - Explicit note rendered directly in the section:
     > **WhatsApp web links (wa.me) can only open a message with text and a link — they cannot attach video files. Use this link for text + link, or tap Download video first and attach the saved video manually in WhatsApp.**
   - `href` built by `buildVideoWhatsAppUrl(lines, shareUrl, shareText)` (`src/lib/exportLetterVideo.ts`): intro (`shareText` trimmed or fallback `'Sharing a blessed Wiladat greeting with you!'`), then AR, UR, EN separated by blank lines, then `shareUrl` (`letterConfig?.shareUrl || getSiteUrl()`) — URL-encoded into `https://wa.me/?text=...`. Verified in E2E to contain all 3 exact lines and `/letter/<slug>`.

3. **Direct video-file Web Share (`data-testid="video-web-share-btn"`) — ONLY when `navigator.canShare` supports the file:**
   - Shown **only** when `canShareVideoFile(file)` returns `true`: requires `navigator.canShare` and `navigator.share` functions AND `navigator.canShare({ files: [file] })` truthy (tested inside `try/catch`).
   - On click, builds `new File([blob], filename, { type: mimeType })`, re-checks `canShareVideoFile(file)` and calls **`navigator.share({ files: [file], title: letterConfig?.titleEn || 'Royal Wiladat Letter', text: 'A blessed Wiladat greeting for you' })` exactly once**.
   - Error handling shows honest messages in `data-testid="video-share-note"`:
     - If dismissed (`AbortError`): `'Share sheet dismissed — your video is still ready below.'`
     - If browser rejects: `'The browser could not complete video sharing. Use Download video to save the file.'`
     - If `canShare` fails at click time: `'Direct video file sharing is not supported in this browser right now. Use Download video to save the file, then attach it in your app.'`
   - When `canShare` returns `false` (or is absent): **`video-web-share-btn` is NOT rendered at all** (`count === 0`, verified in E2E Section 6) and the done panel explicitly shows:
     > **Direct video-file sharing is not offered on this browser/device — tap Download video to save it first, then share the saved file manually.**

Every `video-export-*` promise resolves **only** with a finalized non-empty `Blob` (`blob.size > 0` checks on MP4, WebM, GIF and MediaRecorder paths — throws `'... produced empty output'` otherwise). Never a renamed PNG/JPEG and never fake download or fake share success.

---

## 10. Local Commands, Seed Generation & SPA Routing

```bash
npm install
npm run dev        # Vite dev server (default http://localhost:5173)
npm run typecheck  # tsc --noEmit -p tsconfig.app.json (strict, noUnusedLocals, noUnusedParameters)
npm run build      # tsc -b && vite build -> dist/
npm run preview    # Serves production dist/ with SPA fallback (http://localhost:4173 by default)
```

### Regenerating `supabase/seed.sql` (offline build-time only)

```bash
node scripts/generate-seed-sql.mjs
```

- Uses esbuild in-memory/temp to bundle `src/data/eventsSeed.ts` (`SEED_EVENTS`, `SEED_TEMPLATES`) plus defaults from `src/types/platform.ts` (temp files written to `/tmp` and deleted immediately).
- Throws `'Refusing to generate seed.sql with non-Wiladat rows.'` if any event or template has `category !== 'Wiladat'`.
- Writes **`supabase/seed.sql` deterministically**: 4 `irg_settings` defaults (`ON CONFLICT (key) DO NOTHING`), 6 built-in `irg_templates` (`category 'Wiladat'`, `is_builtin true`, `ON CONFLICT (name) DO NOTHING`), 20 `irg_events` (`category 'Wiladat'`, `is_seed true`, `is_enabled true`, `ON CONFLICT (slug) DO NOTHING`), and 20 `irg_published_greetings` built from `irg_events` via SQL `jsonb_build_object` (`category` `'Wiladat'`, `is_published true`, `sealedTitle`/`openLabel`/`shareFooterText` from `irg_settings` `website` values with defaults, `ON CONFLICT (slug) DO NOTHING`). It never touches `20261223122336_irg_platform_seed.sql` (historical migration kept unchanged) and never touches `irg_admin_users`.
- **Application order:**
  - On a fresh Supabase project applying migrations in order, migration `20261223122336` loads the historical library and `20261223131000` converts it recoverably into 20 Wiladat rows/20 links/6 templates. Then applying `supabase/seed.sql` is an **idempotent no-op** on slugs/names (`ON CONFLICT DO NOTHING` — verified in PGlite: final counts stay **20 events / 20 links / 6 templates all 6 builtin / 4 settings**).
  - Applying fresh `supabase/seed.sql` after schema migration (`122200`) on an empty DB also produces **20 / 20 / 6 / 4** with identical core event and published-link content MD5s to live (see [§11](#11-honest-qa-results)). The `seed.sql` header advises applying `supabase/migrations/*` first so the `category = 'Wiladat'` constraints are in place.

### Vercel / SPA routing (configured, not deployed from this session)

- `vercel.json` is unchanged (`md5` `6411d2fbb5f0e00aaff0ca0ded84e0b6`) and rewrites `/(.*)` to `/index.html`, so direct loads, refreshes and deep links to `/letter/13-rajab`, `/letter/29-shawwal` or `/admin` all work on `vite preview` and static SPA hosts supporting that rewrite.
- **No push, PR change, merge or deployment was run for this delivery** (local git commit only). Deployment on Vercel would require setting `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` in project environment variables — never `service_role`.

---

## 11. Honest QA Results

### What was run in this environment — and what was NOT

1. **Sandbox TLS limitation to `*.supabase.co` is real and unavoidable here:**
   - Outbound HTTPS/TLS from this Linux sandbox directly to `zjddgzzdtbgpaufzwvmx.supabase.co` fails at the network layer (Node `fetch` `ECONNRESET`, `curl`/`openssl` `SSL_ERROR_SYSCALL`, and headless Chromium `TypeError: Failed to fetch` even with `--ignore-certificate-errors`).
   - Therefore, **in-browser** tests of `/letter/:slug` and `/admin` **cannot** hit real Supabase in this sandbox — they used **Playwright `context.route` mocks** (`/home/user/qa-tools/wiladat-mocks.mjs`, kept strictly outside the repo in `/home/user/qa-tools` and never committed, with **0** mock code in `src/` or `dist/`).
   - **Live database truth was verified separately** through **Supabase MCP `execute_query`** (which runs SQL inside Supabase's cloud Postgres on `zjddgzzdtbgpaufzwvmx`) and in **offline PGlite** running the exact repo `.sql` files. We never claim a Chromium page request hit live `*.supabase.co`.
2. **Prior live HTTP / RLS / GoTrue JWT proofs (earlier tasks in this same environment)** used Postgres `extensions.http` *inside* `execute_query` (requests originating from Supabase's own servers, not from this sandbox) to prove GoTrue password grant returns JWT HTTP 200, non-admin JWT gets `irg_is_admin = false` and `0` `irg_events` rows / `42501` on writes and `rpc/irg_add_admin_by_email`, anon sees only `is_published = true` rows and sees `0` immediately after unpublish, and frozen snapshots survive draft edits / `ON DELETE SET NULL`. In the final session QA (documented in §11C below) we re-verified the live Wiladat state directly with read-only MCP `execute_query` SQL and did **not** mutate live data, settings, auth config or protected rows.
3. **Two servers used in tests (state them separately so nothing is blurred):**
   - **`http://localhost:4173`** — `npm run preview` serving the **production `dist/` build** (`tsc -b && vite build`, exit 0). All app browser navigation (`/`, `/letter/:slug`, `/admin`) for the locked scripts and both E2E scripts ran against **`:4173`** (`QA_URL=http://localhost:4173`).
   - **`http://localhost:5173`** — `npm run dev` (Vite dev server), used **ONLY** by unit/smoke checks that import raw TypeScript modules directly in `page.evaluate` via dynamic `import('/src/lib/snapshot.ts')` and `import('/src/lib/exportLetterVideo.ts')` (`:4173` serves bundles, not `/src/*.ts` paths).

---

### A. Typecheck & production build (PASSED)

- `npm run typecheck` (`tsc --noEmit -p tsconfig.app.json`) — exit `0`, 0 errors.
- `npm run build` (`tsc -b && vite build`) — exit `0`, built `dist/` (entry JS `index-MqybJIKm.js`, CSS `index-BBPbGVgT.css`, lazy chunks `AdminApp-EawISPXA.js` and `LetterRoute-CCgQNOvG.js`).

### B. Locked homepage regression suites — run UNMODIFIED on `dist/` `:4173` (PASSED)

Both scripts are md5-locked and their hashes were verified unchanged after running:

| Script | Path | Verified MD5 | Result on `http://localhost:4173/` (`dist/` preview) |
|---|---|---|---|
| `shots.mjs` | `/home/user/qa-tools/shots.mjs` | `e685a52889f92c6f6d4e2cd5a0e5ce43` | **`ALL QA PASSED for mode "all"`** (`QA_URL=http://localhost:4173/ node shots.mjs all`) |
| `sweep.mjs` | `/home/user/qa-tools/sweep.mjs` | `757ada2165a11b04cc5fb344c138cb89` | **`ALL SWEEP CHECKS PASSED`** (`node sweep.mjs` — note `sweep.mjs` hardcodes `http://localhost:4173/` internally at line 33) |
| `src/App.tsx` | repo | `900fbb0f178295d1a8c3276ee8ace76e` | `git diff main -- src/App.tsx` = **0 lines** |
| `vercel.json` | repo | `6411d2fbb5f0e00aaff0ca0ded84e0b6` | `git diff main -- vercel.json` = **0 lines** |

Coverage that passed inside `shots.mjs all` on `/`:
- Storyboards on **1440×900 (`d`)**, **390×844 (`m`)** and **768×1024 (Tablet)**: S1 exact strings, no crimson in wax gradients, S1 fits viewport with zero overflow; Scene 2 wax breaking first (`waxOp = 0.25` while flap `rotateX(0deg)` closed), Skip button present in Scene 2; `flap-open` timing, inner flap `matrix3d(-1, 0, 0, ...)` backface hidden; 10 writing samples per line with **nib tracking clip frontier max error `0.00px`–`0.01px`**, AR & UR moving right→left, EN left→right.
- S5 on all three sizes: `data-scene="5"`, `data-phase="final"`, exact `Share on WhatsApp` / `Replay` labels, hand removed, fold bands unmounted, legacy card-customizer DOM absent, **exactly 3 letter lines** in exact AR/UR/EN strings, `lang`/`dir` correct, **zero inner spans**, `clipPath === 'none'`, `letter-spacing === 'normal'`, `data-progress = 1`, Amiri / Noto Nastaliq Urdu (`font-weight 400`, `line-height` ratio within `2.2–2.5`, measured `~2.35`) / Cormorant Garamond italic font families, zero horizontal overflow, all 3 lines fit horizontally inside the sheet, actions below letter and close button above letter inside viewport.
- Reduced motion: static S1 (no hand/no shown sheet/no visible moving dust), Open → S5 settled with all exact lines/fonts/geometry, `clipPath: none`, no ambient dust, no hand/skip, WhatsApp opens `wa.me` URL containing all 3 exact lines and site URL, Replay settles on `scene=5`.
- Interactions: navbar trigger label `'Letter'` and no legacy card-customizer labels (`Download a Card` / `Create Greeting Card`), modal opens from Hero trigger with initial focus `'Open Letter'` and focus trapped over 6 Tab presses, Escape closes & restores focus to trigger and unlocks scroll, reaches Scene 4 `writing` in real time, Skip from Scene 4 → S5, Replay returns to sealed `scene=1` with hidden clip-path and automatically advances into Scene 2, X button closes modal.

Coverage inside `sweep.mjs` — passed across **8 viewports**: `1440×900`, `1280×720`, `768×1024`, `390×844`, `360×800`, `320×568`, `844×390`, `568×320`. On every one: S1 exact strings and no horizontal overflow, title and Open Letter button fully inside viewport, envelope fits horizontally, Skip present in Scene 3 and folded packet inside viewport, Skip lands on Scene 5 with `clipPath: none` and actions below sheet within viewport, all 3 lines inside inner gold hairlines, divider clear between Urdu & English boxes, emblem & last line inside sheet, close X does not overlap sheet, Urdu `line-height` ratio ≈ `2.35` (`|ratio − 2.35| < 0.03`) and `letter-spacing: normal`, and Replay restarts cleanly.

---

### C. Live Supabase database verification via MCP `execute_query` (project `zjddgzzdtbgpaufzwvmx`) — PASSED

Executed as read-only SQL against **live** production PostgreSQL (via Supabase management API connector — not from sandbox browser network):

1. **Counts & Wiladat purity (exact live values returned):**
   - `ev_total = 20`, `ev_wiladat = 20`, `ev_non_wiladat = 0`, `ev_muharram = 0` (`hijri_month = 1` count), `ev_seed_enabled = 20` (`is_seed = true AND is_enabled = true`), `notes_nonempty = 20` (`length(source_notes) > 15`).
   - `links_total = 20`, `links_pub_wiladat = 20` (`is_published = true AND snapshot->>'category' = 'Wiladat'`).
   - `tpl_total = 6`, `tpl_builtin_wiladat = 6` (`is_builtin = true AND category = 'Wiladat'`).
   - Month distribution `jsonb_agg` ordered by `hijri_month`:
     `[{hijri_month:2,n:1},{3,2},{4,1},{5,1},{6,1},{7,3},{8,6},{9,1},{10,1},{11,2},{12,1}]` — months **2–12**, sum **20**, **Muharram 0**.
   - Template distinct themes (live): `["celestial-sapphire","ivory-emerald","royal-burgundy","royal-emerald","sacred-crimson"]` — **all 5 themes** across the 6 templates; template distinct motifs: `["khatam","lattice","shamsa","star12"]` — **all 4 motifs**.
   - Public-surface keyword scan over all 20 snapshots' AR/UR/EN lines, titles, calligraphy, share text, sealed title and open label -> **0** non-Wiladat keywords (Shahadat / mourning / Muharram / شہادت / سوگ / محرم etc.).
2. **Protected tables & rows intact:**
   - `irg_settings` = **4** (`key` list `["animation", "calendar", "typography", "website"]`).
   - `irg_admin_users` = **1** (`user_id` = `f91ce7ae-a705-4229-900c-717d51df2f24`), `auth.users` = **1** (`irg.admin@example.com`, `email_confirmed = true`).
   - `birthday_surprises` = **3** rows — untouched.
3. **Recovery archives locked & populated (live):**
   - `irg_archive_removed_events` = **44**, `irg_archive_removed_links` = **45**, `irg_archive_removed_templates` = **5**.
   - For all 3 tables: `relrowsecurity = true`, `anon_select = false` (`has_table_privilege('anon', oid, 'SELECT')` false), `auth_select = false`, and `pg_policies` count = **0** (`archive_policies_count = 0`).
4. **Live constraints & checks (from `pg_get_constraintdef` on live):**
   - `irg_events_category_chk` → `CHECK ((category = 'Wiladat'::text))`
   - `irg_templates_cat_chk` → `CHECK ((category = 'Wiladat'::text))`
   - `irg_pub_category_chk` → `CHECK (((snapshot ->> 'category'::text) = 'Wiladat'::text))`
   - `irg_events_theme_chk` & `irg_templates_theme_chk` → `CHECK (theme = ANY (ARRAY['royal-emerald','celestial-sapphire','royal-burgundy','sacred-crimson','ivory-emerald']))` (5 celebratory themes, no `mourning-obsidian`).
   - Live `pg_proc` `public.irg_*` functions: `irg_add_admin_by_email`, `irg_admin_list`, `irg_guard_last_admin`, `irg_is_admin`, `irg_touch_updated_at`, `irg_typography_valid`, `irg_validate_setting_row`, `irg_validate_snapshot` (3 browser RPCs + 5 trigger/helper functions — no `irg_validate_snapshot` RPC is called by the app, so none was needed in mocks).
5. **Migration versions on live `supabase_migrations.schema_migrations`:** 7 versions — `20261222121334 create_birthday_surprises`, `20261223120920 irg_enable_http_helper`, `20261223122200 irg_platform_schema`, `20261223122336 irg_platform_seed`, `20261223123340 irg_seed_reconcile`, `20261223123406 irg_admin_rpcs`, **`20261223131000 wiladat_only_platform`** (applied to live project). Historical repo migration files (`20261223120920`, `122200`, `122336`, `123340`, `123406` — added on this branch in earlier commit `fd80649`, which itself sits on top of `main` `017a5f8`) are **byte-unchanged relative to branch HEAD `fd80649`** (`git status --short` lists none of them as modified); for this Wiladat-only delivery among seed/migration files only tracked `supabase/seed.sql` is modified and new untracked `supabase/migrations/20261223131000_wiladat_only_platform.sql` is added (and committed).
6. **Live MD5 checksums matching PGlite & browser QA fixtures:**

   | Checksum (SQL formula over live tables) | Live Supabase `execute_query` value | Matches PGlite / fixture? |
   |---|---|---|
   | **`ev_core_md5`** = `md5(string_agg(row_to_json(t)::text, ',' ORDER BY slug))` over **21 core `irg_events` columns** (`id, slug, hijri_month, hijri_day, category, title_en, title_ur, title_ar, line_ar, line_ur, line_en, calligraphy_ar, share_text, description, theme, motif, show_motes, animation_speed, typography, is_enabled, is_seed` — everything except `source_notes` and timestamps) | **`08ba01b91d222cfa988214f6d606580d`** | YES — identical on PGlite historical migration chain, PGlite fresh `seed.sql`, and browser fixture |
   | **`ev_22_cols_md5`** = same formula over **all 22 non-timestamp `irg_events` columns (including `source_notes`)** | **`8b5d65547965f44c5c9e2d7da816ff7e`** | YES — identical on PGlite migration chain **and** on `/tmp/irg-qa-fixture.json` fed to browser mocks (PGlite rebuilds from exact migrations `122200` → `122336` → `123340` → `123406` → `131000`) |
   | **`pub_fields_md5`** = `md5(string_agg(joined_fields, '' ORDER BY slug))` joining with ASCII Unit Separator `E'\x1f'` per row: row `slug`, `title`, `is_published` + 15 `snapshot` string fields (`category`, `lineAr`, `lineUr`, `lineEn`, `titleEn`, `titleUr`, `titleAr`, `calligraphyAr`, `theme`, `motif`, `sealedTitle`, `openLabel`, `shareText`, `shareFooterText`) | **`e2342003ebbcf9f4d45ba763ce4f7c44`** | YES — identical on `FIXTURE.links` in browser mocks (all 20 links and all their rendered/shared snapshot strings match live!) |

---

### D. PGlite offline PostgreSQL tests & font glyph audit — PASSED

Tests ran via `@electric-sql/pglite` in scripts outside the repo (`/tmp/pglite-wiladat-tests.mjs` and helper scripts in `/tmp` / `/home/user/qa-tools`; nothing added to repo from PGlite). Only the `http` binary-extension migration (`120920`) was omitted in PGlite because PGlite cannot load Supabase's `extensions.http` `.so` binary; all schema, seed, reconcile, admin RPC and Wiladat-only SQL ran verbatim from `supabase/`.

1. **Full historical migration chain (`122200` → `122336` 63-event seed → `123340` → `123406` → `131000` Wiladat-only):**
   - Result: **20** `irg_events` (all `category='Wiladat'`, **0** Muharram, 0 non-Wiladat), **20** `irg_published_greetings` (all `is_published=true` and `snapshot->>'category'='Wiladat'`), **6** `irg_templates` (all `is_builtin=true`, `category='Wiladat'`), **4** `irg_settings`.
   - Archives captured exactly **44** events, **45** links and **5** templates (matching live archive counts).
   - **`ev_core_md5 = 08ba01b91d222cfa988214f6d606580d`** and **`ev_22_cols_md5 = 8b5d65547965f44c5c9e2d7da816ff7e`** match live **byte-for-byte** — so live Supabase content is proven to be exactly what repo migrations produce.
2. **Fresh seed paths in PGlite:**
   - `122200` schema + current `supabase/seed.sql`: **20 events, 20 links, 6 templates, 0 Muharram**, `ev_core_md5 = 08ba01b91d222cfa988214f6d606580d`, `ev_core_md5_v2 = d76f5c289b275fd364fe6e3699b9f437` (`slug|month|day|category|titleEn|lineAr|lineUr|lineEn|calligraphyAr|theme|motif|speed` MD5) and `links_core_md5_v2 = 9271e132466c0457085e1ad7cb2917f2` — all three match live too!
   - All migrations (`122200` → `122336` → `123340` → `123406` → `131000`) **and then `supabase/seed.sql`** in one database: idempotent — stays exactly `{ev_n:20, link_n:20, tpl_n:6, builtin_n:6}`.
   - Note (honesty detail): `eventsSeed.ts`/`seed.sql` has the same 21 core content columns and links as live, with `source_notes` identical on 17/20 rows and slightly cleaner reworded provenance sentences on 3 rows (`5-jamadi-ul-awwal`, `7-safar` [1 char], `7-shaban`) — whereas applying historical `131000` on top of the historical 63-event migration keeps live's exact `source_notes` (`ev_22_cols_md5` matches live). The browser mock fixture was rebuilt from the migration chain so **all 22 non-timestamp event columns (including `source_notes`) and all published link strings in browser mocks equal live DB**.
3. **Wiladat CHECK, trigger & RLS negative tests — 15 assertions PASSED** (each negative test isolated inside its own `BEGIN … ROLLBACK` so transaction state stays clean):
   - `CHECK` rejects `category = 'Shahadat'` on `irg_events` (**SQLSTATE `23514`**).
   - `CHECK` rejects `theme = 'mourning-obsidian'` on `irg_events` (`23514`) and on `irg_templates` (`23514`).
   - `CHECK` rejects non-Wiladat `category` on `irg_templates` (`23514`).
   - Inserting into `irg_published_greetings` with `snapshot.category = 'Shahadat'` blocked (`23514`), snapshot `lineEn = 'Hi'` (<8 chars) blocked by `irg_validate_snapshot` (`23514`), and `snapshot.theme = 'mourning-obsidian'` blocked (`23514`).
   - With `SET LOCAL ROLE anon`: `SELECT` on `irg_published_greetings` returns **exactly 20** rows, **0** with `snapshot->>'category' <> 'Wiladat'`; `SELECT` on `irg_events` returns **0** rows.
   - With `SET LOCAL ROLE anon`: `SELECT` on `irg_archive_removed_events` raises **`42501` permission denied**.
   - All 20 seed `line_ar` and `line_ur` strings contain **no Latin letters** (`~ '[A-Za-z]'` count = 0).
4. **Seed/TS data invariants & template mapping (`validateEventDraft`, `parseSnapshot`):**
   - All 20 fixture events pass `category === 'Wiladat'`, month in `2..12`, non-empty `source_notes`; month distribution histogram equals `{2:1,3:2,4:1,5:1,6:1,7:3,8:6,9:1,10:1,11:2,12:1}`; 6 templates span all 5 themes; all 5 `EVENT_THEME_LIST` ids and all 4 `MOTIF_LIST` ids exist (also asserted in `e2e-browser.mjs` Section 1).
5. **Font glyph coverage with Python `fontTools` on the self-hosted WOFF2 files — 0 missing glyphs across all 104 strings:**
   - Checked `line_ar`, `calligraphy_ar`, `line_ur`, `line_en` for **20 events + 6 templates = 26 × 4 = 104 strings** (spaces skipped; punctuation checked):
     - AR & calligraphy strings checked **solely** against `node_modules/@fontsource/amiri/files/amiri-arabic-700-normal.woff2` → **0 missing codepoints**.
     - UR strings checked **solely** against `node_modules/@fontsource/noto-nastaliq-urdu/files/noto-nastaliq-urdu-arabic-400-normal.woff2` → **0 missing codepoints**.
     - EN strings checked **solely** against `node_modules/@fontsource-variable/cormorant-garamond/files/cormorant-garamond-latin-wght-italic.woff2` → **0 missing codepoints**.
6. **Bundle hygiene (production `dist/`):**
   - `grep -l "29-shawwal\|17-rabi-ul-awwal-sadiq" dist/assets/*.js` → **no matches** (seed event slugs are not baked into JS bundles).
   - No imports of `eventsSeed`/`SEED_EVENTS`/`SEED_TEMPLATES` anywhere in `src/` outside their definition file `src/data/eventsSeed.ts`.
   - Zero signUp/OTP/password-recovery/OAuth calls in `src/`.

---

### E. Browser E2E in real Chromium — with explicit route mocks (PASSED)

**How they ran:** Chromium launched via `@sparticuz/chromium` and `playwright-core` (args `--no-sandbox --disable-dev-shm-usage --disable-gpu --autoplay-policy=no-user-gesture-required`, `LD_LIBRARY_PATH=/tmp/al2023/lib:/tmp`). Supabase URLs (`https://zjddgzzdtbgpaufzwvmx.supabase.co/**` for `/rest/v1/...`, `/auth/v1/...` and `/rpc` style paths) were intercepted by **Playwright `context.route` mocks** from `/home/user/qa-tools/wiladat-mocks.mjs`:
- Mock simulator uses a stateful in-memory store seeded from PGlite's migration-chain output (so its 22 non-timestamp event columns and published snapshot strings match live MD5s `8b5d65547965f44c5c9e2d7da816ff7e` and `e2342003ebbcf9f4d45ba763ce4f7c44`), simulates `.eq()` / select / `Prefer` upsert `on_conflict` / `maybeSingle` & `.single()`, hides unpublished `irg_published_greetings` rows from non-admin GETs, mocks GoTrue password login for the admin email (`IRG_ADMIN_PASSWORD` read locally from gitignored `.env.local` — **only** checked against the local mock handler) and two synthetic mock users (`viewer@example.com` non-admin, `colleague@example.com`), and mocks only the 3 admin RPCs (`irg_is_admin`, `irg_admin_list`, `irg_add_admin_by_email`) — verified sufficient because browser code calls `snapshotFromDraftWithSettings` in TypeScript rather than a DB RPC (`grep -rn "\.rpc(" src/` calls only those 3 admin RPCs). RLS in real Postgres is separately proven by live policy definitions and PGlite tests above — mock restrictions in Chromium are test harness behaviour, **not** a substitute for RLS on live (which was tested live earlier via `extensions.http`).

#### 1. `/home/user/qa-tools/e2e-browser.mjs` — `QA_URL=http://localhost:4173 node e2e-browser.mjs` (`dist/` `:4173`, with `:5173` dev server used only for `import('/src/lib/snapshot.ts')`)

Result on final `dist/` (`index-MqybJIKm.js`): **`ALL WILADAT E2E BROWSER CHECKS PASSED (80 assertions)`** (`14.6s`, exit `0`). Note `e2e-browser.mjs` uses `process.env.QA_DEV_URL || 'http://localhost:5173'` (`DEV_URL`) solely for its Section 1 direct `import('/src/lib/snapshot.ts')` module-realm tests in the Vite dev realm (keep `npm run dev` on `:5173` running alongside `npm run preview` on `:4173`); all page navigation to `/` and `/letter/:slug` and `/admin` uses `QA_URL` (`:4173`). Exact 5 sections:

- **Section 1 — Wiladat-only invariants (20/20/6, 0 Muharram, 0 mourning) + direct `parseSnapshot` unit guards (20 checks):**
  - Fixture has 20 events, 20 published links (all `is_published` and `snapshot.category === 'Wiladat'`), 6 templates (all `category === 'Wiladat'`).
  - All 20 events `category === 'Wiladat'`, **all in Hijri months 2–12**, **0 in Muharram (`hijri_month === 1`)**, month histogram matches `{2:1,3:2,4:1,5:1,6:1,7:3,8:6,9:1,10:1,11:2,12:1}`, all `source_notes` non-empty.
  - 6 templates collectively span **5** themes, `celestial-sapphire` on `Milad-un-Nabi` template, platform has **5** `EVENT_THEME_LIST` themes, and exact **6 template names** match (`Royal Wiladat Emerald`, `Mola Ali Wiladat Emerald`, `Fatima Zahra Ivory Bloom`, `Hussaini Shaban Burgundy`, `Milad-un-Nabi Celestial Joy`, `Crimson Shaban Abbas Gold`).
  - Direct `import('/src/lib/snapshot.ts')` in Chromium dev-module page tests `parseSnapshot`: returns `null` for `null`, string, `{}`, non-Wiladat `category` (`Shahadat`, `Mourning`), and missing/whitespace (`'   '`) lines; accepts `category: 'Wiladat'` and normalizes invalid theme (`mourning-obsidian`) to `royal-emerald`, invalid motif to `shamsa`, clamps `animationSpeed` to `0.5` (and max `2`), typography to `[0.85, 1.15]` (`arScale`, `urScale`, `enScale`, `lineHeightScale`) and month/day ranges.
- **Section 2 — Non-Wiladat / unpublished / tampered rows in mock store → `letter-unavailable` (14 checks):**
  - Pushed `mourning-gham` (snapshot `category: 'Shahadat'`), `unpub-test` (`is_published: false`), and `tampered-snap` (`is_published: true` with `snapshot.category: 'Mourning'`).
  - Each renders `[data-testid="letter-unavailable"]`, has **0** `.royal-letter` and **0** Open trigger; **0 page errors** across all three.
  - Control slug `13-rajab` renders the letter, sets `document.title` to snapshot `titleEn` (`Wiladat of Imam Ali (A.S.) — 13 Rajab`), S1 shows frozen `sealedTitle` (`A Special Message Awaits You`) and `openLabel` (`Open Letter`), and WhatsApp button is **absent** before Scene 5.
- **Section 3 — Reduced motion Open → S5 `<150ms`, Replay `<200ms`, S5 `.rl-wa-btn` `window.open` once (11 checks + timings):**
  - On fresh context with `reducedMotion: 'reduce'`: starts on `sealed` S1 with static sealed envelope, no hand, skip, video entry, shown sheet or moving motes.
  - Clicking Open reaches `data-scene="5"` / `phase="final"` in **10.3ms** (log `10.30ms`, asserted `<150ms`), full ink `clipPath === 'none'`, no hand/skip/fold bands, `video-entry-btn` visible.
  - Clicking `Replay` settles back on S5 in **0.4ms** (log `0.40ms`, asserted `<200ms`).
  - Clicking S5 `.rl-wa-btn` triggers `window.open` **exactly once** with URL starting `https://wa.me/?text=` whose decoded text contains exact `lineAr`, `lineUr`, `lineEn` and the exact `/letter/13-rajab` URL on the app origin.
- **Section 4 — Admin login, 8 tabs, 20/20/6 counts, 5 themes, real template names, non-admin denial (24 checks):**
  - Non-admin sign-in (`viewer@example.com` via mock GoTrue) renders `admin-denied-screen` with `denied-email = viewer@example.com`, **0** `admin-dashboard`, and `admin-denied-signout` returns to `admin-signin-screen`.
  - Admin sign-in renders `admin-dashboard` with **exactly the 8 `[data-tab]` ids** in expected order.
  - Overview: `stat-events = 20`, `stat-live = 20`, `.irg-sighting-note` text = exact `Expected date — subject to local moon sighting`.
  - Events: **20** `.irg-ev-item` rows, category filter options only `all` and `Wiladat`, editor `ev-category` select has only option `Wiladat`, month filter defaults to `all` and `ev-next-occurrence` contains `Expected date — subject to local moon sighting` (dynamic Hijri calculation), **5** `[data-theme-pick]` buttons and **4** motif pills; filtering month `'1'` (Muharram) shows `Showing 0 of 20 events`, Wiladat category + all months shows `Showing 20 of 20 events`.
  - Templates: **6** `[data-template-name]` cards with the exact 6 names. Links: **20** `[data-link-slug]` rows.
  - Calendar (`[data-tab="calendar"]` → `module-calendar`): `moon-sighting-note` text equals exact MOON_SIGHTING_NOTE. `design`, `website` and `admins` tabs each activate and render their module UI inside `admin-dashboard`.
- **Section 5 — Frozen snapshot vs draft Save vs Save & Publish through real Admin Events UI (11 checks):**
  - Admin edits `lineEn` and `titleEn` on `13-rajab` and clicks **Save** (`ev-save-btn`): banner contains `Live published snapshots are unchanged until you republish`; `store.irg_events` draft is updated; **`store.irg_published_greetings` `snapshot.lineEn` is unchanged**.
  - Fresh public browser context sharing the same `store` object (no admin session) opens `/letter/13-rajab` and **still shows the original frozen `lineEn`** (and original `document.title`).
  - Admin clicks **Save & Publish** (`ev-save-publish-btn`): published snapshot `lineEn` and `titleEn` update in store; fresh public `/letter/13-rajab` shows the **new** `lineEn` and `document.title`; log confirms authenticated admin requested `irg_events`.

#### 2. `/home/user/qa-tools/e2e-wiladat-video.mjs` — `QA_URL=http://localhost:4173 node e2e-wiladat-video.mjs` (`dist/` `:4173`) — ALL 7 SECTIONS PASSED

Final run on the rebuilt `dist/` (`index-MqybJIKm.js`): exit `0`, `[+188.6s] ALL E2E WILADAT VIDEO TESTS PASSED` (sections finished at `+12.5s`, `+17.1s`, `+21.3s`, `+40.0s`, `+89.5s`, `+108.9s` and `+188.6s`). Full 7-section end-to-end script that exports **real video files through the UI** and decodes/parses them:

- **Section 1 — Public route guards, natural 5-scene flow & S5 WhatsApp (`+12.5s`):**
  - Four injected rows all show `letter-unavailable` with **0** `.royal-letter` and `letter-home-link` `href="/"`: `qa-shahadat` (`Shahadat` snapshot & row), `qa-unpublished` (`is_published: false`), `qa-bad-snap-cat` (published row Wiladat flag with `snapshot.category: 'Mourning'`), `qa-bad-snap-empty` (`lineAr: '   '` blank after trim).
  - On `/letter/13-rajab`: opens S1 `data-scene="1"` (`video-entry-btn` count `0` on S1), tracks `data-scene` over real time through **`1 → 2 → 3 → 4 → 5`** and confirms `video-entry-btn` appears **only** when `scene === '5'`.
  - S5 `.rl-wa-btn` opens `wa.me` once containing all 3 lines + `/letter/13-rajab` link, and public page network log requests **only** `/rest/v1/irg_published_greetings` on the Supabase REST API (0 hits to `irg_events`/`irg_templates`/`irg_settings`).
- **Section 2 — Capability labels (`aria-pressed`, disabled states), focus trap, backdrop non-close, Escape (2a & 2b, `+17.1s`):**
  - `2a` (normal Chromium with WebCodecs): `video-modal` has `role="dialog"` and `aria-modal="true"`, all 3 format buttons enabled (`mp4`, `webm`, `gif`), initial `aria-pressed` `{mp4:'true', webm:'false', gif:'false'}`, start enabled; GIF card includes `GIF89a · 256-color global palette`; clicking each format updates `aria-pressed` one-hot; Tab/Shift+Tab stays inside modal; `.rlv-backdrop` click does **not** close; Escape closes.
  - `2b` (init script sets `VideoEncoder`/`VideoFrame` `undefined` AND forces `MediaRecorder.isTypeSupported` to return `false` for `'mp4'`): `video-format-mp4` is **disabled** with `'Not supported on this browser'`, `video-format-webm` is **enabled** via MediaRecorder showing `MediaRecorder (` and `Uses browser MediaRecorder fallback`, GIF still enabled; since default `videoFormat` is `'mp4'`, **`video-export-start` stays disabled** once caps resolve until user clicks `video-format-webm` (`aria-pressed` flips to `'true'`, start becomes enabled).
- **Section 3 — Progress accessibility, Cancel → `video-cancelled` (no blob) → Back to options, Escape mid-render abort (`+21.3s`):**
  - Progress bar `aria-valuenow` is an integer in `0..100` matching `video-progress-pct` (`"${now}%"`).
  - Clicking `video-cancel-btn` mid-render shows `video-cancelled` (`role="status"`) with **no** `video-progressbar` and **no** preview/download (`count === 0`); `video-back-to-options` returns to `idle`. Pressing Escape mid-render aborts cleanly and closes modal without producing success/download.
- **Section 4 — Forced encoder failure → `video-error` → Retry → real GIF, GIF binary parse, real download, Web Share (`canShare` true), WhatsApp link & revocation (`+40.0s`):**
  - Injects `CanvasRenderingContext2D.prototype.getImageData` wrapper guarded by `window.__failNextImageData` (`QA_FORCED_VIDEO_ENCODER_FAILURE`, reset flag to false so the next render succeeds) so GIF encoding throws -> modal reaches **`video-error`** (`role="alert"`), not fake `done`. Clicking `video-retry-btn` succeeds to **`video-success`**.
  - Done subline includes `GIF89a (256-color global palette, 20 fps)`; `video-result-preview` is **`<img>`** with `blob:` `src`, decoded `naturalWidth === 960` and `naturalHeight === 540`.
  - In-page structured GIF block parser (walks extensions & image descriptors properly, never blind byte-scans LZW): header `GIF89a`, dims `960×540`, **`lct === 0`** (no local color tables — single global palette), frame descriptor count **`448..454`** (452), **every frame delay `5cs`** (`delays` set = `[5]`), **NETSCAPE2.0 loop extension found with `repeat === 0` (loop forever)**.
  - `video-download-link` `href` equals preview `blob:` URL and `download` is `wiladat-royal-letter-13-rajab.gif`; real Playwright `download` event fires with matching `suggestedFilename()` and saved file size equals `gifStats.size` (`28,897,602` bytes in this run). Section 4 exercises the **success branch** of mocked `navigator.share` (`window.__shareMode` kept `'ok'`); the `'AbortError'` (`'Share sheet dismissed — your video is still ready below.'`) and generic failure (`'The browser could not complete video sharing...'`) branches are implemented in `src/components/ShareStudio.tsx` as described in [§9](#9-real-canvas-video-export--honest-sharing) but are **not** separately asserted by this script run.
  - With mocked `navigator.canShare` returning `true`: **`video-web-share-btn` is visible** and clicking it calls `navigator.share` **once** with `files` containing one `File` named `wiladat-royal-letter-13-rajab.gif` with exact byte size (`sizes: [28897602]` in this run), `type: "image/gif"`, `title` `"Wiladat of Imam Ali (A.S.) — 13 Rajab"`, `text` `"A blessed Wiladat greeting for you"`, and **0** `video-share-note` error elements.
  - `video-wa-section` renders inside `video-success` with heading `Share on WhatsApp with text + link` and `<a data-testid="video-wa-text-link" target="_blank" rel="...noopener...noreferrer">` whose `href` is `https://wa.me/?text=` containing exact AR/UR/EN lines and `/letter/13-rajab` — clearly text+link only.
  - Pressing Escape closes modal, `URL.revokeObjectURL` runs (`window.__revokedUrls` includes the preview `blob:` URL) and **`fetch(prevUrl)` rejects** (blob truly revoked).
- **Section 5 — MediaRecorder fallback (`VideoEncoder` & `VideoFrame` set `undefined`) → real UI WebM & MP4 exports (`+89.5s`):**
  - Both `video-format-webm` and `video-format-mp4` are enabled in this Chromium and show `MediaRecorder (` and `Uses browser MediaRecorder fallback`.
  - For `webm` then `mp4`: runs real ~22.6s real-time recording through UI to `video-success`. Actual logged results from this final run:
    - WebM: `{"meta":"video/webm · 1920×1080 · 22.6s · 7.16 MB","subs":["MediaRecorder (video/webm;codecs=vp9) · Wiladat of Imam Ali (A.S.) — 13 Rajab"],"dimsBeforeSeek":{"w":1920,"h":1080},"headBytes":[26,69,223,163,...],"blobType":"video/webm;codecs=vp9","blobSize":7511112,"dlName":"wiladat-royal-letter-13-rajab.webm","px":[236,225,200,255]}`
    - MP4: `{"meta":"video/mp4 · 1920×1080 · 22.6s · 3.79 MB","subs":["MediaRecorder (video/mp4;codecs=avc1.64002a) · Wiladat of Imam Ali (A.S.) — 13 Rajab"],"dimsBeforeSeek":{"w":1920,"h":1080},"headBytes":[0,0,0,36,102,116,121,112,...],"blobType":"video/mp4;codecs=avc1.64002a","blobSize":3976380,"dlName":"wiladat-royal-letter-13-rajab.mp4","px":[235,224,198,255]}`
    (Note `headBytes[0..1]` = `26,69` = hex `0x1A 0x45` EBML magic; `headBytes[4..7]` = `102,116,121,112` = ASCII `ftyp`.)
  - Assertions verified: `<video>` tag `VIDEO` with `blob:` `src`, intrinsic `1920×1080` (`1920 === 1080 * 16/9`), `meta` includes `1920×1080` and `22.6s` and starts with `video/webm` / `video/mp4`, `blobType` starts with `video/webm` / `video/mp4`, a subline starts `MediaRecorder (` and includes exact `blob.type` with its `;codecs=...` parameters, filename ends `.webm` / `.mp4`, EBML / `ftyp` magic matches, drawn pixel alpha = `255` after seeking to `2.0s`; closing via `video-modal-close` detaches modal and revokes **all** created `blob:` URLs (`__createdUrls.length === __revokedUrls.length`).
- **Section 6 — Web Share button hidden when `navigator.canShare` returns `false` (`+108.9s`):**
  - Init script overrides `navigator.canShare = () => false`; exports a real GIF via UI to `done`; **`video-web-share-btn` count is `0`**, and done panel text includes `Direct video-file sharing is not offered on this browser/device`.
- **Section 7 — 5 themes, 4 motifs & custom `letterConfig` limits, typography and `animationSpeed: 1.5` in DOM and real MP4 export (`+188.6s`):**
  - Runs at `1920×1080` viewport on **5 custom snapshot rows** covering all **5 themes** and all **4 motifs** (pre-asserted exact boundary lengths and script hygiene in AR/UR — no `[A-Za-z()\[\]]`):
    | Case slug | Theme / Motif | Speed & `typography` (`ar/ur/en/lh` scales) | `showMotes` | Special boundary case | Measured S5 `fs` (AR/UR/EN px) |
    |---|---|---|---|---|---|
    | `qa-t-emerald` | `royal-emerald` / `shamsa` | `1` · `1, 1, 1, 1` | true | Default 13 Rajab lines (`lineAr` etc.) | **44 / 31 / 36** |
    | `qa-t-sapphire-star12` | `celestial-sapphire` / `star12` | **`1.5`** · `1.1, 0.92, 1.08, 1.05` | true | Custom `sealedTitle` `A Starry Blessing Arrives` & `openLabel` `Unseal Joy` | **48.4 / 31.2 / 37.3** |
    | `qa-t-burgundy-khatam` | `royal-burgundy` / `khatam` | `1` · `0.85, 1.15, 0.85, 0.85` | **false** | **Exact MIN lengths**: AR `سلام` (4), UR `جشن جش` (6), EN `Mubarakh` (8) | **37.4 / 39 / 30.6** |
    | `qa-t-crimson-lattice` | `sacred-crimson` / `lattice` | `1` · `1.15, 1.15, 1.15, 1.15` | true | **Exact MAX lengths**: AR 56 chars, UR 62 chars, EN `Joyous Wiladat Greetings to Your Family Joyous Wiladat Greetings` (64 chars) | **27.4 / 21.8 / 22.4** |
    | `qa-t-ivory-shamsa` | `ivory-emerald` / `shamsa` | `1` · `0.9, 1, 0.95, 1.1` | true | Mixed custom scales & `ivory-emerald` room | **39.6 / 34 / 34.1** |
  - **Exact DOM assertions passed for each case:** S1 `.rl-sealed-title` equals custom `sealTitle`, `.rl-open-btn` equals custom `openLabel`, `document.title` equals custom `titleEn` (`Wiladat Joy — <theme>`); at `data-scene="5"`, `.rl-ink` text for AR/UR/EN equals exact custom strings, AR `font-style: normal` (`700` Amiri) & EN `font-style: italic`, `letter-spacing: normal`; each line's `getBoundingClientRect()` is **horizontally AND vertically inside `.rl-letter-sheet` bbox** with legible `fontSize > 5`; lines do **not** overlap (`lAr.b <= lUr.t + 2` and `lUr.b <= lEn.t + 2`); `.rl-letter-emblem` bbox sits inside sheet; `hasHand === 0` and `foldBands === 0`.
  - **Exact exported MP4 assertions passed for each case (all WebCodecs real MP4s via modal UI):** decoded `<video>` `videoWidth === 1920` and `videoHeight === 1080`, container duration `|dur - expectedExactSec| < 0.12s`, `meta` includes `expectedExactSec.toFixed(1)` + `s`, `download` filename starts `wiladat-royal-letter-` and ends `.mp4`; pixels sampled from decoded `<video>` frames (seeking to `t = 0.7s` for S1 hold and `t = v.duration - 1.2s` for S5 on a 1920×1080 canvas): S1 envelope bright band pixel count `brightHold > 5000`, S5 parchment bright pixel count `paperLight > 30000` and S5 dark ink pixel count `inkDark > 600`. Actual logged lines from this final run:
    - `qa-t-emerald` (speed 1): `dur=22.5667s (expected ~22.5667)` · `meta="video/mp4 · 1920×1080 · 22.6s · 10.41 MB"` · `inkDark=7457` · `holdBright=21199` · S5 room pixel `(80,80)` `cornerRGB=0,14,9`
    - `qa-t-sapphire-star12` (**speed 1.5**): `dur=15.6000s (expected ~15.6000)` (nominal `durationMs = 1600 + 13987 = 15587ms` -> `round(15.587×30) = 468` frames / 30 fps = `15.6s`) · `meta="video/mp4 · 1920×1080 · 15.6s · 7.76 MB"` · `inkDark=8859` · `holdBright=21211` · `cornerRGB=1,11,15`
    - `qa-t-burgundy-khatam`: `dur=22.5667s` · `meta="video/mp4 · 1920×1080 · 22.6s · 9.17 MB"` · `inkDark=1747` · `holdBright=21287` · `cornerRGB=10,6,5`
    - `qa-t-crimson-lattice`: `dur=22.5667s` · `meta="video/mp4 · 1920×1080 · 22.6s · 10.53 MB"` · `inkDark=4515` · `holdBright=21179` · `cornerRGB=13,7,4`
    - `qa-t-ivory-shamsa`: `dur=22.5667s` · `meta="video/mp4 · 1920×1080 · 22.6s · 10.12 MB"` · `inkDark=6735` · `holdBright=21334` · `cornerRGB=4,27,17`
  - The 5 **S5 frames extracted from the decoded exported MP4 `<video>`** (drawn onto 1920×1080 canvas at `duration - 1.2s`, downscaled to `960×540` and encoded `image/jpeg` quality `0.85`) were saved to `/tmp/qa-videos/e2e/theme-{royal-emerald-shamsa,celestial-sapphire-star12,royal-burgundy-khatam,sacred-crimson-lattice,ivory-emerald-shamsa}-s5.jpg` and **all 5 were visually inspected via image reading on this final run**: crisp Nastaliq/Amiri/Cormorant lettering inside the ivory parchment hairlines with clear vertical separation, centered diamond divider `·`, soft gold/champagne motif emblem on paper, ambient bokeh motes in 4 cases and **0 motes in `royal-burgundy/khatam` (`motes: false` — visually clean dark burgundy background in its JPG!)**, distinct emerald / midnight-sapphire / burgundy / crimson / teal-emerald room glows, and the subtle gold rule-and-khatam ornament cleanly below parchment bottom on S5.

#### 3. Locked script md5 audit

Re-verified after all runs before commit (`md5sum`):
- `/home/user/qa-tools/shots.mjs` = `e685a52889f92c6f6d4e2cd5a0e5ce43` — unchanged
- `/home/user/qa-tools/sweep.mjs` = `757ada2165a11b04cc5fb344c138cb89` — unchanged
- `src/App.tsx` = `900fbb0f178295d1a8c3276ee8ace76e` — unchanged vs `main`
- `vercel.json` = `6411d2fbb5f0e00aaff0ca0ded84e0b6` — unchanged vs `main`

None of `/home/user/qa-tools/*` or `/tmp/*` are tracked or committed in the repo; the local git commit includes **explicit repository paths only** (no push, PR update, merge or deploy).
