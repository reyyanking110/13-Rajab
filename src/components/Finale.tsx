import { GREETINGS, buildWhatsAppText } from '../data/content';
import { shareOnWhatsApp } from '../utils/share';
import { emitNoorBurst } from '../utils/noor';
import { Star8 } from './geometry/Geometry';
import { Reveal } from './ui/Reveal';
import { ArrowUpIcon, SparkleIcon, WhatsAppIcon } from './ui/Icons';
import './Finale.css';

interface FinaleProps {
  onOpenStudio: () => void;
}

export function Finale({ onOpenStudio }: FinaleProps) {
  const handleShare = (e: React.MouseEvent<HTMLButtonElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    emitNoorBurst(r.left + r.width / 2, r.top, 2);
    shareOnWhatsApp(buildWhatsAppText(GREETINGS.en.message, 'en'));
  };

  return (
    <section id="closing" className="finale" aria-labelledby="closing-heading">
      <div className="finale__backdrop" aria-hidden="true">
        <img
          src="/images/minarets-dusk.webp"
          alt=""
          className="finale__img"
          width={1920}
          height={1080}
          loading="lazy"
          decoding="async"
        />
        <div className="finale__scrim" />
      </div>

      <div className="container finale__container">
        <Reveal variant="scale" className="finale-card-wrap">
          <div className="finale-card">
            <div className="finale-card__crescent" aria-hidden="true">
              <svg width="74" height="74" viewBox="0 0 74 74" fill="none">
                <defs>
                  <linearGradient id="finCres" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#f9edc7" />
                    <stop offset="55%" stopColor="#d4af37" />
                    <stop offset="100%" stopColor="#9a6d1f" />
                  </linearGradient>
                </defs>
                <path
                  d="M47 12a25 25 0 1 0 15 43A22 22 0 1 1 47 12Z"
                  fill="url(#finCres)"
                />
                <path d="M48 24l2.2 6.4L57 32.5l-6.8 2.2L48 41l-2.2-6.3L39 32.5l6.8-2.1L48 24Z" fill="#f7e7b4" />
              </svg>
            </div>

            <p className="finale-card__kicker">A Closing Supplication</p>

            <p className="finale-card__ar arabic-text" lang="ar" dir="rtl">
              تَقَبَّلَ اللَّهُ مِنَّا وَمِنْكُمْ
            </p>
            <p className="finale-card__trans">“May Allah accept from us and from you.”</p>

            <div className="finale-card__rule" aria-hidden="true">
              <span />
              <i />
              <span />
            </div>

            <h2 id="closing-heading" className="finale-card__title">
              Wiladat-e-Mola Ali (A.S.) <em>Mubarak</em>
            </h2>
            <p className="finale-card__wish">
              May the light of 13 Rajab al-Murajjab dwell in your home, guide your heart with wisdom, and fill your year
              with peace, courage, and generous joy.
            </p>
            <p className="finale-card__wish-ur urdu-text" lang="ur" dir="rtl">
              تیرہ رجب المرجب آپ کو اور آپ کے گھرانوں کو بہت بہت مبارک ہو!
            </p>

            <div className="finale-card__actions">
              <button type="button" className="btn btn-gold finale__btn" onClick={handleShare}>
                <WhatsAppIcon size={19} />
                Share on WhatsApp
              </button>
              <button type="button" className="btn btn-outline finale__btn" onClick={onOpenStudio}>
                <SparkleIcon size={18} />
                Open the Royal Letter
              </button>
            </div>
          </div>
        </Reveal>

        <footer className="footer">
          <div className="footer__top">
            <div className="footer__brand">
              <Star8 size={30} className="footer__star" />
              <div>
                <p className="footer__title">13 Rajab al-Murajjab</p>
                <p className="footer__sub">Wiladat-e-Mola Ali (A.S.) Mubarak</p>
              </div>
            </div>

            <nav className="footer__links" aria-label="Footer navigation">
              <a href="#story">Story</a>
              <a href="#greetings">Greetings</a>
              <a href="#virtues">Virtues</a>
              <a href="#blessing">Blessings</a>
              <a href="#hero" className="footer__top-link" aria-label="Back to top">
                <span>Top</span>
                <ArrowUpIcon size={14} />
              </a>
            </nav>
          </div>
          <div className="footer__bottom">
            <p>A universal celebration crafted with reverence — made for everyone to enjoy and share.</p>
            <p className="footer__arabic arabic-text" lang="ar" dir="rtl">
              اللَّهُمَّ بَارِكْ لَنَا فِي هَذَا الْيَوْمِ
            </p>
          </div>
        </footer>
      </div>
    </section>
  );
}
