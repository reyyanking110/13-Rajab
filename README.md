<div align="center">

![Wiladat-e-Mola Ali (A.S.) Mubarak — 13 Rajab al-Murajjab](docs/assets/preview-banner.jpg)

# Wiladat-e-Mola Ali (A.S.) Mubarak — 13 Rajab al-Murajjab

**An illuminated, cinematic celebration of the Wiladat of Imam Ali ibn Abi Talib (A.S.)**

Arabic calligraphy · Urdu Nastaliq · English verse · Interactive golden light · Shareable keepsake cards

[![React](https://img.shields.io/badge/React-19-031A14?style=flat-square&logo=react&logoColor=61DAFB)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-031A14?style=flat-square&logo=typescript&logoColor=3178C6)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-7-031A14?style=flat-square&logo=vite&logoColor=FFC62E)](https://vite.dev/)
[![Self-hosted Fonts](https://img.shields.io/badge/Fonts-Self--hosted-031A14?style=flat-square&logoColor=E6C76B)](https://fontsource.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-C89B3C?style=flat-square)](LICENSE)
[![Deploy with Vercel](https://img.shields.io/badge/Deploy-Vercel-031A14?style=flat-square&logo=vercel&logoColor=white)](#deploying-on-vercel)

[Overview](#overview) · [Features](#features) · [3D Presentation](#animated-3d-presentation) · [Screenshots](#screenshots) · [Quick Start](#getting-started) · [Vercel Deployment](#deploying-on-vercel) · [Contributing](#contributing) · [License](#license)

</div>

---

## Overview

**13 Rajab al-Murajjab** marks the blessed birth of **Imam Ali ibn Abi Talib (A.S.)**, celebrated with love and reverence by Muslims around the world. This project turns that joy into an art-directed digital experience in **deep emerald green, metallic gold, and warm ivory** — crafted to feel like an illuminated manuscript brought to life on a screen.

Built with **React 19, strict TypeScript, and pure modern CSS**, the website is:

- **Universal, never personalized to one individual.** Greetings are written warmly for everyone — family, friends, community, and visitors from anywhere — with no recipient-name inputs.
- **Multilingual by design.** Original Arabic, flowing Urdu Nastaliq, and refined English greetings, blessings, and calligraphy, each typeset with its authentic script rules (correct RTL direction, Nastaliq line-height, and *zero* letter-spacing on Arabic or Urdu).
- **Built for real sharing.** Every greeting and blessing can be sent on WhatsApp via `https://wa.me/?text=...` (works on mobile and desktop), copied to the clipboard, or rendered into a **1080 × 1350 high-resolution PNG card** ready for WhatsApp Status, stories, or direct chat.
- **Offline-resilient typography & imagery.** All six font families are bundled locally via Fontsource WOFF2 subsets, and the sanctuary, brocade, and dusk-minaret artwork are optimized local WebP images — no third-party font or image CDN required at runtime.

---

## Features

| Highlight | What’s inside |
| :--- | :--- |
| **Cinematic Opening (`#hero`)** | Full-screen sanctuary backdrop with soft volumetric rays, a rotating *Shamsa* geometric mandala, draw-on Mihrab arch frame, word-by-word Arabic calligraphy reveal (*سَلَامٌ عَلَيْكَ يَا أَمِيرَ الْمُؤْمِنِينَ*), and the exact headline **“Wiladat-e-Mola Ali (A.S.) Mubarak”**. Subtle pointer parallax brings depth to the scene. |
| **Interactive Golden Light** | A custom HTML5 Canvas particle engine (`LightCanvas`) draws warm bokeh motes, a pointer-following lantern aura, golden star glints, and expanding rings of light. Click **“Kindle golden light”**, tap the lantern, copy a greeting, or tap an open area to release a shower of light. Modal clicks never trigger bursts behind dialogs. |
| **The Story (`#story`)** | A bilingual manuscript panel telling the story of 13 Rajab — son of Abu Talib and Fatimah bint Asad, remembered with love across Islamic tradition as born within the sacred Kaaba — with three elegant fact pillars (13 Rajab, The Holy Kaaba, Banu Hashim). Phrasing stays warm, factual, and universal, with no disputed sectarian polemics or fixed Gregorian countdowns that depend on moon sighting. |
| **Greetings in Three Tongues (`#greetings`)** | Three illuminated Mihrab-arch cards — **العربية** (Amiri), **اردو** (Noto Nastaliq Urdu), and **English** (Cormorant Garamond) — each with working **WhatsApp** (`wa.me` deep link with encoded text + site URL) and **Copy** (Clipboard API with `execCommand` fallback, visual check state, and toast confirmation). |
| **Virtues of Imam Ali (A.S.) (`#virtues`)** | Four qualities — **Knowledge & Wisdom**, **Courage & Devotion**, **Justice & Integrity**, **Generosity & Humility**. A sticky *Shamsa* calligraphy medallion synchronizes on scroll, hover, or tab click (`عِلْم`, `شَجَاعَة`, `عَدْل`, `كَرَم`), followed by an illuminated **Qur’an 76:8–9 (Surah Al-Insan)** banner on divine praise of generosity. No fabricated statistics, invented quotes, or disputed grading claims. |
| **Interactive Lantern Blessings (`#blessing`)** | A bespoke metallic-gold lantern SVG with swing & halo feedback. Tapping the lantern or **Kindle a Blessing** cycles four du’as/wishes (including Qur’an **Al-Baqarah 2:201**) in **English, اردو, or العربية**, with proper `dir` and font per script and one-tap **Share This Blessing** on WhatsApp. |
| **Greeting Card Studio (Modal)** | Open from the navbar, hero, greetings banner, or finale. Switch **Arabic / Urdu / English**, choose **Emerald Brocade**, **Midnight Lantern**, or **Ivory Manuscript** finishes, and edit the message live (up to 320 characters) on a scaled 1080 × 1350 preview. Includes focus trap, Tab cycling, Escape & backdrop close, scroll lock, and focus restoration. |
| **Real PNG Export & Sharing** | `Download Card` exports a genuine **1080 × 1350 PNG** (~0.9–1 MB) with embedded Amiri, Noto Nastaliq Urdu, Cormorant Garamond, and Cinzel fonts so Arabic joining and Nastaliq shaping render identically on any device. `Share Card Image` uses the **Web Share API Level 2** (`navigator.canShare({ files })`) on supported phones and gracefully downloads the PNG elsewhere. `WhatsApp Text` and `Copy Text` round out the studio. |
| **Closing Supplication & Footer (`#closing`)** | Dusk minarets backdrop beneath a luminous arch card (*تَقَبَّلَ اللَّهُ مِنَّا وَمِنْكُمْ* — “May Allah accept from us and from you”), closing English & Urdu wishes, WhatsApp sharing, card studio entry, and clean footer navigation. |
| **Responsive & Accessible** | Tested for **zero horizontal overflow** at `390px`, `768px`, and `1440px`. Mobile slide-in drawer with Escape close and focus handling, skip-to-content link, semantic landmarks, `aria-live` blessing updates, keyboard focus ring, and complete **`prefers-reduced-motion`** support (static particles, instant reveals, disabled non-essential motion). |
| **SEO, Icons & Metadata** | Exact title `Wiladat-e-Mola Ali (A.S.) Mubarak`, rich meta description & keywords, Open Graph (`1200×630` `og-image.jpg` with automatic absolute-URL upgrade) & Twitter cards, JSON-LD structured data (`inLanguage: en, ar, ur`), `site.webmanifest`, `robots.txt`, and custom geometric Khatam SVG favicon + PNG touch icons. |

---

## Animated 3D Presentation

A 3D-styled emerald-and-gold studio stage rendered from real captures of the site and its exported cards — orbiting browser showcase, floating keepsake cards in three finishes, and a mobile hero phone, looping seamlessly:

<div align="center">

![Animated 3D presentation of the 13 Rajab celebration website](docs/assets/presentation.gif)

</div>

---

## Tech Stack

| Layer | Technology | Why it was chosen |
| :--- | :--- | :--- |
| UI Library | **React 19** (`react`, `react-dom`) | Small, composable sections and hooks with predictable state updates. |
| Language | **TypeScript 5.8** (`strict`, `noUnusedLocals`, `noUnusedParameters`, `verbatimModuleSyntax`) | Clean contracts on content, themes, language codes, and card export APIs; `npm run typecheck` enforces 0 errors. |
| Build Tool | **Vite 7** (`@vitejs/plugin-react`) | Instant HMR, optimized production chunks, hashed asset caching, simple static `dist/` output deployable anywhere. |
| Styling | **Pure CSS + CSS Custom Properties** (`tokens.css`, `base.css`, component `.css` files) | Zero heavy CSS framework or animation dependency. Bespoke gradients, hairline double borders, foil textures, and responsive Grid/Flexbox. |
| Typography | **Amiri**, **Aref Ruqaa**, **Noto Nastaliq Urdu**, **Cormorant Garamond Variable**, **Cinzel Variable**, **Manrope Variable** (via `@fontsource` / `@fontsource-variable`) | Self-hosted WOFF2 subsets so Arabic calligraphy, Urdu Nastaliq, and editorial Latin type never depend on an external network. |
| Particle Effects | **Native Canvas 2D** (`src/components/canvas/LightCanvas.tsx`) | Pre-rendered glow sprites, particle pool cap (`560`), DPR capped at `2`, `requestAnimationFrame` delta timing, pauses when tab is hidden (`visibilitychange`), static draw in reduced-motion mode. |
| Card Export | **SVG `<foreignObject>` + `<canvas>`** (`src/utils/cardExport.ts`, `GreetingCardArtwork.tsx`) | Inline-only CSS on card artwork ensures identical rendering inside a serialized SVG. Fonts are base64-inlined and loaded via a `data:` SVG URL so the canvas stays **untainted** and exports real PNGs without extra libraries. |
| Sharing | **`https://wa.me/?text=`**, **Clipboard API**, **Web Share API** | Standard, universal sharing endpoints that open WhatsApp cleanly on iOS, Android, Windows, macOS, and web — with honest fallbacks. |
| Deployment Config | **`vercel.json`** SPA rewrites | Clean client-side hash/anchor navigation and refresh-safe routing on Vercel and any static host. |

---

## Screenshots

### Desktop — Cinematic Hero (1440 × 900)

![Desktop cinematic hero — Wiladat-e-Mola Ali (A.S.) Mubarak](docs/screenshots/desktop-hero.webp)

### Desktop — Virtues Medallion & Card Studio (1440 × 900)

<table>
  <tr>
    <td align="center"><b>Virtues of Mola Ali (A.S.)</b><br><img src="docs/screenshots/desktop-virtues.webp" alt="Virtues section with interactive Shamsa medallion" width="430"></td>
    <td align="center"><b>Greeting Card Studio</b><br><img src="docs/screenshots/desktop-studio.webp" alt="Greeting card studio modal with live 1080x1350 preview" width="430"></td>
  </tr>
</table>

### Greetings in Three Tongues (Arabic · Urdu · English)

![Three greeting cards in Arabic, Urdu Nastaliq, and English](docs/screenshots/desktop-greetings.webp)

### Story, Interactive Lantern & Closing Finale

<table>
  <tr>
    <td align="center"><img src="docs/screenshots/desktop-story.webp" alt="Story manuscript about the birth of Imam Ali (A.S.)" height="240"></td>
    <td align="center"><img src="docs/screenshots/desktop-blessing.webp" alt="Interactive golden lantern blessing stage" height="240"></td>
    <td align="center"><img src="docs/screenshots/desktop-closing.webp" alt="Closing supplication and Wiladat Mubarak finale" height="240"></td>
  </tr>
</table>

### Keepsake Studio — Real Exported Cards (1080 × 1350 PNG Output)

Every card below is a genuine PNG generated by the in-browser `Download Card` pipeline — one per language and finish (**Emerald Brocade**, **Midnight Lantern**, **Ivory Manuscript**), showing authentic Arabic joining and Nastaliq calligraphy preserved from embedded fonts:

<div align="center">
  <img src="docs/screenshots/greeting-card-arabic.png" alt="Exported Arabic greeting card on Emerald Brocade finish" width="210">
  &nbsp;&nbsp;
  <img src="docs/screenshots/greeting-card-urdu.png" alt="Exported Urdu Nastaliq greeting card on Midnight Lantern finish" width="210">
  &nbsp;&nbsp;
  <img src="docs/screenshots/greeting-card-english.png" alt="Exported English greeting card on Ivory Manuscript finish" width="210">
</div>

### Mobile (`390 × 844`) & Tablet (`768 × 1024`)

<table>
  <tr>
    <td align="center"><b>Mobile · Hero</b></td>
    <td align="center"><b>Mobile · Urdu Card</b></td>
    <td align="center"><b>Mobile · Blessings</b></td>
    <td align="center"><b>Mobile · Finale</b></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/screenshots/mobile-hero.webp" alt="Mobile hero at 390x844" height="400"></td>
    <td align="center"><img src="docs/screenshots/mobile-greetings.webp" alt="Mobile Urdu Nastaliq greeting card" height="400"></td>
    <td align="center"><img src="docs/screenshots/mobile-blessing.webp" alt="Mobile lantern blessings section" height="400"></td>
    <td align="center"><img src="docs/screenshots/mobile-closing.webp" alt="Mobile closing greeting card" height="400"></td>
  </tr>
</table>

<table>
  <tr>
    <td width="320" align="center"><img src="docs/screenshots/tablet-hero.webp" alt="Tablet hero at 768x1024" width="300"></td>
    <td>
      <h4>Designed for Every Screen</h4>
      <ul>
        <li><b>Mobile (390px)</b> — Full-height mihrab arch framing the Arabic calligraphy, stacked thumb-friendly CTAs, compact WhatsApp pill + slide-in drawer menu, and single-column cards.</li>
        <li><b>Tablet (768px)</b> — Generous arch proportions, balanced two-button hero layout, hamburger drawer with numbered navigation, WhatsApp and studio CTAs in the menu.</li>
        <li><b>Desktop (1440px+)</b> — Three-column greeting grid, two-column virtues layout with a sticky calligraphy medallion (synchronized to scroll and card hover), and a wide two-pane Card Studio modal.</li>
      </ul>
    </td>
  </tr>
</table>

---

## Palette & Typography

### Art-Directed Palette

| Token | Hex | Role |
| :--- | :--- | :--- |
| `--emerald-abyss` | `#02140F` | Deepest background, scrollbar track, deep shadows |
| `--emerald-night` | `#031A14` | Primary canvas & page base |
| `--emerald-base` | `#04241B` | Panel and medallion surfaces |
| `--emerald-rich` | `#063022` | Elevated silk gradients & hover glows |
| `--gold-primary` | `#D4AF37` | Classic metallic gold accent |
| `--gold-antique` | `#C89B3C` | Antique gold hairlines & borders |
| `--gold-champagne` | `#E6C76B` | Kickers, captions, soft highlights |
| `--gold-pale` | `#F9EDC7` | Foil gradient peak (`--gold-foil`) |
| `--ivory` | `#F6F1E3` | Primary high-contrast reading text |

### Type System & Script Rules

| Script / Role | Typeface | Usage Rules |
| :--- | :--- | :--- |
| English display & headings | **Cormorant Garamond Variable** (`normal` & `italic`) | Editorial serif elegance; tight line-height `1.06–1.15`. |
| Engraved eyebrows, numerals & caps | **Cinzel Variable** | Uppercase Roman capitals with wide tracking (`0.18–0.34em`). |
| UI buttons, labels & body copy | **Manrope Variable** | Clean geometric sans-serif at comfortable line-height (`1.6–1.85`). |
| Arabic calligraphy & Qur’an verses | **Amiri** (`400`, `700`) + **Aref Ruqaa** (`700` for big medallion words) | Always `dir="rtl"`, `lang="ar"`, `letter-spacing: normal` so cursive joining never breaks. Line-height `1.7–2.05` for full harakat clearance. |
| Urdu Nastaliq | **Noto Nastaliq Urdu** (`400`) | Always `lang="ur"`, `dir="rtl"`, `letter-spacing: normal`, generous `line-height` (`2.15–2.5`) so sloping Nastaliq descenders never clip. |

---

## Getting Started

### Prerequisites

- **Node.js 20.19+** (or Node 22 LTS recommended, required by Vite 7)
- **npm 10+** (ships with Node)

### Installation & Commands

Clone the repository and install dependencies:

```bash
git clone https://github.com/reyyanking110/13-Rajab.git
cd 13-Rajab
npm install
```

Run the available npm scripts:

| Command | Script | What it does |
| :--- | :--- | :--- |
| `npm run dev` | `vite` | Starts the Vite dev server with hot module replacement at `http://localhost:5173` (bound to `0.0.0.0`). |
| `npm run build` | `tsc -b && vite build` | Runs TypeScript project build checks and bundles production assets into `dist/` (ES2020 target). |
| `npm run preview` | `vite preview` | Serves the built `dist/` folder locally at `http://localhost:4173` to verify the production bundle. |
| `npm run typecheck` | `tsc --noEmit` | Runs a full strict TypeScript check without emitting files. |

Typical workflow before opening a pull request:

```bash
npm run typecheck && npm run build
```

---

## Deploying on Vercel

This repository is preconfigured for **one-click / zero-config Vercel deployment** of Vite static apps. A `vercel.json` is already included with SPA-friendly rewrites so routes and refreshes resolve cleanly to `index.html`:

```json
{
  "rewrites": [
    { "source": "/(.*)", "destination": "/index.html" }
  ]
}
```

### Option A — Vercel Dashboard (Recommended)

1. Push or merge this branch into your repository on GitHub.
2. Go to [vercel.com/new](https://vercel.com/new) and click **Import** next to `13-Rajab`.
3. Verify the auto-detected settings:
   - **Framework Preset:** `Vite`
   - **Install Command:** `npm install`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
4. Click **Deploy**. Vercel will build `dist/` and publish a global HTTPS URL (for example, `https://13-rajab.vercel.app`).

### Option B — Vercel CLI

```bash
# Install Vercel CLI globally (or use npx vercel)
npm install -g vercel

# Authenticate and link your project interactively
vercel

# Create a production deployment
vercel --prod
```

### Post-Deployment Sharing Notes

- **Automatic links & share images:** WhatsApp shared messages include the current site URL (`window.location.origin + pathname`), and `App.tsx` automatically upgrades `og:image` and `twitter:image` meta tags to absolute URLs on your live domain.
- **Static assets:** All icons (`favicon.svg`, `favicon-32.png`, `apple-touch-icon.png`), `og-image.jpg`, `robots.txt`, and `site.webmanifest` live in `public/` and are copied straight into `dist/`.

---

## Project Structure

```text
13-Rajab/
├── docs/
│   ├── assets/
│   │   ├── preview-banner.jpg          # README emerald & gold hero banner
│   │   └── presentation.gif            # 3D-style animated showcase loop
│   └── screenshots/                    # Real desktop, tablet, mobile & exported-card captures
├── public/
│   ├── images/
│   │   ├── sanctuary-arches.webp       # Hero sanctuary arches backdrop
│   │   ├── emerald-brocade.webp        # Emerald silk brocade texture
│   │   └── minarets-dusk.webp          # Closing section minarets at dusk
│   ├── apple-touch-icon.png            # 180×180 touch icon
│   ├── favicon-32.png                  # 32×32 PNG fallback favicon
│   ├── favicon.svg                     # Custom geometric Khatam medallion SVG icon
│   ├── og-image.jpg                    # 1200×630 social share preview image
│   ├── robots.txt
│   └── site.webmanifest
├── src/
│   ├── components/
│   │   ├── Blessing.tsx / Blessing.css           # Interactive lantern & trilingual du’as
│   │   ├── Finale.tsx / Finale.css               # Closing supplication card & footer
│   │   ├── GreetingCardArtwork.tsx               # Inline-styled 1080×1350 export artwork
│   │   ├── Greetings.tsx / Greetings.css         # Arabic, Urdu, English greeting cards
│   │   ├── Hero.tsx / Hero.css                   # Full-screen opening, calligraphy & arch
│   │   ├── Navbar.tsx / Navbar.css               # Sticky navbar, progress bar, mobile drawer
│   │   ├── ShareStudio.tsx / ShareStudio.css     # Accessible card-customization modal
│   │   ├── Story.tsx / Story.css                 # Story manuscript & historical pillars
│   │   ├── Toast.tsx / Toast.css                 # Context-based toast notifications
│   │   ├── Virtues.tsx / Virtues.css             # Interactive medallion, 4 virtues & Qur’an
│   │   ├── canvas/
│   │   │   ├── LightCanvas.tsx / .css            # Optimized golden light & burst engine
│   │   ├── geometry/
│   │   │   ├── Geometry.tsx / .css               # Star8, Shamsa, lattice & arch SVG ornaments
│   │   └── ui/
│   │       ├── Icons.tsx                         # Crisp inline SVG icons (official WhatsApp mark)
│   │       ├── Reveal.tsx / Reveal.css           # Scroll-triggered reveal wrapper
│   │       └── SectionHeading.tsx / .css         # Reusable bilingual section header
│   ├── data/
│   │   └── content.ts                            # GREETINGS, VIRTUES, BLESSINGS, themes, share text
│   ├── hooks/
│   │   ├── useReducedMotion.ts                   # Reactive prefers-reduced-motion hook
│   │   ├── useReveal.ts                          # IntersectionObserver reveal-once hook
│   │   └── useScrollState.ts                     # Scroll progress & scrolled navbar state
│   ├── styles/
│   │   ├── base.css                              # Reset, utilities, luxury buttons, focus styles
│   │   ├── fonts.css                             # Self-hosted WOFF2 @font-face declarations
│   │   └── tokens.css                            # Palette, typography, spacing, z-index tokens
│   ├── utils/
│   │   ├── cardExport.ts                         # SVG <foreignObject> -> 1080×1350 PNG export
│   │   ├── noor.ts                               # CustomEvent helper to emit golden light bursts
│   │   └── share.ts                              # WhatsApp share, single-tab openExternal, copy, shareFiles
│   ├── App.tsx                                   # App shell & ShareStudio orchestration
│   ├── main.tsx                                  # Entry point (styles & fonts loaded once here)
│   └── vite-env.d.ts
├── index.html                                    # SEO, Open Graph, Twitter, JSON-LD, icon links
├── LICENSE                                       # MIT License
├── package.json
├── tsconfig.json / tsconfig.app.json / tsconfig.node.json
├── vercel.json                                   # Vercel SPA rewrite configuration
└── vite.config.ts
```

---

## Design & Quality Principles

1. **Reverence first.** Subject matter is handled with warmth, dignity, and universal language for all visitors — no personalization to a single recipient and no sectarian divisiveness.
2. **Honest content, zero filler.** No fake visitor counters, invented statistics, fabricated testimonials, or misattributed hadith gradings. Qur’an verses are cited by surah and ayah (`Surah Al-Insan · Qur’an 76:8–9`, `Al-Baqarah 2:201`).
3. **Script-correct typography.** Letter-spacing is never applied to Arabic or Urdu (Latin kerning on joined scripts breaks ligatures). Nastaliq always gets generous line-height (`2.15+`).
4. **Performance-minded motion.** Animations favor `transform` and `opacity`, offscreen reveals disconnect their observers once visible, particles are pre-rendered onto sprite canvases, and background tabs pause the animation loop.
5. **Dependency discipline.** Only runtime libraries that earn their place (React + self-hosted font packages) and minimal dev tooling (Vite, TypeScript, types). Canvas effects, SVG geometry, and card export are hand-built with web standards.

---

## Contributing

Contributions that elevate craftsmanship and respect for this occasion are welcome!

1. **Fork the repository** and create a feature branch from `main`:
   ```bash
   git checkout -b feat/your-improvement
   ```
2. **Make focused changes** following the principles above:
   - Keep wording **universal** (never addressed to one named individual).
   - Preserve exact headline spelling (`Wiladat-e-Mola Ali (A.S.) Mubarak`).
   - Never use `letter-spacing` on Arabic or Urdu text, and give Nastaliq ample `line-height`.
   - If editing `src/components/GreetingCardArtwork.tsx`, keep **all styles inline via the `style` prop** and use **inline `<svg>` only** — external CSS classes and background images are stripped inside the serialized `<foreignObject>` PNG export. If you add or swap fonts for export, embed their `.woff2` files in `src/utils/cardExport.ts`.
3. **Verify types, build, and interactions** locally:
   ```bash
   npm run typecheck
   npm run build
   npm run preview
   ```
   Check mobile (`390px`), tablet (`768px`), and desktop (`1440px`) widths for horizontal overflow, verify all WhatsApp/copy/download buttons, and test with reduced motion enabled.
4. **Open a Pull Request** with a clear description, screenshots of visual changes, and confirmation that typecheck and build pass.

---

## License

This project is released under the **MIT License**.

Copyright (c) 2026 **13 Rajab Celebration Contributors**

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the “Software”), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the conditions set forth in the **[LICENSE](LICENSE)** file.

*Bundled typefaces via Fontsource are licensed under their respective open font licenses (SIL Open Font License 1.1). Religious texts and calligraphy belong to the shared heritage of believers — please share greetings and blessings with peace and sincerity.*

---

<div align="center">

**اللَّهُمَّ بَارِكْ لَنَا فِي هَذَا الْيَوْمِ**

*Made with reverence for 13 Rajab al-Murajjab — Wiladat-e-Mola Ali (A.S.) Mubarak.*

</div>
