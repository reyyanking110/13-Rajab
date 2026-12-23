import { THEME_PALETTES } from '../../data/themes';
import type { EventThemeId } from '../../types/platform';
import type { CSSProperties } from 'react';

interface SwatchPreview {
  pocketStyle: CSSProperties;
  innerCss: string;
  waxCss: string;
}

export const THEMES_SWATCH_PREVIEW: Record<EventThemeId, SwatchPreview> = {
  'royal-emerald': mk('royal-emerald'),
  'mourning-obsidian': mk('mourning-obsidian'),
  'celestial-sapphire': mk('celestial-sapphire'),
  'royal-burgundy': mk('royal-burgundy'),
  'sacred-crimson': mk('sacred-crimson'),
  'ivory-emerald': mk('ivory-emerald'),
};

function mk(id: EventThemeId): SwatchPreview {
  const p = THEME_PALETTES[id];
  return {
    pocketStyle: {
      background: `linear-gradient(135deg, ${p.pocketStops[0]} 0%, ${p.pocketStops[1]} 60%, ${p.pocketStops[2]} 100%)`,
    },
    innerCss: `linear-gradient(145deg, ${p.innerStops[0]} 0%, ${p.innerStops[2]} 100%)`,
    waxCss: `radial-gradient(circle at 34% 28%, ${p.waxStops[0]} 0%, ${p.waxStops[2]} 55%, ${p.waxStops[4]} 100%)`,
  };
}
