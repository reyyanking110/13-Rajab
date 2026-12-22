import { useCallback, useEffect, useRef, useState } from 'react';
import {
  CARD_THEMES,
  GREETINGS,
  buildCardShareText,
  type CardTheme,
  type Language,
} from '../data/content';
import { copyText, shareFiles, shareOnWhatsApp } from '../utils/share';
import { cardFileName, downloadBlob, renderGreetingCardBlob } from '../utils/cardExport';
import { emitNoorBurst } from '../utils/noor';
import { GreetingCardArtwork } from './GreetingCardArtwork';
import { CheckIcon, CloseIcon, CopyIcon, DownloadIcon, ShareIcon, WhatsAppIcon } from './ui/Icons';
import { useToast } from './Toast';
import './ShareStudio.css';

interface ShareStudioProps {
  open: boolean;
  initialLang: Language;
  onClose: () => void;
}

const STUDIO_LANGS: { id: Language; native: string; mode: 'ar' | 'ur' | 'en' }[] = [
  { id: 'ar', native: 'العربية', mode: 'ar' },
  { id: 'ur', native: 'اردو', mode: 'ur' },
  { id: 'en', native: 'English', mode: 'en' },
];

export function ShareStudio({ open, initialLang, onClose }: ShareStudioProps) {
  const [lang, setLang] = useState<Language>(initialLang);
  const [theme, setTheme] = useState<CardTheme>('emerald');
  const [message, setMessage] = useState<string>(GREETINGS[initialLang].message);
  const [busyMode, setBusyMode] = useState<'download' | 'share' | null>(null);
  const [copied, setCopied] = useState(false);

  const dialogRef = useRef<HTMLDivElement | null>(null);
  const cardRef = useRef<HTMLDivElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const boxRef = useRef<HTMLDivElement | null>(null);
  const prevFocusRef = useRef<HTMLElement | null>(null);
  const [scale, setScale] = useState(0.28);

  const { notify } = useToast();

  // Sync defaults when the modal opens or external trigger requests a language
  useEffect(() => {
    if (!open) return;
    setLang(initialLang);
    setMessage(GREETINGS[initialLang].message);
    setCopied(false);
  }, [open, initialLang]);

  // Scale preview box cleanly to available dimensions
  useEffect(() => {
    if (!open) return;
    const box = boxRef.current;
    if (!box) return;
    const update = () => {
      const r = box.getBoundingClientRect();
      const w = Math.max(120, r.width - 8);
      const h = Math.max(160, r.height - 8);
      setScale(Math.min(w / 1080, h / 1350));
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(box);
    window.addEventListener('resize', update);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', update);
    };
  }, [open]);

  // Scroll lock, focus management, Escape & focus trap
  useEffect(() => {
    if (!open) return;
    prevFocusRef.current = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const t = window.setTimeout(() => closeBtnRef.current?.focus(), 60);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key !== 'Tab' || !dialogRef.current) return;
      const focusables = Array.from(
        dialogRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), textarea, input, select, a[href], [tabindex]:not([tabindex="-1"])',
        ),
      ).filter((el) => el.offsetParent !== null || el === document.activeElement);

      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };

    window.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
      prevFocusRef.current?.focus?.();
    };
  }, [open, onClose]);

  const handleSelectLang = (l: Language) => {
    setLang(l);
    setMessage(GREETINGS[l].message);
    setCopied(false);
  };

  const handleDownload = useCallback(async () => {
    if (!cardRef.current || busyMode) return;
    setBusyMode('download');
    try {
      const blob = await renderGreetingCardBlob(cardRef.current);
      downloadBlob(blob, cardFileName(lang));
      emitNoorBurst(window.innerWidth / 2, window.innerHeight / 2, 1.8);
      notify('Your greeting card has been downloaded!');
    } catch {
      notify('Download failed. Please try again or share as text.');
    } finally {
      setBusyMode(null);
    }
  }, [busyMode, lang, notify]);

  const handleShareImage = async () => {
    if (!cardRef.current || busyMode) return;
    setBusyMode('share');
    try {
      const blob = await renderGreetingCardBlob(cardRef.current);
      const file = new File([blob], cardFileName(lang), { type: 'image/png' });
      const status = await shareFiles(file ? [file] : [], 'Wiladat-e-Mola Ali (A.S.) Mubarak', buildCardShareText(message, lang));
      if (status === 'shared') {
        emitNoorBurst(window.innerWidth / 2, window.innerHeight / 2, 1.6);
        notify('Sharing your greeting card!');
      } else if (status === 'unsupported' || status === 'error') {
        downloadBlob(blob, cardFileName(lang));
        notify('Card image downloaded — attach it directly in any WhatsApp chat or Status!');
      }
    } catch {
      notify('Could not share image right now. Please use Download PNG.');
    } finally {
      setBusyMode(null);
    }
  };

  const handleWhatsApp = () => {
    shareOnWhatsApp(buildCardShareText(message, lang));
  };

  const handleCopy = async () => {
    const ok = await copyText(message);
    if (ok) {
      setCopied(true);
      notify('Greeting text copied to clipboard!');
      window.setTimeout(() => setCopied(false), 2400);
    } else {
      notify('Select the message text to copy manually.');
    }
  };

  if (!open) return null;

  const g = GREETINGS[lang];

  return (
    <div
      className="studio-overlay"
      data-noor-ignore="true"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        className="studio-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="studio-title"
      >
        <div className="studio-preview-pane">
          <div className="studio-preview-pane__meta">
            <span className="studio-live-dot" aria-hidden="true" />
            <span>Live Artwork Preview</span>
            <b>1080 × 1350</b>
          </div>

          <div className="studio-canvas-box" ref={boxRef}>
            <div
              className="studio-card-frame"
              style={{ width: `${Math.round(1080 * scale)}px`, height: `${Math.round(1350 * scale)}px` }}
            >
              <div style={{ transform: `scale(${scale})`, transformOrigin: 'top left', width: '1080px', height: '1350px' }}>
                <GreetingCardArtwork ref={cardRef} lang={lang} message={message} theme={theme} />
              </div>
            </div>
          </div>

          <p className="studio-preview-pane__tip">
            Crisp 4:5 portrait format — ideal for WhatsApp Status, stories, and chat sharing.
          </p>
        </div>

        <div className="studio-controls-pane">
          <div className="studio-controls__header">
            <div>
              <h2 id="studio-title" className="studio-controls__title">Create Your Greeting Card</h2>
              <p className="studio-controls__subtitle">Pick a script, choose a finish, and make it yours to share.</p>
            </div>
            <button
              ref={closeBtnRef}
              type="button"
              className="studio-close"
              onClick={onClose}
              aria-label="Close greeting card studio"
            >
              <CloseIcon size={20} />
            </button>
          </div>

          <div className="studio-field">
            <span className="studio-label" id="studio-lang-label">Greeting Language</span>
            <div className="studio-lang-tabs" role="group" aria-labelledby="studio-lang-label">
              {STUDIO_LANGS.map((l) => (
                <button
                  key={l.id}
                  type="button"
                  className={`studio-lang-tab studio-lang-tab--${l.mode} ${lang === l.id ? 'is-active' : ''}`}
                  onClick={() => handleSelectLang(l.id)}
                  aria-pressed={lang === l.id}
                >
                  {l.native}
                </button>
              ))}
            </div>
          </div>

          <div className="studio-field">
            <span className="studio-label" id="studio-theme-label">Card Finish</span>
            <div className="studio-themes" role="group" aria-labelledby="studio-theme-label">
              {CARD_THEMES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  className={`studio-theme ${theme === t.id ? 'is-active' : ''}`}
                  onClick={() => setTheme(t.id)}
                  aria-pressed={theme === t.id}
                >
                  <span className="studio-theme__swatch" style={{ background: t.swatch }} aria-hidden="true" />
                  <span className="studio-theme__label">{t.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="studio-field">
            <div className="studio-label-row">
              <label htmlFor="studio-message" className="studio-label">Message Text</label>
              <button
                type="button"
                className="studio-reset"
                onClick={() => setMessage(g.message)}
              >
                Reset text
              </button>
            </div>
            <textarea
              id="studio-message"
              className={`studio-textarea studio-textarea--${lang}`}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              maxLength={320}
              rows={lang === 'ur' ? 5 : 5}
              dir={g.dir}
              lang={g.lang}
            />
            <div className="studio-textarea-meta">
              <span>Appears live on your card</span>
              <span>{message.length}/320</span>
            </div>
          </div>

          <div className="studio-actions">
            <div className="studio-actions__row">
              <button
                type="button"
                className="btn btn-gold studio-btn"
                onClick={handleDownload}
                disabled={busyMode !== null}
              >
                <DownloadIcon size={18} />
                {busyMode === 'download' ? 'Rendering Card…' : 'Download Card'}
              </button>
              <button type="button" className="btn btn-outline studio-btn" onClick={handleWhatsApp}>
                <WhatsAppIcon size={18} />
                WhatsApp Text
              </button>
            </div>

            <div className="studio-actions__row">
              <button
                type="button"
                className="btn btn-outline studio-btn studio-btn--slim"
                onClick={handleShareImage}
                disabled={busyMode !== null}
              >
                <ShareIcon size={17} />
                {busyMode === 'share' ? 'Preparing…' : 'Share Card Image'}
              </button>
              <button type="button" className="btn btn-ghost studio-copy-btn" onClick={handleCopy}>
                {copied ? <CheckIcon size={16} /> : <CopyIcon size={16} />}
                {copied ? 'Copied' : 'Copy Text'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
