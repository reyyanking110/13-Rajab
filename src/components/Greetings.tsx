import { useState, type MouseEvent } from 'react';
import {
  GREETINGS,
  LANGUAGE_ORDER,
  buildWhatsAppText,
  type Language,
} from '../data/content';
import { copyText, shareOnWhatsApp } from '../utils/share';
import { emitNoorBurst } from '../utils/noor';
import { SectionHeading } from './ui/SectionHeading';
import { Reveal } from './ui/Reveal';
import { OrnamentalDivider, Star8 } from './geometry/Geometry';
import { CheckIcon, CopyIcon, SparkleIcon, WhatsAppIcon } from './ui/Icons';
import { useToast } from './Toast';
import './Greetings.css';

interface GreetingsProps {
  onOpenStudio: (lang?: Language) => void;
}

export function Greetings({ onOpenStudio }: GreetingsProps) {
  const [copiedLang, setCopiedLang] = useState<Language | null>(null);
  const { notify } = useToast();

  const handleCopy = async (lang: Language, e: MouseEvent<HTMLButtonElement>) => {
    // Capture rect synchronously before awaiting: e.currentTarget becomes null after await.
    const rect = e.currentTarget.getBoundingClientRect();
    const ok = await copyText(GREETINGS[lang].message);
    if (ok) {
      setCopiedLang(lang);
      notify(
        lang === 'ar'
          ? 'Arabic greeting copied to clipboard'
          : lang === 'ur'
            ? 'Urdu greeting copied to clipboard'
            : 'Greeting message copied to clipboard',
      );
      emitNoorBurst(rect.left + rect.width / 2, rect.top + rect.height / 2, 0.85);
      window.setTimeout(() => {
        setCopiedLang((prev) => (prev === lang ? null : prev));
      }, 2400);
    } else {
      notify('Please long-press or select the text to copy manually.');
    }
  };

  const handleShare = (lang: Language, e: MouseEvent<HTMLButtonElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    emitNoorBurst(r.left + r.width / 2, r.top + r.height / 2, 1);
    shareOnWhatsApp(buildWhatsAppText(GREETINGS[lang].message, lang));
  };

  const onCardMove = (e: MouseEvent<HTMLElement>) => {
    const card = e.currentTarget;
    const rect = card.getBoundingClientRect();
    card.style.setProperty('--gx', `${e.clientX - rect.left}px`);
    card.style.setProperty('--gy', `${e.clientY - rect.top}px`);
  };

  return (
    <section id="greetings" className="section greetings-section" aria-labelledby="greetings-title">
      <div className="greetings__aura" aria-hidden="true" />

      <div className="container">
        <SectionHeading
          kicker="Arabic · Urdu · English"
          title={
            <span id="greetings-title">
              Greetings in <em>Three Tongues</em>
            </span>
          }
          lead="From the calligraphy of Arabic and the flowing grace of Urdu Nastaliq to the warmth of English — choose a greeting, share it on WhatsApp, or turn it into a keepsake card."
        />

        <div className="greetings-grid">
          {LANGUAGE_ORDER.map((lang, i) => {
            const g = GREETINGS[lang];
            const isCopied = copiedLang === lang;
            return (
              <Reveal key={lang} delay={i * 130} variant="up" className="greetings-col">
                <article
                  className={`g-card g-card--${lang}`}
                  aria-label={`${g.labelEnglish} greeting`}
                  onMouseMove={onCardMove}
                >
                  <div className="g-card__crown-glow" aria-hidden="true" />
                  <svg className="g-card__fan" viewBox="0 0 200 110" fill="none" aria-hidden="true">
                    <circle cx="100" cy="105" r="88" stroke="currentColor" strokeWidth="0.7" opacity="0.6" />
                    <circle cx="100" cy="105" r="68" stroke="currentColor" strokeWidth="0.7" opacity="0.7" />
                    {Array.from({ length: 13 }, (_, k) => {
                      const angle = Math.PI + (k * Math.PI) / 12;
                      const x1 = 100 + Math.cos(angle) * 26;
                      const y1 = 105 + Math.sin(angle) * 26;
                      const x2 = 100 + Math.cos(angle) * 96;
                      const y2 = 105 + Math.sin(angle) * 96;
                      return <line key={k} x1={x1} y1={y1} x2={x2} y2={y2} stroke="currentColor" strokeWidth="0.75" opacity="0.8" />;
                    })}
                  </svg>

                  <div className="g-card__head">
                    <div className="g-card__emblem">
                      <Star8 size={28} />
                    </div>
                    <div className="g-card__langline">
                      <span className={`g-card__native g-card__native--${g.headingFont}`} lang={g.lang} dir={g.dir}>
                        {g.labelNative}
                      </span>
                      {g.labelNative !== g.labelEnglish && (
                        <>
                          <span className="g-card__dot" aria-hidden="true">✦</span>
                          <span className="g-card__english">{g.labelEnglish}</span>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="g-card__body">
                    <h3 className={`g-card__heading g-card__heading--${g.headingFont}`} lang={g.lang} dir={g.dir}>
                      {g.heading}
                    </h3>

                    <div className="g-card__mini-rule" aria-hidden="true">
                      <span />
                      <i>◆</i>
                      <span />
                    </div>

                    <p className={`g-card__message g-card__message--${lang}`} lang={g.lang} dir={g.dir}>
                      {g.message}
                    </p>
                  </div>

                  <div className="g-card__foot">
                    <div className="g-card__stamp" aria-hidden="true">
                      <span />
                      <b>13 RAJAB AL-MURAJJAB</b>
                      <span />
                    </div>
                    <div className="g-card__actions">
                      <button
                        type="button"
                        className="g-card__btn g-card__btn--wa"
                        onClick={(e) => handleShare(lang, e)}
                        aria-label={`Share ${g.labelEnglish} greeting on WhatsApp`}
                      >
                        <WhatsAppIcon size={17} />
                        <span>WhatsApp</span>
                      </button>
                      <button
                        type="button"
                        className={`g-card__btn g-card__btn--copy ${isCopied ? 'is-copied' : ''}`}
                        onClick={(e) => handleCopy(lang, e)}
                        aria-label={`Copy ${g.labelEnglish} greeting text`}
                      >
                        {isCopied ? <CheckIcon size={16} /> : <CopyIcon size={16} />}
                        <span>{isCopied ? 'Copied' : 'Copy'}</span>
                      </button>
                    </div>
                  </div>
                </article>
              </Reveal>
            );
          })}
        </div>

        <Reveal delay={200} className="greetings__studio-banner">
          <div className="greetings__studio-copy">
            <OrnamentalDivider className="greetings__divider" />
            <p>
              Unseal a handwritten royal letter for the blessed 13th of Rajab — watch the parchment unfold and come alive with calligraphy.
            </p>
          </div>
          <button type="button" className="btn btn-gold" onClick={() => onOpenStudio('en')}>
            <SparkleIcon size={18} />
            Open the Royal Letter
          </button>
        </Reveal>
      </div>
    </section>
  );
}
