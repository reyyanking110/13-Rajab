export type Language = 'ar' | 'ur' | 'en';
export type CardTheme = 'emerald' | 'midnight' | 'ivory';

export interface GreetingContent {
  lang: Language;
  dir: 'rtl' | 'ltr';
  labelNative: string;
  labelEnglish: string;
  heading: string;
  headingFont: 'arabic' | 'urdu' | 'serif';
  message: string;
  signoff: string;
  whatsappIntro?: string;
}

export const SITE_TITLE = 'Wiladat-e-Mola Ali (A.S.) Mubarak';
export const SITE_OCCASION = '13 Rajab al-Murajjab';

export function getSiteUrl(): string {
  if (typeof window === 'undefined') return '';
  return window.location.origin + window.location.pathname;
}

export const GREETINGS: Record<Language, GreetingContent> = {
  ar: {
    lang: 'ar',
    dir: 'rtl',
    labelNative: 'العربية',
    labelEnglish: 'Arabic',
    heading: 'يَوْمٌ مُبَارَكٌ',
    headingFont: 'arabic',
    message:
      'مُبَارَكٌ عَلَيْكُمُ الثَّالِثُ عَشَرَ مِنْ رَجَبَ الْمُرَجَّبِ، ذِكْرَى وِلَادَةِ بَابِ الْعِلْمِ وَنُورِ الْهِدَايَةِ، أَمِيرِ الْمُؤْمِنِينَ عَلِيِّ بْنِ أَبِي طَالِبٍ عَلَيْهِ السَّلَامُ. اللَّهُمَّ اجْعَلْ هَذَا الْيَوْمَ نُورًا فِي بُيُوتِنَا وَسَلَامًا فِي قُلُوبِنَا.',
    signoff: 'وِلَادَةُ الْأَمِيرِ • مُبَارَكَةٌ',
  },
  ur: {
    lang: 'ur',
    dir: 'rtl',
    labelNative: 'اردو',
    labelEnglish: 'Urdu',
    heading: 'ولادتِ مولائے کائنات مبارک',
    headingFont: 'urdu',
    message:
      'تیرہ رجب المرجب کی مسرور شام آپ کو بہت بہت مبارک ہو! مولائے کائنات حضرت علی علیہ السلام کی ولادت کا یہ پُرنور دن آپ کے گھرانوں میں علم، امن اور خوشیاں لے کر آئے۔ آمین۔',
    signoff: '۱۳ رجب المرجب مبارک',
  },
  en: {
    lang: 'en',
    dir: 'ltr',
    labelNative: 'English',
    labelEnglish: 'English',
    heading: 'Light of the Sacred House',
    headingFont: 'serif',
    message:
      'On this blessed thirteenth of Rajab, may the light of Mola Ali’s birth fill your home with peace, your heart with wisdom, and your days with kindness. Wiladat Mubarak to you and your loved ones.',
    signoff: '13 Rajab al-Murajjab • Mubarak',
  },
};

export const LANGUAGE_ORDER: Language[] = ['ar', 'ur', 'en'];

export function buildWhatsAppText(message: string, lang: Language, includeLink = true): string {
  const link = getSiteUrl();
  let out: string;
  if (lang === 'ar') {
    out = `${SITE_OCCASION}\n${message}`;
  } else if (lang === 'ur') {
    out = `ولادتِ مولائے کائنات مبارک (رجب المرجب)\n${message}`;
  } else {
    out = `${SITE_TITLE}\n${message}`;
  }
  if (includeLink && link) {
    out += `\n\nExperience & share this greeting: ${link}`;
  }
  return out;
}

export function buildCardShareText(message: string, lang: Language): string {
  const link = getSiteUrl();
  const header =
    lang === 'ar'
      ? 'وِلَادَةُ الْأَمِيرِ عَلَيْهِ السَّلَامُ مُبَارَكَة'
      : lang === 'ur'
        ? 'ولادتِ مولائے کائنات علیہ السلام مبارک'
        : 'Wiladat-e-Mola Ali (A.S.) Mubarak';
  return `${header}\n\n${message}${link ? `\n\n${link}` : ''}`;
}

export interface VirtueItem {
  id: string;
  indexLabel: string;
  arabicNumeral: string;
  word: string;
  title: string;
  epithet: string;
  arabicTag: string;
  description: string;
  motif: 'book' | 'star' | 'scale' | 'blossom';
}

export const VIRTUES: VirtueItem[] = [
  {
    id: 'ilm',
    indexLabel: 'I',
    arabicNumeral: '٠١',
    word: 'عِلْم',
    title: 'Knowledge & Wisdom',
    epithet: 'Bab-e-Ilm · Gate of Knowledge',
    arabicTag: 'بَابُ الْعِلْمِ',
    description:
      'Revered as the “Gate of Knowledge,” Imam Ali (A.S.) united deep scholarship with contemplation and mercy. His sermons, letters, and counsels — gathered in the celebrated Nahj al-Balagha — continue to illuminate seekers of wisdom across generations.',
    motif: 'book',
  },
  {
    id: 'shujaat',
    indexLabel: 'II',
    arabicNumeral: '٠٢',
    word: 'شَجَاعَة',
    title: 'Courage & Devotion',
    epithet: 'Asadullah · The Lion of God',
    arabicTag: 'أَسَدُ اللَّهِ',
    description:
      'Honoured by the beloved title Asadullah — “Lion of God” — his bravery was bound to loyalty and selflessness. Tradition remembers him sleeping in the Prophet’s (S.A.W.) place on the night of Hijrah: courage without fear for himself.',
    motif: 'star',
  },
  {
    id: 'adl',
    indexLabel: 'III',
    arabicNumeral: '٠٣',
    word: 'عَدْل',
    title: 'Justice & Integrity',
    epithet: 'Al-Adl · The Balance of Fairness',
    arabicTag: 'مِيزَانُ الْحَقِّ',
    description:
      'Biographers across centuries remember a leader for whom truth stood above tribe, rank, and personal interest. His sense of equity in public trust and private conduct made fairness the ornament of his authority.',
    motif: 'scale',
  },
  {
    id: 'karam',
    indexLabel: 'IV',
    arabicNumeral: '٠٤',
    word: 'كَرَم',
    title: 'Generosity & Humility',
    epithet: 'Sakha’ & Zuhd · Grace in Simplicity',
    arabicTag: 'سَخَاءُ النَّفْس',
    description:
      'His household knew patched garments, simple bread, and open doors to the hungry. Accounts of his giving — shared from his own little while expecting nothing in return — reflect the noble verse of Surah Al-Insan.',
    motif: 'blossom',
  },
];

export interface BlessingWish {
  id: string;
  ar: string;
  ur: string;
  en: string;
  sourceLabel?: string;
}

export const BLESSINGS: BlessingWish[] = [
  {
    id: 'light-faith',
    ar: 'اللَّهُمَّ نَوِّرْ قُلُوبَنَا بِالْإِيمَانِ، وَبَارِكْ لَنَا فِي هَذَا الْيَوْمِ الْمُبَارَكِ',
    ur: 'اے اللہ! ہمارے دلوں کو ایمان کی روشنی سے منور فرما اور اس مبارک دن میں ہمیں اپنی برکتیں عطا کر۔ آمین۔',
    en: 'May Allah illuminate your heart with faith, brighten your home with His light, and fill this blessed 13 Rajab with peace and joy.',
  },
  {
    id: 'sakinah',
    ar: 'اللَّهُمَّ أَنْزِلْ السَّكِينَةَ عَلَى بُيُوتِنَا، وَاجْمَعْ قُلُوبَنَا عَلَى الْخَيْرِ',
    ur: 'اے اللہ! ہمارے گھرانوں پر سکینت نازل فرما اور ہمارے دلوں کو بھلائی پر آپس میں جوڑ دے۔ آمین۔',
    en: 'May tranquillity descend upon your home like evening light, and may every heart around your table be united in goodness.',
  },
  {
    id: 'ilm-amal',
    ar: 'اللَّهُمَّ ارْزُقْنَا عِلْمًا نَافِعًا وَعَمَلًا صَالِحًا وَرِزْقًا طَيِّبًا',
    ur: 'اے اللہ! ہمیں نافع علم، صالح عمل اور پاکیزہ رزق عطا فرما۔ آمین۔',
    en: 'May the blessings of Mola Ali (A.S.) inspire in you beneficial knowledge, generous hands, righteous deeds, and steadfast courage.',
  },
  {
    id: 'quran-2-201',
    ar: 'رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً',
    ur: 'اے اللہ! ہمیں دنیا میں بھلائی دے اور آخرت میں بھی بھلائی دے۔',
    en: '“Our Lord, give us good in this world and good in the Hereafter.”',
    sourceLabel: "Qur'an · Al-Baqarah 2:201",
  },
];

export const CARD_THEMES: { id: CardTheme; label: string; hint: string; swatch: string }[] = [
  { id: 'emerald', label: 'Emerald Brocade', hint: 'Deep emerald silk & gold calligraphy', swatch: 'linear-gradient(135deg, #0c4532, #032019)' },
  { id: 'midnight', label: 'Midnight Lantern', hint: 'Obsidian-emerald night & warm light', swatch: 'linear-gradient(135deg, #112b22, #040d0b)' },
  { id: 'ivory', label: 'Ivory Manuscript', hint: 'Illuminated parchment & emerald ink', swatch: 'linear-gradient(135deg, #f7f0dc, #e4d5ad)' },
];
