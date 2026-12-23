import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { fetchPublishedGreetingBySlug } from '../lib/supabase';
import { letterConfigFromSnapshot, parseSnapshot } from '../lib/snapshot';
import type { LetterConfig } from '../types/platform';
import { ShareStudio } from '../components/ShareStudio';
import './letterRoute.css';

type LoadState =
  | { status: 'loading' }
  | { status: 'ready'; cfg: LetterConfig; letterTitle: string }
  | { status: 'unavailable' };

/**
 * Public share route `/letter/:slug`.
 * Reads ONLY published snapshots from `irg_published_greetings` (`is_published = true`),
 * enforced independently by PostgreSQL RLS. Never reads draft tables or seed bundles.
 */
export function LetterRoute() {
  const { slug = '' } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const [closing, setClosing] = useState(false);
  const [state, setState] = useState<LoadState>({ status: 'loading' });
  const [reloadNonce, setReloadNonce] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const clean = decodeURIComponentSafe(slug).trim().toLowerCase();
    setState({ status: 'loading' });

    if (!clean) {
      setState({ status: 'unavailable' });
      return () => {
        cancelled = true;
      };
    }

    fetchPublishedGreetingBySlug(clean).then(({ data, error }) => {
      if (cancelled) return;
      if (error || !data || data.is_published !== true) {
        setState({ status: 'unavailable' });
        return;
      }
      const snap = parseSnapshot(data.snapshot, data.slug);
      if (!snap || snap.category !== 'Wiladat') {
        setState({ status: 'unavailable' });
        return;
      }
      const cfg = letterConfigFromSnapshot(snap, window.location.origin);
      setState({ status: 'ready', cfg, letterTitle: snap.titleEn });
    }).catch(() => {
      if (!cancelled) setState({ status: 'unavailable' });
    });

    return () => {
      cancelled = true;
    };
  }, [slug, reloadNonce]);

  const cfg = useMemo(() => {
    if (state.status !== 'ready') return undefined;
    return {
      ...state.cfg,
      shareUrl: `${window.location.origin}/letter/${encodeURIComponent(slug.trim().toLowerCase())}`,
    };
  }, [state, slug]);

  const handleClose = useCallback(() => {
    setClosing(true);
    window.setTimeout(() => navigate('/'), 260);
  }, [navigate]);

  if (state.status === 'loading') {
    return (
      <main className="irg-letter-screen irg-letter-screen--loading" data-testid="letter-loading">
        <div className="irg-letter-state-card">
          <div className="irg-letter-state-kicker">Royal Letter</div>
          <h1>Preparing your letter…</h1>
          <p>Fetching the sealed envelope from the published archive.</p>
        </div>
      </main>
    );
  }

  if (state.status === 'unavailable') {
    return (
      <main className="irg-letter-screen" data-testid="letter-unavailable">
        <div className="irg-letter-state-card irg-letter-state-card--framed">
          <div className="irg-letter-state-kicker">13 Rajab · Royal Letters</div>
          <h1>This letter is unavailable</h1>
          <p>
            This letter link does not exist, has been unpublished by its sender, or is no longer available.
            Published links open their sealed snapshot exactly as shared.
          </p>
          <div className="irg-letter-state-actions">
            <Link to="/" className="irg-letter-home-link" data-testid="letter-home-link">
              Return to home
            </Link>
            <button
              type="button"
              className="irg-letter-retry-btn"
              onClick={() => setReloadNonce((n) => n + 1)}
            >
              Check again
            </button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <div className={`irg-letter-route${closing ? " irg-letter-route--closing" : ""}`} data-letter-slug={slug}>
      <ShareStudio
        open={true}
        initialLang="en"
        onClose={handleClose}
        letterConfig={cfg}
      />
    </div>
  );
}

function decodeURIComponentSafe(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}
