<div align="center">

<img src="docs/assets/readme-hero.svg" alt="13 Rajab — Wiladat Royal Letters" width="100%">

<img src="https://readme-typing-svg.demolab.com?font=Georgia&size=22&pause=1100&color=D4AF37&center=true&vCenter=true&width=720&height=52&lines=A+5-scene+handwritten+royal+letter;Arabic+%C2%B7+Urdu+%C2%B7+English+calligraphy;Sealed+envelopes+shared+as+personal+links;Export+your+letter+as+real+video" alt="A 5-scene handwritten royal letter — Arabic, Urdu and English calligraphy, sealed envelopes shared as personal links, real video export">

<br>

<a href="https://shia-events.vercel.app"><img src="https://img.shields.io/badge/LIVE%20DEMO-shia--events.vercel.app-0A3D2C?style=for-the-badge&logoColor=D4AF37" alt="Live demo"></a>
<img src="https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=20232A" alt="React 19">
<img src="https://img.shields.io/badge/TypeScript-5.8-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript 5.8">
<img src="https://img.shields.io/badge/Vite-7-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite 7">
<img src="https://img.shields.io/badge/Supabase-PostgreSQL-3FCF8E?style=for-the-badge&logo=supabase&logoColor=white" alt="Supabase">
<a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-success?style=for-the-badge" alt="License: MIT"></a>
<a href="https://github.com/reyyanking110/13-Rajab/stargazers"><img src="https://img.shields.io/github/stars/reyyanking110/13-Rajab?style=for-the-badge&logo=github" alt="GitHub stars"></a>

<br><br>

**[Live demo](https://shia-events.vercel.app)** · **[Quick start](#quick-start)** · **[Features](#features)** · **[Gallery](#gallery)** · **[Tech stack](#tech-stack)** · **[Contributing](#contributing)** · **[Full documentation](docs/FULL-DOCUMENTATION.md)**

</div>

<img src="docs/assets/readme-divider.svg" alt="" width="100%">

## Start here

**13 Rajab — Wiladat Royal Letters** turns a birthday greeting into a small ceremony: a wax-sealed envelope arrives, opens scene by scene, and a hand-written letter appears in **Arabic, Urdu and English** — created in minutes, shared as one personal link, and exportable as a real video.

- **Just visiting?** Open the [live demo](https://shia-events.vercel.app) and tap **Open Letter**.
- **Want to send one?** Use the letter studio on the homepage — no account needed to preview and export.
- **Developer?** Clone, run `npm install`, then `npm run dev` — see [Quick start](#quick-start) below.
- **Want the deep details?** The complete technical reference (schema, security rules, admin modules, QA) lives in **[docs/FULL-DOCUMENTATION.md](docs/FULL-DOCUMENTATION.md)**.

> The platform is devoted exclusively to joyful **Wiladat (birth) anniversaries** — every theme, template and letter celebrates a blessed birth.

<img src="docs/assets/readme-divider.svg" alt="" width="100%">

## Live demo

<div align="center">

<img src="docs/assets/presentation.gif" alt="Animated walkthrough: the sealed royal envelope opens and the handwritten Wiladat letter is written out scene by scene" width="860">

<sub>The real experience, in motion — sealed envelope to finished letter, then exported as video.</sub>

<br><br>

<a href="https://shia-events.vercel.app"><img src="https://img.shields.io/badge/%E2%96%B6%20TRY%20THE%20LIVE%20LETTER-0A3D2C?style=for-the-badge&logoColor=D4AF37" alt="Try the live letter"></a>

</div>

<img src="docs/assets/readme-divider.svg" alt="" width="100%">

## Features

| | |
| :--- | :--- |
| ✦ **A 5-scene handwritten letter** | Sealed envelope → unsealing → ink writing itself across the page → golden reveal. Deterministic, cinematic timing with reduced-motion support. |
| ✦ **Three languages, true calligraphy** | Arabic (Amiri), Urdu (Nastaliq) and English (Cormorant) — each line set in its own authentic typeface, automatically sized to fit. |
| ✦ **5 royal themes · 4 motifs** | Emerald, sapphire, burgundy, crimson and ivory rooms, with shamsa, star, khatam and lattice ornaments. |
| ✦ **Real video export** | Scene 5 renders to an actual **MP4 / WebM / GIF** file on a canvas (WebCodecs, with an honest fallback label) — ready to download or share. |
| ✦ **Personal links that never change** | Published letters are served from frozen snapshots, so a shared `/letter/your-slug` link always shows exactly what was sent. |
| ✦ **A private admin studio** | Eight modules for cited births, templates, links, the Hijri calendar, design and labels — gated by Supabase Auth plus an admin allowlist. |

<img src="docs/assets/readme-divider.svg" alt="" width="100%">

## Gallery

### Greeting cards — one message, three scripts

<table>
<tr>
<td align="center"><img src="docs/screenshots/greeting-card-arabic.png" alt="Arabic greeting card" width="300"><br><sub><b>Arabic</b> · العربية</sub></td>
<td align="center"><img src="docs/screenshots/greeting-card-urdu.png" alt="Urdu greeting card" width="300"><br><sub><b>Urdu</b> · اردو</sub></td>
<td align="center"><img src="docs/screenshots/greeting-card-english.png" alt="English greeting card" width="300"><br><sub><b>English</b></sub></td>
</tr>
</table>

### The homepage experience

<table>
<tr>
<td align="center"><img src="docs/screenshots/desktop-hero.webp" alt="Homepage hero — 13 Rajab illuminated sanctuary" width="430"><br><sub>Hero</sub></td>
<td align="center"><img src="docs/screenshots/desktop-studio.webp" alt="Letter studio" width="430"><br><sub>Letter studio</sub></td>
</tr>
<tr>
<td align="center"><img src="docs/screenshots/desktop-blessing.webp" alt="Blessing section" width="430"><br><sub>Blessing</sub></td>
<td align="center"><img src="docs/screenshots/desktop-greetings.webp" alt="Greetings in Arabic, Urdu and English" width="430"><br><sub>Greetings</sub></td>
</tr>
</table>

<div align="center">
<img src="docs/screenshots/mobile-hero.webp" alt="Mobile homepage" width="300"><br>
<sub>Mobile — every scene is fully responsive.</sub>
</div>

<img src="docs/assets/readme-divider.svg" alt="" width="100%">

## How it works

| Route | What you see | Who it's for |
| :--- | :--- | :--- |
| `/` | The 13 Rajab homepage and the default royal letter | Everyone |
| `/letter/:slug` | A personal published letter, frozen exactly as created | Recipients of a shared link |
| `/admin` | The 8-module Wiladat studio (sign-in required) | Site administrators |

Personal links are backed only by published, frozen snapshots in Supabase — editing a draft forever leaves already-shared links untouched.

<img src="docs/assets/readme-divider.svg" alt="" width="100%">

## Quick start

**You need:** [Node.js](https://nodejs.org) **20.19+** (or 22.12+) and npm.

```bash
# 1 — Clone and enter
git clone https://github.com/reyyanking110/13-Rajab.git
cd 13-Rajab

# 2 — Install dependencies
npm install

# 3 — Run the development server
npm run dev
```

Open **[http://localhost:5173](http://localhost:5173)** — the homepage and the full letter experience work immediately, with no configuration.

### Available commands

| Command | What it does |
| :--- | :--- |
| `npm run dev` | Start the Vite development server |
| `npm run build` | Type-check and build for production into `dist/` |
| `npm run preview` | Preview the production build locally |
| `npm run typecheck` | Run strict TypeScript checks only |

### Configuration (personal links & admin)

The homepage runs standalone. To enable published `/letter/:slug` links and the `/admin` studio, connect Supabase:

```bash
cp .env.example .env.local
# then edit .env.local with your project values
```

| Variable | Where to find it |
| :--- | :--- |
| `VITE_SUPABASE_URL` | Supabase → Project Settings → API |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Supabase → Project Settings → API (publishable key only) |

> Never place a `service_role` or secret key in these variables — the browser client intentionally uses the publishable key alone, with Row Level Security doing the protection. Full setup (migrations, seeding, admin bootstrap) is in **[docs/FULL-DOCUMENTATION.md](docs/FULL-DOCUMENTATION.md)**.

<img src="docs/assets/readme-divider.svg" alt="" width="100%">

## Tech stack

<div align="center">

<img src="https://img.shields.io/badge/React-19.0-61DAFB?style=for-the-badge&logo=react&logoColor=20232A" alt="React 19">
<img src="https://img.shields.io/badge/TypeScript-5.8-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript 5.8">
<img src="https://img.shields.io/badge/Vite-7-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite 7">
<img src="https://img.shields.io/badge/React%20Router-7-CA4245?style=for-the-badge&logo=reactrouter&logoColor=white" alt="React Router 7">
<img src="https://img.shields.io/badge/Supabase-PostgreSQL%20%2B%20Auth-3FCF8E?style=for-the-badge&logo=supabase&logoColor=white" alt="Supabase">
<img src="https://img.shields.io/badge/WebCodecs-Video%20Export-0A3D2C?style=for-the-badge&logoColor=D4AF37" alt="WebCodecs">
<img src="https://img.shields.io/badge/Vercel-SPA%20Hosting-000000?style=for-the-badge&logo=vercel&logoColor=white" alt="Vercel">

</div>

| Layer | Choice |
| :--- | :--- |
| UI | React 19 + strict TypeScript, Vite 7, React Router 7 |
| Data & auth | Supabase — PostgreSQL with Row Level Security, GoTrue password auth |
| Typography | Amiri (Arabic), Noto Nastaliq Urdu, Cormorant Garamond & Cinzel (English) |
| Video export | Canvas renderer + WebCodecs muxers (MP4/WebM), gifenc GIF, MediaRecorder fallback |
| Hosting | Vercel, with an SPA rewrite so deep links resolve to the app |

<img src="docs/assets/readme-divider.svg" alt="" width="100%">

## Project structure

<details>
<summary><b>Click to expand</b> — where everything lives</summary>

<br>

```text
13-Rajab/
├── index.html                  # Page head, SEO/OG tags, favicons
├── public/                     # OG image, icons, imagery
├── src/
│   ├── App.tsx                 # The 13 Rajab homepage
│   ├── main.tsx                # Routes: / · /letter/:slug · /admin
│   ├── components/             # Hero, letter engine (ShareStudio), sections
│   ├── admin/                  # The 8-module Wiladat studio
│   ├── routes/                 # Public /letter/:slug page
│   ├── lib/                    # Supabase client, snapshots, Hijri math, video export
│   ├── data/                   # Themes, homepage content, offline seed source
│   └── types/                  # Platform types & validation
├── supabase/
│   ├── migrations/             # Database schema, RLS policies & RPCs
│   └── seed.sql                # 20 cited Wiladat births & templates
├── docs/
│   ├── FULL-DOCUMENTATION.md   # Complete technical reference
│   ├── assets/                 # Animated README art & presentation GIF
│   └── screenshots/            # Product screenshots
└── vercel.json                 # SPA rewrite for deep links
```

</details>

<img src="docs/assets/readme-divider.svg" alt="" width="100%">

## Deployment

1. **Frontend → Vercel:** import this repository; the Vite preset is detected automatically and `vercel.json` handles SPA routing — no extra settings.
2. **Database → Supabase:** create a project, then run the files in `supabase/migrations/` in order from the SQL editor, followed by `supabase/seed.sql`.
3. **Connect them:** add `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` (from your Supabase project settings) to the Vercel project environment, then redeploy.
4. **First admin:** create your auth user in Supabase, then allowlist it — step-by-step instructions are in **[docs/FULL-DOCUMENTATION.md](docs/FULL-DOCUMENTATION.md)**.

<img src="docs/assets/readme-divider.svg" alt="" width="100%">

## Contributing

Contributions are welcome — especially new Wiladat templates, themes and translations. To get started:

1. Fork the repo and create a branch: `git checkout -b feat/your-idea`
2. Install dependencies and run locally: `npm install && npm run dev`
3. Make your change, keeping TypeScript strict and the design language intact
4. Verify before opening a PR: `npm run typecheck && npm run build`
5. Open a pull request describing what changed and including a screenshot or short recording for anything visual

A few house rules that keep the platform coherent:

- **Wiladat-only scope** — births and joyful anniversaries only, in events, templates and themes alike.
- **Frozen means frozen** — published links must never change after creation.
- **Honest capabilities** — export and sharing UI must only promise what the browser actually delivers.
- Small, focused PRs are easier to review and merge. Thank you for contributing ✦

<img src="docs/assets/readme-divider.svg" alt="" width="100%">

## Project stats

<div align="center">

<img src="https://github-readme-stats.vercel.app/api?username=reyyanking110&show_icons=true&hide_border=true&include_all_commits=true&count_private=true&cache_seconds=86400&title_color=D4AF37&icon_color=C9A227&text_color=F6F1E3&bg_color=031A14" alt="GitHub stats of reyyanking110" height="160">
<img src="https://github-readme-stats.vercel.app/api/top-langs/?username=reyyanking110&layout=compact&hide_border=true&cache_seconds=86400&title_color=D4AF37&text_color=F6F1E3&bg_color=031A14" alt="Most used languages" height="160">

</div>

<img src="docs/assets/readme-divider.svg" alt="" width="100%">

## License

Released under the **[MIT License](LICENSE)** — free to use, adapt and build upon, with attribution appreciated.

---

<div align="center">

**ولادتِ باسعادت حضرت امام علی علیہ السلام مبارک**

<sub>Wiladat-e-Mola Ali (A.S.) Mubarak · 13 Rajab · Crafted with React, TypeScript & Supabase</sub>

<br>

<a href="https://github.com/reyyanking110/13-Rajab/stargazers"><img src="https://img.shields.io/github/stars/reyyanking110/13-Rajab?style=for-the-badge&logo=github" alt="Star this repository"></a>
<a href="https://shia-events.vercel.app"><img src="https://img.shields.io/badge/%E2%96%B6%20OPEN%20THE%20LIVE%20LETTER-0A3D2C?style=for-the-badge&logoColor=D4AF37" alt="Open the live letter"></a>

<sub>If this project brightened your day, a ⭐ helps others find it.</sub>

</div>
