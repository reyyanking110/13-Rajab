export interface BurstDetail {
  x?: number;
  y?: number;
  power?: number;
}

export const NOOR_BURST_EVENT = 'rajab:noor-burst';

/** Trigger an interactive golden light & star burst from anywhere in the app. */
export function emitNoorBurst(x?: number, y?: number, power = 1): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent<BurstDetail>(NOOR_BURST_EVENT, {
      detail: { x, y, power },
    }),
  );
}
