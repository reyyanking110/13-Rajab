import { useCallback, useEffect, useState } from 'react';
import type { Language } from './data/content';
import { ToastProvider } from './components/Toast';
import LightCanvas from './components/canvas/LightCanvas';
import { Navbar } from './components/Navbar';
import { Hero } from './components/Hero';
import { Story } from './components/Story';
import { Greetings } from './components/Greetings';
import { Virtues } from './components/Virtues';
import { Blessing } from './components/Blessing';
import { Finale } from './components/Finale';
import { ShareStudio } from './components/ShareStudio';

export default function App() {
  const [studio, setStudio] = useState<{ open: boolean; lang: Language }>({ open: false, lang: 'en' });

  const openStudio = useCallback((lang: Language = 'en') => {
    setStudio({ open: true, lang });
  }, []);

  const closeStudio = useCallback(() => {
    setStudio((prev) => ({ ...prev, open: false }));
  }, []);

  // Upgrade social share image URLs to absolute paths on the live host
  useEffect(() => {
    const abs = `${window.location.origin}/og-image.jpg`;
    document.querySelector('meta[property="og:image"]')?.setAttribute('content', abs);
    document.querySelector('meta[name="twitter:image"]')?.setAttribute('content', abs);
  }, []);

  return (
    <ToastProvider>
      <div id="top">
        <a href="#main-content" className="skip-link">
          Skip to celebration
        </a>
        <LightCanvas />
        <Navbar onOpenStudio={() => openStudio('en')} />
        <main id="main-content">
          <Hero onOpenStudio={() => openStudio('en')} />
          <Story />
          <Greetings onOpenStudio={openStudio} />
          <Virtues />
          <Blessing />
          <Finale onOpenStudio={() => openStudio('en')} />
        </main>
        <ShareStudio open={studio.open} initialLang={studio.lang} onClose={closeStudio} />
      </div>
    </ToastProvider>
  );
}
