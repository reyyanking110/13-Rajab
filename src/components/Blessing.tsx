import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { BLESSINGS, type Language } from '../data/content';
import { buildWhatsAppText } from '../data/content';
import { shareOnWhatsApp } from '../utils/share';
import { emitNoorBurst } from '../utils/noor';
import { GeometricLattice, Shamsa } from './geometry/Geometry';
import { SectionHeading } from './ui/SectionHeading';
import { Reveal } from './ui/Reveal';
import { SparkleIcon, WhatsAppIcon } from './ui/Icons';
import './Blessing.css';

const LANG_TABS: { id: Language; label: string; className: string }[] = [
  { id: 'en', label: 'English', className: 'latin' },
  { id: 'ur', label: 'اردو', className: 'urdu' },
  { id: 'ar', label: 'العربية', className: 'arabic' },
];

export function Blessing() {
  const [index, setIndex] = useState(0);
  const [lang, setLang] = useState<Language>('en');
  const [swingKey, setSwingKey] = useState(0);
  const lanternRef = useRef<HTMLButtonElement | null>(null);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    const list = timers.current;
    return () => list.forEach((t) => window.clearTimeout(t));
  }, []);

  const kindle = (customX?: number, customY?: number) => {
    const el = lanternRef.current;
    let cx = customX ?? window.innerWidth / 2;
    let cy = customY ?? window.innerHeight / 2;
    if (el) {
      const r = el.getBoundingClientRect();
      if (customX === undefined) {
        cx = r.left + r.width / 2;
        cy = r.top + r.height / 2;
      }
    }

    emitNoorBurst(cx, cy, 1.9);
    const t1 = window.setTimeout(() => {
      emitNoorBurst(Math.max(40, cx - Math.min(220, window.innerWidth * 0.22)), Math.max(80, cy - 60), 1.1);
    }, 160);
    const t2 = window.setTimeout(() => {
      emitNoorBurst(Math.min(window.innerWidth - 40, cx + Math.min(220, window.innerWidth * 0.22)), Math.max(80, cy - 40), 1.2);
    }, 320);
    timers.current.push(t1, t2);

    setSwingKey((k) => k + 1);
    setIndex((i) => (i + 1) % BLESSINGS.length);
  };

  const onLanternClick = (e: MouseEvent<HTMLButtonElement>) => {
    kindle(e.clientX || undefined, e.clientY || undefined);
  };

  const shareBlessing = (e: MouseEvent<HTMLButtonElement>) => {
    const wish = BLESSINGS[index];
    const r = e.currentTarget.getBoundingClientRect();
    emitNoorBurst(r.left + r.width / 2, r.top, 1.2);
    shareOnWhatsApp(buildWhatsAppText(wish[lang], lang));
  };

  const wish = BLESSINGS[index];
  const dir = lang === 'en' ? 'ltr' : 'rtl';

  return (
    <section id="blessing" className="section blessing-section" aria-labelledby="blessing-title">
      <div className="blessing__lattice" aria-hidden="true">
        <GeometricLattice size={100} opacity={0.07} />
      </div>

      <div className="container">
        <SectionHeading
          kicker="Interactive Celebration"
          arabicKicker="نُورٌ وَبَرَكَةٌ"
          title={
            <span id="blessing-title">
              Kindle the <em>Light of Blessings</em>
            </span>
          }
          lead="Touch the lantern to release a shower of golden light and receive a heartfelt du’a for you and your loved ones. Share its light forward on WhatsApp."
        />

        <Reveal variant="scale" className="blessing__stage-wrap">
          <div className="blessing__stage">
            <div className="blessing__stage-mandala" aria-hidden="true">
              <Shamsa />
            </div>

            <button
              ref={lanternRef}
              type="button"
              className="lantern-btn"
              onClick={onLanternClick}
              aria-label="Kindle the golden lantern and reveal a blessing"
              title="Tap to kindle light"
            >
              <span className="lantern-btn__halo" key={`halo-${swingKey}`} aria-hidden="true" />
              <svg
                key={`svg-${swingKey}`}
                className={`lantern-svg ${swingKey > 0 ? 'lantern-svg--swing' : ''}`}
                viewBox="0 0 180 270"
                width="172"
                height="258"
                fill="none"
                aria-hidden="true"
              >
                <defs>
                  <linearGradient id="lanternGold" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#fbebb6" />
                    <stop offset="32%" stopColor="#dfb84f" />
                    <stop offset="62%" stopColor="#9e6f1e" />
                    <stop offset="86%" stopColor="#e8c76b" />
                    <stop offset="100%" stopColor="#f7e7b4" />
                  </linearGradient>
                  <linearGradient id="lanternGlass" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#fff4c8" stopOpacity="0.95" />
                    <stop offset="50%" stopColor="#ffcc55" stopOpacity="0.88" />
                    <stop offset="100%" stopColor="#d98b22" stopOpacity="0.72" />
                  </linearGradient>
                  <radialGradient id="lanternCore" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#fffbe6" />
                    <stop offset="55%" stopColor="#ffe08a" stopOpacity="0.8" />
                    <stop offset="100%" stopColor="#ffb833" stopOpacity="0" />
                  </radialGradient>
                </defs>

                {/* Chain */}
                <line x1="90" y1="0" x2="90" y2="26" stroke="url(#lanternGold)" strokeWidth="2.2" strokeDasharray="4 3" />
                <circle cx="90" cy="28" r="4.5" stroke="url(#lanternGold)" strokeWidth="2" />

                {/* Cap */}
                <path d="M46 76 C54 46 74 36 90 34 C106 36 126 46 134 76 Z" fill="url(#lanternGold)" opacity="0.95" />
                <path d="M56 72 C64 52 78 44 90 43 C102 44 116 52 124 72" stroke="#7c5517" strokeWidth="1" fill="none" opacity="0.6" />
                <circle cx="90" cy="34" r="3" fill="#f9edc7" />
                <rect x="40" y="76" width="100" height="8" rx="3" fill="url(#lanternGold)" />

                {/* Glass body */}
                <path d="M44 86 L36 176 L90 204 L144 176 L136 86 Z" fill="url(#lanternGlass)" />
                <circle cx="90" cy="132" r="42" fill="url(#lanternCore)" />

                {/* Lantern ribs & filigree */}
                <path
                  d="M44 86 L36 176 L90 204 L144 176 L136 86 Z"
                  stroke="url(#lanternGold)"
                  strokeWidth="3.2"
                  strokeLinejoin="round"
                  fill="none"
                />
                <line x1="68" y1="86" x2="64" y2="190" stroke="url(#lanternGold)" strokeWidth="2.2" />
                <line x1="112" y1="86" x2="116" y2="190" stroke="url(#lanternGold)" strokeWidth="2.2" />

                {/* 8-point star cutouts */}
                <g stroke="#8c5c16" strokeWidth="1.4" fill="rgba(10,45,31,0.55)">
                  <path d="M90 106 l5 12 12 5 -12 5 -5 12 -5 -12 -12 -5 12 -5 Z" />
                  <circle cx="90" cy="123" r="6" fill="#fff7d6" stroke="#a87820" />
                  <path d="M54 112 l3 8 8 3 -8 3 -3 8 -3 -8 -8 -3 8 -3 Z" transform="translate(4 8)" />
                  <path d="M126 112 l3 8 8 3 -8 3 -3 8 -3 -8 -8 -3 8 -3 Z" transform="translate(-4 8)" />
                </g>

                {/* Base */}
                <path d="M32 176 L62 214 L118 214 L148 176 L90 204 Z" fill="url(#lanternGold)" opacity="0.96" />
                <rect x="60" y="214" width="60" height="8" rx="3" fill="url(#lanternGold)" />
                <path d="M90 222 C84 230 84 238 90 244 C96 238 96 230 90 222 Z" fill="url(#lanternGold)" />
                <circle cx="90" cy="248" r="3.5" fill="#f3d98b" />
              </svg>
              <span className="lantern-btn__hint">Tap to illuminate</span>
            </button>

            <div className="blessing__lang-tabs" role="group" aria-label="Blessing language">
              {LANG_TABS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  className={`blessing__lang-tab blessing__lang-tab--${t.className} ${lang === t.id ? 'is-active' : ''}`}
                  onClick={() => setLang(t.id)}
                  aria-pressed={lang === t.id}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="blessing-card" aria-live="polite">
              <div className="blessing-card__inner" key={`${wish.id}-${lang}`}>
                {lang === 'ar' && (
                  <p className="blessing-card__text blessing-card__text--ar" lang="ar" dir={dir}>
                    {wish.ar}
                  </p>
                )}
                {lang === 'ur' && (
                  <p className="blessing-card__text blessing-card__text--ur" lang="ur" dir={dir}>
                    {wish.ur}
                  </p>
                )}
                {lang === 'en' && (
                  <p className="blessing-card__text blessing-card__text--en" lang="en" dir={dir}>
                    {wish.en}
                  </p>
                )}
                {wish.sourceLabel && lang === 'en' && (
                  <span className="blessing-card__source">{wish.sourceLabel}</span>
                )}
              </div>
            </div>

            <div className="blessing__actions">
              <button type="button" className="btn btn-gold" onClick={() => kindle()}>
                <SparkleIcon size={18} />
                Kindle a Blessing
              </button>
              <button type="button" className="btn btn-outline" onClick={shareBlessing}>
                <WhatsAppIcon size={18} />
                Share This Blessing
              </button>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
