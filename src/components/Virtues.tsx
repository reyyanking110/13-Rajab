import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { VIRTUES } from '../data/content';
import { GeometricLattice, Shamsa, Star8, VirtueMotif } from './geometry/Geometry';
import { SectionHeading } from './ui/SectionHeading';
import { Reveal } from './ui/Reveal';
import { useReveal } from '../hooks/useReveal';
import './Virtues.css';

export function Virtues() {
  const [active, setActive] = useState(0);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const idx = Number((entry.target as HTMLElement).dataset.index);
            if (!Number.isNaN(idx)) setActive(idx);
          }
        }
      },
      { rootMargin: '-32% 0px -46% 0px', threshold: 0 },
    );
    cardRefs.current.forEach((el) => el && observer.observe(el));
    return () => observer.disconnect();
  }, []);

  const activeVirtue = VIRTUES[active];

  const onCardMove = (e: MouseEvent<HTMLElement>) => {
    const el = e.currentTarget;
    const r = el.getBoundingClientRect();
    el.style.setProperty('--vx', `${e.clientX - r.left}px`);
    el.style.setProperty('--vy', `${e.clientY - r.top}px`);
  };

  return (
    <section id="virtues" className="section virtues-section" aria-labelledby="virtues-title">
      <div className="virtues__bg-lattice" aria-hidden="true">
        <GeometricLattice size={128} opacity={0.06} />
      </div>

      <div className="container">
        <SectionHeading
          kicker="Virtues of Imam Ali (A.S.)"
          arabicKicker="مَنَاقِبُ الْأَمِير"
          title={
            <span id="virtues-title">
              The Legacy of <em>Mola Ali (A.S.)</em>
            </span>
          }
          lead="Four timeless qualities remembered across generations — knowledge that illuminates, courage that protects, justice that endures, and generosity that asks for nothing in return."
        />

        <div className="virtues__layout">
          <aside className="virtues__stage" aria-label="Virtue calligraphy medallion">
            <div className="virtues__medallion">
              <div className="virtues__shamsa" aria-hidden="true">
                <Shamsa />
              </div>
              <div className="virtues__disc">
                <div className="virtues__disc-ring" aria-hidden="true" />
                <div className="virtues__word-box">
                  <span
                    key={activeVirtue.word}
                    className="virtues__big-word arabic-text"
                    lang="ar"
                    dir="rtl"
                  >
                    {activeVirtue.word}
                  </span>
                </div>
                <div className="virtues__tag-wrap">
                  <span key={activeVirtue.id} className="virtues__tag arabic-text" lang="ar" dir="rtl">
                    {activeVirtue.arabicTag}
                  </span>
                </div>
                <span className="virtues__honorific arabic-text" lang="ar" dir="rtl">
                  عَلَيْهِ السَّلَام
                </span>
              </div>
            </div>

            <div className="virtues__tabs" role="group" aria-label="Select a virtue">
              {VIRTUES.map((v, i) => (
                <button
                  key={v.id}
                  type="button"
                  className={`virtues__tab ${active === i ? 'is-active' : ''}`}
                  onClick={() => setActive(i)}
                  aria-pressed={active === i}
                  title={v.title}
                >
                  <span className="virtues__tab-num">{v.indexLabel}</span>
                  <span className="virtues__tab-word">{v.title.split(' ')[0]}</span>
                </button>
              ))}
            </div>
          </aside>

          <div className="virtues__list">
            {VIRTUES.map((v, i) => (
              <VirtueCard
                key={v.id}
                virtue={v}
                index={i}
                active={active === i}
                onActivate={() => setActive(i)}
                onMove={onCardMove}
                cardRef={(el) => {
                  cardRefs.current[i] = el;
                }}
              />
            ))}
          </div>
        </div>

        <Reveal variant="scale" className="quran-wrap">
          <div className="quran-card">
            <div className="quran-card__corners" aria-hidden="true">
              <Star8 size={22} />
              <Star8 size={22} />
              <Star8 size={22} />
              <Star8 size={22} />
            </div>
            <p className="eyebrow quran-card__kicker">Divine Praise of Generosity</p>
            <blockquote className="quran-card__quote">
              <span className="quran-card__line arabic-text" lang="ar" dir="rtl">
                وَيُطْعِمُونَ الطَّعَامَ عَلَى حُبِّهِ مِسْكِينًا وَيَتِيمًا وَأَسِيرًا
              </span>
              <span className="quran-card__line arabic-text" lang="ar" dir="rtl">
                إِنَّمَا نُطْعِمُكُمْ لِوَجْهِ اللَّهِ لَا نُرِيدُ مِنكُمْ جَزَاءً وَلَا شُكُورًا
              </span>
            </blockquote>
            <p className="quran-card__trans">
              “They feed, for the love of Him, the poor, the orphan, and the captive — saying: ‘We feed you only for the sake
              of Allah; we desire from you neither reward nor gratitude.’”
            </p>
            <p className="quran-card__cite">Surah Al-Insan · Qur’an 76:8–9</p>
            <p className="quran-card__note">
              Classical commentary (tafsir) preserves narrations connecting the revelation of these words to the
              generosity of Ali ibn Abi Talib (A.S.) and his household.
            </p>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

interface VirtueCardProps {
  virtue: (typeof VIRTUES)[number];
  index: number;
  active: boolean;
  onActivate: () => void;
  onMove: (e: MouseEvent<HTMLElement>) => void;
  cardRef: (el: HTMLDivElement | null) => void;
}

function VirtueCard({ virtue, index, active, onActivate, onMove, cardRef }: VirtueCardProps) {
  const { ref, visible } = useReveal<HTMLDivElement>(0.16);

  return (
    <div
      ref={(node) => {
        ref.current = node;
        cardRef(node);
      }}
      data-index={index}
      className={`v-item reveal reveal--up ${visible ? 'is-visible' : ''}`}
      style={{ transitionDelay: `${(index % 2) * 90}ms` }}
    >
      <article
        className={`v-card ${active ? 'is-active' : ''}`}
        onMouseMove={onMove}
        onMouseEnter={onActivate}
        onFocus={onActivate}
        onClick={onActivate}
      >
        <div className="v-card__top">
          <div className="v-card__motif">
            <VirtueMotif type={virtue.motif} />
          </div>
          <div className="v-card__numerals">
            <span className="v-card__roman">{virtue.indexLabel}</span>
            <span className="v-card__bar" aria-hidden="true" />
            <span className="v-card__ar-num arabic-text" lang="ar" dir="ltr" aria-hidden="true">
              {virtue.arabicNumeral}
            </span>
          </div>
        </div>

        <h3 className="v-card__title">{virtue.title}</h3>
        <p className="v-card__epithet">{virtue.epithet}</p>

        <div className="v-card__word-row">
          <span className="v-card__ar-word" lang="ar" dir="rtl">
            {virtue.word}
          </span>
          <span className="v-card__ar-rule" aria-hidden="true" />
        </div>

        <p className="v-card__desc">{virtue.description}</p>
      </article>
    </div>
  );
}
