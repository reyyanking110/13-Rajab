import { useEffect, useState } from 'react';

export function useScrollState() {
  const [state, setState] = useState({ scrolled: false, progress: 0 });

  useEffect(() => {
    let rafId = 0;
    let ticking = false;

    const update = () => {
      ticking = false;
      const y = window.scrollY || window.pageYOffset || 0;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const progress = docHeight > 0 ? Math.min(1, Math.max(0, y / docHeight)) : 0;
      const scrolled = y > 32;
      setState((prev) =>
        prev.scrolled === scrolled && Math.abs(prev.progress - progress) > 0.0015
          ? { scrolled, progress }
          : prev.scrolled !== scrolled
            ? { scrolled, progress }
            : prev,
      );
    };

    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        rafId = window.requestAnimationFrame(update);
      }
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      window.cancelAnimationFrame(rafId);
    };
  }, []);

  return state;
}
