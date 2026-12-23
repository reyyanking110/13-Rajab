import type {
  DbEvent,
  DbTemplate,
  EventCategory,
  EventThemeId,
  MotifId,
} from '../types/platform';
import { DEFAULT_TYPOGRAPHY, hijriMonthName } from '../types/platform';

/**
 * Curated initial Shia Islamic event library covering ALL 12 Hijri months.
 *
 * Sources consulted and cited in source_notes (no fixed Gregorian dates are hardcoded;
 * Gregorian dates are computed dynamically from Hijri month/day, calendar convention,
 * moon-sighting offset and manual yearly adjustments — labelled subject to local moon sighting):
 *  - IMAM-US (Imam Al-Khoei Islamic Center, New York) — imam-us.org (individual Imam biographies,
 *    death anniversaries & moon-sighting committee monthly calendars, and TAQWA calendar references)
 *  - Duas.org Islamic calendars — duas.org/months.htm, duas.org/Calendar.html, duas.org/zilhajfirst.htm
 *  - Shia Islamic Calendar key dates (ShiaLinks / Council of Shia Scholars NA conventions) —
 *    shialinks.blogspot.com/2020/12/islamic-calendar-months-shia-key-dates.html
 *  - Al-Shia / Who is Lady Fatima Masuma — old.en.al-shia.org/content/who-lady-fatima-masumah-1
 *  - ZiaratPlanner / WikiShia / Shafaqna / Wikipedia (Dhul-Hijjah, Ashura, Masooma, Zaynab)
 *
 * User-mandated dates that have known alternate narrations in the scholarly tradition are kept
 * at the exact requested Hijri month/day and documented respectfully in source_notes.
 */

const U = 'https://imam-us.org';
const D = 'https://www.duas.org';
const S = 'https://shialinks.blogspot.com/2020/12/islamic-calendar-months-shia-key-dates.html';

interface SeedSpec {
  hm: number;
  hd: number;
  slug: string;
  category: EventCategory;
  titleEn: string;
  titleUr: string;
  titleAr: string;
  lineAr: string;
  lineUr: string;
  lineEn: string;
  description: string;
  sourceNotes: string;
  theme?: EventThemeId;
  motif?: MotifId;
  showMotes?: boolean;
  calligraphyAr?: string;
  shareText?: string;
}

/* Shared classical Arabic salams & short phrases (Amiri glyphs verified, pure Arabic script) */
const AR = {
  ali: 'سَلَامٌ عَلَيْكَ يَا أَمِيرَ الْمُؤْمِنِينَ',
  hussainKunya: 'سَلَامٌ عَلَيْكَ يَا أَبَا عَبْدِ اللَّهِ',
  hussainMaster: 'سَلَامٌ عَلَيْكَ يَا سَيِّدَ الشُّهَدَاءِ',
  mahdi: 'سَلَامٌ عَلَيْكَ يَا صَاحِبَ الْأَمْرِ',
  abbas: 'سَلَامٌ عَلَيْكَ يَا أَبَا الْفَضْلِ',
  sajjad: 'سَلَامٌ عَلَيْكَ يَا زَيْنَ الْعَابِدِينَ',
  aliAkbar: 'سَلَامٌ عَلَيْكَ يَا شَبِيهَ الرَّسُولِ',
  qasim: 'سَلَامٌ عَلَيْكَ يَا ابْنَ الْحَسَنِ',
  prophet: 'سَلَامٌ عَلَيْكَ يَا رَسُولَ اللَّهِ',
  hasan: 'سَلَامٌ عَلَيْكَ يَا سِبْطَ الرَّسُولِ',
  baqir: 'سَلَامٌ عَلَيْكَ يَا بَاقِرَ الْعُلُومِ',
  kazim: 'سَلَامٌ عَلَيْكَ يَا بَابَ الْحَوَائِجِ',
  ridha: 'سَلَامٌ عَلَيْكَ يَا أَبَا الْحَسَنِ',
  askari: 'سَلَامٌ عَلَيْكَ يَا أَبَا مُحَمَّدٍ',
  fatima: 'السَّلَامُ عَلَيْكِ يَا فَاطِمَةُ',
  zainab: 'السَّلَامُ عَلَيْكِ يَا زَيْنَبُ',
  univM: 'سَلَامٌ عَلَيْكَ وَرَحْمَةُ اللَّهِ',
  univF: 'سَلَامٌ عَلَيْكِ وَرَحْمَةُ اللَّهِ',
  qadr: 'سَلَامٌ هِيَ حَتَّىٰ مَطْلَعِ الْفَجْرِ',
  isra: 'سُبْحَانَ الَّذِي أَسْرَىٰ بِعَبْدِهِ',
  dukhan: 'فِي لَيْلَةٍ مُبَارَكَةٍ',
  eid: 'عِيدٌ مُبَارَكٌ وَكُلُّ عَامٍ بِخَيْرٍ',
  eidGhadeer: 'عِيدُ الْغَدِيرِ عِيدُ الْمَوَدَّةِ',
  wali: 'سَلَامٌ عَلَيْكَ يَا وَلِيَّ اللَّهِ',
} as const;

const SPC: SeedSpec[] = [
  {
    hm: 1,
    hd: 1,
    slug: '1-muharram',
    category: 'Islamic Occasion' as EventCategory,
    titleEn: 'Islamic New Year & Beginning of Muharram Mourning',
    titleUr: 'نیا ہجری سال اور محرم الحرام کا آغاز',
    titleAr: 'رَأْسُ السَّنَةِ الْهِجْرِيَّةِ وَشَهْرُ مُحَرَّم',
    lineAr: 'سَلَامٌ عَلَيْكَ يَا أَبَا عَبْدِ اللَّهِ',
    lineUr: 'محرم الحرام کا مہینہ آغازِ عزا',
    lineEn: 'Month of Muharram al-Haram',
    theme: 'mourning-obsidian' as EventThemeId,
    motif: 'khatam' as MotifId,
    showMotes: false,
    calligraphyAr: 'شَهْرُ مُحَرَّم',
    description:
      'Muharram al-Haram is the first month of the Hijri year and one of the four sacred months. For Shia Muslims its arrival ushers in remembrance of Karbala and the sacrifice of Imam Hussain (A.S.) and his household.',
    sourceNotes:
      'First day of Muharram listed in all Shia calendars (duas.org, IMAM-US, ShiaLinks). Hijri New Year is Hijri 1 Muharram and never maps to a fixed Gregorian date. Start of month depends on moon sighting.',
    shareText: 'Remembering Karbala with patience and gratitude. Labbaik Ya Hussain (A.S.).',
  },
  {
    hm: 1,
    hd: 2,
    slug: '2-muharram',
    category: 'Islamic Occasion' as EventCategory,
    titleEn: 'Arrival of Imam Hussain (A.S.) at Karbala',
    titleUr: 'امام حسین علیہ السلام کا کربلا میں تشریف آوری',
    titleAr: 'وُصُولُ الْإِمَامِ الْحُسَيْنِ إِلَى كَرْبَلَاء',
    lineAr: AR.hussainKunya,
    lineUr: 'کربلا آمد امام حسین علیہ السلام کی یاد',
    lineEn: 'In Memory of Karbala',
    theme: 'mourning-obsidian',
    motif: 'khatam',
    showMotes: false,
    calligraphyAr: 'كَرْبَلَاء',
    description:
      'On 2 Muharram 61 AH, Imam Hussain (A.S.), his family and his loyal companions arrived at the plain of Karbala after being prevented from continuing toward Kufa.',
    sourceNotes:
      '2 Muharram 61 AH arrival at Karbala recorded in Shia historical timelines (duas.org and maqtal accounts). Expected Gregorian date varies yearly.',
    shareText: 'Ziyarat and salam to Imam Hussain (A.S.) on his arrival at Karbala.',
  },
  {
    hm: 1,
    hd: 7,
    slug: '7-muharram',
    category: 'Islamic Occasion' as EventCategory,
    titleEn: 'Blocking of Water at Karbala',
    titleUr: 'کربلا میں پانی بند ہونے کی یاد',
    titleAr: 'قَطْعُ الْمَاءِ عَنْ خَيْمَةِ الْحُسَيْنِ',
    lineAr: AR.hussainKunya,
    lineUr: 'یادِ پیاس اہل حرم علیہم السلام',
    lineEn: 'Salam on the Thirst of Karbala',
    theme: 'mourning-obsidian',
    motif: 'khatam',
    showMotes: false,
    calligraphyAr: 'سَلَامٌ يَا حُسَيْن',
    description:
      'Commemorating the days when access to the Euphrates water was cut off from the camp of Imam Hussain (A.S.), including women and children, at Karbala.',
    sourceNotes:
      '7 Muharram water blockade is a long-standing observance in Shia calendars (duas.org, Heydarion Islamic Calendar); The restrictions on water grew during the first week of Muharram.',
    shareText: 'Heartfelt condolence on the suffering of the Holy Family of Karbala.',
  },
  {
    hm: 1,
    hd: 9,
    slug: '9-muharram',
    category: 'Islamic Occasion' as EventCategory,
    titleEn: 'Tasua — Eve of Ashura',
    titleUr: 'تاسوعا شبِ عاشورا',
    titleAr: 'لَيْلَةُ تَاسُوعَاء',
    lineAr: AR.hussainKunya,
    lineUr: 'تاسوعا شبِ عاشورا کی یاد',
    lineEn: 'Salam on Tasua',
    theme: 'mourning-obsidian',
    motif: 'lattice',
    showMotes: false,
    calligraphyAr: 'تَاسُوعَاء',
    description:
      'Tasua (9 Muharram), the eve of Ashura, commemorates the last night of Imam Hussain (A.S.) and his companions before the Day of Ashura.',
    sourceNotes:
      '9 Muharram Tasua listed in Shia calendars (Heydarion Islamic Calendar, duas.org night of Ashura gatherings). Subject to local moon sighting.',
    shareText: 'May we be among the mourners of Aba Abdillah (A.S.) on Tasua.',
  },
  {
    hm: 1,
    hd: 10,
    slug: '10-muharram',
    category: 'Shahadat' as EventCategory,
    titleEn: 'Ashura — Shahadat of Imam Hussain (A.S.)',
    titleUr: 'یوم عاشورا شہادت امام حسین علیہ السلام',
    titleAr: 'يَوْمُ عَاشُورَاء اسْتِشْهَادُ الْإِمَامِ الْحُسَيْنِ',
    lineAr: AR.hussainMaster,
    lineUr: 'شہادت امام حسین علیہ السلام پر تسلیت',
    lineEn: 'Ashura: Imam Hussain (A.S.)',
    theme: 'mourning-obsidian',
    motif: 'khatam',
    showMotes: false,
    calligraphyAr: 'يَا حُسَيْن',
    description:
      'Day of Ashura (10 Muharram 61 AH): the day Imam Hussain (A.S.), grandson of the Holy Prophet (S.A.W.W.), along with his brothers, sons and companions gave their lives at Karbala in defence of truth and faith.',
    sourceNotes:
      '10 Muharram 61 AH is the universal Shia date of Shahadat of Imam Hussain (A.S.) (IMAM-US, duas.org). Never fixed to a Gregorian date — depends on Muharram moon sighting.',
    shareText: 'Deepest condolences on Ashura. Labbaik Ya Hussain (A.S.).',
  },
  {
    hm: 1,
    hd: 11,
    slug: '11-muharram',
    category: 'Islamic Occasion' as EventCategory,
    titleEn: 'Departure of the Caravan of Captives from Karbala',
    titleUr: 'کربلا سے اسیروں کا قافلہ روانہ ہونا',
    titleAr: 'رَحِيلُ قَافِلَةِ السَّبَايَا مِنْ كَرْبَلَاء',
    lineAr: AR.zainab,
    lineUr: 'یادِ اسیرانِ کربلا سلام اللہ علیہم',
    lineEn: 'Salam on the Family of Karbala',
    theme: 'mourning-obsidian',
    motif: 'lattice',
    showMotes: false,
    calligraphyAr: 'سَلَامٌ عَلَيْكِ',
    description:
      'Commemorating the departure of the women and children of Ahlul Bayt (A.S.) from Karbala toward Kufa on the 11th of Muharram (11 Muharram recorded in Shia calendars).',
    sourceNotes:
      '11 Muharram departure of captives toward Kufa listed in Heydarion Islamic Calendar and maqtal chronologies (chronologies in maqtal works describe the procession closely around this day). Subject to moon sighting.',
    shareText: 'Salam on Sayyida Zainab and the patience of Ahlul Bayt (A.S.).',
  },
  {
    hm: 1,
    hd: 25,
    slug: '25-muharram',
    category: 'Shahadat' as EventCategory,
    titleEn: 'Shahadat of Imam Zain-ul-Abideen (A.S.)',
    titleUr: 'شہادت امام زین العابدین علیہ السلام',
    titleAr: 'اسْتِشْهَادُ الْإِمَامِ زَيْنِ الْعَابِدِينَ',
    lineAr: AR.sajjad,
    lineUr: 'شہادت امام سجاد علیہ السلام پر تسلیت',
    lineEn: 'In Memory of Imam Sajjad (A.S.)',
    calligraphyAr: 'زَيْنُ الْعَابِدِين',
    description:
      'Commemorating the martyrdom of the fourth Imam, Imam Ali Zain-ul-Abideen (A.S.), survivor and Imam of Karbala (25 Muharram 95 AH in widely observed Shia calendars).',
    sourceNotes:
      '25 Muharram 95 AH in IMAM-US / Shia calendar lists (also listed on Pakistan Shia calendars); other AH/historical details vary in works; observed here on 25 Muharram with category Shahadat.',
    shareText: 'Salam on Imam Zain-ul-Abideen (A.S.), Imam of the Sajjadeen.',
  },

  /* ---------------- Month 2: Safar ---------------- */
  {
    hm: 2,
    hd: 7,
    slug: '7-safar',
    category: 'Wiladat' as EventCategory,
    titleEn: 'Wiladat of Imam Musa al-Kazim (A.S.)',
    titleUr: 'ولادت باسعادت امام موسیٰ کاظم علیہ السلام',
    titleAr: 'وِلَادَةُ الْإِمَامِ مُوسَى الْكَاظِمِ',
    lineAr: AR.kazim,
    lineUr: 'ولادت باسعادت امام کاظم علیہ السلام مبارک',
    lineEn: 'Imam Musa al-Kazim (A.S.) Mubarak',
    theme: 'royal-emerald',
    calligraphyAr: 'بَابُ الْحَوَائِجِ',
    description:
      'Blessed birthday (Wiladat) of the seventh Imam, Imam Musa ibn Ja’far al-Kazim (A.S.), born in Madinah on 7 Safar 128 AH according to IMAM-US and Shia calendars.',
    sourceNotes:
      `7 Safar 128 AH birth of Imam Musa al-Kazim (A.S.) cited by IMAM-US biography (${U}/martyrdom-imam-musa-al-kadhim-p) and ShiaLinks calendar. Birth-date narrations vary in historical works; 7 Safar 128 AH is the date listed by IMAM-US and Shia calendars.`,
    shareText: 'Heartiest greetings on the Wiladat of Bab al-Hawaij, Imam Musa al-Kazim (A.S.)!',
  },
  {
    hm: 2,
    hd: 13,
    slug: '13-safar',
    category: 'Shahadat' as EventCategory,
    titleEn: 'Shahadat of Bibi Sakina (S.A.)',
    titleUr: 'شہادت بی بی سکینہ سلام اللہ علیہا',
    titleAr: 'اسْتِشْهَادُ السَّيِّدَةِ سَكِينَة',
    lineAr: AR.univF,
    lineUr: 'شہادت بی بی سکینہ پر تسلیت',
    lineEn: 'In Memory of Bibi Sakina (S.A.)',
    theme: 'mourning-obsidian',
    motif: 'khatam',
    showMotes: false,
    calligraphyAr: 'سَكِينَة',
    description:
      'Commemorating young Sakina (S.A.), beloved daughter of Imam Hussain (A.S.), remembering the captivity and grief borne by the children of Ahlul Bayt after Karbala.',
    sourceNotes:
      '13 Safar is widely observed in South Asian Shia calendars (Shia calendar listings). Historical reports also mention 10 Safar or dates in Rabi-ul-Awwal and 17 Rabi-ul-Awwal are also mentioned — documented as known variations.',
    shareText: 'Condolences to the lovers of Ahlul Bayt on the memory of Bibi Sakina (S.A.).',
  },
  {
    hm: 2,
    hd: 17,
    slug: '17-safar',
    category: 'Shahadat' as EventCategory,
    titleEn: 'Shahadat of Imam Ali al-Ridha (A.S.)',
    titleUr: 'شہادت امام علی رضا علیہ السلام',
    titleAr: 'اسْتِشْهَادُ الْإِمَامِ عَلِيِّ الرِّضَا',
    lineAr: AR.ridha,
    lineUr: 'شہادت امام رضا علیہ السلام پر تسلیت',
    lineEn: 'In Memory of Imam Ridha (A.S.)',
    theme: 'mourning-obsidian',
    motif: 'khatam',
    showMotes: false,
    calligraphyAr: 'غَرِيبُ خُرَاسَان',
    description:
      'Commemorating the martyrdom by poisoning of the eighth Imam, Imam Ali ibn Musa al-Ridha (A.S.), buried at Mashhad (17 Safar 203 AH according to IMAM-US).',
    sourceNotes:
      `IMAM-US officially marks martyrdom on 17 Safar 203 AH (${U}/martyrdom-imam-ali-ibn-musa-al-ridha). Many South Asian calendars observe the last days/end of Safar (29 or 30 Safar) — variations respectfully noted.`,
    shareText: 'Salam on Gharib al-Ghuraba, Imam Ali al-Ridha (A.S.).',
  },
  {
    hm: 2,
    hd: 20,
    slug: '20-safar',
    category: 'Islamic Occasion' as EventCategory,
    titleEn: 'Arbaeen (Chehlum) — Imam Hussain (A.S.)',
    titleUr: 'اربعین اور چہلم امام حسین علیہ السلام',
    titleAr: 'أَرْبَعِينُ الْإِمَامِ الْحُسَيْنِ',
    lineAr: AR.hussainKunya,
    lineUr: 'اربعین امام حسین علیہ السلام پر سلام',
    lineEn: 'Arbaeen: Imam Hussain (A.S.)',
    theme: 'mourning-obsidian',
    motif: 'khatam',
    showMotes: false,
    calligraphyAr: 'أَرْبَعِين',
    description:
      'Arbaeen (Chehlum), the 40th day after Ashura, commemorated on 20 Safar as millions visit or remember the shrine of Imam Hussain (A.S.) at Karbala and recite Ziyarat Arbaeen.',
    sourceNotes:
      `20 Safar Arbaeen (61 AH) confirmed in IMAM-US and Shia calendars (${S}). Always Hijri 20 Safar, never a fixed Gregorian day; expect variation by local moon sighting.`,
    shareText: 'Labbaik Ya Hussain (A.S.) — greetings of Ziyarat Arbaeen from the heart.',
  },
  {
    hm: 2,
    hd: 28,
    slug: '28-safar',
    category: 'Shahadat' as EventCategory,
    titleEn: 'Shahadat of Imam Hasan al-Mujtaba (A.S.)',
    titleUr: 'شہادت امام حسن مجتبیٰ علیہ السلام',
    titleAr: 'اسْتِشْهَادُ الْإِمَامِ الْحَسَنِ الْمُجْتَبَى',
    lineAr: AR.hasan,
    lineUr: 'شہادت امام حسن علیہ السلام پر تسلیت',
    lineEn: 'In Memory of Imam Hasan (A.S.)',
    theme: 'mourning-obsidian',
    motif: 'khatam',
    showMotes: false,
    calligraphyAr: 'رَيْحَانَةُ الرَّسُول',
    description:
      'Commemorating the Shahadat of the second Imam, Imam Hasan al-Mujtaba (A.S.), eldest grandson of the Holy Prophet (S.A.W.W.), poisoned and martyred on 28 Safar 50 AH in widely observed Shia calendars.',
    sourceNotes:
      '28 Safar (50 AH) is the most widely observed Shia date for Shahadat of Imam Hasan (A.S.) (duas.org and Shia calendars); a 7 Safar narration also exists (shialinks list) and is noted here.',
    shareText: 'Salam and condolences on the Shahadat of Imam Hasan al-Mujtaba (A.S.).',
  },
  {
    hm: 2,
    hd: 28,
    slug: '28-safar-wafat-nabi',
    category: 'Islamic Occasion' as EventCategory,
    titleEn: 'Wafat of the Holy Prophet Muhammad (S.A.W.W.)',
    titleUr: 'رحلتِ رسول اللہ صلی اللہ علیہ وسلم',
    titleAr: 'وَفَاةُ رَسُولِ اللَّهِ مُحَمَّد',
    lineAr: AR.prophet,
    lineUr: 'رحلتِ رسول اللہ صلی اللہ علیہ وسلم',
    lineEn: 'In Memory of the Holy Prophet',
    theme: 'mourning-obsidian',
    motif: 'lattice',
    showMotes: false,
    calligraphyAr: 'يَا رَسُولَ اللَّه',
    description:
      'Commemorating the passing (Wafat) of the Holy Prophet Muhammad (S.A.W.W.) in Madinah on 28 Safar 11 AH according to widely cited Shia calendars.',
    sourceNotes:
      `28 Safar 11 AH listed for Wafat of the Prophet (pbuh) by IMAM-US / TAQWA & ShiaLinks (${S}). Some historical sources also mention 12 Rabi-ul-Awwal — variations respectfully noted.`,
    shareText: 'Sending salawat upon the Holy Prophet Muhammad (S.A.W.W.) in loving remembrance.',
  },

  /* ---------------- Month 3: Rabi-ul-Awwal ---------------- */
  {
    hm: 3,
    hd: 4,
    slug: '4-rabi-ul-awwal',
    category: 'Islamic Occasion' as EventCategory,
    titleEn: 'Wafat of Bibi Fatima Masooma (S.A.) (4 Rabi-ul-Awwal)',
    titleUr: 'وفات حضرت فاطمہ معصومہ سلام اللہ علیہا',
    titleAr: 'وَفَاةُ فَاطِمَةَ الْمَعْصُومَةِ',
    lineAr: AR.univF,
    lineUr: 'یادِ وفات حضرت معصومہ سلام اللہ علیہا',
    lineEn: 'In Memory of Bibi Masooma (S.A.)',
    theme: 'mourning-obsidian',
    motif: 'khatam',
    showMotes: false,
    calligraphyAr: 'يَا مَعْصُومَة',
    description:
      'Commemorating Lady Fatima Masooma (S.A.), daughter of Imam Musa al-Kazim (A.S.), whose shrine at Qom is a centre of devotion — date observed on 4 Rabi-ul-Awwal in many South Asian calendars.',
    sourceNotes:
      `South Asian calendars list 4 Rabi-ul-Awwal (Shia calendar charts); IMAM-US, al-shia.org and Qom shrine tradition cite 10 (or 10–12) Rabi-us-Sani 201 AH (also 8 Shaban narration) — see our separate 10 Rabi-us-Sani entry too.`,
    shareText: 'Peace be upon Sayyida Fatima Masooma (S.A.) of Qom.',
  },
  {
    hm: 3,
    hd: 8,
    slug: '8-rabi-ul-awwal',
    category: 'Shahadat' as EventCategory,
    titleEn: 'Shahadat of Imam Hasan al-Askari (A.S.)',
    titleUr: 'شہادت امام حسن عسکری علیہ السلام',
    titleAr: 'اسْتِشْهَادُ الْإِمَامِ الْحَسَنِ الْعَسْكَرِيِّ',
    lineAr: AR.askari,
    lineUr: 'شہادت امام عسکری علیہ السلام پر تسلیت',
    lineEn: 'In Memory of Imam Askari (A.S.)',
    theme: 'mourning-obsidian',
    motif: 'khatam',
    showMotes: false,
    calligraphyAr: 'أَبُو مُحَمَّد',
    description:
      'Commemorating the martyrdom of the eleventh Imam, Imam Hasan al-Askari (A.S.), father of Imam al-Mahdi (A.J.T.F.), at Samarra in 260 AH.',
    sourceNotes:
      `8 Rabi-ul-Awwal 260 AH confirmed by IMAM-US biography and announcements (${U}/islamic-awareness/islam-101/beliefs/ahl-al-bayt/imam-hassan-al-askari) and Shia calendars.`,
    shareText: 'Deepest condolences on the Shahadat of Imam Hasan al-Askari (A.S.).',
  },
  {
    hm: 3,
    hd: 9,
    slug: '9-rabi-ul-awwal',
    category: 'Islamic Occasion' as EventCategory,
    titleEn: 'Eid-e-Zahra — Day of Joy for Ahlul Bayt',
    titleUr: 'عید زہرا اور یادِ زہرا سلام اللہ علیہا',
    titleAr: 'عِيدُ الزَّهْرَاء المُبَارَك',
    lineAr: AR.eid,
    lineUr: 'عید زہرا مبارک ہو آپ سب کو',
    lineEn: 'Eid-e-Zahra Mubarak to All',
    theme: 'royal-emerald',
    motif: 'star12',
    description:
      'Eid-e-Zahra (9 Rabi-ul-Awwal) is celebrated with special joy by Shia Muslims — also known as Eid-e-Shuja and marking the day when the Imamate and guiding light of Imam al-Mahdi (A.J.T.F.) shone openly.',
    sourceNotes:
      `9 Rabi-ul-Awwal Eid-e-Zahra and commencement of Imamate of Imam al-Mahdi (A.J.T.F.) is well established in Shia calendars (${S}).`,
    shareText: 'Mubarak on Eid-e-Zahra! May joy and gratitude fill your home.',
  },
  {
    hm: 3,
    hd: 17,
    slug: '17-rabi-ul-awwal',
    category: 'Wiladat' as EventCategory,
    titleEn: 'Wiladat of Prophet Muhammad (S.A.W.W.)',
    titleUr: 'میلاد رسول اللہ صلی اللہ علیہ وسلم',
    titleAr: 'الْمَوْلِدُ النَّبَوِيُّ الشَّرِيف',
    lineAr: AR.prophet,
    lineUr: 'ولادت رسول اللہ صلی اللہ علیہ وسلم مبارک',
    lineEn: 'Milad of the Holy Prophet Mubarak',
    theme: 'ivory-emerald',
    motif: 'shamsa',
    calligraphyAr: 'مُحَمَّدٌ رَسُولُ اللَّه',
    description:
      'Celebrating the blessed birth (Wiladat) of the Holy Prophet Muhammad (S.A.W.W.), mercy to all worlds, on 17 Rabi-ul-Awwal according to Shia tradition.',
    sourceNotes:
      `17 Rabi-ul-Awwal is the widely cited Shia date (IMAM-US, duas.org, ${S}); 12 Rabi-ul-Awwal is observed in Sunni tradition and also mentioned in some historical reports — both noted respectfully.`,
    shareText: 'Salawat and greetings on the blessed birth of Prophet Muhammad (S.A.W.W.)!',
  },
  {
    hm: 3,
    hd: 17,
    slug: '17-rabi-ul-awwal-sadiq',
    category: 'Wiladat' as EventCategory,
    titleEn: 'Wiladat of Imam Jafar al-Sadiq (A.S.)',
    titleUr: 'ولادت امام جعفر صادق علیہ السلام',
    titleAr: 'وِلَادَةُ الْإِمَامِ جَعْفَرِ الصَّادِقِ',
    lineAr: AR.univM,
    lineUr: 'ولادت امام صادق علیہ السلام مبارک',
    lineEn: 'Imam Jafar Sadiq (A.S.) Mubarak',
    theme: 'royal-emerald',
    motif: 'khatam',
    calligraphyAr: 'جَعْفَرُ الصَّادِقُ',
    description:
      'Blessed birthday of the sixth Imam, Imam Jafar al-Sadiq (A.S.), who was born on 17 Rabi-ul-Awwal 83 AH — the same Hijri day celebrated for the birth of his great-grandfather, the Holy Prophet (S.A.W.W.).',
    sourceNotes:
      `17 Rabi-ul-Awwal 83 AH birth of Imam Jafar al-Sadiq (A.S.) listed by IMAM-US and Shia calendars (${S}).`,
    shareText: 'Warm greetings on the Wiladat of Imam Jafar al-Sadiq (A.S.)!',
  },

  /* ---------------- Month 4: Rabi-us-Sani ---------------- */
  {
    hm: 4,
    hd: 8,
    slug: '8-rabi-us-sani',
    category: 'Wiladat' as EventCategory,
    titleEn: 'Wiladat of Imam Hasan al-Askari (A.S.)',
    titleUr: 'ولادت باسعادت امام حسن عسکری علیہ السلام',
    titleAr: 'وِلَادَةُ الْإِمَامِ الْحَسَنِ الْعَسْكَرِيِّ',
    lineAr: AR.askari,
    lineUr: 'ولادت امام عسکری علیہ السلام مبارک',
    lineEn: 'Imam Askari (A.S.) Wiladat Mubarak',
    theme: 'royal-emerald',
    calligraphyAr: 'الْإِمَامُ الْعَسْكَرِيُّ',
    description:
      'Celebrating the Wiladat of the eleventh Imam, Imam Hasan ibn Ali al-Askari (A.S.), born at Madinah on 8 Rabi-us-Sani 232 AH according to IMAM-US.',
    sourceNotes:
      `IMAM-US biography and multiple official announcements state Born: 8th Rabi al-Thani, 232 AH (${U}/islamic-awareness/islam-101/beliefs/ahl-al-bayt/imam-hassan-al-askari). Some South Asian calendars use 10 Rabi-us-Sani — variation noted.`,
    shareText: 'Heartiest Mubarak on the Wiladat of Imam Hasan al-Askari (A.S.)!',
  },
  {
    hm: 4,
    hd: 10,
    slug: '10-rabi-us-sani',
    category: 'Islamic Occasion' as EventCategory,
    titleEn: 'Wafat of Bibi Fatima Masooma (S.A.) (10 Rabi-us-Sani)',
    titleUr: 'وفات حضرت معصومہ قمی سلام اللہ علیہا',
    titleAr: 'ذِكْرَىٰ وَفَاةِ فَاطِمَةَ الْمَعْصُومَة',
    lineAr: AR.univF,
    lineUr: 'یادِ حضرت معصومہ قمی سلام اللہ علیہا',
    lineEn: 'Salam on Lady Masooma (S.A.)',
    theme: 'mourning-obsidian',
    motif: 'khatam',
    showMotes: false,
    calligraphyAr: 'السَّيِّدَةُ مَعْصُومَة',
    description:
      'Commemorating Lady Fatima al-Masuma (S.A.), daughter of Imam Musa al-Kazim (A.S.) and sister of Imam Ali al-Ridha (A.S.), remembered in Qom on 10 (to 12) Rabi-us-Sani 201 AH.',
    sourceNotes:
      '10 Rabi-us-Sani 201 AH confirmed by IMAM-US calendars and al-shia.org citing Mulla Muhsin Fayd and Qom shrine tile inscriptions (three days 10–12 Rabi-us-Sani mourning, plus 8 Shaban narration in some books).',
    shareText: 'Salam on Bibi Fatima Masooma (S.A.) whose remembrance blesses Qom.',
  },

  /* ---------------- Month 5: Jamadi-ul-Awwal ---------------- */
  {
    hm: 5,
    hd: 5,
    slug: '5-jamadi-ul-awwal',
    category: 'Wiladat' as EventCategory,
    titleEn: 'Wiladat of Bibi Zainab (S.A.)',
    titleUr: 'ولادت باسعادت بی بی زینب سلام اللہ علیہا',
    titleAr: 'مَوْلِدُ السَّيِّدَةِ زَيْنَب',
    lineAr: AR.zainab,
    lineUr: 'ولادت بی بی زینب سلام اللہ علیہا مبارک',
    lineEn: 'Bibi Zainab (S.A.) Wiladat Mubarak',
    theme: 'royal-burgundy',
    motif: 'shamsa',
    calligraphyAr: 'السَّيِّدَةُ زَيْنَب',
    description:
      'Celebrating the birth of Lady Zainab bint Ali (S.A.), daughter of Imam Ali (A.S.) and Lady Fatima Zahra (S.A.), and pillar of patience at Karbala (5 Jamadi-ul-Awwal according to IMAM-US).',
    sourceNotes:
      `5 Jamadi-ul-Awwal (5 AH) confirmed on IMAM-US biography (${U} biography "Death Anniversary of Sayyida Zainab bint Ali" lists Born: 5 Jamadi al-Awwal, 5 A.H.) and ShiaLinks; 1 Shaban is also a popular observance in South Asia — noted.`,
    shareText: 'Mubarak on the blessed birth of Sayyida Zainab (S.A.)!',
  },
  {
    hm: 5,
    hd: 13,
    slug: '13-jamadi-ul-awwal',
    category: 'Shahadat' as EventCategory,
    titleEn: 'Shahadat of Bibi Fatima Zahra (S.A.) — 13 Jamadi-ul-Awwal',
    titleUr: 'شہادت بی بی فاطمہ زہرا سلام اللہ علیہا',
    titleAr: 'اسْتِشْهَادُ فَاطِمَةَ الزَّهْرَاء',
    lineAr: AR.fatima,
    lineUr: 'شہادت بی بی زہرا سلام اللہ علیہا پر تسلیت',
    lineEn: 'In Memory of Lady Fatima (S.A.)',
    theme: 'mourning-obsidian',
    motif: 'khatam',
    showMotes: false,
    calligraphyAr: 'الزَّهْرَاءُ سَيِّدَة',
    description:
      'Commemorating the Shahadat of Lady Fatima Zahra (S.A.), daughter of the Holy Prophet (S.A.W.W.), on 13 Jamadi-ul-Awwal in the 75-day narration (Ayyam-e-Fatimiyya).',
    sourceNotes:
      '13 Jamadi-ul-Awwal marks the 75-day narration of the 95 vs 75-day interval between the Prophet\'s passing (28 Safar 11 AH) and Lady Fatima\'s martyrdom — cited in Shia calendars and ShiaLinks/duas.org.',
    shareText: 'Heartfelt condolence on Shahadat of Bibi Fatima Zahra (S.A.).',
  },

  /* ---------------- Month 6: Jamadi-us-Sani ---------------- */
  {
    hm: 6,
    hd: 3,
    slug: '3-jamadi-us-sani',
    category: 'Shahadat' as EventCategory,
    titleEn: 'Shahadat of Bibi Fatima Zahra (S.A.)',
    titleUr: 'شہادت بی بی فاطمہ زہرا سلام اللہ علیہا',
    titleAr: 'شَهَادَةُ سَيِّدَةِ النِّسَاءِ',
    lineAr: AR.fatima,
    lineUr: 'شہادت سیدہ فاطمہ زہرا پر تسلیت',
    lineEn: 'In Memory of Fatima Zahra (S.A.)',
    theme: 'mourning-obsidian',
    motif: 'khatam',
    showMotes: false,
    calligraphyAr: 'فَاطِمَةُ الزَّهْرَاء',
    description:
      'Commemorating the martyrdom of Sayyida Fatima al-Zahra (S.A.) on 3 Jamadi-us-Sani 11 AH according to the widely observed 95-day narration of Shia tradition.',
    sourceNotes:
      `3 Jamadi-us-Sani 11 AH is the primary Shia observance cited by IMAM-US, duas.org, ShiaLinks (${S}) and Shia hagiographies (95-day narration; 75-day narration on 13 Jamadi-ul-Awwal also documented).`,
    shareText: 'Condolences to Imam of the Age on the Shahadat of Lady Fatima Zahra (S.A.).',
  },
  {
    hm: 6,
    hd: 13,
    slug: '13-jamadi-us-sani',
    category: 'Islamic Occasion' as EventCategory,
    titleEn: 'Wafat of Bibi Umm-ul-Banin (S.A.)',
    titleUr: 'وفات حضرت ام البنین سلام اللہ علیہا',
    titleAr: 'وَفَاةُ السَّيِّدَةِ أُمِّ الْبَنِين',
    lineAr: AR.univF,
    lineUr: 'وفات حضرت ام البنین سلام اللہ علیہا',
    lineEn: 'In Memory of Umm-ul-Banin',
    theme: 'mourning-obsidian',
    motif: 'lattice',
    showMotes: false,
    calligraphyAr: 'أُمُّ الْبَنِين',
    description:
      'Commemorating the passing of Lady Fatima bint Hizam, Umm-ul-Banin (S.A.), beloved wife of Imam Ali (A.S.) and mother of Hazrat Abbas (A.S.), remembered for her devotion to Ahlul Bayt.',
    sourceNotes:
      `13 Jamadi-us-Sani (Jamadi al-Akhira), 64 AH is cited in Shia calendar charts (ShiaLinks ${S}: "13 Jamadi Al-Akhira - Death Anniversary of Lady Umm al-Banin, 64 A.H."). Category Islamic Occasion used for non-martyrdom passing (Wafat).`,
    shareText: 'Peace and blessings upon Umm-ul-Banin (S.A.) in loving memory.',
  },
  {
    hm: 6,
    hd: 20,
    slug: '20-jamadi-us-sani',
    category: 'Wiladat' as EventCategory,
    titleEn: 'Wiladat of Bibi Fatima Zahra (S.A.)',
    titleUr: 'ولادت باسعادت بی بی فاطمہ زہرا مبارک',
    titleAr: 'عِيدُ مِيلَادِ فَاطِمَةَ الزَّهْرَاء',
    lineAr: AR.fatima,
    lineUr: 'ولادت بی بی زہرا سلام اللہ علیہا مبارک',
    lineEn: 'Wiladat of Bibi Fatima Mubarak',
    theme: 'ivory-emerald',
    motif: 'shamsa',
    calligraphyAr: 'سَيِّدَةُ الْكَوْن',
    description:
      'Joyful celebration of the Wiladat of Lady Fatima Zahra (S.A.), Sayyida Nisa al-Alamin (Leader of the women of the worlds), commemorated on 20 Jamadi-us-Sani in Shia tradition (also observed as Mother\'s Day in Islamic Republic of Iran).',
    sourceNotes:
      `20 Jamadi-us-Sani birth of Sayyida Fatima Zahra (S.A.) confirmed in Shia calendars and ShiaLinks (${S}: "20 Jamadi Al-Akhira - Birth Anniversary of Sayyida Fatimah al-Zahra").`,
    shareText: 'Heartfelt greetings on the Wiladat of Bibi Fatima Zahra (S.A.)!',
  },

  /* ---------------- Month 7: Rajab ---------------- */
  {
    hm: 7,
    hd: 1,
    slug: '1-rajab',
    category: 'Wiladat' as EventCategory,
    titleEn: 'Wiladat of Imam Muhammad al-Baqir (A.S.)',
    titleUr: 'ولادت امام محمد باقر علیہ السلام',
    titleAr: 'وِلَادَةُ الْإِمَامِ مُحَمَّدِ الْبَاقِر',
    lineAr: AR.baqir,
    lineUr: 'ولادت امام باقر علیہ السلام مبارک',
    lineEn: 'Imam Baqir (A.S.) Wiladat Mubarak',
    theme: 'royal-emerald',
    calligraphyAr: 'بَاقِرُ الْعُلُومِ',
    description:
      'Celebrating the Wiladat of the fifth Imam, Imam Muhammad al-Baqir (A.S.), "the splitter of knowledge", born on 1 Rajab 57 AH according to Shia calendars.',
    sourceNotes:
      `1 Rajab 57 AH confirmed by IMAM-US Moon-Sighting Committee calendar (${U}/crescent-moon-month-rajab-1438-h: "1 Rajab ... Birthday of Imam Muhammad al-Baqir (Year 57 A.H.)").`,
    shareText: 'Mubarak on the Wiladat of Imam Muhammad al-Baqir (A.S.), Baqir al-Uloom!',
  },
  {
    hm: 7,
    hd: 3,
    slug: '3-rajab',
    category: 'Shahadat' as EventCategory,
    titleEn: 'Shahadat of Imam Ali al-Naqi (al-Hadi) (A.S.)',
    titleUr: 'شہادت امام علی نقی ہادی علیہ السلام',
    titleAr: 'اسْتِشْهَادُ الْإِمَامِ عَلِيِّ الْهَادِي',
    lineAr: AR.univM,
    lineUr: 'شہادت امام ہادی علیہ السلام پر تسلیت',
    lineEn: 'In Memory of Imam Hadi (A.S.)',
    theme: 'mourning-obsidian',
    motif: 'khatam',
    showMotes: false,
    calligraphyAr: 'الْإِمَامُ الْهَادِي',
    description:
      'Commemorating the martyrdom of the tenth Imam, Imam Ali ibn Muhammad al-Naqi (al-Hadi) (A.S.), who passed from this world on 3 Rajab 254 AH and is buried in Samarra.',
    sourceNotes:
      `3 Rajab 254 AH listed by IMAM-US Moon-Sighting Committee calendar (${U}/crescent-moon-month-rajab-1438-h: "3 Rajab ... Martyrdom of Imam Ali al-Hadi (Year 254 A.H.)").`,
    shareText: 'Condolences on the Shahadat of Imam Ali al-Hadi (A.S.).',
  },
  {
    hm: 7,
    hd: 10,
    slug: '10-rajab',
    category: 'Wiladat' as EventCategory,
    titleEn: 'Wiladat of Imam Muhammad al-Taqi (al-Jawad) (A.S.)',
    titleUr: 'ولادت امام محمد جواد علیہ السلام',
    titleAr: 'وِلَادَةُ الْإِمَامِ مُحَمَّدِ الْجَوَاد',
    lineAr: AR.univM,
    lineUr: 'ولادت امام جواد علیہ السلام مبارک',
    lineEn: 'Imam Jawad (A.S.) Mubarak',
    theme: 'royal-emerald',
    calligraphyAr: 'أَبُو جَعْفَر',
    description:
      'Celebrating the blessed birth of the ninth Imam, Imam Muhammad ibn Ali al-Taqi (al-Jawad) (A.S.), known for his immense generosity (Jawad), born on 10 Rajab 195 AH.',
    sourceNotes:
      `10 Rajab 195 AH confirmed by IMAM-US Moon-Sighting Committee calendar (${U}/crescent-moon-month-rajab-1438-h: "10 Rajab ... Birthday of Imam Muhammad al-Jawad (Year 195 A.H.)").`,
    shareText: 'Warm greetings on the Wiladat of Imam Muhammad al-Jawad (A.S.)!',
  },
  {
    hm: 7,
    hd: 13,
    slug: '13-rajab',
    category: 'Wiladat' as EventCategory,
    titleEn: 'Wiladat of Imam Ali (A.S.) — 13 Rajab',
    titleUr: 'ولادتِ باسعادت امام علی علیہ السلام مبارک',
    titleAr: 'وِلَادَةُ أَمِيرِ الْمُؤْمِنِينَ عَلِيّ',
    lineAr: 'سَلَامٌ عَلَيْكَ يَا أَمِيرَ الْمُؤْمِنِينَ',
    lineUr: 'ولادتِ باسعادت حضرت امام علی علیہ السلام مبارک',
    lineEn: 'Wiladat-e-Mola Ali (A.S.) Mubarak',
    theme: 'royal-emerald',
    motif: 'shamsa',
    calligraphyAr: 'أَمِيرُ الْمُؤْمِنِين',
    description:
      'Celebrating the Wiladat of Imam Ali ibn Abi Talib (A.S.), Amir al-Mu’minin, who was born inside the Holy Kaaba in Makkah on 13 Rajab al-Murajjab — cousin and son-in-law of the Holy Prophet (S.A.W.W.), father of Imam Hasan and Imam Hussain (A.S.).',
    sourceNotes:
      `13 Rajab birth of Imam Ali (A.S.) confirmed by IMAM-US (${U}/crescent-moon-month-rajab-1438-h) and all Shia calendars (year commonly given as ~23 years before the Hijra, 23 BH).`,
    shareText: 'Wiladat-e-Mola Ali (A.S.) Mubarak! May his courage and justice inspire us always.',
  },
  {
    hm: 7,
    hd: 15,
    slug: '15-rajab',
    category: 'Shahadat' as EventCategory,
    titleEn: 'Shahadat Bibi Zainab (S.A.)',
    titleUr: 'شہادت بی بی زینب سلام اللہ علیہا',
    titleAr: 'شَهَادَةُ السَّيِّدَةِ زَيْنَب',
    lineAr: AR.zainab,
    lineUr: 'شہادت بی بی زینب علیہا السلام پر تسلیت',
    lineEn: 'In Memory of Bibi Zainab (S.A.)',
    theme: 'mourning-obsidian',
    motif: 'khatam',
    showMotes: false,
    calligraphyAr: 'الْعَاقِلَةُ زَيْنَب',
    description:
      'Solemn commemoration of Sayyida Zainab bint Ali (S.A.) — daughter of Imam Ali (A.S.) and Lady Fatima Zahra (S.A.), heroine of Karbala, Kufa and Damascus — observed on 15 Rajab. Her radiant patience never bowed to tyranny.',
    sourceNotes:
      `15 Rajab is listed for death of Sayyida Zainab (S.A.) by IMAM-US (${U}/the-death-anniversary-of-sayyida-zainab-bint-ali — biography cites 15 Rajab 62 AH; IMAM-US Rajab 1438 moon-sighting list cites Year 65 AH). Kept at user-specified 15 Rajab and Shahadat designation per explicit request. Other traditions mention 14 Rajab or dates in Safar/Shaban (e.g. 24 Safar), and burial locations Damascus, Madinah or Cairo.`,
    shareText: 'Salam on Sayyida Zainab (S.A.), pillar of Karbala. Deepest condolences.',
  },
  {
    hm: 7,
    hd: 25,
    slug: '25-rajab',
    category: 'Shahadat' as EventCategory,
    titleEn: 'Shahadat of Imam Musa al-Kazim (A.S.)',
    titleUr: 'شہادت امام موسیٰ کاظم علیہ السلام',
    titleAr: 'اسْتِشْهَادُ الْإِمَامِ مُوسَى الْكَاظِم',
    lineAr: AR.kazim,
    lineUr: 'شہادت امام کاظم علیہ السلام پر تسلیت',
    lineEn: 'In Memory of al-Kazim (A.S.)',
    theme: 'mourning-obsidian',
    motif: 'khatam',
    showMotes: false,
    calligraphyAr: 'مُوسَى الْكَاظِم',
    description:
      'Commemorating the Shahadat of the seventh Imam, Imam Musa al-Kazim (A.S.), poisoned during imprisonment under Harun al-Rashid on 25 Rajab 183 AH and buried at Kadhimiyyah, Baghdad.',
    sourceNotes:
      `25 Rajab 183 AH confirmed by IMAM-US (${U}/martyrdom-imam-musa-al-kadhim-p and moon-sighting calendar).`,
    shareText: 'Salam on Imam Musa al-Kazim (A.S.), Door of Fulfilling Needs.',
  },
  {
    hm: 7,
    hd: 27,
    slug: '27-rajab',
    category: 'Islamic Occasion' as EventCategory,
    titleEn: 'Eid al-Mab’ath — Divine Commissioning of the Prophet',
    titleUr: 'عید المبعث نبوت کے آغاز کی خوشی',
    titleAr: 'يَوْمُ الْمَبْعَثِ النَّبَوِيّ',
    lineAr: AR.eid,
    lineUr: 'عید المبعث النبوہ مبارک ہو آپ کو',
    lineEn: 'Eid al-Mabath Mubarak to You',
    theme: 'ivory-emerald',
    motif: 'star12',
    calligraphyAr: 'بِعْثَةُ الرَّسُول',
    description:
      'Eid al-Mab’ath (27 Rajab) celebrates the Divine commissioning (Bi’thah) of Prophet Muhammad (S.A.W.W.) — the day he received his prophetic mission and began preaching guidance to humanity.',
    sourceNotes:
      `27 Rajab Day of Mab'ath confirmed by IMAM-US Moon-Sighting Committee calendar (${U}/crescent-moon-month-rajab-1438-h: "27 Rajab ... The day of Mab'ath").`,
    shareText: 'Blessed Eid al-Mab’ath Mubarak! May the light of revelation guide us all.',
  },
  {
    hm: 7,
    hd: 27,
    slug: 'shab-e-meraj',
    category: 'Special Night' as EventCategory,
    titleEn: 'Shab-e-Meraj — Blessed Night of Ascension',
    titleUr: 'شب معراج شبِ ارتقا کی خوشی',
    titleAr: 'لَيْلَةُ الْمِعْرَاجِ الشَّرِيفَة',
    lineAr: AR.isra,
    lineUr: 'شب معراج مبارک ہو تمام مومنین کو',
    lineEn: 'Shab-e-Meraj Mubarak to All',
    theme: 'celestial-sapphire',
    motif: 'star12',
    calligraphyAr: 'لَيْلَةُ الْمِعْرَاج',
    description:
      'Shab-e-Meraj (Laylat al-Mi’raj) commemorates the miraculous night journey and ascension of the Holy Prophet Muhammad (S.A.W.W.), observed on the blessed night of 27 Rajab in South Asian Shia calendars.',
    sourceNotes:
      `Observed on 27 Rajab in South Asian Shia calendars (duas.org listings ${D}). Note: night of 27 Rajab in night-of-date reckoning begins after sunset on 26 Rajab; narrations also mention other nights for Mi'raj (e.g. 17 Ramadan) — documented as variants.`,
    shareText: 'Blessed Shab-e-Meraj Mubarak! May our hearts ascend in prayer.',
  },

  /* ---------------- Month 8: Shaban ---------------- */
  {
    hm: 8,
    hd: 3,
    slug: '3-shaban',
    category: 'Wiladat' as EventCategory,
    titleEn: 'Wiladat of Imam Hussain (A.S.)',
    titleUr: 'ولادت باسعادت امام حسین علیہ السلام',
    titleAr: 'وِلَادَةُ الْإِمَامِ الْحُسَيْنِ',
    lineAr: AR.hussainKunya,
    lineUr: 'ولادت باسعادت امام حسین علیہ السلام مبارک',
    lineEn: 'Wiladat-e-Imam Hussain Mubarak',
    theme: 'royal-burgundy',
    motif: 'shamsa',
    calligraphyAr: 'سَيِّدُ الشُّهَدَاء',
    description:
      'Joyful celebration of the birth of Imam Hussain ibn Ali (A.S.), grandson of the Holy Prophet (S.A.W.W.) and Sayyid al-Shuhada, born at Madinah on 3 Shaban 4 AH.',
    sourceNotes:
      `3 Shaban 4 AH birth of Imam Hussain (A.S.) listed by IMAM-US, Shia calendars and ShiaLinks (${S}). Requested explicitly by user for 3 Shaban.`,
    shareText: 'Wiladat of our beloved Mola Hussain (A.S.) Mubarak to you and your family!',
  },
  {
    hm: 8,
    hd: 4,
    slug: '4-shaban',
    category: 'Wiladat' as EventCategory,
    titleEn: 'Wiladat of Hazrat Abbas (A.S.)',
    titleUr: 'ولادت حضرت ابوالفضل عباس علیہ السلام',
    titleAr: 'وِلَادَةُ أَبِي الْفَضْلِ الْعَبَّاس',
    lineAr: AR.abbas,
    lineUr: 'ولادت باسعادت حضرت عباس علیہ السلام مبارک',
    lineEn: 'Wiladat-e-Hazrat Abbas Mubarak',
    theme: 'royal-emerald',
    motif: 'shamsa',
    calligraphyAr: 'قَمَرُ بَنِي هَاشِم',
    description:
      'Celebrating the blessed birth of Hazrat Abbas ibn Ali (A.S.) — Abu al-Fadl, standard-bearer and loyal brother of Imam Hussain (A.S.), renowned for unmatched courage and devotion — on 4 Shaban.',
    sourceNotes:
      `4 Shaban birth of Hazrat Abbas (Abu Fadl al-Abbas, A.S.) listed by IMAM-US and Shia calendar charts (${S}). Requested explicitly by user.`,
    shareText: 'Wiladat-e-Hazrat Abbas (A.S.) Mubarak! Salam Ya Qamar Bani Hashim.',
  },
  {
    hm: 8,
    hd: 5,
    slug: '5-shaban',
    category: 'Wiladat' as EventCategory,
    titleEn: 'Wiladat of Imam Zain-ul-Abideen (A.S.)',
    titleUr: 'ولادت امام زین العابدین علیہ السلام',
    titleAr: 'وِلَادَةُ زَيْنِ الْعَابِدِين',
    lineAr: AR.sajjad,
    lineUr: 'ولادت امام زین العابدین علیہ السلام مبارک',
    lineEn: 'Imam Sajjad (A.S.) Mubarak',
    theme: 'royal-emerald',
    motif: 'khatam',
    calligraphyAr: 'زَيْنُ الْعَابِدِين',
    description:
      'Celebrating the Wiladat of the fourth Imam, Imam Ali ibn Hussain Zain-ul-Abideen (A.S.) — author of Sahifat al-Sajjadiyya (Psalms of Islam) and known for abundant supplication and worship — observed on 5 Shaban in Shia calendars.',
    sourceNotes:
      `5 Shaban is widely observed by IMAM-US and Shia calendars (ShiaLinks ${S} explicitly lists "5 Shaban : Birthday of Imam Ali ibn Hussain (as)" — year commonly 38 AH) and chosen explicitly by user; a 15 Jamadi-ul-Awwal variant is also found in narrations.`,
    shareText: 'Wiladat-e-Imam Zain-ul-Abideen (A.S.) Mubarak! May his Duas enlighten us.',
  },
  {
    hm: 8,
    hd: 7,
    slug: '7-shaban',
    category: 'Wiladat' as EventCategory,
    titleEn: 'Wiladat of Hazrat Qasim ibn Imam Hasan (A.S.)',
    titleUr: 'ولادت حضرت قاسم بن امام حسن علیہ السلام',
    titleAr: 'وِلَادَةُ الْقَاسِمِ بْنِ الْحَسَن',
    lineAr: AR.qasim,
    lineUr: 'ولادت حضرت قاسم علیہ السلام مبارک',
    lineEn: 'Hazrat Qasim (A.S.) Mubarak',
    theme: 'royal-emerald',
    motif: 'shamsa',
    calligraphyAr: 'الْقَاسِم بْن الْحَسَن',
    description:
      'Celebrating the birth of Hazrat Qasim ibn Imam Hasan (A.S.), nephew of Imam Hussain (A.S.), remembered at Karbala for youthful devotion and courage — observed on 7 Shaban in Shia calendar charts.',
    sourceNotes:
      `7 Shaban birth of Hazrat Qasim ibn Hasan listed in Shia calendar compilations (masoumeen.wordpress.com Islamic Calendar chart: "7 Shaban The birth of Hazrat Qasim Ibne Hasan").`,
    shareText: 'Greetings on the blessed Wiladat of Hazrat Qasim (A.S.)!',
  },
  {
    hm: 8,
    hd: 11,
    slug: '11-shaban',
    category: 'Wiladat' as EventCategory,
    titleEn: 'Wiladat of Hazrat Ali Akbar (A.S.)',
    titleUr: 'ولادت حضرت علی اکبر علیہ السلام',
    titleAr: 'وِلَادَةُ عَلِيٍّ الْأَكْبَر',
    lineAr: AR.aliAkbar,
    lineUr: 'ولادت حضرت علی اکبر علیہ السلام مبارک',
    lineEn: 'Ali Akbar (A.S.) Wiladat Mubarak',
    theme: 'sacred-crimson',
    motif: 'shamsa',
    calligraphyAr: 'شَبِيهُ الرَّسُول',
    description:
      'Celebrating the Wiladat of Hazrat Ali al-Akbar (A.S.), eldest son of Imam Hussain (A.S.), whose face, voice and character so resembled the Holy Prophet (S.A.W.W.) that his father said whenever he remembered the Prophet he looked at Akbar.',
    sourceNotes:
      `11 Shaban birth of Ali al-Akbar confirmed by WikiShia accounts (${S} lists "11 Shaban The birth of Hazrat Ali Akbar Ibne Hussain", ZiaratPlanner & Shafaqna citing 11 Sha'ban, with AH year narrations 33 AH or 44 AH).`,
    shareText: 'Wiladat of Shabih al-Rasul, Hazrat Ali Akbar (A.S.) Mubarak!',
  },
  {
    hm: 8,
    hd: 15,
    slug: '15-shaban',
    category: 'Wiladat' as EventCategory,
    titleEn: 'Wiladat of Imam Mahdi (A.J.T.F.) — 15 Shaban',
    titleUr: 'ولادت باسعادت امام مہدی عجل اللہ فرجہ',
    titleAr: 'مَوْلِدُ الْإِمَامِ الْمَهْدِيّ',
    lineAr: AR.mahdi,
    lineUr: 'ولادت امام مہدی عجل اللہ فرجہ مبارک',
    lineEn: 'Wiladat Imam Mahdi (A.J.T.F.) Mubarak',
    theme: 'ivory-emerald',
    motif: 'shamsa',
    calligraphyAr: 'صَاحِبُ الْأَمْر',
    description:
      'Celebrating the blessed Wiladat of the twelfth Imam, Imam Muhammad al-Mahdi (A.J.T.F.), son of Imam Hasan al-Askari (A.S.), born on 15 Shaban 255 AH at Samarra — the guiding light and promise of Allah.',
    sourceNotes:
      `15 Shaban 255 AH birth of Imam al-Mahdi (A.J.T.F.) confirmed by IMAM-US, ShiaLinks (${S}) and all Shia calendars. Category Wiladat for 15 Shaban per user specification; Shab-e-Barat night entry is also available separately.`,
    shareText: 'Wiladat Mubarak of Imam Mahdi (A.J.T.F.)! May Allah hasten his noble reappearance.',
  },
  {
    hm: 8,
    hd: 15,
    slug: 'shab-e-barat',
    category: 'Special Night' as EventCategory,
    titleEn: 'Shab-e-Barat — Laylat al-Bara’ah',
    titleUr: 'شب برات کی مبارک رات',
    titleAr: 'لَيْلَةُ الْبَرَاءَةِ الْمُبَارَكَة',
    lineAr: AR.dukhan,
    lineUr: 'شب برات مبارک ہو آپ کے گھرانے کو',
    lineEn: 'Shab-e-Barat Mubarak to You',
    theme: 'celestial-sapphire',
    motif: 'star12',
    calligraphyAr: 'شَبِ بَرَات',
    description:
      'Shab-e-Barat (Laylat al-Bara’ah), the blessed Night of Deliverance, is observed on the night of 15 Shaban with prayer, seeking forgiveness, charity and blessings upon the Holy Prophet (S.A.W.W.) and his family.',
    sourceNotes:
      `15 Shaban Shab-e-Barat listed in Shia calendars (duas.org; South Asian calendars also mark it on the night leading to 15 Shaban — i.e. after sunset 14 Shaban in some reckoning — noted here).`,
    shareText: 'Blessed Shab-e-Barat Mubarak! May Allah write us among the forgiven.',
  },

  /* ---------------- Month 9: Ramadan ---------------- */
  {
    hm: 9,
    hd: 1,
    slug: '1-ramadan',
    category: 'Islamic Occasion' as EventCategory,
    titleEn: 'Beginning of the Blessed Month of Ramadan',
    titleUr: 'شروعِ مہینہ مبارک رمضان المبارک',
    titleAr: 'دُخُولُ شَهْرِ رَمَضَانَ الْمُبَارَك',
    lineAr: AR.eid,
    lineUr: 'رمضان المبارک مبارک ہو آپ سب کو',
    lineEn: 'Ramadan Mubarak to You All',
    theme: 'royal-emerald',
    motif: 'shamsa',
    calligraphyAr: 'رَمَضَانُ مُبَارَك',
    description:
      'Greeting the arrival of Ramadan al-Mubarak, the month of fasting, Qur’an, mercy and night prayers — announced on 1 Ramadan according to local moon sighting.',
    sourceNotes:
      `1 Ramadan start of Holy Month listed by IMAM-US and duas.org (${D}/months.htm). Month start depends on crescent sighting (offset -2..+2 or manual date supported in calendar settings).`,
    shareText: 'Ramadan Mubarak to you and your family! May your fasts and prayers be accepted.',
  },
  {
    hm: 9,
    hd: 10,
    slug: '10-ramadan',
    category: 'Islamic Occasion' as EventCategory,
    titleEn: 'Wafat of Bibi Khadija al-Kubra (S.A.)',
    titleUr: 'وفات خدیجہ الکبری سلام اللہ علیہا',
    titleAr: 'ذِكْرَى خَدِيجَةَ الْكُبْرَى',
    lineAr: AR.univF,
    lineUr: 'وفات بی بی خدیجہ سلام اللہ علیہا',
    lineEn: 'In Memory of Bibi Khadija (S.A.)',
    theme: 'mourning-obsidian',
    motif: 'lattice',
    showMotes: false,
    calligraphyAr: 'خَدِيجَةُ الْكُبْرَى',
    description:
      'Commemorating Sayyida Khadija al-Kubra (S.A.), the first wife of the Holy Prophet (S.A.W.W.), mother of Lady Fatima Zahra (S.A.) and first woman to believe in Islam, honoured for her sacrifice for Islam.',
    sourceNotes:
      `10 Ramadan is listed in Shia calendars (duas.org) for Wafat of Bibi Khadija (S.A.) (year commonly given as 3 BH — 3 years before the Hijra; chronology varies in historical reports).`,
    shareText: 'Salam on Umm al-Mu’minin Khadija al-Kubra (S.A.) in loving remembrance.',
  },
  {
    hm: 9,
    hd: 15,
    slug: '15-ramadan',
    category: 'Wiladat' as EventCategory,
    titleEn: 'Wiladat of Imam Hasan al-Mujtaba (A.S.)',
    titleUr: 'ولادت امام حسن مجتبیٰ علیہ السلام',
    titleAr: 'وِلَادَةُ الْإِمَامِ الْحَسَنِ الْمُجْتَبَى',
    lineAr: AR.hasan,
    lineUr: 'ولادت امام حسن علیہ السلام مبارک',
    lineEn: 'Imam Hasan (A.S.) Mubarak',
    theme: 'royal-emerald',
    motif: 'shamsa',
    calligraphyAr: 'الْحَسَنُ الْمُجْتَبَى',
    description:
      'Celebrating the Wiladat of the second Imam, Imam Hasan al-Mujtaba (A.S.), beloved grandson of the Holy Prophet (S.A.W.W.), born in Madinah on 15 Ramadan.',
    sourceNotes:
      `15 Ramadan birth of Imam Hasan (A.S.) is the standard Shia date (IMAM-US, duas.org, ShiaLinks ${S}); AH year narrations vary (3 AH commonly cited in many sources) — noted.`,
    shareText: 'Wiladat Mubarak of Sayyid Shababa Ahlul Jannah, Imam Hasan (A.S.)!',
  },
  {
    hm: 9,
    hd: 19,
    slug: '19-ramadan',
    category: 'Special Night' as EventCategory,
    titleEn: 'Laylat al-Qadr — 19th Night of Ramadan',
    titleUr: 'شب قدر کی انیس رات',
    titleAr: 'لَيْلَةُ الْقَدْرِ الْمُبَارَكَة',
    lineAr: AR.qadr,
    lineUr: 'شب قدر کی رات مبارک ہو آپ سب کو',
    lineEn: 'Laylat al-Qadr Mubarak to You',
    theme: 'celestial-sapphire',
    motif: 'star12',
    calligraphyAr: 'لَيْلَةُ الْقَدْر',
    description:
      'The 19th night of Ramadan is one of the blessed odd nights of Laylat al-Qadr (the Night of Decree — better than a thousand months) observed with Qur’an and supplication (also commemorated as the night/morning Imam Ali (A.S.) was struck in 40 AH).',
    sourceNotes:
      `19 Ramadan Laylat al-Qadr (odd nights 19, 21, 23 cited in duas.org ${D}/months.htm and Shia practice). Note also Imam Ali's (A.S.) strike on morning of 19 Ramadan (separate Shahadat on 21 Ramadan).`,
    shareText: 'May Allah accept your prayers and duas on this blessed Laylat al-Qadr night.',
  },
  {
    hm: 9,
    hd: 21,
    slug: '21-ramzan',
    category: 'Shahadat' as EventCategory,
    titleEn: 'Shahadat of Imam Ali (A.S.) — 21 Ramadan',
    titleUr: 'شہادت امیرالمومنین امام علی علیہ السلام',
    titleAr: 'اسْتِشْهَادُ أَمِيرِ الْمُؤْمِنِينَ',
    lineAr: AR.ali,
    lineUr: 'شہادت مولا علی علیہ السلام پر تسلیت',
    lineEn: 'In Memory of Imam Ali (A.S.)',
    theme: 'mourning-obsidian',
    motif: 'khatam',
    showMotes: false,
    calligraphyAr: 'أَمِيرُ الْمُؤْمِنِين',
    description:
      'Solemn commemoration of the Shahadat of Imam Ali ibn Abi Talib (A.S.), who was fatally struck while leading Fajr prayer at Kufa mosque on 19 Ramadan and attained martyrdom on 21 Ramadan 40 AH (also a night of Laylat al-Qadr observance).',
    sourceNotes:
      `21 Ramadan 40 AH Shahadat of Imam Ali (A.S.) is universal in Shia calendars (IMAM-US, duas.org). Slug 21-ramzan is canonical (matching /letter/21-ramzan); alias /letter/21-ramadan also seeded.`,
    shareText: 'Heartfelt condolences on the Shahadat of Mola Ali (A.S.), Amir al-Mu’minin.',
  },
  {
    hm: 9,
    hd: 23,
    slug: '23-ramadan',
    category: 'Special Night' as EventCategory,
    titleEn: 'Laylat al-Qadr — 23rd Night of Ramadan',
    titleUr: 'شب قدر کی مبارک رات',
    titleAr: 'لَيْلَةُ الْقَدْرِ الْكَرِيمَة',
    lineAr: AR.qadr,
    lineUr: 'شب قدر کی رات مبارک ہو آپ کو',
    lineEn: 'Blessed Laylat al-Qadr Mubarak',
    theme: 'celestial-sapphire',
    motif: 'khatam',
    calligraphyAr: 'لَيْلَةُ الْقَدْر',
    description:
      'Observing the 23rd night of Ramadan as Laylat al-Qadr with Holy Qur’an recitation, istighfar and heartfelt duas in the last nights of the blessed month.',
    sourceNotes:
      `23 Ramadan (23rd night) listed among odd nights of Laylat al-Qadr in duas.org Islamic calendar (${D}/months.htm).`,
    shareText: 'May your prayers be accepted on this blessed Laylat al-Qadr night.',
  },

  /* ---------------- Month 10: Shawwal ---------------- */
  {
    hm: 10,
    hd: 1,
    slug: '1-shawwal',
    category: 'Islamic Occasion' as EventCategory,
    titleEn: 'Eid-ul-Fitr',
    titleUr: 'عید الفطر عیدِ فرح و خوشی',
    titleAr: 'عِيدُ الْفِطْرِ الْمُبَارَك',
    lineAr: AR.eid,
    lineUr: 'عید الفطر مبارک ہو آپ کے گھرانے کو',
    lineEn: 'Eid-ul-Fitr Mubarak to All',
    theme: 'ivory-emerald',
    motif: 'star12',
    calligraphyAr: 'عِيدُ الْفِطْر',
    description:
      'Eid-ul-Fitr (1 Shawwal) marks the joyful culmination of Ramadan — celebrating gratitude to Allah, charity (Fitra/Sadaqa), family togetherness and special Eid prayers.',
    sourceNotes:
      `1 Shawwal Eid-ul-Fitr confirmed by IMAM-US and duas.org calendars. Depends on sighting of Shawwal crescent — never a fixed Gregorian date.`,
    shareText: 'Eid-ul-Fitr Mubarak to you and your entire family!',
  },
  {
    hm: 10,
    hd: 8,
    slug: '8-shawwal',
    category: 'Islamic Occasion' as EventCategory,
    titleEn: 'Yaum-e-Gham — Demolition of Jannat-ul-Baqi',
    titleUr: 'یوم غم تباہیِ جنت البقیع کی یاد',
    titleAr: 'يَوْمُ الْغَمّ هَدْمُ الْبَقِيع',
    lineAr: AR.univM,
    lineUr: 'یوم غم بیقیع پر سلام و دعا',
    lineEn: 'Salam on Jannat al-Baqi',
    theme: 'mourning-obsidian',
    motif: 'khatam',
    showMotes: false,
    calligraphyAr: 'الْبَقِيع',
    description:
      'Yaum-e-Gham (8 Shawwal 1344 AH / 1925 CE) mourns the demolition of the historic shrines of Jannat-ul-Baqi in Madinah, including the resting places of members of Ahlul Bayt (A.S.).',
    sourceNotes:
      `8 Shawwal 1344 AH (1925 CE) demolition of Baqi shrines is a historical fixed Hijri date (widely cited in Shia calendars including duas.org and IMAM-US articles). Category Islamic Occasion per 4-category schema.`,
    shareText: 'Remembering Jannat-ul-Baqi and sending Salam upon the Imams of Ahlul Bayt (A.S.) buried there.',
  },
  {
    hm: 10,
    hd: 25,
    slug: '25-shawwal',
    category: 'Shahadat' as EventCategory,
    titleEn: 'Shahadat of Imam Jafar al-Sadiq (A.S.)',
    titleUr: 'شہادت امام جعفر صادق علیہ السلام',
    titleAr: 'اسْتِشْهَادُ الْإِمَامِ جَعْفَرِ الصَّادِق',
    lineAr: AR.univM,
    lineUr: 'شہادت امام صادق علیہ السلام پر تسلیت',
    lineEn: 'In Memory of Imam Sadiq (A.S.)',
    theme: 'mourning-obsidian',
    motif: 'khatam',
    showMotes: false,
    calligraphyAr: 'الْإِمَامُ الصَّادِق',
    description:
      'Commemorating the Shahadat by poison of the sixth Imam, Imam Jafar al-Sadiq (A.S.), founder of the vast scholarly academy of Ahlul Bayt, on 25 Shawwal 148 AH.',
    sourceNotes:
      `25 Shawwal 148 AH Shahadat of Imam Jafar al-Sadiq (A.S.) is well established in IMAM-US and Shia calendars (buried at Jannat-ul-Baqi).`,
    shareText: 'Deepest condolences on the Shahadat of Imam Jafar al-Sadiq (A.S.).',
  },

  /* ---------------- Month 11: Zilqad ---------------- */
  {
    hm: 11,
    hd: 1,
    slug: '1-zilqad',
    category: 'Wiladat' as EventCategory,
    titleEn: 'Wiladat of Bibi Fatima Masooma (S.A.)',
    titleUr: 'ولادت حضرت فاطمہ معصومہ سلام اللہ علیہا',
    titleAr: 'وِلَادَةُ فَاطِمَةَ الْمَعْصُومَة',
    lineAr: AR.univF,
    lineUr: 'ولادت حضرت معصومہ سلام اللہ علیہا مبارک',
    lineEn: 'Masooma (S.A.) Wiladat Mubarak',
    theme: 'royal-burgundy',
    motif: 'shamsa',
    calligraphyAr: 'نُورُ قُم',
    description:
      'Celebrating the blessed birth of Lady Fatima al-Masuma (S.A.), daughter of Imam Musa al-Kazim (A.S.), born at Madinah on 1 Dhul Qa’dah 173 AH according to traditions cited by Shaykh al-Namazi and Mulla Muhsin Fayd.',
    sourceNotes:
      '1 Dhu al-Qadah 173 AH confirmed by al-shia.org "Who is Lady Fatima Masumah?" citing Shaykh Ali Namazi and Mulla Muhsin Fayd (approx. March 22, 790 CE — never hardcode Gregorian).',
    shareText: 'Wiladat of Hazrat Masooma (S.A.) Mubarak to all devotees!',
  },
  {
    hm: 11,
    hd: 11,
    slug: '11-zilqad',
    category: 'Wiladat' as EventCategory,
    titleEn: 'Wiladat of Imam Ali al-Ridha (A.S.)',
    titleUr: 'ولادت امام علی رضا علیہ السلام مبارک',
    titleAr: 'وِلَادَةُ الْإِمَامِ عَلِيِّ الرِّضَا',
    lineAr: AR.ridha,
    lineUr: 'ولادت امام رضا علیہ السلام مبارک',
    lineEn: 'Imam Ridha (A.S.) Mubarak',
    theme: 'royal-emerald',
    motif: 'shamsa',
    calligraphyAr: 'الْإِمَامُ الرِّضَا',
    description:
      'Celebrating the blessed birth of the eighth Imam, Imam Ali ibn Musa al-Ridha (A.S.), at Madinah on 11 Dhul-Qa’dah 148 AH.',
    sourceNotes:
      `11 Dhul-Qa’dah 148 AH confirmed in IMAM-US biography and Visitation of Imam al-Rida (${U}: "Born: 11th Dhul-Qa’dah, 148 AH ... in Madinah").`,
    shareText: 'Wiladat Mubarak of Imam Ali al-Ridha (A.S.), Gharib of Tus and pride of Mashhad!',
  },
  {
    hm: 11,
    hd: 25,
    slug: '25-zilqad',
    category: 'Islamic Occasion' as EventCategory,
    titleEn: 'Dahwul Ardh — Spreading of the Earth',
    titleUr: 'دحوال ارض زمین کے پھیلنے کی روایت',
    titleAr: 'يَوْمُ دَحْوِ الْأَرْضِ',
    lineAr: AR.eid,
    lineUr: 'دحوال ارض کا دن مبارک ہو آپ کو',
    lineEn: 'Dahwul Ardh Greetings',
    theme: 'ivory-emerald',
    motif: 'khatam',
    calligraphyAr: 'دَحْوُ الْأَرْض',
    description:
      'Dahwul Ardh (25 Dhul-Qa’dah) is a blessed Shia day celebrated with recommended fast and supplication, commemorating the spreading out of the earth from beneath Makkah after creation according to Shia traditions.',
    sourceNotes:
      `25 Dhul-Qa’dah Dahwul Ardh listed by duas.org Islamic calendars (${D}/months.htm and yearly calendars). Category Islamic Occasion.`,
    shareText: 'Blessed Dahwul Ardh greetings — may this day bring light and blessings to your home.',
  },
  {
    hm: 11,
    hd: 29,
    slug: '29-zilqad',
    category: 'Shahadat' as EventCategory,
    titleEn: 'Shahadat of Imam Muhammad al-Jawad (A.S.)',
    titleUr: 'شہادت امام محمد جواد علیہ السلام',
    titleAr: 'اسْتِشْهَادُ الْإِمَامِ الْجَوَاد',
    lineAr: AR.univM,
    lineUr: 'شہادت امام جواد علیہ السلام پر تسلیت',
    lineEn: 'In Memory of al-Jawad (A.S.)',
    theme: 'mourning-obsidian',
    motif: 'khatam',
    showMotes: false,
    calligraphyAr: 'الْإِمَامُ الْجَوَاد',
    description:
      'Commemorating the Shahadat of the ninth Imam, Imam Muhammad ibn Ali al-Jawad (A.S.), martyred by poison in Baghdad in 220 AH and buried near his grandfather at Kadhimiyyah.',
    sourceNotes:
      `End of Dhul-Qa’dah 220 AH (29 or 30 Zilqad depending on whether Zilqad has 29 or 30 days in that lunar year; commonly observed on 29 Dhul-Qa’dah and end of month in duas.org / IMAM-US calendars). In calendar engine, setting day 29 marks 29th with notes; local moon offset handles month length.`,
    shareText: 'Condolences on the Shahadat of Imam Muhammad al-Taqi (al-Jawad) (A.S.).',
  },

  /* ---------------- Month 12: Zilhajj ---------------- */
  {
    hm: 12,
    hd: 1,
    slug: '1-zilhajj',
    category: 'Islamic Occasion' as EventCategory,
    titleEn: 'Wedding of Imam Ali (A.S.) and Lady Fatima (S.A.)',
    titleUr: 'شادی امام علی اور بی بی فاطمہ کی رحمت',
    titleAr: 'زَفَافُ عَلِيّ وَفَاطِمَة',
    lineAr: AR.eid,
    lineUr: 'مبارک شادی علی اور فاطمہ کی یاد',
    lineEn: 'Blessed Wedding Day Mubarak',
    theme: 'ivory-emerald',
    motif: 'shamsa',
    calligraphyAr: 'عَلِيّ وَ فَاطِمَة',
    description:
      'Celebrating the blessed wedding (Nikah) of Imam Ali (A.S.) and Lady Fatima Zahra (S.A.), commemorated on 1 Dhul-Hijjah 2 AH in Shia tradition with recommended fasting and Salat Fatima (S.A.).',
    sourceNotes:
      `1 Dhul-Hijjah 2 AH wedding anniversary confirmed by WikiShia ("Marriage of Imam Ali (a) and Lady Fatima (a)") and duas.org/zilhajfirst.htm. Some hadiths also mention nikah end of Safar — variation documented.`,
    shareText: 'Warm greetings on the blessed Marriage Day of Imam Ali (A.S.) and Lady Fatima Zahra (S.A.)!',
  },
  {
    hm: 12,
    hd: 7,
    slug: '7-zilhajj',
    category: 'Shahadat' as EventCategory,
    titleEn: 'Shahadat of Imam Muhammad al-Baqir (A.S.)',
    titleUr: 'شہادت امام محمد باقر علیہ السلام',
    titleAr: 'اسْتِشْهَادُ الْإِمَامِ الْبَاقِر',
    lineAr: AR.baqir,
    lineUr: 'شہادت امام باقر علیہ السلام پر تسلیت',
    lineEn: 'In Memory of al-Baqir (A.S.)',
    theme: 'mourning-obsidian',
    motif: 'khatam',
    showMotes: false,
    calligraphyAr: 'الْبَاقِرُ',
    description:
      'Commemorating the Shahadat of the fifth Imam, Imam Muhammad al-Baqir (A.S.), on 7 Dhul-Hijjah 114 AH and buried at Jannat-ul-Baqi, Madinah.',
    sourceNotes:
      `7 Dhu al-Hijjah (Zilhajj) 114 AH confirmed by Dhu'l-Hijjah Wikipedia chronology and Shia calendars (7 Dhul-Hijjah is the standard date listed in Shia calendars).`,
    shareText: 'Salam on Imam Muhammad al-Baqir (A.S.) — condolences on his Shahadat.',
  },
  {
    hm: 12,
    hd: 8,
    slug: '8-zilhajj',
    category: 'Islamic Occasion' as EventCategory,
    titleEn: 'Day of Tarwiyah — Departure of Imam Hussain (A.S.) from Makkah',
    titleUr: 'روز ترویہ امام حسین کا مکہ سے ہجرت',
    titleAr: 'يَوْمُ التَّرْوِيَةِ الْمُبَارَك',
    lineAr: AR.hussainKunya,
    lineUr: 'مکہ سے کربلا ہجرت امام حسین کی یاد',
    lineEn: 'Remembering Imam Hussain',
    theme: 'mourning-obsidian',
    motif: 'lattice',
    showMotes: false,
    calligraphyAr: 'يَوْمُ تَرْوِيَة',
    description:
      'On 8 Dhul-Hijjah 60 AH (Day of Tarwiyah), Imam Hussain (A.S.) left Makkah toward Kufa with his family and companions so that blood would not be shed inside the sacred sanctuary.',
    sourceNotes:
      `8 Dhul-Hijjah 60 AH departure from Makkah (Day of Tarwiyah) confirmed by Heydarion Islamic Calendar and Wikipedia Dhu'l-Hijjah article. Category Islamic Occasion with solemn mourning theme.`,
    shareText: 'Ziyarat and salam on the journey of Imam Hussain (A.S.).',
  },
  {
    hm: 12,
    hd: 9,
    slug: '9-zilhajj',
    category: 'Islamic Occasion' as EventCategory,
    titleEn: 'Day of Arafah — Wuquf & Dua of Arafah',
    titleUr: 'یوم عرفہ حج اور دعائے عرفہ کا دن',
    titleAr: 'يَوْمُ عَرَفَة',
    lineAr: AR.eid,
    lineUr: 'یوم عرفہ کی برکتیں آپ کے ساتھ ہوں',
    lineEn: 'Blessed Day of Arafah',
    theme: 'royal-emerald',
    motif: 'shamsa',
    calligraphyAr: 'يَوْمُ عَرَفَة',
    description:
      'The 9th of Dhul-Hijjah, Day of Arafah, is the great day of standing at Arafat for pilgrims and remembrance of the heart-rending Dua of Arafah of Imam Hussain (A.S.) recited with devotion worldwide.',
    sourceNotes:
      `9 Dhul-Hijjah Day of Arafah confirmed by IMAM-US, duas.org and Heydarion Islamic Calendar. Day before Eid-ul-Azha.`,
    shareText: 'Blessed Day of Arafah greetings — may your duas be heard and accepted.',
  },
  {
    hm: 12,
    hd: 9,
    slug: '9-zilhajj-muslim',
    category: 'Shahadat' as EventCategory,
    titleEn: 'Shahadat of Hazrat Muslim ibn Aqeel (A.S.)',
    titleUr: 'شہادت مسلم بن عقیل علیہ السلام',
    titleAr: 'اسْتِشْهَادُ مُسْلِمِ بْنِ عَقِيل',
    lineAr: AR.univM,
    lineUr: 'شہادت مسلم بن عقیل پر تسلیت',
    lineEn: 'In Memory of Muslim ibn Aqeel',
    theme: 'mourning-obsidian',
    motif: 'khatam',
    showMotes: false,
    calligraphyAr: 'مُسْلِمُ بْنُ عَقِيل',
    description:
      'Commemorating Hazrat Muslim ibn Aqeel (A.S.), cousin of Imam Ali (A.S.) and emissary of Imam Hussain (A.S.) to Kufa, martyred along with Hani ibn Urwah on 9 Dhul-Hijjah 60 AH — and remembering the martyrdom of his sons.',
    sourceNotes:
      '9 Dhu al-Hijjah (Day of Arafah) 60 AH martyrdom of Muslim ibn Aqil and Hani ibn Urwa confirmed by Shia Online, Al-Kisa Foundation, Heydarion Calendar and Wikipedia. Narrations also mention 10 Zilhajj and revolt on 8 Zilhajj (Masudi) — variants noted.',
    shareText: 'Salam on Hazrat Muslim ibn Aqeel (A.S.), loyal envoy of Imam Hussain (A.S.).',
  },
  {
    hm: 12,
    hd: 10,
    slug: '10-zilhajj',
    category: 'Islamic Occasion' as EventCategory,
    titleEn: 'Eid-ul-Azha (Eid al-Adha)',
    titleUr: 'عید الضحیٰ عید قربانی اور اطاعت',
    titleAr: 'عِيدُ الْأَضْحَى الْمُبَارَك',
    lineAr: AR.eid,
    lineUr: 'عید الضحی مبارک ہو آپ اور آپ کے گھرانے کو',
    lineEn: 'Eid-ul-Azha Mubarak to You',
    theme: 'ivory-emerald',
    motif: 'star12',
    calligraphyAr: 'عِيدُ الْأَضْحَى',
    description:
      'Eid-ul-Azha (10 Dhul-Hijjah), festival of sacrifice, commemorates the supreme obedience of Prophet Ibrahim (A.S.) and the spirit of qurbani, generosity and devotion.',
    sourceNotes:
      `10 Dhul-Hijjah Eid-ul-Azha confirmed by IMAM-US, duas.org and Wikipedia. Determined by Dhul-Hijjah moon sighting.`,
    shareText: 'Eid-ul-Azha Mubarak to you and your family! May your sacrifice be accepted.',
  },
  {
    hm: 12,
    hd: 15,
    slug: '15-zilhajj',
    category: 'Wiladat' as EventCategory,
    titleEn: 'Wiladat of Imam Ali al-Naqi (al-Hadi) (A.S.)',
    titleUr: 'ولادت امام علی نقی علیہ السلام',
    titleAr: 'مَوْلِدُ الْإِمَامِ عَلِيِّ الْهَادِي',
    lineAr: AR.univM,
    lineUr: 'ولادت امام علی نقی علیہ السلام مبارک',
    lineEn: 'Imam Hadi (A.S.) Mubarak',
    theme: 'royal-emerald',
    motif: 'shamsa',
    calligraphyAr: 'الْهَادِي النَّقِيّ',
    description:
      'Celebrating the blessed Wiladat of the tenth Imam, Imam Ali ibn Muhammad al-Naqi (al-Hadi) (A.S.), born in Surya (near Madinah) and laid to rest in Samarra.',
    sourceNotes:
      `15 Dhul-Hijjah (214 AH) birth of Imam Ali al-Hadi listed in Wikipedia Dhu'l-Hijjah and Shia calendars; IMAM-US moon-sighting list also records 2 Rajab (212 AH) and 5 Rajab appears in narrations — variants documented.`,
    shareText: 'Wiladat Mubarak of Imam Ali al-Hadi (al-Naqi) (A.S.)!',
  },
  {
    hm: 12,
    hd: 18,
    slug: '18-zilhajj',
    category: 'Islamic Occasion' as EventCategory,
    titleEn: 'Eid al-Ghadeer — Eid of Wilayah',
    titleUr: 'عید غدیر خم کی خوشی اور برکت',
    titleAr: 'عِيدُ الْغَدِيرِ الْأَغَرّ',
    lineAr: AR.wali,
    lineUr: 'عید غدیر خم مبارک ہو آپ سب کو',
    lineEn: 'Eid al-Ghadeer Mubarak to All',
    theme: 'royal-emerald',
    motif: 'shamsa',
    calligraphyAr: 'يَوْمُ الْغَدِير',
    description:
      'Eid al-Ghadeer (18 Dhul-Hijjah 10 AH) is the greatest Eid of Shia Muslims — commemorating the sermon at Ghadir Khumm on the return from Hijjat al-Wada (the Farewell Pilgrimage) where the Holy Prophet (S.A.W.W.) declared Mola Ali (A.S.) Mawla of the believers.',
    sourceNotes:
      `18 Dhul-Hijjah 10 AH Eid al-Ghadeer is universally observed by Shia communities and cited in duas.org and IMAM-US.`,
    shareText: 'Eid al-Ghadeer Mubarak! May Allah keep us firm on the path of Wilayah.',
  },
  {
    hm: 12,
    hd: 23,
    slug: '23-zilhajj',
    category: 'Shahadat' as EventCategory,
    titleEn: 'Shahadat of Hazrat Meesam al-Tammar (R.A.)',
    titleUr: 'شہادت حضرت میثم تمار رضی اللہ عنہ',
    titleAr: 'اسْتِشْهَادُ مَيْثَمِ التَّمَّار',
    lineAr: AR.univM,
    lineUr: 'شہادت حضرت میثم تمار کی یاد',
    lineEn: 'In Memory of Meesam Tammar',
    theme: 'mourning-obsidian',
    motif: 'lattice',
    showMotes: false,
    calligraphyAr: 'مَيْثَمُ التَّمَّار',
    description:
      'Commemorating Meesam al-Tammar (R.A.), devoted companion and beloved student of Mola Ali (A.S.), martyred by order of Ubayd Allah ibn Ziyad for refusing to renounce the truth of Ali (A.S.).',
    sourceNotes:
      'Wikipedia Dhu al-Hijjah lists 23 Dhul-Hijjah 60 AH for martyrdom of Meesam Tammar; duas.org also lists 22 Dhul-Hijjah ("22nd 60 AH Martyrdom Maitham Al Tammar") — both sources documented honestly.',
    shareText: 'Salam on the faithful companion Meesam al-Tammar (R.A.).',
  },
  {
    hm: 12,
    hd: 24,
    slug: '24-zilhajj',
    category: 'Islamic Occasion' as EventCategory,
    titleEn: 'Eid Mubahala — Day of Mubahala',
    titleUr: 'عید مباہلہ یادگارِ واقعہ مباہلہ',
    titleAr: 'يَوْمُ الْمُبَاهَلَةِ الشَّرِيف',
    lineAr: AR.eid,
    lineUr: 'عید مباہلہ مبارک ہو تمام مومنین کو',
    lineEn: 'Eid Mubahala Mubarak',
    theme: 'ivory-emerald',
    motif: 'star12',
    calligraphyAr: 'يَوْمُ الْمُبَاهَلَة',
    description:
      'Eid-e-Mubahila (24 Dhul-Hijjah 10 AH) commemorates the historic Day of Mubahala when the Holy Prophet (S.A.W.W.) brought Imam Ali (A.S.), Lady Fatima (S.A.), Imam Hasan (A.S.) and Imam Hussain (A.S.) — the Panjtan Pak — as his dearest family.',
    sourceNotes:
      `24 Dhul-Hijjah Eid-e-Mubahala (10 AH) is well established in Shia calendars (duas.org Calendar lists Eid-e-Mubahala on 24 Dhul-Hijjah).`,
    shareText: 'Eid-e-Mubahila Mubarak to you and your loved ones! Salam upon Panjtan Pak (A.S.).',
  },
];

export const SEED_EVENTS: DbEvent[] = SPC.map((s, idx) => {
  const theme: EventThemeId =
    s.theme ??
    (s.category === 'Shahadat' ? 'mourning-obsidian' : 'royal-emerald');
  const motif: MotifId =
    s.motif ??
    (s.category === 'Shahadat' || theme === 'mourning-obsidian' ? 'khatam' : 'shamsa');
  const showMotes =
    s.showMotes !== undefined ? s.showMotes : theme !== 'mourning-obsidian';
  return {
    id: `00000000-0000-4000-8000-${String(idx + 1).padStart(12, '0')}`,
    slug: s.slug,
    hijri_month: s.hm,
    hijri_day: s.hd,
    category: s.category,
    title_en: s.titleEn,
    title_ur: s.titleUr,
    title_ar: s.titleAr,
    line_ar: s.lineAr,
    line_ur: s.lineUr,
    line_en: s.lineEn,
    calligraphy_ar: s.calligraphyAr ?? '',
    share_text: s.shareText ?? '',
    description: s.description,
    source_notes: s.sourceNotes,
    theme,
    motif,
    show_motes: showMotes,
    animation_speed: 1,
    typography: { ...DEFAULT_TYPOGRAPHY },
    is_enabled: true,
    is_seed: true,
  };
});

/** Source library by exact slug (user-named URLs guaranteed present) */
export function findSeedEvent(slug: string): DbEvent | undefined {
  return SEED_EVENTS.find((e) => e.slug === slug);
}

export interface SeedTemplateSpec {
  id: string;
  name: string;
  category: EventCategory;
  theme: EventThemeId;
  motif: MotifId;
  line_ar: string;
  line_ur: string;
  line_en: string;
  calligraphy_ar: string;
  share_text: string;
  show_motes: boolean;
}

const TPL_SPEC: SeedTemplateSpec[] = [
  {
    id: '11111111-1111-4111-8111-000000000001',
    name: 'Royal Wiladat Emerald',
    category: 'Wiladat',
    theme: 'royal-emerald',
    motif: 'shamsa',
    line_ar: 'سَلَامٌ عَلَيْكَ يَا أَهْلَ الْبَيْتِ',
    line_ur: 'ولادت باسعادت اہل بیت علیہم السلام مبارک',
    line_en: 'Wiladat of Ahlul Bayt Mubarak',
    calligraphy_ar: 'أَهْلُ الْبَيْت',
    share_text: 'Sending you warmest Wiladat greetings in the love of Ahlul Bayt (A.S.)!',
    show_motes: true,
  },
  {
    id: '11111111-1111-4111-8111-000000000002',
    name: 'Solemn Mourning Obsidian',
    category: 'Shahadat',
    theme: 'mourning-obsidian',
    motif: 'khatam',
    line_ar: AR.univM,
    line_ur: 'شہادت کی غمناک یاد پر سلام و تسلیت',
    line_en: 'In Loving Remembrance',
    calligraphy_ar: 'إِنَّا لِلَّه',
    share_text: 'With deepest condolences and prayers on this solemn occasion.',
    show_motes: false,
  },
  {
    id: '11111111-1111-4111-8111-000000000003',
    name: 'Celestial Sacred Night',
    category: 'Special Night',
    theme: 'celestial-sapphire',
    motif: 'star12',
    line_ar: AR.qadr,
    line_ur: 'شبِ مبارک پر دعاؤں کی تمنائیں',
    line_en: 'Blessed Night of Mercy & Light',
    calligraphy_ar: 'لَيْلَةٌ مُبَارَكَة',
    share_text: 'May this blessed night bring mercy, forgiveness and peace to your home.',
    show_motes: true,
  },
  {
    id: '11111111-1111-4111-8111-000000000004',
    name: 'Arbaeen & Karbala Ziyarat',
    category: 'Islamic Occasion',
    theme: 'mourning-obsidian',
    motif: 'lattice',
    line_ar: AR.hussainKunya,
    line_ur: 'اربعین امام حسین علیہ السلام پر سلام',
    line_en: 'Labbaik Ya Hussain',
    calligraphy_ar: 'لَبَّيْكَ يَا حُسَيْن',
    share_text: 'Labbaik Ya Hussain (A.S.) — Ziyarat greetings on Arbaeen.',
    show_motes: false,
  },
  {
    id: '11111111-1111-4111-8111-000000000005',
    name: 'Ivory Eid Sanctuary',
    category: 'Islamic Occasion',
    theme: 'ivory-emerald',
    motif: 'star12',
    line_ar: AR.eid,
    line_ur: 'عید مبارک ہو آپ اور آپ کے گھرانے کو',
    line_en: 'Eid Mubarak to You & Family',
    calligraphy_ar: 'عِيدُكُمْ مُبَارَك',
    share_text: 'Wishing you and your family a joyful, blessed Eid Mubarak!',
    show_motes: true,
  },
  {
    id: '11111111-1111-4111-8111-000000000006',
    name: 'Crimson Ghadeer Majesty',
    category: 'Islamic Occasion',
    theme: 'royal-burgundy',
    motif: 'khatam',
    line_ar: AR.wali,
    line_ur: 'عید غدیر خم مبارک ہو آپ سب کو',
    line_en: 'Eid al-Ghadeer Mubarak',
    calligraphy_ar: 'عِيدُ الْغَدِير',
    share_text: 'Heartiest Eid al-Ghadeer Mubarak — celebrating the love of Mola Ali (A.S.)!',
    show_motes: true,
  },
];

export const SEED_TEMPLATES: DbTemplate[] = TPL_SPEC.map((t) => ({
  ...t,
  typography: { ...DEFAULT_TYPOGRAPHY },
  animation_speed: 1,
  is_builtin: true,
}));

export { hijriMonthName };
