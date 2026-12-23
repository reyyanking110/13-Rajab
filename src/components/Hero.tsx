import { useCallback, type CSSProperties } from 'react';
import { GREETINGS, buildWhatsAppText } from '../data/content';
import { shareOnWhatsApp } from '../utils/share';
import { emitNoorBurst } from '../utils/noor';
import { GeometricLattice, Shamsa } from './geometry/Geometry';
import { ArrowDownIcon, SparkleIcon, WhatsAppIcon } from './ui/Icons';
import { useReducedMotion } from '../hooks/useReducedMotion';
import './Hero.css';

interface HeroProps {
  onOpenStudio: () => void;
}

const CALLOUT_WORDS = ['سَلَامٌ', 'عَلَيْكَ', 'يَا', 'أَمِيرَ', 'الْمُؤْمِنِينَ'];

export function Hero({ onOpenStudio }: HeroProps) {
  const reducedMotion = useReducedMotion();

  const handleMouseParallax = useCallback(
    (e: React.MouseEvent<HTMLElement>) => {
      if (reducedMotion) return;
      const el = e.currentTarget;
      const rect = el.getBoundingClientRect();
      const px = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      const py = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      el.style.setProperty('--px', px.toFixed(3));
      el.style.setProperty('--py', py.toFixed(3));
    },
    [reducedMotion],
  );

  const handleWhatsApp = () => {
    shareOnWhatsApp(buildWhatsAppText(GREETINGS.en.message, 'en'));
  };

  const handleKindle = (e: React.MouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    emitNoorBurst(rect.left + rect.width / 2, rect.top + rect.height / 2, 2);
    emitNoorBurst(window.innerWidth * 0.25, window.innerHeight * 0.38, 1.4);
    emitNoorBurst(window.innerWidth * 0.75, window.innerHeight * 0.38, 1.4);
  };

  return (
    <section id="hero" className="hero" aria-labelledby="hero-title" onMouseMove={handleMouseParallax}>
      {/* Cinematic photographic sanctuary backdrop */}
      <div className="hero__backdrop" aria-hidden="true">
        <div className="hero__photo-parallax">
          <img
            src="/images/sanctuary-arches.webp"
            alt=""
            width={1920}
            height={1080}
            className="hero__photo"
            fetchPriority="high"
            decoding="async"
          />
        </div>
        <div className="hero__scrim" />
        <div className="hero__rays hero__rays--a" />
        <div className="hero__rays hero__rays--b" />
        <div className="hero__rays hero__rays--c" />
      </div>

      {/* Animated Islamic geometry layers */}
      <div className="hero__geometry" aria-hidden="true">
        <GeometricLattice className="hero__lattice" size={116} opacity={0.11} />
        <div className="hero__shamsa">
          <Shamsa />
        </div>
        <div className="hero__corner-fade hero__corner-fade--left" />
        <div className="hero__corner-fade hero__corner-fade--right" />
      </div>

      {/* Draw-on Mihrab arch frame */}
      <div className="hero__arch-wrap" aria-hidden="true">
        <svg className="hero__arch-svg" viewBox="0 0 1000 1120" fill="none" preserveAspectRatio="none">
          <defs>
            <linearGradient id="heroArchGold" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#f7e7b4" stopOpacity="0.88" />
              <stop offset="35%" stopColor="#d4af37" stopOpacity="0.52" />
              <stop offset="85%" stopColor="#c89b3c" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#c89b3c" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="heroArchGold2" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#e8cb78" stopOpacity="0.55" />
              <stop offset="100%" stopColor="#c89b3c" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path
            className="hero__arch-path"
            pathLength={100}
            d="M 30 1120 L 30 285 C 30 110 350 105 500 20 C 650 105 970 110 970 285 L 970 1120"
            stroke="url(#heroArchGold)"
            strokeWidth="1.5"
            vectorEffect="non-scaling-stroke"
          />
          <path
            className="hero__arch-path hero__arch-path--second"
            pathLength={100}
            d="M 46 1120 L 46 292 C 46 126 358 120 500 38 C 642 120 954 126 954 292 L 954 1120"
            stroke="url(#heroArchGold2)"
            strokeWidth="0.9"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      </div>

      {/* Foreground content */}
      <div className="hero__content container">
        <div className="hero__kicker anim-enter anim-enter--1">
          <span className="hero__kicker-star" aria-hidden="true">✦</span>
          <span>13 Rajab al-Murajjab</span>
          <span className="hero__kicker-ar arabic-text" lang="ar" dir="rtl">الْمُبَارَك</span>
          <span className="hero__kicker-star" aria-hidden="true">✦</span>
        </div>

        <div className="hero__calligraphy-block">
          <p className="hero__calligraphy arabic-text" lang="ar" dir="rtl" aria-label="سَلَامٌ عَلَيْكَ يَا أَمِيرَ الْمُؤْمِنِينَ">
            {CALLOUT_WORDS.map((word, i) => (
              <span
                key={word}
                aria-hidden="true"
                className="hero__calli-word"
                style={{ animationDelay: `${0.25 + i * 0.18}s` } as CSSProperties}
              >
                {word}
              </span>
            ))}
          </p>
        </div>

        <div className="hero__title-orn anim-enter anim-enter--2" aria-hidden="true">
          <span />
          <svg width="26" height="26" viewBox="0 0 26 26" fill="none">
            <path d="M13 1l3 9 9 3-9 3-3 9-3-9-9-3 9-3 3-9Z" fill="#e8cb78" fillOpacity="0.85" />
          </svg>
          <span />
        </div>

        <h1 id="hero-title" className="hero__title">
          <span className="hero__title-main">Wiladat-e-Mola Ali (A.S.)</span>{' '}
          <em className="hero__title-em">Mubarak</em>
        </h1>

        <p className="hero__lead anim-enter anim-enter--4">
          On the blessed thirteenth night of Rajab, we rejoice in the light, knowledge, courage, and grace of Imam Ali ibn Abi Talib (A.S.).
        </p>

        <div className="hero__actions anim-enter anim-enter--5">
          <button type="button" className="btn btn-gold hero__btn" onClick={handleWhatsApp}>
            <WhatsAppIcon size={19} />
            Share on WhatsApp
          </button>
          <button type="button" className="btn btn-outline hero__btn" onClick={onOpenStudio}>
            <SparkleIcon size={18} />
            Open the Royal Letter
          </button>
        </div>

        <div className="hero__bottom anim-enter anim-enter--6">
          <button type="button" className="hero__kindle" onClick={handleKindle} title="Release a golden light celebration">
            <span className="hero__kindle-star" aria-hidden="true">✦</span>
            <span>Kindle golden light</span>
          </button>
          <a href="#story" className="hero__scroll-cue" aria-label="Scroll down to the story of 13 Rajab">
            <span>Discover the blessing</span>
            <span className="hero__scroll-icon" aria-hidden="true">
              <ArrowDownIcon size={15} />
            </span>
          </a>
        </div>
      </div>
    </section>
  );
}
