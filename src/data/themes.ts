import type { EventThemeId } from '../types/platform';

export interface ThemePalette {
  id: EventThemeId;
  label: string;
  isMourning: boolean;
  /** 3-stop linear gradient for outer ivory/satin pocket */
  pocketStops: [string, string, string];
  /** 3-stop linear gradient for outer flap */
  flapStops: [string, string, string];
  /** 3-stop radial brocade interior */
  innerStops: [string, string, string];
  /** 3-stop gold trim gradient for pocket */
  pocketGoldStops: [string, string, string];
  /** 3-stop gold trim gradient for flap */
  flapGoldStops: [string, string, string];
  /** 5-stop metallic wax gradient */
  waxStops: [string, string, string, string, string];
  /** 4-stop inner wax well gradient */
  waxWellStops: [string, string, string, string];
  /** Dark shadow line inside wax seal */
  waxShadow: string;
  /** Room chamber radial + linear background */
  roomCssVars: {
    '--rl-room-outer': string;
    '--rl-room-mid': string;
    '--rl-room-core': string;
    '--rl-glow-opacity': string;
  };
}

const ROYAL_EMERALD: ThemePalette = {
  id: 'royal-emerald',
  label: 'Royal Emerald & Gold',
  isMourning: false,
  pocketStops: ['#FCF8EE', '#F3EAD5', '#E2D2B1'],
  flapStops: ['#FFFBF2', '#F5EEDB', '#E6D6B4'],
  innerStops: ['#0B4633', '#062D20', '#041D15'],
  pocketGoldStops: ['#E2C168', '#B5862C', '#D4AF37'],
  flapGoldStops: ['#D9B65A', '#B8892D', '#A77824'],
  waxStops: ['#FDF1C6', '#F3D98B', '#D9AE43', '#B07E28', '#7C5617'],
  waxWellStops: ['#D4A33A', '#BC8B2C', '#8E641C', '#6E4B10'],
  waxShadow: '#5E3D0E',
  roomCssVars: {
    '--rl-room-outer': '#02140f',
    '--rl-room-mid': '#04281d',
    '--rl-room-core': '#0d4e36',
    '--rl-glow-opacity': '1',
  },
};

export const THEME_PALETTES: Record<EventThemeId, ThemePalette> = {
  'royal-emerald': ROYAL_EMERALD,

  'mourning-obsidian': {
    id: 'mourning-obsidian',
    label: 'Solemn Obsidian & Antique Gold',
    isMourning: true,
    pocketStops: ['#26292C', '#191B1E', '#0E0F12'],
    flapStops: ['#2E3135', '#1C1E22', '#101115'],
    innerStops: ['#0A3125', '#061D16', '#020C09'],
    pocketGoldStops: ['#D8C390', '#9D824B', '#C7AE72'],
    flapGoldStops: ['#CBB47C', '#8E7540', '#A8905A'],
    waxStops: ['#E4D1A2', '#C6AA6C', '#9E8047', '#765B2E', '#4D3B1D'],
    waxWellStops: ['#B4985A', '#95783E', '#6C5329', '#4A381B'],
    waxShadow: '#3A2B12',
    roomCssVars: {
      '--rl-room-outer': '#080a0b',
      '--rl-room-mid': '#101816',
      '--rl-room-core': '#16241f',
      '--rl-glow-opacity': '0.45',
    },
  },

  'celestial-sapphire': {
    id: 'celestial-sapphire',
    label: 'Celestial Sapphire Night',
    isMourning: false,
    pocketStops: ['#FBF7EC', '#F1E8D2', '#DFCFAE'],
    flapStops: ['#FFFDF6', '#F5EFE0', '#E7D8B9'],
    innerStops: ['#133D70', '#0A2347', '#041226'],
    pocketGoldStops: ['#E8CB75', '#B88A32', '#DDB85B'],
    flapGoldStops: ['#E3C66E', '#B98C34', '#A67B27'],
    waxStops: ['#FDF1C6', '#F3D98B', '#D9AE43', '#B07E28', '#7C5617'],
    waxWellStops: ['#D4A33A', '#BC8B2C', '#8E641C', '#6E4B10'],
    waxShadow: '#5E3D0E',
    roomCssVars: {
      '--rl-room-outer': '#030b19',
      '--rl-room-mid': '#071b36',
      '--rl-room-core': '#123a69',
      '--rl-glow-opacity': '0.95',
    },
  },

  'royal-burgundy': {
    id: 'royal-burgundy',
    label: 'Royal Burgundy & Gold',
    isMourning: false,
    pocketStops: ['#FCF6EA', '#F3E7D2', '#E4D1B3'],
    flapStops: ['#FFFBF1', '#F7EDDC', '#E9D6B7'],
    innerStops: ['#65182B', '#3B0C1A', '#22050D'],
    pocketGoldStops: ['#E5C46B', '#B48630', '#D6AE4E'],
    flapGoldStops: ['#DDBA5B', '#AE812B', '#9B6E22'],
    waxStops: ['#FDF1C6', '#F3D98B', '#D9AE43', '#B07E28', '#7C5617'],
    waxWellStops: ['#D4A33A', '#BC8B2C', '#8E641C', '#6E4B10'],
    waxShadow: '#5E3D0E',
    roomCssVars: {
      '--rl-room-outer': '#160509',
      '--rl-room-mid': '#2b0a15',
      '--rl-room-core': '#591329',
      '--rl-glow-opacity': '0.95',
    },
  },

  'sacred-crimson': {
    id: 'sacred-crimson',
    label: 'Sacred Crimson Standard',
    isMourning: false,
    pocketStops: ['#FCF5EA', '#F2E4CF', '#E1CDAE'],
    flapStops: ['#FFF9EF', '#F7ECDA', '#E8D4B3'],
    innerStops: ['#7A1D22', '#4A0E13', '#290508'],
    pocketGoldStops: ['#E7C66E', '#B98A31', '#D8B352'],
    flapGoldStops: ['#E2C163', '#B3852D', '#9E7123'],
    waxStops: ['#FDF1C6', '#F3D98B', '#D9AE43', '#B07E28', '#7C5617'],
    waxWellStops: ['#D4A33A', '#BC8B2C', '#8E641C', '#6E4B10'],
    waxShadow: '#5E3D0E',
    roomCssVars: {
      '--rl-room-outer': '#170607',
      '--rl-room-mid': '#30090d',
      '--rl-room-core': '#5b1319',
      '--rl-glow-opacity': '0.95',
    },
  },

  'ivory-emerald': {
    id: 'ivory-emerald',
    label: 'Ivory Sanctuary Emerald',
    isMourning: false,
    pocketStops: ['#FFFFFF', '#FBF6E9', '#EFE3C8'],
    flapStops: ['#FFFFFF', '#FDF8ED', '#F0E5CB'],
    innerStops: ['#146B4E', '#0C4735', '#062B1F'],
    pocketGoldStops: ['#EBD184', '#C2953A', '#DFC067'],
    flapGoldStops: ['#E5C76E', '#BC9135', '#AA7E28'],
    waxStops: ['#FDF1C6', '#F3D98B', '#D9AE43', '#B07E28', '#7C5617'],
    waxWellStops: ['#D4A33A', '#BC8B2C', '#8E641C', '#6E4B10'],
    waxShadow: '#5E3D0E',
    roomCssVars: {
      '--rl-room-outer': '#0b2e23',
      '--rl-room-mid': '#164f3b',
      '--rl-room-core': '#3a7f62',
      '--rl-glow-opacity': '1.1',
    },
  },
};

export function getPalette(id: EventThemeId | undefined): ThemePalette {
  return THEME_PALETTES[id ?? 'royal-emerald'] ?? ROYAL_EMERALD;
}
