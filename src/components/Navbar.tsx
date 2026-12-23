import { useCallback, useEffect, useState } from 'react';
import { useScrollState } from '../hooks/useScrollState';
import { GREETINGS, buildWhatsAppText } from '../data/content';
import { shareOnWhatsApp } from '../utils/share';
import { CloseIcon, MenuIcon, WhatsAppIcon } from './ui/Icons';
import './Navbar.css';

interface NavbarProps {
  onOpenStudio: () => void;
}

const NAV_LINKS = [
  { href: '#story', label: 'The Story' },
  { href: '#greetings', label: 'Greetings' },
  { href: '#virtues', label: 'Virtues' },
  { href: '#blessing', label: 'Blessings' },
  { href: '#closing', label: 'Closing' },
];

export function Navbar({ onOpenStudio }: NavbarProps) {
  const { scrolled, progress } = useScrollState();
  const [open, setOpen] = useState(false);
  const [activeId, setActiveId] = useState<string>('');

  const closeMenu = useCallback(() => setOpen(false), []);

  useEffect(() => {
    if (!open) {
      document.body.style.overflow = '';
      return;
    }
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeMenu();
    };
    window.addEventListener('keydown', onKey);
    const onResize = () => {
      if (window.innerWidth >= 1024) setOpen(false);
    };
    window.addEventListener('resize', onResize);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', onResize);
    };
  }, [open, closeMenu]);

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const sections = NAV_LINKS.map((l) => document.querySelector(l.href)).filter(Boolean) as Element[];
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActiveId(`#${entry.target.id}`);
        }
      },
      { rootMargin: '-30% 0px -55% 0px', threshold: 0 },
    );
    sections.forEach((s) => io.observe(s));
    return () => io.disconnect();
  }, []);

  const handleWhatsApp = () => {
    shareOnWhatsApp(buildWhatsAppText(GREETINGS.en.message, 'en'));
    closeMenu();
  };

  return (
    <>
      <header className={`navbar ${scrolled || open ? 'navbar--scrolled' : ''}`}>
        <div className="navbar__inner">
          <a href="#top" className="navbar__brand" aria-label="13 Rajab — back to top" onClick={closeMenu}>
            <span className="navbar__seal" aria-hidden="true">
              <svg viewBox="0 0 48 48" width="40" height="40" fill="none">
                <rect x="9" y="9" width="30" height="30" transform="rotate(0 24 24)" stroke="currentColor" strokeWidth="1.4" />
                <rect x="9" y="9" width="30" height="30" transform="rotate(45 24 24)" stroke="currentColor" strokeWidth="1.4" />
                <circle cx="24" cy="24" r="12.5" fill="#04241b" stroke="currentColor" strokeWidth="1" />
                <text x="24" y="28.5" textAnchor="middle" fontFamily="Georgia, serif" fontWeight="600" fontSize="13" fill="#e6c76b">
                  13
                </text>
              </svg>
            </span>
            <span className="navbar__brand-text">
              <span className="navbar__brand-title">13 Rajab</span>
              <span className="navbar__brand-sub">AL-MURAJJAB</span>
            </span>
          </a>

          <nav className="navbar__links" aria-label="Primary navigation">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className={`navbar__link ${activeId === link.href ? 'is-active' : ''}`}
                aria-current={activeId === link.href ? 'location' : undefined}
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="navbar__actions">
            <button type="button" className="navbar__studio-btn" onClick={onOpenStudio}>
              Letter
            </button>
            <button type="button" className="navbar__share-btn" onClick={handleWhatsApp} aria-label="Share on WhatsApp">
              <WhatsAppIcon size={16} />
              <span>WhatsApp</span>
            </button>
            <button
              type="button"
              className="navbar__toggle"
              aria-label={open ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={open}
              aria-controls="mobile-menu"
              onClick={() => setOpen((v) => !v)}
            >
              {open ? <CloseIcon size={24} /> : <MenuIcon size={24} />}
            </button>
          </div>
        </div>
        <div className="navbar__progress" aria-hidden="true">
          <div className="navbar__progress-bar" style={{ transform: `scaleX(${progress})` }} />
        </div>
      </header>

      <div id="mobile-menu" className={`mobile-menu ${open ? 'mobile-menu--open' : ''}`} aria-hidden={!open}>
        <div className="mobile-menu__pattern" aria-hidden="true" />
        <nav className="mobile-menu__nav" aria-label="Mobile navigation">
          {NAV_LINKS.map((link, idx) => (
            <a
              key={link.href}
              href={link.href}
              className="mobile-menu__link"
              style={{ transitionDelay: `${idx * 55 + 90}ms` }}
              onClick={closeMenu}
              tabIndex={open ? 0 : -1}
            >
              <span className="mobile-menu__num">0{idx + 1}</span>
              <span>{link.label}</span>
            </a>
          ))}
        </nav>
        <div className="mobile-menu__footer">
          <button
            type="button"
            className="btn btn-gold mobile-menu__cta"
            tabIndex={open ? 0 : -1}
            onClick={() => {
              handleWhatsApp();
            }}
          >
            <WhatsAppIcon size={18} />
            Share on WhatsApp
          </button>
          <button
            type="button"
            className="btn btn-outline mobile-menu__cta"
            tabIndex={open ? 0 : -1}
            onClick={() => {
              closeMenu();
              onOpenStudio();
            }}
          >
            Open the Royal Letter
          </button>
          <p className="mobile-menu__blessing arabic-text" lang="ar" dir="rtl">
            سَلَامٌ عَلَيْكَ يَا أَمِيرَ الْمُؤْمِنِينَ
          </p>
        </div>
      </div>
    </>
  );
}
