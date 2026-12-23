export type FixtureTeamScope = 'men' | 'women';
export type FixtureFormat = 'Test' | 'ODI' | 'T20I' | 'Multi-Format';
export type FixtureTimezoneMode = 'bst' | 'local';

export interface BangladeshFixture {
  id: string;
  seriesId?: string;
  team: FixtureTeamScope;
  format: FixtureFormat;
  seriesEn: string;
  seriesBn: string;
  matchLabelEn: string;
  matchLabelBn: string;
  opponentEn: string;
  opponentBn: string;
  venueEn: string;
  venueBn: string;
  /** ISO-8601 UTC timestamp for countdowns & calendar export */
  startTimeIso: string;
  /** True when exact day/time is confirmed; false for FTP tour window estimates */
  confirmedTime: boolean;
  homeAway: 'home' | 'away' | 'neutral';
  venueLink?: string;
  pitchNoteEn?: string;
  pitchNoteBn?: string;
  h2hSummaryEn?: string;
  h2hSummaryBn?: string;
  /** Exactly 3 verified players.json IDs for the live Player-to-Watch community poll */
  spotlightPlayerIds?: [string, string, string];
}

export interface BangladeshRecentResult {
  id: string;
  team: FixtureTeamScope;
  format: FixtureFormat;
  seriesEn: string;
  seriesBn: string;
  matchLabelEn: string;
  matchLabelBn: string;
  opponentEn: string;
  opponentBn: string;
  venueEn: string;
  venueBn: string;
  dateIso: string;
  resultEn: string;
  resultBn: string;
  summaryEn: string;
  summaryBn: string;
  outcome: 'win' | 'loss' | 'draw';
}

/**
 * Curated Bangladesh Men's & Women's international schedule aligned with the
 * ICC Future Tours Programme (FTP) across 2026–2027.
 */
export const UPCOMING_BANGLADESH_FIXTURES: BangladeshFixture[] = [
  {
    id: 'ban-w-nz-2026-t20i-1',
    seriesId: 'ban-w-nz-2026',
    team: 'women',
    format: 'T20I',
    seriesEn: 'Bangladesh Women Tour of New Zealand 2026',
    seriesBn: 'বাংলাদেশ নারী দলের নিউজিল্যান্ড সফর ২০২৬',
    matchLabelEn: '1st T20I · New Zealand Women vs Bangladesh Women',
    matchLabelBn: '১ম টি-টোয়েন্টি · নিউজিল্যান্ড নারী বনাম বাংলাদেশ নারী',
    opponentEn: 'New Zealand Women',
    opponentBn: 'নিউজিল্যান্ড নারী দল',
    venueEn: 'Hagley Oval, Christchurch',
    venueBn: 'হ্যাগলি ওভাল, ক্রাইস্টচার্চ',
    startTimeIso: '2026-12-22T01:00:00Z',
    confirmedTime: true,
    homeAway: 'away',
    pitchNoteEn: 'True Kiwi bounce early with swing under breeze; new-ball discipline is decisive.',
    pitchNoteBn: 'ক্রাইস্টচার্চে শুরুতে সুইং ও বাউন্স থাকবে; নতুন বলে নিয়ন্ত্রিত বোলিংই মূল চাবিকাঠি।',
    h2hSummaryEn: 'Tigresses seek a landmark away T20I victory against the White Ferns.',
    h2hSummaryBn: 'নিউজিল্যান্ডের মাটিতে হোয়াইট ফার্নসদের বিপক্ষে স্মরণীয় টি-টোয়েন্টি জয়ের লক্ষ্য টাইগ্রেসদের।',
    spotlightPlayerIds: ['nigar-sultana', 'marufa-akter', 'nahida-akter'],
  },
  {
    id: 'ban-w-nz-2026-t20i-2',
    seriesId: 'ban-w-nz-2026',
    team: 'women',
    format: 'T20I',
    seriesEn: 'Bangladesh Women Tour of New Zealand 2026',
    seriesBn: 'বাংলাদেশ নারী দলের নিউজিল্যান্ড সফর ২০২৬',
    matchLabelEn: '2nd T20I · New Zealand Women vs Bangladesh Women',
    matchLabelBn: '২য় টি-টোয়েন্টি · নিউজিল্যান্ড নারী বনাম বাংলাদেশ নারী',
    opponentEn: 'New Zealand Women',
    opponentBn: 'নিউজিল্যান্ড নারী দল',
    venueEn: 'University Oval, Dunedin',
    venueBn: 'ইউনিভার্সিটি ওভাল, ডুনেডিন',
    startTimeIso: '2026-12-24T01:00:00Z',
    confirmedTime: true,
    homeAway: 'away',
    pitchNoteEn: 'Shorter square boundaries reward clean power-hitting and tight leg-spin spells.',
    pitchNoteBn: 'ডুনেডিনের তুলনামূলক ছোট বাউন্ডারিতে লেগ-স্পিন ও মিডল-অর্ডার ব্যাটিং বড় ভূমিকা রাখবে।',
    h2hSummaryEn: 'Second T20I showdown in Dunedin ahead of the ICC Women’s Championship ODIs.',
    h2hSummaryBn: 'ওয়ানডে সিরিজের আগে ডুনেডিনে দ্বিতীয় টি-টোয়েন্টি লড়াই।',
    spotlightPlayerIds: ['sobhana-mostary', 'rabeya-khan', 'shorna-akter'],
  },
  {
    id: 'ban-w-nz-2026-odi-1',
    seriesId: 'ban-w-nz-2026',
    team: 'women',
    format: 'ODI',
    seriesEn: 'Bangladesh Women Tour of New Zealand 2026',
    seriesBn: 'বাংলাদেশ নারী দলের নিউজিল্যান্ড সফর ২০২৬',
    matchLabelEn: '1st ODI · ICC Women’s Championship',
    matchLabelBn: '১ম ওয়ানডে · আইসিসি নারী চ্যাম্পিয়নশিপ',
    opponentEn: 'New Zealand Women',
    opponentBn: 'নিউজিল্যান্ড নারী দল',
    venueEn: 'Basin Reserve, Wellington',
    venueBn: 'বেসিন রিজার্ভ, ওয়েলিংটন',
    startTimeIso: '2026-12-28T22:00:00Z',
    confirmedTime: true,
    homeAway: 'away',
    pitchNoteEn: 'Gusty Wellington cross-breeze tests openers early before flattening into a batting strip.',
    pitchNoteBn: 'ওয়েলিংটনের ঝোড়ো বাতাসে শুরুর ওভারগুলো সামলে নিতে পারলে বড় সংগ্রহ সম্ভব।',
    h2hSummaryEn: 'Crucial ICC Women’s Championship table points up for grabs in 50-over cricket.',
    h2hSummaryBn: 'আইসিসি নারী চ্যাম্পিয়নশিপের গুরুত্বপূর্ণ পয়েন্টের লড়াই ৫০ ওভারের ম্যাচে।',
    spotlightPlayerIds: ['nigar-sultana', 'nahida-akter', 'fahima-khatun'],
  },
  {
    id: 'icc-w-ct-2027',
    seriesId: 'icc-w-ct-2027',
    team: 'women',
    format: 'T20I',
    seriesEn: 'ICC Women’s Champions Trophy 2027',
    seriesBn: 'আইসিসি নারী চ্যাম্পিয়ন্স ট্রফি ২০২৭',
    matchLabelEn: 'Group Stage Campaign · Inaugural Edition',
    matchLabelBn: 'গ্রুপ পর্ব অভিযান · প্রথম আসর',
    opponentEn: 'ICC Champions Trophy Opponents',
    opponentBn: 'আইসিসি চ্যাম্পিয়ন্স ট্রফি প্রতিপক্ষ',
    venueEn: 'India (Host Venues TBA)',
    venueBn: 'ভারত (ভেন্যু ঘোষিত হবে)',
    startTimeIso: '2027-02-12T09:00:00Z',
    confirmedTime: false,
    homeAway: 'neutral',
    pitchNoteEn: 'Subcontinental decks suit Bangladesh’s world-class left-arm & leg-spin attack.',
    pitchNoteBn: 'উপমহাদেশের স্পিনবান্ধব উইকেটে বাংলাদেশের শক্তিশালী স্পিন আক্রমণ বাড়তি সুবিধা পাবে।',
    h2hSummaryEn: 'Inaugural ICC Women’s Champions Trophy featuring the top global T20I sides.',
    h2hSummaryBn: 'বিশ্বের শীর্ষ দলগুলোকে নিয়ে প্রথমবারের মতো আয়োজিত আইসিসি নারী চ্যাম্পিয়ন্স ট্রফি।',
    spotlightPlayerIds: ['nigar-sultana', 'rabeya-khan', 'marufa-akter'],
  },
  {
    id: 'ban-m-nep-2027-t20i-1',
    seriesId: 'ban-m-nep-2027',
    team: 'men',
    format: 'T20I',
    seriesEn: 'Bangladesh Tour of Nepal 2027',
    seriesBn: 'বাংলাদেশের নেপাল সফর ২০২৭',
    matchLabelEn: '1st T20I · Nepal vs Bangladesh (3-Match Series)',
    matchLabelBn: '১ম টি-টোয়েন্টি · নেপাল বনাম বাংলাদেশ (৩ ম্যাচ সিরিজ)',
    opponentEn: 'Nepal',
    opponentBn: 'নেপাল',
    venueEn: 'Tribhuvan University Ground, Kirtipur',
    venueBn: 'ত্রিভুবন বিশ্ববিদ্যালয় মাঠ, কীর্তিপুর',
    startTimeIso: '2027-03-21T07:30:00Z',
    confirmedTime: false,
    homeAway: 'away',
    pitchNoteEn: 'High-altitude Kirtipur turf sees the ball fly; wrist-spinners thrive in middle overs.',
    pitchNoteBn: 'কীর্তিপুরের উচ্চ-উচ্চতার মাঠে বড় শট সহজ হয়; মাঝের ওভারে লেগ-স্পিন কার্যকর হবে।',
    h2hSummaryEn: 'Tigers hold an unbeaten T20I record against Nepal, including their 2024 T20 WC win.',
    h2hSummaryBn: 'নেপালের বিপক্ষে টি-টোয়েন্টিতে অপরাজিত বাংলাদেশ—২০২৪ বিশ্বকাপেও জয় পায় টাইগাররা।',
    spotlightPlayerIds: ['tanzid-hasan', 'rishad-hossain', 'mustafizur-rahman'],
  },
  {
    id: 'eng-m-ban-2027-home',
    seriesId: 'eng-m-ban-2027',
    team: 'men',
    format: 'Multi-Format',
    seriesEn: 'England Tour of Bangladesh 2027 (ICC FTP)',
    seriesBn: 'ইংল্যান্ডের বাংলাদেশ সফর ২০২৭ (আইসিসি এফটিপি)',
    matchLabelEn: 'Home International Series · Mirpur & Chattogram',
    matchLabelBn: 'হোম আন্তর্জাতিক সিরিজ · মিরপুর ও চট্টগ্রাম',
    opponentEn: 'England',
    opponentBn: 'ইংল্যান্ড',
    venueEn: 'Sher-e-Bangla National Stadium, Mirpur',
    venueBn: 'শেরেবাংলা জাতীয় ক্রিকেট স্টেডিয়াম, মিরপুর',
    startTimeIso: '2027-04-10T03:30:00Z',
    confirmedTime: false,
    homeAway: 'home',
    venueLink: '/venues',
    pitchNoteEn: 'Mirpur’s gripping turn and Chattogram’s batting strip make home advantage formidable.',
    pitchNoteBn: 'মিরপুরের স্পিন ও চট্টগ্রামের ব্যাটিং উইকেট মিলিয়ে ঘরের মাঠে দারুণ শক্তিশালী বাংলাদেশ।',
    h2hSummaryEn: 'Bangladesh famously swept England 3–0 in T20Is in 2023 and beat them in the 2016 Mirpur Test.',
    h2hSummaryBn: '২০২৩ সালে ইংল্যান্ডকে টি-টোয়েন্টিতে ৩–০ হোয়াইটওয়াশ ও ২০১৬ মিরপুর টেস্টে ঐতিহাসিক জয়।',
    spotlightPlayerIds: ['mehidy-hasan-miraz', 'towhid-hridoy', 'taskin-ahmed'],
  },
  {
    id: 'ban-m-eng-2027-test',
    seriesId: 'ban-m-eng-2027',
    team: 'men',
    format: 'Test',
    seriesEn: 'Bangladesh Tour of England 2027 (ICC FTP)',
    seriesBn: 'বাংলাদেশের ইংল্যান্ড সফর ২০২৭ (আইসিসি এফটিপি)',
    matchLabelEn: 'Marquee Away Test Assignment in England',
    matchLabelBn: 'ইংল্যান্ডের মাটিতে ঐতিহাসিক টেস্ট সিরিজ',
    opponentEn: 'England',
    opponentBn: 'ইংল্যান্ড',
    venueEn: 'England (Venues TBA)',
    venueBn: 'ইংল্যান্ড (ভেন্যু ঘোষিত হবে)',
    startTimeIso: '2027-05-27T10:00:00Z',
    confirmedTime: false,
    homeAway: 'away',
    pitchNoteEn: 'Early-summer Dukes ball seam movement demands patient leaving and express pace.',
    pitchNoteBn: 'ইংলিশ সামারের শুরুতে ডিউকস বলের সুইং সামলাতে ধৈর্যশীল ব্যাটিং ও গতির বোলিং জরুরি।',
    h2hSummaryEn: 'Bangladesh’s first Test tour of England since Tamim Iqbal’s unforgettable 2010 Lord’s century.',
    h2hSummaryBn: '২০১০ সালে তামিম ইকবালের লর্ডস সেঞ্চুরির পর প্রথমবার ইংল্যান্ডের মাটিতে টেস্ট সফর।',
    spotlightPlayerIds: ['najmul-hossain-shanto', 'mominul-haque', 'nahid-rana'],
  },
  {
    id: 'ban-w-eng-2027-series',
    seriesId: 'ban-w-eng-2027',
    team: 'women',
    format: 'Multi-Format',
    seriesEn: 'Bangladesh Women Tour of England 2027',
    seriesBn: 'বাংলাদেশ নারী দলের ইংল্যান্ড সফর ২০২৭',
    matchLabelEn: '3 T20Is & 3 ODIs · Bilateral Tour',
    matchLabelBn: '৩ টি-টোয়েন্টি ও ৩ ওয়ানডে · দ্বিপাক্ষিক সফর',
    opponentEn: 'England Women',
    opponentBn: 'ইংল্যান্ড নারী দল',
    venueEn: 'England (Venues TBA)',
    venueBn: 'ইংল্যান্ড (ভেন্যু ঘোষিত হবে)',
    startTimeIso: '2027-09-05T13:00:00Z',
    confirmedTime: false,
    homeAway: 'away',
    pitchNoteEn: 'Late-summer English white-ball pitches offer even bounce and brisk outfields.',
    pitchNoteBn: 'ইংল্যান্ডের দ্রুত আউটফিল্ড ও সমান বাউন্সের উইকেটে বড় রানের লড়াই হবে।',
    h2hSummaryEn: 'Landmark full white-ball bilateral tour of England for Bangladesh Women.',
    h2hSummaryBn: 'ইংল্যান্ডের মাটিতে বাংলাদেশ নারী দলের পূর্ণাঙ্গ সাদা বলের দ্বিপাক্ষিক সফর।',
    spotlightPlayerIds: ['nigar-sultana', 'marufa-akter', 'rabeya-khan'],
  },
  {
    id: 'icc-m-cwc-2027',
    seriesId: 'icc-m-cwc-2027',
    team: 'men',
    format: 'ODI',
    seriesEn: 'ICC Men’s Cricket World Cup 2027',
    seriesBn: 'আইসিসি পুরুষ ক্রিকেট বিশ্বকাপ ২০২৭',
    matchLabelEn: 'Bangladesh World Cup Campaign Opener',
    matchLabelBn: 'বিশ্বকাপে বাংলাদেশের উদ্বোধনী অভিযান',
    opponentEn: 'World Cup Group Stage',
    opponentBn: 'বিশ্বকাপ গ্রুপ পর্ব',
    venueEn: 'South Africa, Zimbabwe & Namibia',
    venueBn: 'দক্ষিণ আফ্রিকা, জিম্বাবুয়ে ও নামিবিয়া',
    startTimeIso: '2027-10-12T08:00:00Z',
    confirmedTime: false,
    homeAway: 'neutral',
    pitchNoteEn: 'Pace and bounce across Southern Africa highlight Bangladesh’s modern fast-bowling core.',
    pitchNoteBn: 'দক্ষিণ আফ্রিকা ও জিম্বাবুয়ের গতিময় উইকেটে বাংলাদেশের আধুনিক পেস আক্রমণ হবে বড় অস্ত্র।',
    h2hSummaryEn: 'Bangladesh’s 8th straight ODI World Cup appearance—targeting a first semi-final berth.',
    h2hSummaryBn: 'টানা অষ্টম ওয়ানডে বিশ্বকাপ অভিযান—প্রথমবারের মতো সেমিফাইনালে ওঠার স্বপ্ন।',
    spotlightPlayerIds: ['litton-das', 'mehidy-hasan-miraz', 'taskin-ahmed'],
  },
];

/**
 * Curated recent Bangladesh Men's & Women's international series results
 * displayed alongside any live API ended matches.
 */
export const RECENT_BANGLADESH_RESULTS: BangladeshRecentResult[] = [
  {
    id: 'sa-ban-2026-test-2',
    team: 'men',
    format: 'Test',
    seriesEn: 'Bangladesh Tour of South Africa 2026',
    seriesBn: 'বাংলাদেশের দক্ষিণ আফ্রিকা সফর ২০২৬',
    matchLabelEn: '2nd Test · South Africa vs Bangladesh',
    matchLabelBn: '২য় টেস্ট · দক্ষিণ আফ্রিকা বনাম বাংলাদেশ',
    opponentEn: 'South Africa',
    opponentBn: 'দক্ষিণ আফ্রিকা',
    venueEn: 'South Africa',
    venueBn: 'দক্ষিণ আফ্রিকা',
    dateIso: '2026-12-03',
    resultEn: 'South Africa won by 9 wickets (Series 2–0)',
    resultBn: 'দক্ষিণ আফ্রিকা ৯ উইকেটে জয়ী (সিরিজ ২–০)',
    summaryEn: 'Tigers battled on brisk Proteas decks to wrap up the 2-Test away leg.',
    summaryBn: 'দক্ষিণ আফ্রিকার গতিময় উইকেটে দুই ম্যাচের টেস্ট সিরিজ শেষ করেছে টাইগাররা।',
    outcome: 'loss',
  },
  {
    id: 'wi-ban-2026-test-2',
    team: 'men',
    format: 'Test',
    seriesEn: 'West Indies Tour of Bangladesh 2026 (WTC)',
    seriesBn: 'ওয়েস্ট ইন্ডিজের বাংলাদেশ সফর ২০২৬ (ডব্লিউটিসি)',
    matchLabelEn: '2nd Test · Bangladesh vs West Indies',
    matchLabelBn: '২য় টেস্ট · বাংলাদেশ বনাম ওয়েস্ট ইন্ডিজ',
    opponentEn: 'West Indies',
    opponentBn: 'ওয়েস্ট ইন্ডিজ',
    venueEn: 'Sylhet International Cricket Stadium, Sylhet',
    venueBn: 'সিলেট আন্তর্জাতিক ক্রিকেট স্টেডিয়াম, সিলেট',
    dateIso: '2026-11-08',
    resultEn: 'Match Drawn · Towhid Hridoy hits maiden Test double century',
    resultBn: 'ম্যাচ ড্র · তাওহীদ হৃদয়ের দুর্দান্ত টেস্ট ডাবল সেঞ্চুরি',
    summaryEn: 'A fighting five-day draw in Sylhet highlighted by Towhid Hridoy’s landmark double ton.',
    summaryBn: 'সিলেটে পাঁচ দিনের লড়াইয়ে তাওহীদ হৃদয়ের ঐতিহাসিক ডাবল সেঞ্চুরিতে ড্র করে বাংলাদেশ।',
    outcome: 'draw',
  },
  {
    id: 'aus-w-ban-w-2026',
    team: 'women',
    format: 'ODI',
    seriesEn: 'Bangladesh Women Tour of Australia 2026',
    seriesBn: 'বাংলাদেশ নারী দলের অস্ট্রেলিয়া সফর ২০২৬',
    matchLabelEn: '3 ODIs & 3 T20Is · Away Bilateral Tour',
    matchLabelBn: '৩ ওয়ানডে ও ৩ টি-টোয়েন্টি · অস্ট্রেলিয়া সফর',
    opponentEn: 'Australia Women',
    opponentBn: 'অস্ট্রেলিয়া নারী দল',
    venueEn: 'Australia',
    venueBn: 'অস্ট্রেলিয়া',
    dateIso: '2026-10-22',
    resultEn: 'Australia Women won the bilateral series',
    resultBn: 'দ্বিপাক্ষিক সিরিজে জয়ী অস্ট্রেলিয়া নারী দল',
    summaryEn: 'Valuable away experience for Nigar Sultana’s Tigresses ahead of the NZ tour and Champions Trophy.',
    summaryBn: 'নিউজিল্যান্ড সফর ও চ্যাম্পিয়ন্স ট্রফির আগে অস্ট্রেলিয়ায় গুরুত্বপূর্ণ অভিজ্ঞতা অর্জন করে টাইগ্রেসরা।',
    outcome: 'loss',
  },
  {
    id: 'acc-w-asia-cup-2026',
    team: 'women',
    format: 'T20I',
    seriesEn: 'ACC Women’s T20 Asia Cup 2026',
    seriesBn: 'এসিসি নারী টি-টোয়েন্টি এশিয়া কাপ ২০২৬',
    matchLabelEn: 'Group Stage · UAE Host Tournament',
    matchLabelBn: 'গ্রুপ পর্ব · সংযুক্ত আরব আমিরাত আসর',
    opponentEn: 'Sri Lanka, UAE & Indonesia',
    opponentBn: 'শ্রীলঙ্কা, আমিরাত ও ইন্দোনেশিয়া',
    venueEn: 'United Arab Emirates',
    venueBn: 'সংযুক্ত আরব আমিরাত',
    dateIso: '2026-09-12',
    resultEn: 'Bangladesh Women posted strong group-stage wins over UAE & Indonesia',
    resultBn: 'আমিরাত ও ইন্দোনেশিয়ার বিপক্ষে দাপুটে জয় পায় বাংলাদেশ নারী দল',
    summaryEn: 'Sharp bowling displays powered the Tigresses in regional T20I competition.',
    summaryBn: 'নিয়ন্ত্রিত বোলিংয়ে আঞ্চলিক টি-টোয়েন্টি আসরে উজ্জ্বল পারফরম্যান্স দেখায় টাইগ্রেসরা।',
    outcome: 'win',
  },
];

export function formatFixtureDateTime(
  iso: string,
  lang: 'en' | 'bn',
  tzMode: FixtureTimezoneMode,
  includeTime: boolean
): string {
  const dateObj = new Date(iso);
  if (Number.isNaN(dateObj.getTime())) return '';
  const locale = lang === 'bn' ? 'bn-BD' : 'en-GB';
  const tzOptions = tzMode === 'bst' ? { timeZone: 'Asia/Dhaka' } : {};
  try {
    const datePart = dateObj.toLocaleDateString(locale, {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      ...tzOptions,
    });
    if (!includeTime) return datePart;
    const timePart = dateObj.toLocaleTimeString(locale, {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
      ...tzOptions,
    });
    const suffix =
      tzMode === 'bst'
        ? lang === 'bn'
          ? 'বাংলাদেশ সময়'
          : 'BST'
        : lang === 'bn'
          ? 'স্থানীয় সময়'
          : 'Local';
    return `${datePart} · ${timePart} ${suffix}`;
  } catch {
    return dateObj.toDateString();
  }
}

function formatIcsUtc(d: Date): string {
  return d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
}

function escapeIcsText(str: string): string {
  return str.replace(/\\/g, '\\\\').replace(/,/g, '\\,').replace(/;/g, '\\;').replace(/\n/g, '\\n');
}

function buildIcsEventLines(
  fixture: BangladeshFixture,
  lang: 'en' | 'bn',
  alarmMinutesBefore?: number
): string[] {
  const start = new Date(fixture.startTimeIso);
  const durationHours = fixture.format === 'Test' ? 7 : fixture.format === 'ODI' ? 8 : 4;
  const end = new Date(start.getTime() + durationHours * 60 * 60 * 1000);

  const summary =
    lang === 'bn'
      ? `${fixture.matchLabelBn} — ${fixture.seriesBn}`
      : `${fixture.matchLabelEn} — ${fixture.seriesEn}`;
  const location = lang === 'bn' ? fixture.venueBn : fixture.venueEn;
  const description =
    lang === 'bn'
      ? `Cricketer.bd ম্যাচডে লাইভ হাব রিমাইন্ডার (${fixture.seriesBn})`
      : `Cricketer.bd Matchday Live Hub Reminder (${fixture.seriesEn})`;

  const lines = [
    'BEGIN:VEVENT',
    `UID:${fixture.id}@cricketer.bd`,
    `DTSTAMP:${formatIcsUtc(new Date())}`,
    `DTSTART:${formatIcsUtc(start)}`,
    `DTEND:${formatIcsUtc(end)}`,
    `SUMMARY:${escapeIcsText(summary)}`,
    `LOCATION:${escapeIcsText(location)}`,
    `DESCRIPTION:${escapeIcsText(description)}`,
  ];

  if (alarmMinutesBefore && alarmMinutesBefore > 0) {
    lines.push(
      'BEGIN:VALARM',
      `TRIGGER:-PT${Math.round(alarmMinutesBefore)}M`,
      'ACTION:DISPLAY',
      `DESCRIPTION:${escapeIcsText(summary)}`,
      'END:VALARM'
    );
  }

  lines.push('END:VEVENT');
  return lines;
}

/**
 * Generates an RFC 5545 .ics calendar file string for an upcoming Bangladesh fixture.
 */
export function buildFixtureIcsContent(
  fixture: BangladeshFixture,
  lang: 'en' | 'bn',
  alarmMinutesBefore = 30
): string {
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Cricketer.bd//Match Center//EN',
    'CALSCALE:GREGORIAN',
    ...buildIcsEventLines(fixture, lang, alarmMinutesBefore),
    'END:VCALENDAR',
    '',
  ].join('\r\n');
}

/**
 * Generates an RFC 5545 .ics calendar file containing all matches in a Bangladesh series or watchlist.
 */
export function buildSeriesIcsContent(
  fixtures: BangladeshFixture[],
  seriesName: string,
  lang: 'en' | 'bn',
  alarmMinutesBefore: number | ((fixtureId: string) => number) = 30
): string {
  const events = fixtures.flatMap((f) => {
    const lead =
      typeof alarmMinutesBefore === 'function' ? alarmMinutesBefore(f.id) : alarmMinutesBefore;
    return buildIcsEventLines(f, lang, lead);
  });
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Cricketer.bd//Series Calendar//EN',
    `X-WR-CALNAME:${escapeIcsText(seriesName)}`,
    'CALSCALE:GREGORIAN',
    ...events,
    'END:VCALENDAR',
    '',
  ].join('\r\n');
}

/**
 * Builds a one-click Google Calendar event link for mobile & desktop fans.
 */
export function buildGoogleCalendarUrl(
  fixture: BangladeshFixture,
  lang: 'en' | 'bn'
): string {
  const start = new Date(fixture.startTimeIso);
  if (Number.isNaN(start.getTime())) return 'https://calendar.google.com/calendar/';
  const durationHours = fixture.format === 'Test' ? 7 : fixture.format === 'ODI' ? 8 : 4;
  const end = new Date(start.getTime() + durationHours * 60 * 60 * 1000);

  const title =
    lang === 'bn'
      ? `${fixture.matchLabelBn} | Cricketer.bd`
      : `${fixture.matchLabelEn} | Cricketer.bd`;
  const details =
    lang === 'bn'
      ? `${fixture.seriesBn}\n${fixture.pitchNoteBn || ''}\nhttps://cricketer.bd/fixtures#upcoming`
      : `${fixture.seriesEn}\n${fixture.pitchNoteEn || ''}\nhttps://cricketer.bd/fixtures#upcoming`;
  const location = lang === 'bn' ? fixture.venueBn : fixture.venueEn;

  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: title,
    dates: `${formatIcsUtc(start)}/${formatIcsUtc(end)}`,
    details: details.trim(),
    location,
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

/**
 * Builds a compact bilingual match reminder string suitable for WhatsApp or clipboard sharing.
 */
export function buildFixtureShareText(
  fixture: BangladeshFixture,
  lang: 'en' | 'bn',
  tzMode: FixtureTimezoneMode
): string {
  const kickoff = formatFixtureDateTime(fixture.startTimeIso, lang, tzMode, fixture.confirmedTime);
  const title = lang === 'bn' ? fixture.matchLabelBn : fixture.matchLabelEn;
  const series = lang === 'bn' ? fixture.seriesBn : fixture.seriesEn;
  const venue = lang === 'bn' ? fixture.venueBn : fixture.venueEn;
  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://cricketer.bd';
  const url = `${origin}/fixtures#fixture-${fixture.id}`;

  if (lang === 'bn') {
    return `${title}\n${series}\nসময়: ${kickoff}\nভেন্যু: ${venue}\nলাইভ ও প্রেডিক্টর: ${url}`;
  }
  return `${title}\n${series}\nKickoff: ${kickoff}\nVenue: ${venue}\nLive & Predictor: ${url}`;
}

export function buildWhatsAppShareUrl(text: string): string {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}
