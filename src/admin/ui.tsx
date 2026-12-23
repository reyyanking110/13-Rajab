import { useCallback, useMemo, useState, type ReactNode } from 'react';
import type { LetterConfig, WebsiteSettings, EventDraft } from '../types/platform';
import { letterConfigFromDraft } from '../lib/snapshot';
import { ShareStudio } from '../components/ShareStudio';

export function ConfirmButton({
  label,
  confirmLabel = 'Confirm',
  onConfirm,
  className = 'irg-btn irg-btn-danger-outline',
  confirmClassName = 'irg-btn irg-btn-danger',
  disabled = false,
  testId,
}: {
  label: ReactNode;
  confirmLabel?: string;
  onConfirm: () => void | Promise<void>;
  className?: string;
  confirmClassName?: string;
  disabled?: boolean;
  testId?: string;
}) {
  const [armed, setArmed] = useState(false);
  const [busy, setBusy] = useState(false);

  return (
    <span className="irg-confirm-group" onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setArmed(false); }}>
      {armed ? (
        <>
          <button
            type="button"
            className={confirmClassName}
            disabled={disabled || busy}
            data-testid={testId ? `${testId}-confirm` : undefined}
            onClick={async () => {
              if (busy) return;
              setBusy(true);
              try {
                await onConfirm();
              } finally {
                setBusy(false);
                setArmed(false);
              }
            }}
          >
            {busy ? 'Working…' : confirmLabel}
          </button>
          <button
            type="button"
            className="irg-btn irg-btn-small irg-btn-ghost"
            disabled={busy}
            onClick={() => setArmed(false)}
          >
            Cancel
          </button>
        </>
      ) : (
        <button
          type="button"
          className={className}
          disabled={disabled}
          onClick={() => setArmed(true)}
          data-testid={testId}
        >
          {label}
        </button>
      )}
    </span>
  );
}

export function useDraftPreview(draft: EventDraft, website: WebsiteSettings) {
  const [open, setOpen] = useState(false);
  const [previewKey, setPreviewKey] = useState(0);
  const closePreview = useCallback(() => setOpen(false), []);
  const showPreview = useCallback(() => {
    setPreviewKey((k) => k + 1);
    setOpen(true);
  }, []);
  const memoizedCfg = useMemo<LetterConfig>(
    () =>
      letterConfigFromDraft(draft, {
        website,
        forPreview: true,
        origin: typeof window !== 'undefined' ? window.location.origin : '',
      }),
    [draft, website],
  );
  const previewEl = open ? (
    <ShareStudio
      key={previewKey}
      open={true}
      onClose={closePreview}
      initialLang="en"
      letterConfig={memoizedCfg}
    />
  ) : null;
  return { previewOpen: open, showPreview, closePreview, previewEl };
}
