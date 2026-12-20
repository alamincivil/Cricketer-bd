import { Player } from '../types/player';

export type TigressPollGroup = 'greatest' | 'rising';

export interface TigressNominee {
  id: string;
  playerId: string;
  pollGroup: TigressPollGroup;
  nameEn: string;
  nameBn: string;
  tagEn: string;
  tagBn: string;
  blurbEn: string;
  blurbBn: string;
  signatureStatEn: string;
  signatureStatBn: string;
}

export interface TigressTimelineEvent {
  id: string;
  yearEn: string;
  yearBn: string;
  eraTagEn: string;
  eraTagBn: string;
  titleEn: string;
  titleBn: string;
  summaryEn: string;
  summaryBn: string;
  highlightEn: string;
  highlightBn: string;
  matchId?: string;
  playerId?: string;
  tier: 'trophy' | 'landmark' | 'record';
}

export const TIGRESS_NOMINEES: TigressNominee[] = [
  // ── All-Time Greatest Tigress Poll ────────────────────────────────────────
  {
    id: 'greatest-nigar-sultana',
    playerId: 'nigar-sultana',
    pollGroup: 'greatest',
    nameEn: 'Nigar Sultana Joty',
    nameBn: 'নিগার সুলতানা জ্যোতি',
    tagEn: 'Captain & T20I Run Queen',
    tagBn: 'অধিনায়ক ও টি-টোয়েন্টি রান মেশিন',
    blurbEn:
      'Led Bangladesh to their maiden Women’s World Cup victory, first player past 2,000 W-T20I runs, and author of an unbeaten 101* W-ODI century.',
    blurbBn:
      'নারী বিশ্বকাপে প্রথম জয়ের অধিনায়ক, টি-টোয়েন্টিতে ২,০০০+ রানের প্রথম বাংলাদেশি এবং ওয়ানডেতে অপরাজিত ১০১* রানের সেঞ্চুরিয়ান।',
    signatureStatEn: '2,945 Int’l Runs · 150 Caps',
    signatureStatBn: '২,৯৪৫ আন্তর্জাতিক রান · ১৫০ ম্যাচ',
  },
  {
    id: 'greatest-salma-khatun',
    playerId: 'salma-khatun',
    pollGroup: 'greatest',
    nameEn: 'Salma Khatun',
    nameBn: 'সালমা খাতুন',
    tagEn: '2018 Asia Cup Winning Captain',
    tagBn: '২০১৮ এশিয়া কাপজয়ী অধিনায়ক',
    blurbEn:
      'Inspirational skipper who lifted Bangladesh’s first-ever senior cricket trophy by toppling six-time champions India in Kuala Lumpur.',
    blurbBn:
      'কুয়ালালামপুরে ছয়বারের চ্যাম্পিয়ন ভারতকে হারিয়ে বাংলাদেশের সিনিয়র ক্রিকেটে প্রথম আন্তর্জাতিক শিরোপা জেতানো কিংবদন্তি অধিনায়ক।',
    signatureStatEn: '130 Wkts · 1,100 Runs',
    signatureStatBn: '১৩০ উইকেট · ১,১০০ রান',
  },
  {
    id: 'greatest-nahida-akter',
    playerId: 'nahida-akter',
    pollGroup: 'greatest',
    nameEn: 'Nahida Akter',
    nameBn: 'নাহিদা আক্তার',
    tagEn: 'All-Time Leading Wicket-Taker',
    tagBn: 'সর্বকালের সর্বোচ্চ উইকেটশিকারি',
    blurbEn:
      'Relentless left-arm spinner holding both Bangladesh women’s national bests: 5/21 in W-ODIs and an astonishing 5/8 in W-T20Is.',
    blurbBn:
      'বাঁহাতি স্পিনে ওয়ানডেতে ৫/২১ ও টি-টোয়েন্টিতে অবিশ্বাস্য ৫/৮ — উভয় ফরম্যাটেই বাংলাদেশের সেরা বোলিং রেকর্ডের মালিক।',
    signatureStatEn: '204 Int’l Wkts · 5/8 Best',
    signatureStatBn: '২০৪ আন্তর্জাতিক উইকেট · সেরা ৫/৮',
  },
  {
    id: 'greatest-fargana-hoque',
    playerId: 'fargana-hoque',
    pollGroup: 'greatest',
    nameEn: 'Fargana Hoque Pinky',
    nameBn: 'ফারজানা হক পিংকি',
    tagEn: 'First BD Woman ODI Centurion',
    tagBn: 'নারী ওয়ানডেতে প্রথম সেঞ্চুরিয়ান',
    blurbEn:
      'Carved her name in eternal gold with a historic 107 against India at Mirpur and anchors Bangladesh’s all-time W-ODI batting chart.',
    blurbBn:
      'মিরপুরে ভারতের বিপক্ষে ঐতিহাসিক ১০৭ রানের সেঞ্চুরি করে দেশের নারী ওয়ানডের ইতিহাসে প্রথম শতকের মালিক হন তিনি।',
    signatureStatEn: '1,507 W-ODI Runs · 107 HS',
    signatureStatBn: '১,৫০৭ ওয়ানডে রান · সর্বোচ্চ ১০৭',
  },
  {
    id: 'greatest-rumana-ahmed',
    playerId: 'rumana-ahmed',
    pollGroup: 'greatest',
    nameEn: 'Rumana Ahmed',
    nameBn: 'রুমানা আহমেদ',
    tagEn: 'Pioneer Leg-Spin All-Rounder',
    tagBn: 'অগ্রদূত লেগ-স্পিন অলরাউন্ডার',
    blurbEn:
      'First Bangladeshi woman to score 1,000+ international runs alongside 100+ wickets — the decisive match-winner in the 2018 Asia Cup final.',
    blurbBn:
      'আন্তর্জাতিক ক্রিকেটে বাংলাদেশের অন্যতম সেরা অলরাউন্ডার; ২০১৮ এশিয়া কাপ ফাইনালে ম্যাচ জেতানো পারফরম্যান্সের নায়িকা।',
    signatureStatEn: '1,700 Runs · 120 Wkts',
    signatureStatBn: '১,৭০০ রান · ১২০ উইকেট',
  },
  {
    id: 'greatest-jahanara-alam',
    playerId: 'jahanara-alam',
    pollGroup: 'greatest',
    nameEn: 'Jahanara Alam',
    nameBn: 'জাহানারা আলম',
    tagEn: 'Trailblazing Pace Icon',
    tagBn: 'অগ্রদূত পেস বোলিং আইকন',
    blurbEn:
      'Fearless spearhead who inspired a generation of Bangladeshi fast bowlers and became the first Tigress to claim a W-T20I five-for (5/28).',
    blurbBn:
      'নারী টি-টোয়েন্টিতে বাংলাদেশের প্রথম ৫ উইকেট (৫/২৮) শিকারি এবং এক প্রজন্মের পেস বোলারদের অনুপ্রেরণা।',
    signatureStatEn: '90 Int’l Wkts · 5/28 Best',
    signatureStatBn: '৯০ আন্তর্জাতিক উইকেট · সেরা ৫/২৮',
  },

  // ── Rising Star Tigress Poll ──────────────────────────────────────────────
  {
    id: 'rising-marufa-akter',
    playerId: 'marufa-akter',
    pollGroup: 'rising',
    nameEn: 'Marufa Akter',
    nameBn: 'মারুফা আক্তার',
    tagEn: 'New-Ball Seam Sensation',
    tagBn: 'নতুন বলের পেস বিস্ময়',
    blurbEn:
      'Explosive young quick who rattled India’s top order with a match-winning 4/29 and announced Bangladesh’s next pace era.',
    blurbBn:
      'ভারতের বিপক্ষে ৪/২৯ নিয়ে বিশ্বজুড়ে আলোচনায় আসা তরুণ পেসার, যিনি বাংলাদেশের পেস বোলিংয়ের ভবিষ্যৎ।',
    signatureStatEn: '29 Int’l Wkts · 4/29 Best',
    signatureStatBn: '২৯ আন্তর্জাতিক উইকেট · সেরা ৪/২৯',
  },
  {
    id: 'rising-rabeya-khan',
    playerId: 'rabeya-khan',
    pollGroup: 'rising',
    nameEn: 'Rabeya Khan',
    nameBn: 'রাবেয়া খান',
    tagEn: 'Leg-Spin Strike Force',
    tagBn: 'লেগ-স্পিনের নতুন কাণ্ডারি',
    blurbEn:
      'Already at 90 international wickets in her teens and early twenties, blending fearless flight with economical middle-overs control.',
    blurbBn:
      'তরুণ বয়সেই ৯০ আন্তর্জাতিক উইকেট শিকার করে মিডল ওভারে দলের সবচেয়ে নির্ভরযোগ্য উইকেটশিকারি।',
    signatureStatEn: '90 Int’l Wkts · 4/8 Best',
    signatureStatBn: '৯০ আন্তর্জাতিক উইকেট · সেরা ৪/৮',
  },
  {
    id: 'rising-shorna-akter',
    playerId: 'shorna-akter',
    pollGroup: 'rising',
    nameEn: 'Shorna Akter',
    nameBn: 'স্বর্ণা আক্তার',
    tagEn: 'Power-Hitting All-Rounder',
    tagBn: 'পাওয়ার-হিটার অলরাউন্ডার',
    blurbEn:
      'A dynamic young finisher who owns a sensational 5/16 W-T20I bowling figure and brings rare big-hitting power down the order.',
    blurbBn:
      'টি-টোয়েন্টিতে ৫/১৬ বোলিং ফিগারের পাশাপাশি লোয়ার অর্ডারে দুর্দান্ত পাওয়ার-হিটিংয়ের প্রতিশ্রুতি।',
    signatureStatEn: '5/16 W-T20I Best · 258 Runs',
    signatureStatBn: 'সেরা ৫/১৬ · ২৫৮ রান',
  },
  {
    id: 'rising-sobhana-mostary',
    playerId: 'sobhana-mostary',
    pollGroup: 'rising',
    nameEn: 'Sobhana Mostary',
    nameBn: 'সোবহানা মোস্তারি',
    tagEn: 'Composed Top-Order Anchor',
    tagBn: 'নির্ভরযোগ্য টপ-অর্ডার ব্যাটার',
    blurbEn:
      'Stylish stroke-maker stepping into major tournament pressure with 42 W-T20Is already under her belt.',
    blurbBn:
      'এরই মধ্যে ৪২টি টি-টোয়েন্টি ম্যাচ খেলে দলের ব্যাটিং অর্ডারে অন্যতম ভরসা হয়ে উঠেছেন।',
    signatureStatEn: '580 Int’l Runs · 55 Caps',
    signatureStatBn: '৫৮০ আন্তর্জাতিক রান · ৫৫ ম্যাচ',
  },
  {
    id: 'rising-dilara-akter',
    playerId: 'dilara-akter',
    pollGroup: 'rising',
    nameEn: 'Dilara Akter',
    nameBn: 'দিলারা আক্তার',
    tagEn: 'Fearless Opening Batter',
    tagBn: 'সাহসী ওপেনিং ব্যাটার',
    blurbEn:
      'Attacking top-order prospect eager to take on the powerplay with crisp drives and rapid strike rotation.',
    blurbBn:
      'পাওয়ারপ্লেতে আক্রমণাত্মক ব্যাটিং করে দলকে উড়ন্ত সূচনা এনে দিতে প্রস্তুত তরুণ ওপেনার।',
    signatureStatEn: '250 Int’l Runs · 46 HS',
    signatureStatBn: '২৫০ আন্তর্জাতিক রান · সর্বোচ্চ ৪৬',
  },
  {
    id: 'rising-sultana-khatun',
    playerId: 'sultana-khatun',
    pollGroup: 'rising',
    nameEn: 'Sultana Khatun',
    nameBn: 'সুলতানা খাতুন',
    tagEn: 'Precision Off-Spin Option',
    tagBn: 'নিখুঁত অফ-স্পিনার',
    blurbEn:
      'Disciplined right-arm off-spinner adding vital variety alongside Nahida and Rabeya across white-ball formats.',
    blurbBn:
      'নাহিদা ও রাবেয়ার পাশাপাশি অফ-স্পিনে দলের বোলিং আক্রমণে দারুণ বৈচিত্র্য এনেছেন।',
    signatureStatEn: '27 Int’l Wkts · 3/24 Best',
    signatureStatBn: '২৭ আন্তর্জাতিক উইকেট · সেরা ৩/২৪',
  },
];

export const TIGRESS_TIMELINE: TigressTimelineEvent[] = [
  {
    id: 'tl-2007-debut',
    yearEn: '2007',
    yearBn: '২০০৭',
    eraTagEn: 'GENESIS',
    eraTagBn: 'সূচনা',
    titleEn: 'First Official International Tour',
    titleBn: 'প্রথম আন্তর্জাতিক সফর ও পথচলা শুরু',
    summaryEn:
      'Bangladesh Women stepped onto the global stage in Malaysia and Thailand, laying the foundation for a proud cricketing sisterhood.',
    summaryBn:
      'মালয়েশিয়া ও থাইল্যান্ড সফরের মধ্য দিয়ে বিশ্ব ক্রিকেটে আনুষ্ঠানিক পথচলা শুরু করে বাংলাদেশ নারী দল।',
    highlightEn: 'Maiden Victory vs Thailand',
    highlightBn: 'থাইল্যান্ডের বিপক্ষে প্রথম জয়',
    tier: 'landmark',
  },
  {
    id: 'tl-2011-odi-status',
    yearEn: '2011',
    yearBn: '২০১১',
    eraTagEn: 'BREAKTHROUGH',
    eraTagBn: 'অগ্রযাত্রা',
    titleEn: 'ICC Grants Official Women’s ODI Status',
    titleBn: 'আইসিসির ওয়ানডে মর্যাদা লাভ',
    summaryEn:
      'Top-five finish at the 2011 Women’s World Cup Qualifier in Dhaka earned Bangladesh official W-ODI status — defeating Ireland in their maiden ODI.',
    summaryBn:
      'ঢাকায় অনুষ্ঠিত বিশ্বকাপ বাছাইপর্বে দারুণ পারফরম্যান্সে ওয়ানডে মর্যাদা পায় বাংলাদেশ এবং প্রথম ওয়ানডেতেই আয়ারল্যান্ডকে হারায়।',
    highlightEn: 'ODI Status Secured at Home',
    highlightBn: 'ঘরের মাঠে ওয়ানডে মর্যাদা অর্জন',
    playerId: 'salma-khatun',
    tier: 'landmark',
  },
  {
    id: 'tl-2018-asia-cup',
    yearEn: '2018',
    yearBn: '২০১৮',
    eraTagEn: 'GLORY',
    eraTagBn: 'স্বর্ণালি সাফল্য',
    titleEn: 'Women’s Asia Cup Champions — First Senior Title',
    titleBn: 'নারী এশিয়া কাপ চ্যাম্পিয়ন — প্রথম বড় শিরোপা',
    summaryEn:
      'Salma Khatun’s fearless Tigresses defeated India twice in five days, sealing a final-ball thriller in Kuala Lumpur to lift Bangladesh’s greatest senior trophy.',
    summaryBn:
      'সালমা খাতুনের নেতৃত্বে ভারতকে পাঁচ দিনে দুবার হারিয়ে, শেষ বলের রোমাঞ্চকর ফাইনালে এশিয়া কাপ জিতে ইতিহাস গড়ে বাংলাদেশ।',
    highlightEn: 'Beat 6-Time Champions India',
    highlightBn: '৬ বারের চ্যাম্পিয়ন ভারতকে হারিয়ে শিরোপা',
    matchId: '2018-womens-asia-cup-final',
    playerId: 'rumana-ahmed',
    tier: 'trophy',
  },
  {
    id: 'tl-2022-wc-win',
    yearEn: '2022',
    yearBn: '২০২২',
    eraTagEn: 'WORLD CUP',
    eraTagBn: 'বিশ্বকাপ',
    titleEn: 'Historic Maiden Women’s World Cup Victory',
    titleBn: 'ওয়ানডে বিশ্বকাপে ঐতিহাসিক প্রথম জয়',
    summaryEn:
      'On their 50-over World Cup debut in Hamilton, Bangladesh stunned Pakistan by 9 runs — defended brilliantly by Fahima Khatun’s spin burst.',
    summaryBn:
      'নিজেদের প্রথম ওয়ানডে বিশ্বকাপ আসরেই হ্যামিল্টনে পাকিস্তানকে ৯ রানে হারিয়ে স্মরণীয় প্রথম জয় তুলে নেয় বাঘিনীরা।',
    highlightEn: '9-Run Classic vs Pakistan',
    highlightBn: 'পাকিস্তানের বিপক্ষে ৯ রানের জয়',
    matchId: '2022-womens-wc-pakistan-hamilton',
    playerId: 'fahima-khatun',
    tier: 'trophy',
  },
  {
    id: 'tl-2023-fargana-107',
    yearEn: '2023',
    yearBn: '২০২৩',
    eraTagEn: 'MILESTONE',
    eraTagBn: 'মাইলফলক',
    titleEn: 'Fargana Hoque Hits Bangladesh’s First W-ODI Century',
    titleBn: 'ফারজানা হকের ঐতিহাসিক প্রথম ওয়ানডে সেঞ্চুরি',
    summaryEn:
      'Against India at Mirpur, Fargana Hoque crafted a poised 107 off 160 balls to become the first Bangladeshi woman ever to reach three figures in W-ODIs.',
    summaryBn:
      'মিরপুরে ভারতের বিপক্ষে ১৬০ বলে ১০৭ রানের অনবদ্য ইনিংস খেলে বাংলাদেশের প্রথম নারী ওয়ানডে সেঞ্চুরিয়ান হন পিংকি।',
    highlightEn: '107 vs India · Mirpur',
    highlightBn: 'ভারতের বিপক্ষে ১০৭ · মিরপুর',
    playerId: 'fargana-hoque',
    tier: 'record',
  },
  {
    id: 'tl-2025-joty-wave',
    yearEn: '2024–25',
    yearBn: '২০২৪–২৫',
    eraTagEn: 'NEW ERA',
    eraTagBn: 'নতুন যুগ',
    titleEn: 'Joty’s 101* & Next-Gen Pace-Spin Revolution',
    titleBn: 'জ্যোতির ১০১* ও নতুন প্রজন্মের উত্থান',
    summaryEn:
      'Captain Nigar Sultana crossed 2,000 W-T20I runs and hit 101*, while Marufa Akter, Rabeya Khan, and Shorna Akter electrified the global stage.',
    summaryBn:
      'অধিনায়ক জ্যোতির ২,০০০+ টি-টোয়েন্টি রান ও ১০১* সেঞ্চুরির পাশাপাশি মারুফা, রাবেয়া ও স্বর্ণার উত্থানে নতুন স্বপ্নে বাঘিনীরা।',
    highlightEn: '101* Captain’s Century',
    highlightBn: 'অধিনায়ক জ্যোতির অপরাজিত ১০১*',
    playerId: 'nigar-sultana',
    tier: 'record',
  },
];

export interface TigressTotals {
  squadCount: number;
  totalMatches: number;
  totalRuns: number;
  totalWickets: number;
}

export function computeTigressTotals(womenPlayers: Player[]): TigressTotals {
  let totalMatches = 0;
  let totalRuns = 0;
  let totalWickets = 0;

  for (const p of womenPlayers) {
    totalMatches += (p.statsSummary.odi?.matches ?? 0) + (p.statsSummary.t20i?.matches ?? 0);
    totalRuns += (p.statsSummary.odi?.runs ?? 0) + (p.statsSummary.t20i?.runs ?? 0);
    totalWickets += (p.statsSummary.odi?.wickets ?? 0) + (p.statsSummary.t20i?.wickets ?? 0);
  }

  return {
    squadCount: womenPlayers.length,
    totalMatches,
    totalRuns,
    totalWickets,
  };
}

export function classifyTigressRole(role: string): 'batter' | 'allrounder' | 'bowler' | 'keeper' {
  const r = role.toLowerCase();
  if (r.includes('wicketkeeper')) return 'keeper';
  if (r.includes('all-rounder')) return 'allrounder';
  if (r.includes('bowler') || r.includes('spinner') || r.includes('pace')) return 'bowler';
  return 'batter';
}
