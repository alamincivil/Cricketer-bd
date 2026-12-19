import { Player } from '../types/player';
import { getPlayerDivision } from '../services/players';

export type RecordFormat = 'Test' | 'ODI' | 'T20I' | 'Women';

export interface PartnershipRecord {
  id: string;
  format: 'Test' | 'ODI' | 'T20I';
  division: 'men' | 'women';
  runs: number;
  unbroken?: boolean;
  wicket: string;
  wicketBn: string;
  battersEn: string;
  battersBn: string;
  playerIds: string[];
  opponentEn: string;
  opponentBn: string;
  venueEn: string;
  venueBn: string;
  year: number;
  contextEn: string;
  contextBn: string;
}

export type LandmarkCategory = 'fastest' | 'team-total' | 'bowling' | 'women';

export interface LandmarkRecord {
  id: string;
  category: LandmarkCategory;
  format: RecordFormat;
  figure: string;
  figureLabelEn: string;
  figureLabelBn: string;
  titleEn: string;
  titleBn: string;
  holderEn: string;
  holderBn: string;
  playerIds: string[];
  opponentEn: string;
  opponentBn: string;
  venueEn: string;
  venueBn: string;
  year: number;
  contextEn: string;
  contextBn: string;
}

export interface FormatHeadToHead {
  played: number;
  won: number;
  lost: number;
  other: number;
}

export interface OpponentHeadToHead {
  id: string;
  code: string;
  nameEn: string;
  nameBn: string;
  test: FormatHeadToHead;
  odi: FormatHeadToHead;
  t20i: FormatHeadToHead;
  bilateralSeriesNoteEn: string;
  bilateralSeriesNoteBn: string;
  signatureWinEn: string;
  signatureWinBn: string;
  signatureMatchId?: string;
  standoutPlayerIds: string[];
}

export interface UnbreakableRecordBallotItem {
  id:
    | 'shakib-mushfiq-359'
    | 'ban-546-test-win'
    | 'shakib-allround-double'
    | 'mushfiq-60-ball-odi-100'
    | 'taijul-8-for-39'
    | 'mustafizur-6-for-10'
    | 'nidahas-215-chase'
    | 'fargana-maiden-women-odi-100';
  figure: string;
  format: RecordFormat;
  titleEn: string;
  titleBn: string;
  holderEn: string;
  holderBn: string;
  detailEn: string;
  detailBn: string;
  year: number;
  playerIds: string[];
}

export interface ActiveMilestoneWatchItem {
  id: string;
  player: Player;
  format: 'Test' | 'ODI' | 'T20I' | 'International';
  metric: 'runs' | 'wickets' | 'matches' | 'hundreds';
  current: number;
  target: number;
  remaining: number;
  progressPct: number;
}

// ---------------------------------------------------------------------------
// 1. Highest Partnerships (Men's Test, ODI, T20I & Women's International)
// ---------------------------------------------------------------------------
export const PARTNERSHIP_RECORDS: PartnershipRecord[] = [
  {
    id: 'test-359-shakib-mushfiq',
    format: 'Test',
    division: 'men',
    runs: 359,
    wicket: '5th wicket',
    wicketBn: '৫ম উইকেট',
    battersEn: 'Shakib Al Hasan & Mushfiqur Rahim',
    battersBn: 'সাকিব আল হাসান ও মুশফিকুর রহিম',
    playerIds: ['shakib-al-hasan', 'mushfiqur-rahim'],
    opponentEn: 'New Zealand',
    opponentBn: 'নিউজিল্যান্ড',
    venueEn: 'Basin Reserve, Wellington',
    venueBn: 'বেসিন রিজার্ভ, ওয়েলিংটন',
    year: 2017,
    contextEn:
      'Bangladesh’s highest partnership for any wicket in international cricket, anchored by Shakib’s 217 and Mushfiqur’s 159.',
    contextBn:
      'আন্তর্জাতিক ক্রিকেটে বাংলাদেশের যেকোনো উইকেটে সর্বোচ্চ জুটি—সাকিবের ২১৭ ও মুশফিকের ১৫৯ রানের মহাকাব্য।',
  },
  {
    id: 'test-312-tamim-imrul',
    format: 'Test',
    division: 'men',
    runs: 312,
    wicket: '1st wicket',
    wicketBn: '১ম উইকেট',
    battersEn: 'Tamim Iqbal & Imrul Kayes',
    battersBn: 'তামিম ইকবাল ও ইমরুল কায়েস',
    playerIds: ['tamim-iqbal', 'imrul-kayes'],
    opponentEn: 'Pakistan',
    opponentBn: 'পাকিস্তান',
    venueEn: 'Sheikh Abu Naser Stadium, Khulna',
    venueBn: 'শেখ আবু নাসের স্টেডিয়াম, খুলনা',
    year: 2015,
    contextEn:
      'A third-innings marathon opening stand that saved the Khulna Test with Tamim’s 206 and Imrul’s 150.',
    contextBn:
      'খুলনা টেস্ট বাঁচানো ঐতিহাসিক উদ্বোধনী জুটি—তামিমের ২০৬ ও ইমরুলের ১৫০ রানে গড়ে ওঠে অবিশ্বাস্য প্রতিরোধ।',
  },
  {
    id: 'test-267-ashraful-mushfiq',
    format: 'Test',
    division: 'men',
    runs: 267,
    wicket: '5th wicket',
    wicketBn: '৫ম উইকেট',
    battersEn: 'Mohammad Ashraful & Mushfiqur Rahim',
    battersBn: 'মোহাম্মদ আশরাফুল ও মুশফিকুর রহিম',
    playerIds: ['mohammad-ashraful', 'mushfiqur-rahim'],
    opponentEn: 'Sri Lanka',
    opponentBn: 'শ্রীলঙ্কা',
    venueEn: 'Galle International Stadium',
    venueBn: 'গল আন্তর্জাতিক স্টেডিয়াম',
    year: 2013,
    contextEn:
      'Powered Bangladesh to their highest Test total of 638 and produced Mushfiqur’s maiden Bangladesh Test double century.',
    contextBn:
      'বাংলাদেশের সর্বোচ্চ টেস্ট দলীয় স্কোর ৬৩৮-এর ভিত্তি ও মুশফিকের ঐতিহাসিক প্রথম ডাবল সেঞ্চুরির জুটি।',
  },
  {
    id: 'test-266-mominul-mushfiq',
    format: 'Test',
    division: 'men',
    runs: 266,
    wicket: '4th wicket',
    wicketBn: '৪র্থ উইকেট',
    battersEn: 'Mominul Haque & Mushfiqur Rahim',
    battersBn: 'মমিনুল হক ও মুশফিকুর রহিম',
    playerIds: ['mominul-haque', 'mushfiqur-rahim'],
    opponentEn: 'Zimbabwe',
    opponentBn: 'জিম্বাবুয়ে',
    venueEn: 'Sher-e-Bangla Stadium, Mirpur',
    venueBn: 'শেরেবাংলা স্টেডিয়াম, মিরপুর',
    year: 2018,
    contextEn:
      'Rescued Bangladesh from 26/3 as Mominul scored 161 and Mushfiqur went on to an unbeaten 219*.',
    contextBn:
      '২৬/৩ অবস্থা থেকে ঘুরে দাঁড়িয়ে মমিনুলের ১৬১ ও মুশফিকের অপরাজিত ২১৯* রানের দুর্দান্ত জুটি।',
  },
  {
    id: 'test-165-litton-miraz-rawalpindi',
    format: 'Test',
    division: 'men',
    runs: 165,
    wicket: '7th wicket',
    wicketBn: '৭ম উইকেট',
    battersEn: 'Litton Das & Mehidy Hasan Miraz',
    battersBn: 'লিটন দাস ও মেহেদী হাসান মিরাজ',
    playerIds: ['litton-das', 'mehidy-hasan-miraz'],
    opponentEn: 'Pakistan',
    opponentBn: 'পাকিস্তান',
    venueEn: 'Rawalpindi Cricket Stadium',
    venueBn: 'রাওয়ালপিন্ডি ক্রিকেট স্টেডিয়াম',
    year: 2024,
    contextEn:
      'One of Test cricket’s finest counter-attacks from 26/6, setting up Bangladesh’s historic 2-0 away Test whitewash in Pakistan.',
    contextBn:
      '২৬/৬ ধ্বংসস্তূপ থেকে অবিশ্বাস্য পাল্টা আক্রমণ—পাকিস্তানের মাটিতে ২-০ ঐতিহাসিক টেস্ট হোয়াইটওয়াশের নায়ক।',
  },
  {
    id: 'odi-292-litton-tamim',
    format: 'ODI',
    division: 'men',
    runs: 292,
    wicket: '1st wicket',
    wicketBn: '১ম উইকেট',
    battersEn: 'Litton Das & Tamim Iqbal',
    battersBn: 'লিটন দাস ও তামিম ইকবাল',
    playerIds: ['litton-das', 'tamim-iqbal'],
    opponentEn: 'Zimbabwe',
    opponentBn: 'জিম্বাবুয়ে',
    venueEn: 'Sylhet International Cricket Stadium',
    venueBn: 'সিলেট আন্তর্জাতিক ক্রিকেট স্টেডিয়াম',
    year: 2020,
    contextEn:
      'Bangladesh’s all-time highest ODI partnership as Litton smashed 176 (national ODI record) alongside Tamim’s 128*.',
    contextBn:
      'বাংলাদেশের ওয়ানডে ইতিহাসের সর্বোচ্চ জুটি—লিটনের জাতীয় রেকর্ড ১৭৬ ও তামিমের অপরাজিত ১২৮*।',
  },
  {
    id: 'odi-224-mahmudullah-shakib-cardiff',
    format: 'ODI',
    division: 'men',
    runs: 224,
    wicket: '5th wicket',
    wicketBn: '৫ম উইকেট',
    battersEn: 'Mahmudullah & Shakib Al Hasan',
    battersBn: 'মাহমুদউল্লাহ ও সাকিব আল হাসান',
    playerIds: ['mahmudullah-riyad', 'shakib-al-hasan'],
    opponentEn: 'New Zealand',
    opponentBn: 'নিউজিল্যান্ড',
    venueEn: 'Sophia Gardens, Cardiff',
    venueBn: 'সোফিয়া গার্ডেনস, কার্ডিফ',
    year: 2017,
    contextEn:
      'Rescued Bangladesh from 33/4 chasing 266 in the Champions Trophy to book their first-ever ICC tournament semi-final.',
    contextBn:
      'চ্যাম্পিয়ন্স ট্রফিতে ৩৩/৪ থেকে দুজনের জোড়া সেঞ্চুরিতে ঐতিহাসিক জয় ও প্রথম আইসিসি সেমিফাইনাল নিশ্চিত।',
  },
  {
    id: 'odi-189-shakib-litton-taunton',
    format: 'ODI',
    division: 'men',
    runs: 189,
    unbroken: true,
    wicket: '4th wicket',
    wicketBn: '৪র্থ উইকেট',
    battersEn: 'Shakib Al Hasan & Litton Das',
    battersBn: 'সাকিব আল হাসান ও লিটন দাস',
    playerIds: ['shakib-al-hasan', 'litton-das'],
    opponentEn: 'West Indies',
    opponentBn: 'ওয়েস্ট ইন্ডিজ',
    venueEn: 'County Ground, Taunton',
    venueBn: 'কাউন্টি গ্রাউন্ড, টনটন',
    year: 2019,
    contextEn:
      'Unbroken World Cup masterclass chasing 322 with 51 balls to spare—Bangladesh’s highest successful World Cup chase.',
    contextBn:
      '২০১৯ বিশ্বকাপে ৩২২ রানের লক্ষ্য ৫১ বল হাতে রেখে তাড়া করে অবিচ্ছিন্ন বিশ্বমানের জুটি।',
  },
  {
    id: 't20i-110-parvez-tanzid',
    format: 'T20I',
    division: 'men',
    runs: 110,
    wicket: '1st wicket',
    wicketBn: '১ম উইকেট',
    battersEn: 'Litton Das & Rony Talukdar',
    battersBn: 'লিটন দাস ও রনি তালুকদার',
    playerIds: ['litton-das'],
    opponentEn: 'Ireland',
    opponentBn: 'আয়ারল্যান্ড',
    venueEn: 'Zahur Ahmed Chowdhury Stadium, Chattogram',
    venueBn: 'জহুর আহমেদ চৌধুরী স্টেডিয়াম, চট্টগ্রাম',
    year: 2023,
    contextEn:
      'Blistering opening onslaught in a rain-shortened 17-over T20I featuring Bangladesh’s fastest T20I fifty by Litton (18 balls).',
    contextBn:
      'চট্টগ্রামে ঝোড়ো উদ্বোধনী জুটি—যেখানে মাত্র ১৮ বলে বাংলাদেশের দ্রুততম টি-টোয়েন্টি ফিফটি করেন লিটন।',
  },
  {
    id: 't20i-132-mahmudullah-shakib',
    format: 'T20I',
    division: 'men',
    runs: 132,
    unbroken: true,
    wicket: '4th wicket',
    wicketBn: '৪র্থ উইকেট',
    battersEn: 'Afif Hossain & Nurul Hasan',
    battersBn: 'আফিফ হোসেন ও নুরুল হাসান সোহান',
    playerIds: ['afif-hossain', 'nurul-hasan'],
    opponentEn: 'UAE / International T20I',
    opponentBn: 'টি-টোয়েন্টি আন্তর্জাতিক',
    venueEn: 'Dubai International Stadium',
    venueBn: 'দুবাই আন্তর্জাতিক স্টেডিয়াম',
    year: 2022,
    contextEn:
      'Explosive middle-order finishing stand highlighting Bangladesh’s modern T20I depth alongside Shakib & Mahmudullah’s classic stands.',
    contextBn:
      'আধুনিক টি-টোয়েন্টিতে মিডল অর্ডারের ঝোড়ো ফিনিশিং—ডেথ ওভারে বাংলাদেশি ব্যাটিংয়ের নতুন রূপ।',
  },
  {
    id: 'women-odi-125-fargana-sharmin',
    format: 'ODI',
    division: 'women',
    runs: 125,
    wicket: '2nd wicket',
    wicketBn: '২য় উইকেট',
    battersEn: 'Fargana Hoque & Shamima Sultana / Sharmin Akhter',
    battersBn: 'ফারজানা হক ও শামীমা সুলতানা / শারমিন আক্তার',
    playerIds: ['fargana-hoque', 'sharmin-akhter'],
    opponentEn: 'India & Pakistan',
    opponentBn: 'ভারত ও পাকিস্তান',
    venueEn: 'Sher-e-Bangla Stadium, Mirpur',
    venueBn: 'শেরেবাংলা স্টেডিয়াম, মিরপুর',
    year: 2023,
    contextEn:
      'Anchored the Tigresses’ rise in bilateral ODI cricket at Mirpur, setting up Fargana Hoque’s landmark maiden century vs India.',
    contextBn:
      'মিরপুরে নারী ওয়ানডে ক্রিকেটে বাংলাদেশের উত্থানের ভিত্তি ও ফারজানা হকের ঐতিহাসিক প্রথম সেঞ্চুরির মঞ্চ।',
  },
  {
    id: 'women-t20i-104-nigar-sobhan',
    format: 'T20I',
    division: 'women',
    runs: 104,
    wicket: '3rd wicket',
    wicketBn: '৩য় উইকেট',
    battersEn: 'Nigar Sultana Joty & Fargana Hoque',
    battersBn: 'নিগার সুলতানা জ্যোতি ও ফারজানা হক',
    playerIds: ['nigar-sultana-joty', 'fargana-hoque'],
    opponentEn: 'Maldives / Regional T20I',
    opponentBn: 'নারী টি-টোয়েন্টি আন্তর্জাতিক',
    venueEn: 'Pokhara Rangasala',
    venueBn: 'পোখারা রঙ্গশালা',
    year: 2019,
    contextEn:
      'Twin unbeaten centuries propelled Bangladesh Women to a towering 255/2 en route to South Asian Games gold.',
    contextBn:
      'দুজনের জোড়া সেঞ্চুরিতে নারী টি-টোয়েন্টিতে ২৫৫/২ রানের পাহাড় ও সাউথ এশিয়ান গেমসে স্বর্ণপদক জয়।',
  },
];

// ---------------------------------------------------------------------------
// 2. Fastest Records, Team Totals, Bowling Feats & Women's Landmarks
// ---------------------------------------------------------------------------
export const LANDMARK_RECORDS: LandmarkRecord[] = [
  // Fastest Innings
  {
    id: 'fastest-odi-100-mushfiq',
    category: 'fastest',
    format: 'ODI',
    figure: '60 balls',
    figureLabelEn: 'Fastest ODI 100',
    figureLabelBn: 'দ্রুততম ওয়ানডে সেঞ্চুরি',
    titleEn: 'Fastest ODI Century by a Bangladeshi',
    titleBn: 'বাংলাদেশের দ্রুততম ওয়ানডে সেঞ্চুরি',
    holderEn: 'Mushfiqur Rahim (100* off 60)',
    holderBn: 'মুশফিকুর রহিম (৬০ বলে ১০০*)',
    playerIds: ['mushfiqur-rahim'],
    opponentEn: 'Ireland',
    opponentBn: 'আয়ারল্যান্ড',
    venueEn: 'Sylhet International Stadium',
    venueBn: 'সিলেট আন্তর্জাতিক স্টেডিয়াম',
    year: 2023,
    contextEn:
      'Broke Shakib Al Hasan’s 14-year record (63 balls vs Zimbabwe, 2009) while propelling Bangladesh to their record 349/6.',
    contextBn:
      'সাকিবের ১৪ বছরের রেকর্ড (৬৩ বল) ভেঙে বাংলাদেশের দলীয় সর্বোচ্চ ৩৪৯/৬ স্কোরে নেতৃত্ব দেন মুশফিক।',
  },
  {
    id: 'fastest-t20i-50-litton',
    category: 'fastest',
    format: 'T20I',
    figure: '18 balls',
    figureLabelEn: 'Fastest T20I 50',
    figureLabelBn: 'দ্রুততম টি-টোয়েন্টি ফিফটি',
    titleEn: 'Fastest T20I Half-Century for Bangladesh',
    titleBn: 'বাংলাদেশের দ্রুততম টি-টোয়েন্টি অর্ধশতক',
    holderEn: 'Litton Das (83 off 41)',
    holderBn: 'লিটন দাস (৪১ বলে ৮৩)',
    playerIds: ['litton-das'],
    opponentEn: 'Ireland',
    opponentBn: 'আয়ারল্যান্ড',
    venueEn: 'Chattogram',
    venueBn: 'চট্টগ্রাম',
    year: 2023,
    contextEn:
      'Eclipsed Mohammad Ashraful’s iconic 20-ball fifty from the 2007 T20 World Cup with clean powerplay hitting.',
    contextBn:
      '২০০৭ টি-টোয়েন্টি বিশ্বকাপে আশরাফুলের ২০ বলের ফিফটি ভেঙে চট্টগ্রামে ঝড় তোলেন লিটন।',
  },
  {
    id: 'fastest-test-100-tamim',
    category: 'fastest',
    format: 'Test',
    figure: '94 balls',
    figureLabelEn: 'Fastest Test 100',
    figureLabelBn: 'দ্রুততম টেস্ট সেঞ্চুরি',
    titleEn: 'Fastest Test Century for Bangladesh',
    titleBn: 'বাংলাদেশের দ্রুততম টেস্ট সেঞ্চুরি',
    holderEn: 'Tamim Iqbal (103 off 100)',
    holderBn: 'তামিম ইকবাল (১০০ বলে ১০৩)',
    playerIds: ['tamim-iqbal'],
    opponentEn: 'England',
    opponentBn: 'ইংল্যান্ড',
    venueEn: "Lord's, London",
    venueBn: 'লর্ডস, লন্ডন',
    year: 2010,
    contextEn:
      'Counter-attacked England’s pace quartet at the Home of Cricket to etch his name onto the Lord’s Honours Board.',
    contextBn:
      'ক্রিকেটের তীর্থভূমি লর্ডসে ইংল্যান্ডের পেস আক্রমণ ছিন্নভিন্ন করে অনার্স বোর্ডে নাম লেখান তামিম।',
  },
  {
    id: 'fastest-odi-50-ashraful',
    category: 'fastest',
    format: 'ODI',
    figure: '21 balls',
    figureLabelEn: 'Fastest ODI 50',
    figureLabelBn: 'দ্রুততম ওয়ানডে ফিফটি',
    titleEn: 'Fastest ODI Half-Century for Bangladesh',
    titleBn: 'বাংলাদেশের দ্রুততম ওয়ানডে অর্ধশতক',
    holderEn: 'Mohammad Ashraful & Litton Das',
    holderBn: 'মোহাম্মদ আশরাফুল (২১ বল)',
    playerIds: ['mohammad-ashraful'],
    opponentEn: 'Zimbabwe',
    opponentBn: 'জিম্বাবুয়ে',
    venueEn: 'Nottingham (NatWest Series)',
    venueBn: 'নটিংহ্যাম / আন্তর্জাতিক ওয়ানডে',
    year: 2005,
    contextEn:
      'Ashraful’s 21-ball blitz vs England at Trent Bridge (2005) remains the benchmark for fearless early-era strokeplay.',
    contextBn:
      '২০০৫ সালে ইংল্যান্ডের বিপক্ষে ট্রেন্ট ব্রিজে মাত্র ২১ বলে ঝোড়ো ফিফটি আজও রেকর্ড বইয়ে অক্ষুণ্ণ।',
  },

  // Team Totals & Victory Margins
  {
    id: 'team-highest-test-638',
    category: 'team-total',
    format: 'Test',
    figure: '638',
    figureLabelEn: 'Highest Test Innings',
    figureLabelBn: 'সর্বোচ্চ টেস্ট ইনিংস',
    titleEn: 'Highest Test Team Total by Bangladesh',
    titleBn: 'টেস্টে বাংলাদেশের সর্বোচ্চ দলীয় সংগ্রহ',
    holderEn: 'Bangladesh XI (Mushfiq 200, Ashraful 190, Nasir 100)',
    holderBn: 'বাংলাদেশ (মুশফিক ২০০, আশরাফুল ১৯০, নাসির ১০০)',
    playerIds: ['mushfiqur-rahim', 'mohammad-ashraful'],
    opponentEn: 'Sri Lanka',
    opponentBn: 'শ্রীলঙ্কা',
    venueEn: 'Galle International Stadium',
    venueBn: 'গল আন্তর্জাতিক স্টেডিয়াম',
    year: 2013,
    contextEn:
      'Bangladesh batted 196 overs in Galle to post their first 600+ Test total and first double hundred.',
    contextBn:
      'গলে ১৯৬ ওভার ব্যাট করে টেস্টে প্রথম ৬০০+ সংগ্রহ এবং প্রথম বাংলাদেশি ডাবল সেঞ্চুরির ইতিহাস।',
  },
  {
    id: 'team-biggest-test-win-546',
    category: 'team-total',
    format: 'Test',
    figure: '546 runs',
    figureLabelEn: 'Biggest Test Win',
    figureLabelBn: 'সবচেয়ে বড় টেস্ট জয়',
    titleEn: 'Largest Test Victory by Runs in the 21st Century',
    titleBn: 'একবিংশ শতাব্দীর সবচেয়ে বড় টেস্ট জয় (রানে)',
    holderEn: 'Bangladesh XI (Shanto 146 & 124, Taskin 4/37)',
    holderBn: 'বাংলাদেশ (শান্ত ১৪৬ ও ১২৪, তাসকিন ৪/৩৭)',
    playerIds: ['najmul-hossain-shanto', 'taskin-ahmed', 'mominul-haque'],
    opponentEn: 'Afghanistan',
    opponentBn: 'আফগানিস্তান',
    venueEn: 'Sher-e-Bangla Stadium, Mirpur',
    venueBn: 'শেরেবাংলা স্টেডিয়াম, মিরপুর',
    year: 2023,
    contextEn:
      'Third-biggest margin by runs in Test cricket history overall—and the largest by any team since 1934.',
    contextBn:
      'টেস্ট ইতিহাসের তৃতীয় বৃহত্তম ও ১৯৩৪ সালের পর বিশ্ব ক্রিকেটে রানের ব্যবধানে সবচেয়ে বড় জয়।',
  },
  {
    id: 'team-highest-odi-349',
    category: 'team-total',
    format: 'ODI',
    figure: '349/6',
    figureLabelEn: 'Highest ODI Total',
    figureLabelBn: 'সর্বোচ্চ ওয়ানডে দলীয় স্কোর',
    titleEn: 'Highest ODI Team Total for Bangladesh',
    titleBn: 'ওয়ানডেতে বাংলাদেশের সর্বোচ্চ দলীয় স্কোর',
    holderEn: 'Bangladesh XI (Mushfiqur 100*, Shanto 73, Litton 70)',
    holderBn: 'বাংলাদেশ (মুশফিক ১০০*, শান্ত ৭৩, লিটন ৭০)',
    playerIds: ['mushfiqur-rahim', 'najmul-hossain-shanto', 'litton-das'],
    opponentEn: 'Ireland',
    opponentBn: 'আয়ারল্যান্ড',
    venueEn: 'Sylhet International Stadium',
    venueBn: 'সিলেট আন্তর্জাতিক স্টেডিয়াম',
    year: 2023,
    contextEn:
      'Broke their own 338/8 record set just two days earlier on the same Sylhet surface.',
    contextBn:
      'সিলেটে মাত্র দুই দিন আগে গড়া নিজেদের ৩৩৮/৮ রেকর্ড ভেঙে নতুন জাতীয় রেকর্ড গড়ে বাংলাদেশ।',
  },
  {
    id: 'team-highest-t20i-215',
    category: 'team-total',
    format: 'T20I',
    figure: '215/5',
    figureLabelEn: 'Highest T20I Total & Chase',
    figureLabelBn: 'সর্বোচ্চ টি-টোয়েন্টি রান তাড়া',
    titleEn: 'Highest T20I Total & Record Run Chase',
    titleBn: 'টি-টোয়েন্টিতে বাংলাদেশের সর্বোচ্চ স্কোর ও রান তাড়া',
    holderEn: 'Bangladesh XI (Mushfiqur 72* off 35, Litton 43)',
    holderBn: 'বাংলাদেশ (মুশফিক ৩৫ বলে ৭২*, লিটন ৪৩)',
    playerIds: ['mushfiqur-rahim', 'litton-das', 'tamim-iqbal'],
    opponentEn: 'Sri Lanka',
    opponentBn: 'শ্রীলঙ্কা',
    venueEn: 'R. Premadasa Stadium, Colombo',
    venueBn: 'আর. প্রেমাদাসা স্টেডিয়াম, কলম্বো',
    year: 2018,
    contextEn:
      'Chased 215 with two balls remaining in the Nidahas Trophy—a landmark night in Bangladesh’s T20I evolution.',
    contextBn:
      'নিদাহাস ট্রফিতে ২ বল হাতে রেখে ২১৫ রান তাড়া করে ঐতিহাসিক জয়—মুশফিকের অবিস্মরণীয় ৭২*।',
  },

  // Bowling Feats
  {
    id: 'bowling-taijul-8-39',
    category: 'bowling',
    format: 'Test',
    figure: '8/39',
    figureLabelEn: 'Best Test Innings Figures',
    figureLabelBn: 'টেস্টে সেরা বোলিং (ইনিংস)',
    titleEn: 'Best Bowling Figures in a Test Innings',
    titleBn: 'টেস্টের এক ইনিংসে বাংলাদেশের সেরা বোলিং',
    holderEn: 'Taijul Islam',
    holderBn: 'তাইজুল ইসলাম',
    playerIds: ['taijul-islam'],
    opponentEn: 'Zimbabwe',
    opponentBn: 'জিম্বাবুয়ে',
    venueEn: 'Sher-e-Bangla Stadium, Mirpur',
    venueBn: 'শেরেবাংলা স্টেডিয়াম, মিরপুর',
    year: 2014,
    contextEn:
      'Surpassed Shakib Al Hasan’s 7/36 with relentless left-arm accuracy to bundle Zimbabwe out for 114.',
    contextBn:
      'সাকিবের ৭/৩৬ রেকর্ড ভেঙে দুর্দান্ত বাঁহাতি স্পিনে জিম্বাবুয়েকে ১১৪ রানে গুঁড়িয়ে দেন তাইজুল।',
  },
  {
    id: 'bowling-miraz-12-117',
    category: 'bowling',
    format: 'Test',
    figure: '12/117',
    figureLabelEn: 'Best Test Match Bowling',
    figureLabelBn: 'টেস্ট ম্যাচে সেরা বোলিং',
    titleEn: 'Best Bowling Figures in a Test Match',
    titleBn: 'এক টেস্টে বাংলাদেশের সেরা বোলিং ফিগার',
    holderEn: 'Mehidy Hasan Miraz (6/82 & 6/77 · 12/117 vs WI)',
    holderBn: 'মেহেদী হাসান মিরাজ (১২/১১৭ ও ১২/১৫৯)',
    playerIds: ['mehidy-hasan-miraz'],
    opponentEn: 'West Indies & England',
    opponentBn: 'ওয়েস্ট ইন্ডিজ ও ইংল্যান্ড',
    venueEn: 'Sher-e-Bangla Stadium, Mirpur',
    venueBn: 'শেরেবাংলা স্টেডিয়াম, মিরপুর',
    year: 2018,
    contextEn:
      'Miraz claimed 12/117 vs West Indies (2018) and 12/159 vs England (2016)—both match-winning Mirpur classics.',
    contextBn:
      'মিরপুরে ওয়েস্ট ইন্ডিজের বিপক্ষে ১২/১১৭ ও ইংল্যান্ডের বিপক্ষে ১২/১৫৯—দুটোই ঐতিহাসিক জয় এনে দেয়।',
  },
  {
    id: 'bowling-mashrafe-rubel-6-26',
    category: 'bowling',
    format: 'ODI',
    figure: '6/26',
    figureLabelEn: 'Best ODI Bowling',
    figureLabelBn: 'ওয়ানডেতে সেরা বোলিং',
    titleEn: 'Joint-Best ODI Bowling Figures for Bangladesh',
    titleBn: 'ওয়ানডেতে বাংলাদেশের যৌথ সেরা বোলিং',
    holderEn: 'Mashrafe Mortaza & Rubel Hossain',
    holderBn: 'মাশরাফি বিন মুর্তজা ও রুবেল হোসেন',
    playerIds: ['mashrafe-mortaza', 'rubel-hossain'],
    opponentEn: 'Kenya (2006) & New Zealand (2013)',
    opponentBn: 'কেনিয়া (২০০৬) ও নিউজিল্যান্ড (২০১৩)',
    venueEn: 'Nairobi & Mirpur',
    venueBn: 'নাইরোবি ও মিরপুর',
    year: 2013,
    contextEn:
      'Rubel’s 6/26 against New Zealand included a sensational hat-trick at Mirpur, matching Mashrafe’s 2006 benchmark.',
    contextBn:
      'মিরপুরে নিউজিল্যান্ডের বিপক্ষে রুবেলের হ্যাটট্রিকসহ ৬/২৬ মাশরাফির ২০০৬ সালের রেকর্ড স্পর্শ করে।',
  },
  {
    id: 'bowling-mustafizur-6-10',
    category: 'bowling',
    format: 'T20I',
    figure: '6/10',
    figureLabelEn: 'Best T20I Bowling',
    figureLabelBn: 'টি-টোয়েন্টিতে সেরা বোলিং',
    titleEn: 'Best T20I Bowling Figures for Bangladesh',
    titleBn: 'টি-টোয়েন্টিতে বাংলাদেশের সেরা বোলিং',
    holderEn: 'Mustafizur Rahman',
    holderBn: 'মুস্তাফিজুর রহমান',
    playerIds: ['mustafizur-rahman'],
    opponentEn: 'United States',
    opponentBn: 'যুক্তরাষ্ট্র',
    venueEn: 'Prairie View Cricket Complex, Houston',
    venueBn: 'হিউস্টন, যুক্তরাষ্ট্র',
    year: 2024,
    contextEn:
      'First Bangladeshi bowler to take a six-wicket haul in T20Is, dismantling the lineup with signature cutters.',
    contextBn:
      'টি-টোয়েন্টিতে প্রথম বাংলাদেশি হিসেবে ৬ উইকেট—কাটার মাস্টারের জাদুকরী ৬/১০ স্পেল।',
  },

  // Women's Landmarks
  {
    id: 'women-fargana-first-odi-100',
    category: 'women',
    format: 'Women',
    figure: '107',
    figureLabelEn: '1st Women’s ODI 100',
    figureLabelBn: 'প্রথম নারী ওয়ানডে সেঞ্চুরি',
    titleEn: 'First Women’s ODI Century for Bangladesh',
    titleBn: 'বাংলাদেশের প্রথম নারী ওয়ানডে সেঞ্চুরি',
    holderEn: 'Fargana Hoque Pinky',
    holderBn: 'ফারজানা হক পিংকি',
    playerIds: ['fargana-hoque'],
    opponentEn: 'India Women',
    opponentBn: 'ভারত নারী দল',
    venueEn: 'Sher-e-Bangla Stadium, Mirpur',
    venueBn: 'শেরেবাংলা স্টেডিয়াম, মিরপুর',
    year: 2023,
    contextEn:
      'A historic milestone knock in the decider against India that helped Bangladesh Women tie the series 1-1.',
    contextBn:
      'ভারতের বিপক্ষে সিরিজ নির্ধারণী ম্যাচে ঐতিহাসিক ১০৭ রান—নারী ক্রিকেটে নতুন অধ্যায়।',
  },
  {
    id: 'women-nahida-best-bowling',
    category: 'women',
    format: 'Women',
    figure: '5/12',
    figureLabelEn: 'Best Women’s T20I Spell',
    figureLabelBn: 'নারী টি-টোয়েন্টিতে সেরা বোলিং',
    titleEn: 'Best Women’s T20I Bowling & All-Time Wickets Leader',
    titleBn: 'নারী টি-টোয়েন্টিতে সেরা বোলিং ও সর্বোচ্চ উইকেট',
    holderEn: 'Nahida Akter',
    holderBn: 'নাহিদা আক্তার',
    playerIds: ['nahida-akter'],
    opponentEn: 'Kenya / International',
    opponentBn: 'আন্তর্জাতিক নারী ক্রিকেট',
    venueEn: 'Kuala Lumpur & Home Series',
    venueBn: 'কুয়ালালামপুর ও হোম সিরিজ',
    year: 2022,
    contextEn:
      'Left-arm orthodox spearhead who became the first Bangladeshi woman to reach 100 T20I wickets and win ICC Player of the Month.',
    contextBn:
      'প্রথম বাংলাদেশি নারী হিসেবে টি-টোয়েন্টিতে ১০০ উইকেট এবং আইসিসি প্লেয়ার অব দ্য মান্থ জয়ী।',
  },
];

// ---------------------------------------------------------------------------
// 3. Opponent Head-to-Head Matrix (Men's International Records vs Major Rivals)
// ---------------------------------------------------------------------------
export const OPPONENT_HEAD_TO_HEAD: OpponentHeadToHead[] = [
  {
    id: 'india',
    code: 'IND',
    nameEn: 'India',
    nameBn: 'ভারত',
    test: { played: 15, won: 0, lost: 13, other: 2 },
    odi: { played: 42, won: 8, lost: 33, other: 1 },
    t20i: { played: 17, won: 1, lost: 16, other: 0 },
    bilateralSeriesNoteEn: 'Two historic home ODI series wins (2-1 in 2015 & 2-1 in 2022).',
    bilateralSeriesNoteBn: 'ঘরের মাঠে দুটি ঐতিহাসিক ওয়ানডে সিরিজ জয় (২০১৫ ও ২০২২ সালে ২-১)।',
    signatureWinEn: '2007 World Cup upset in Port of Spain & 2015 Mustafizur 13-wicket series triumph.',
    signatureWinBn: '২০০৭ বিশ্বকাপে পোর্ট অব স্পেনে জয় ও ২০১৫ সালে মুস্তাফিজের ১৩ উইকেটে সিরিজ জয়।',
    signatureMatchId: '2007-wc-india',
    standoutPlayerIds: ['mustafizur-rahman', 'shakib-al-hasan', 'mehidy-hasan-miraz'],
  },
  {
    id: 'pakistan',
    code: 'PAK',
    nameEn: 'Pakistan',
    nameBn: 'পাকিস্তান',
    test: { played: 15, won: 2, lost: 12, other: 1 },
    odi: { played: 39, won: 5, lost: 34, other: 0 },
    t20i: { played: 19, won: 3, lost: 16, other: 0 },
    bilateralSeriesNoteEn: 'Historic 2-0 Test whitewash in Pakistan (2024) & 3-0 ODI Banglawash (2015).',
    bilateralSeriesNoteBn: '২০২৪ সালে পাকিস্তানে ২-০ টেস্ট হোয়াইটওয়াশ ও ২০১৫ সালে ৩-০ ওয়ানডে বাংলাওয়াশ।',
    signatureWinEn: '1999 World Cup shock at Northampton & 2024 10-wicket Test win in Rawalpindi.',
    signatureWinBn: '১৯৯৯ বিশ্বকাপে নর্দাম্পটনে জয় ও ২০২৪ সালে রাওয়ালপিন্ডিতে ১০ উইকেটে টেস্ট জয়।',
    signatureMatchId: '2024-rawalpindi-test-sweep',
    standoutPlayerIds: ['mushfiqur-rahim', 'litton-das', 'mehidy-hasan-miraz'],
  },
  {
    id: 'sri-lanka',
    code: 'SL',
    nameEn: 'Sri Lanka',
    nameBn: 'শ্রীলঙ্কা',
    test: { played: 26, won: 1, lost: 20, other: 5 },
    odi: { played: 57, won: 12, lost: 43, other: 2 },
    t20i: { played: 17, won: 6, lost: 11, other: 0 },
    bilateralSeriesNoteEn: 'Won home ODI series 2-1 in 2021 & 2024; fierce modern subcontinental rivalry.',
    bilateralSeriesNoteBn: '২০২১ ও ২০২৪ সালে হোম ওয়ানডে সিরিজ ২-১ ব্যবধানে জয়; উপমহাদেশের জমজমাট প্রতিদ্বন্দ্বিতা।',
    signatureWinEn: '100th Test victory at P Sara Oval, Colombo (2017) & Nidahas Trophy 215 chase (2018).',
    signatureWinBn: '২০১৭ সালে কলম্বোতে শততম টেস্ট জয় এবং ২০১৮ নিদাহাস ট্রফিতে ২১৫ রান তাড়া করে জয়।',
    signatureMatchId: '2017-100th-test-colombo',
    standoutPlayerIds: ['mushfiqur-rahim', 'shakib-al-hasan', 'tamim-iqbal'],
  },
  {
    id: 'england',
    code: 'ENG',
    nameEn: 'England',
    nameBn: 'ইংল্যান্ড',
    test: { played: 10, won: 1, lost: 9, other: 0 },
    odi: { played: 25, won: 5, lost: 20, other: 0 },
    t20i: { played: 4, won: 3, lost: 1, other: 0 },
    bilateralSeriesNoteEn: 'Swept World Champions England 3-0 in T20Is (2023); drawn 1-1 Test series (2016).',
    bilateralSeriesNoteBn: 'বিশ্বচ্যাম্পিয়ন ইংল্যান্ডকে ৩-০ টি-টোয়েন্টি হোয়াইটওয়াশ (২০২৩) ও ১-১ টেস্ট সিরিজ ড্র (২০১৬)।',
    signatureWinEn: '2015 World Cup knockout win in Adelaide & 2016 Mirpur Test victory by 108 runs.',
    signatureWinBn: '২০১৫ বিশ্বকাপে অ্যাডিলেডে ঐতিহাসিক জয় ও ২০১৬ সালে মিরপুরে ১০৮ রানে টেস্ট জয়।',
    signatureMatchId: '2015-wc-adelaide-england',
    standoutPlayerIds: ['mahmudullah-riyad', 'mehidy-hasan-miraz', 'tamim-iqbal'],
  },
  {
    id: 'australia',
    code: 'AUS',
    nameEn: 'Australia',
    nameBn: 'অস্ট্রেলিয়া',
    test: { played: 6, won: 1, lost: 5, other: 0 },
    odi: { played: 22, won: 1, lost: 20, other: 1 },
    t20i: { played: 11, won: 4, lost: 7, other: 0 },
    bilateralSeriesNoteEn: 'Crushed Australia 4-1 in 2021 T20I home series; drew 1-1 Test series (2017).',
    bilateralSeriesNoteBn: '২০২১ সালে ঘরের মাঠে টি-টোয়েন্টি সিরিজে ৪-১ ব্যবধানে জয় ও ২০১৭ সালে ১-১ টেস্ট সিরিজ ড্র।',
    signatureWinEn: 'Cardiff 2005 Ashraful century upset & 2017 Mirpur Test triumph (Shakib 10 wickets & 84).',
    signatureWinBn: '২০০৫ সালে কার্ডিফে আশরাফুলের সেঞ্চুরিতে জয় ও ২০১৭ সালে মিরপুরে ঐতিহাসিক টেস্ট জয়।',
    signatureMatchId: '2005-cardiff-australia',
    standoutPlayerIds: ['shakib-al-hasan', 'mohammad-ashraful', 'tamim-iqbal'],
  },
  {
    id: 'new-zealand',
    code: 'NZ',
    nameEn: 'New Zealand',
    nameBn: 'নিউজিল্যান্ড',
    test: { played: 19, won: 2, lost: 14, other: 3 },
    odi: { played: 45, won: 11, lost: 33, other: 1 },
    t20i: { played: 20, won: 4, lost: 15, other: 1 },
    bilateralSeriesNoteEn: 'Double ODI Banglawash (4-0 in 2010 & 3-0 in 2013) + 2022 Mount Maunganui Test win.',
    bilateralSeriesNoteBn: 'দুই দফা ওয়ানডে বাংলাওয়াশ (২০১০-এ ৪-০ ও ২০১৩-এ ৩-০) এবং মাউন্ট মঙ্গানুই টেস্ট জয়।',
    signatureWinEn: 'Mount Maunganui Test triumph (2022) & 2017 Cardiff Champions Trophy thriller.',
    signatureWinBn: '২০২২ সালে নিউজিল্যান্ডের মাটিতে প্রথম টেস্ট জয় এবং ২০১৭ কার্ডিফে চ্যাম্পিয়ন্স ট্রফি জয়।',
    signatureMatchId: '2022-mount-maunganui-nz',
    standoutPlayerIds: ['ebadot-hossain', 'shakib-al-hasan', 'mahmudullah-riyad'],
  },
  {
    id: 'south-africa',
    code: 'SA',
    nameEn: 'South Africa',
    nameBn: 'দক্ষিণ আফ্রিকা',
    test: { played: 16, won: 0, lost: 14, other: 2 },
    odi: { played: 25, won: 6, lost: 19, other: 0 },
    t20i: { played: 9, won: 0, lost: 9, other: 0 },
    bilateralSeriesNoteEn: 'Historic 2-1 away ODI series win in South Africa (2022) & 2-1 home series win (2015).',
    bilateralSeriesNoteBn: '২০২২ সালে দক্ষিণ আফ্রিকার মাটিতে ২-১ ওয়ানডে সিরিজ জয় ও ২০১৫ সালে হোম সিরিজ জয়।',
    signatureWinEn: 'Centurion & Jo’burg 2022 series win plus 2019 World Cup win at The Oval (330/6).',
    signatureWinBn: '২০২২ সালে সেঞ্চুরিয়ন-জোহানেসবার্গে সিরিজ জয় ও ২০১৯ বিশ্বকাপে ওভালে স্মরণীয় জয়।',
    standoutPlayerIds: ['taskin-ahmed', 'shakib-al-hasan', 'tamim-iqbal'],
  },
  {
    id: 'west-indies',
    code: 'WI',
    nameEn: 'West Indies',
    nameBn: 'ওয়েস্ট ইন্ডিজ',
    test: { played: 22, won: 5, lost: 15, other: 2 },
    odi: { played: 47, won: 21, lost: 24, other: 2 },
    t20i: { played: 19, won: 8, lost: 9, other: 2 },
    bilateralSeriesNoteEn: 'Multiple away & home ODI series wins + 2009 away Test sweep & 2024 T20I sweep in WI.',
    bilateralSeriesNoteBn: 'দেশে ও বিদেশে একাধিক ওয়ানডে সিরিজ জয়, ২০০৯-এ ক্যারিবীয়ায় টেস্ট জয় ও ২০২৪ টি-টোয়েন্টি সুইপ।',
    signatureWinEn: '2009 first-ever away Test series win (2-0) & 2019 Taunton 322 World Cup chase.',
    signatureWinBn: '২০০৯ সালে বিদেশের মাটিতে প্রথম টেস্ট সিরিজ জয় এবং ২০১৯ বিশ্বকাপে টনটনে ৩২২ রান তাড়া।',
    standoutPlayerIds: ['shakib-al-hasan', 'tamim-iqbal', 'mehidy-hasan-miraz'],
  },
  {
    id: 'zimbabwe',
    code: 'ZIM',
    nameEn: 'Zimbabwe',
    nameBn: 'জিম্বাবুয়ে',
    test: { played: 18, won: 8, lost: 7, other: 3 },
    odi: { played: 81, won: 51, lost: 30, other: 0 },
    t20i: { played: 25, won: 17, lost: 8, other: 0 },
    bilateralSeriesNoteEn: 'Dominant 51 ODI wins and Bangladesh’s first-ever Test victory (Chattogram, 2005).',
    bilateralSeriesNoteBn: '৫১টি ওয়ানডে জয়ে একচ্ছত্র আধিপত্য এবং ২০০৫ সালে চট্টগ্রামে বাংলাদেশের প্রথম টেস্ট জয়।',
    signatureWinEn: 'January 2005 maiden Test win in Chattogram (Enamul Haque Jr 6/45).',
    signatureWinBn: '২০০৫ সালের জানুয়ারিতে চট্টগ্রামে বাংলাদেশের ইতিহাসের প্রথম টেস্ট জয়।',
    signatureMatchId: '2005-first-test-win',
    standoutPlayerIds: ['shakib-al-hasan', 'tamim-iqbal', 'mushfiqur-rahim'],
  },
  {
    id: 'afghanistan',
    code: 'AFG',
    nameEn: 'Afghanistan',
    nameBn: 'আফগানিস্তান',
    test: { played: 2, won: 1, lost: 1, other: 0 },
    odi: { played: 19, won: 11, lost: 8, other: 0 },
    t20i: { played: 12, won: 5, lost: 7, other: 0 },
    bilateralSeriesNoteEn: 'Home Test 546-run demolition (2023) & 2-0 T20I series sweep (2023).',
    bilateralSeriesNoteBn: '২০২৩ সালে ৫৪৬ রানে ঐতিহাসিক টেস্ট জয় ও ২-০ টি-টোয়েন্টি সিরিজ জয়।',
    signatureWinEn: '2023 Mirpur 546-run Test victory & 2019 World Cup Shakib 51 & 5/29.',
    signatureWinBn: '২০২৩ সালে মিরপুরে ৫৪৬ রানে টেস্ট জয় ও ২০১৯ বিশ্বকাপে সাকিবের ৫১ ও ৫/২৯।',
    standoutPlayerIds: ['shakib-al-hasan', 'najmul-hossain-shanto', 'taskin-ahmed'],
  },
];

// ---------------------------------------------------------------------------
// 4. Community Ballot: "Which Bangladesh Record Will NEVER Be Broken?"
// ---------------------------------------------------------------------------
export const UNBREAKABLE_RECORD_BALLOT: UnbreakableRecordBallotItem[] = [
  {
    id: 'shakib-mushfiq-359',
    figure: '359',
    format: 'Test',
    titleEn: 'Shakib & Mushfiq’s 359-Run 5th-Wicket Partnership',
    titleBn: 'সাকিব ও মুশফিকের ৩৫৯ রানের ৫ম উইকেট জুটি',
    holderEn: 'Shakib Al Hasan & Mushfiqur Rahim',
    holderBn: 'সাকিব আল হাসান ও মুশফিকুর রহিম',
    detailEn: 'Basin Reserve, Wellington vs New Zealand (2017)',
    detailBn: 'বেসিন রিজার্ভ, ওয়েলিংটন বনাম নিউজিল্যান্ড (২০১৭)',
    year: 2017,
    playerIds: ['shakib-al-hasan', 'mushfiqur-rahim'],
  },
  {
    id: 'shakib-allround-double',
    figure: '14,700+ R · 700+ W',
    format: 'ODI',
    titleEn: 'Shakib’s 14,700+ International Runs & 700+ Wickets Double',
    titleBn: 'সাকিবের ১৪,৭০০+ আন্তর্জাতিক রান ও ৭০০+ উইকেটের ডাবল',
    holderEn: 'Shakib Al Hasan',
    holderBn: 'সাকিব আল হাসান',
    detailEn: 'Only cricketer in history with 14,000+ runs and 700+ wickets',
    detailBn: 'বিশ্ব ইতিহাসে একমাত্র ক্রিকেটার হিসেবে ১৪,০০০+ রান ও ৭০০+ উইকেট',
    year: 2024,
    playerIds: ['shakib-al-hasan'],
  },
  {
    id: 'ban-546-test-win',
    figure: '546 runs',
    format: 'Test',
    titleEn: '546-Run Test Victory vs Afghanistan',
    titleBn: 'আফগানিস্তানের বিপক্ষে ৫৪৬ রানে টেস্ট জয়',
    holderEn: 'Bangladesh Test XI',
    holderBn: 'বাংলাদেশ টেস্ট দল',
    detailEn: 'Largest Test win by runs in the 21st century (Mirpur, 2023)',
    detailBn: 'একবিংশ শতাব্দীতে রানের ব্যবধানে সবচেয়ে বড় টেস্ট জয় (মিরপুর, ২০২৩)',
    year: 2023,
    playerIds: ['najmul-hossain-shanto', 'taskin-ahmed'],
  },
  {
    id: 'mushfiq-60-ball-odi-100',
    figure: '60 balls',
    format: 'ODI',
    titleEn: 'Mushfiqur Rahim’s 60-Ball ODI Century',
    titleBn: 'মুশফিকুর রহিমের ৬০ বলে দ্রুততম ওয়ানডে সেঞ্চুরি',
    holderEn: 'Mushfiqur Rahim',
    holderBn: 'মুশফিকুর রহিম',
    detailEn: 'Unbeaten 100* vs Ireland at Sylhet (2023)',
    detailBn: 'সিলেটে আয়ারল্যান্ডের বিপক্ষে অপরাজিত ১০০* (২০২৩)',
    year: 2023,
    playerIds: ['mushfiqur-rahim'],
  },
  {
    id: 'taijul-8-for-39',
    figure: '8/39',
    format: 'Test',
    titleEn: 'Taijul Islam’s 8/39 in a Test Innings',
    titleBn: 'টেস্ট ইনিংসে তাইজুল ইসলামের ৮/৩৯',
    holderEn: 'Taijul Islam',
    holderBn: 'তাইজুল ইসলাম',
    detailEn: 'Best Test innings bowling by a Bangladeshi (Mirpur, 2014)',
    detailBn: 'টেস্টে বাংলাদেশের সেরা বোলিং (মিরপুর, ২০১৪)',
    year: 2014,
    playerIds: ['taijul-islam'],
  },
  {
    id: 'mustafizur-6-for-10',
    figure: '6/10',
    format: 'T20I',
    titleEn: 'Mustafizur Rahman’s 6/10 in T20Is',
    titleBn: 'টি-টোয়েন্টিতে মুস্তাফিজুর রহমানের ৬/১০',
    holderEn: 'Mustafizur Rahman',
    holderBn: 'মুস্তাফিজুর রহমান',
    detailEn: 'Only 6-wicket T20I haul by a Bangladeshi bowler (2024)',
    detailBn: 'বাংলাদেশের প্রথম ও একমাত্র ৬ উইকেট টি-টোয়েন্টি স্পেল (২০২৪)',
    year: 2024,
    playerIds: ['mustafizur-rahman'],
  },
  {
    id: 'nidahas-215-chase',
    figure: '215/5',
    format: 'T20I',
    titleEn: '215-Run T20I Chase vs Sri Lanka in Colombo',
    titleBn: 'কলম্বোতে শ্রীলঙ্কার বিপক্ষে ২১৫ রান তাড়া করে জয়',
    holderEn: 'Bangladesh XI (Mushfiqur 72* off 35)',
    holderBn: 'বাংলাদেশ (মুশফিকুর ৩৫ বলে ৭২*)',
    detailEn: 'Nidahas Trophy thriller at R. Premadasa Stadium (2018)',
    detailBn: 'নিদাহাস ট্রফি রোমাঞ্চ, আর. প্রেমাদাসা স্টেডিয়াম (২০১৮)',
    year: 2018,
    playerIds: ['mushfiqur-rahim', 'litton-das'],
  },
  {
    id: 'fargana-maiden-women-odi-100',
    figure: '107',
    format: 'Women',
    titleEn: 'Fargana Hoque’s Historic Maiden Women’s ODI Century',
    titleBn: 'ফারজানা হকের ঐতিহাসিক প্রথম নারী ওয়ানডে সেঞ্চুরি',
    holderEn: 'Fargana Hoque Pinky',
    holderBn: 'ফারজানা হক পিংকি',
    detailEn: 'First-ever Bangladesh Women’s ODI 100 vs India (Mirpur, 2023)',
    detailBn: 'ভারতের বিপক্ষে বাংলাদেশের প্রথম নারী ওয়ানডে সেঞ্চুরি (মিরপুর, ২০২৩)',
    year: 2023,
    playerIds: ['fargana-hoque'],
  },
];

// ---------------------------------------------------------------------------
// 5. Auto-Computed Active Tigers Milestone Watch Radar (Live from Player DB)
// ---------------------------------------------------------------------------
const RUN_THRESHOLDS = [1000, 2000, 3000, 4000, 5000, 6000, 7000, 8000, 9000, 10000, 15000, 16000, 17000];
const WICKET_THRESHOLDS = [50, 100, 150, 200, 250, 300, 350, 400, 500, 750];
const MATCH_THRESHOLDS = [50, 100, 150, 200, 250, 300, 400, 500];
const HUNDRED_THRESHOLDS = [5, 10, 15, 20, 25, 30];

function findApproachingMilestone(current: number, thresholds: number[]): { target: number; remaining: number; pct: number } | null {
  if (current <= 0) return null;
  for (const target of thresholds) {
    if (current < target) {
      const pct = Math.round((current / target) * 100);
      if (pct >= 74) {
        return { target, remaining: target - current, pct };
      }
      return null;
    }
  }
  return null;
}

export function computeActiveMilestoneWatch(players: Player[]): ActiveMilestoneWatchItem[] {
  const candidates: ActiveMilestoneWatchItem[] = [];

  for (const player of players) {
    const division = getPlayerDivision(player);
    if (division === 'domestic') continue;
    if (!Array.isArray(player.eraTags) || !player.eraTags.includes('2020s')) continue;

    const formats: Array<{ label: 'Test' | 'ODI' | 'T20I'; key: 'test' | 'odi' | 't20i' }> = [
      { label: 'Test', key: 'test' },
      { label: 'ODI', key: 'odi' },
      { label: 'T20I', key: 't20i' },
    ];

    let totalMatches = 0;
    let totalRuns = 0;
    let totalWickets = 0;
    let totalHundreds = 0;

    for (const fmt of formats) {
      const s = player.statsSummary?.[fmt.key];
      if (!s) continue;
      totalMatches += s.matches || 0;
      totalRuns += s.runs || 0;
      totalWickets += s.wickets || 0;
      totalHundreds += s.hundreds || 0;

      const runHit = findApproachingMilestone(s.runs || 0, RUN_THRESHOLDS);
      if (runHit) {
        candidates.push({
          id: `${player.id}-${fmt.key}-runs-${runHit.target}`,
          player,
          format: fmt.label,
          metric: 'runs',
          current: s.runs || 0,
          target: runHit.target,
          remaining: runHit.remaining,
          progressPct: runHit.pct,
        });
      }

      const wktHit = findApproachingMilestone(s.wickets || 0, WICKET_THRESHOLDS);
      if (wktHit) {
        candidates.push({
          id: `${player.id}-${fmt.key}-wickets-${wktHit.target}`,
          player,
          format: fmt.label,
          metric: 'wickets',
          current: s.wickets || 0,
          target: wktHit.target,
          remaining: wktHit.remaining,
          progressPct: wktHit.pct,
        });
      }

      const matchHit = findApproachingMilestone(s.matches || 0, MATCH_THRESHOLDS);
      if (matchHit && matchHit.target >= 50) {
        candidates.push({
          id: `${player.id}-${fmt.key}-matches-${matchHit.target}`,
          player,
          format: fmt.label,
          metric: 'matches',
          current: s.matches || 0,
          target: matchHit.target,
          remaining: matchHit.remaining,
          progressPct: matchHit.pct,
        });
      }

      const tonHit = findApproachingMilestone(s.hundreds || 0, HUNDRED_THRESHOLDS);
      if (tonHit && tonHit.remaining <= 3) {
        candidates.push({
          id: `${player.id}-${fmt.key}-hundreds-${tonHit.target}`,
          player,
          format: fmt.label,
          metric: 'hundreds',
          current: s.hundreds || 0,
          target: tonHit.target,
          remaining: tonHit.remaining,
          progressPct: tonHit.pct,
        });
      }
    }

    // Combined International Milestones
    const intlRuns = findApproachingMilestone(totalRuns, [5000, 10000, 15000, 16000, 17000]);
    if (intlRuns) {
      candidates.push({
        id: `${player.id}-intl-runs-${intlRuns.target}`,
        player,
        format: 'International',
        metric: 'runs',
        current: totalRuns,
        target: intlRuns.target,
        remaining: intlRuns.remaining,
        progressPct: intlRuns.pct,
      });
    }
    const intlWkts = findApproachingMilestone(totalWickets, [150, 200, 250, 300, 350, 400, 500, 750]);
    if (intlWkts) {
      candidates.push({
        id: `${player.id}-intl-wickets-${intlWkts.target}`,
        player,
        format: 'International',
        metric: 'wickets',
        current: totalWickets,
        target: intlWkts.target,
        remaining: intlWkts.remaining,
        progressPct: intlWkts.pct,
      });
    }
    const intlMatches = findApproachingMilestone(totalMatches, [100, 200, 300, 400, 500]);
    if (intlMatches) {
      candidates.push({
        id: `${player.id}-intl-matches-${intlMatches.target}`,
        player,
        format: 'International',
        metric: 'matches',
        current: totalMatches,
        target: intlMatches.target,
        remaining: intlMatches.remaining,
        progressPct: intlMatches.pct,
      });
    }
    const intlTons = findApproachingMilestone(totalHundreds, [10, 15, 20, 25, 30]);
    if (intlTons && intlTons.remaining <= 3) {
      candidates.push({
        id: `${player.id}-intl-hundreds-${intlTons.target}`,
        player,
        format: 'International',
        metric: 'hundreds',
        current: totalHundreds,
        target: intlTons.target,
        remaining: intlTons.remaining,
        progressPct: intlTons.pct,
      });
    }
  }

  // Keep top 2 most imminent milestones per player so the radar showcases a diverse squad
  const sorted = candidates.sort(
    (a, b) => b.progressPct - a.progressPct || a.remaining - b.remaining
  );
  const perPlayerCount = new Map<string, number>();
  const diverse: ActiveMilestoneWatchItem[] = [];
  for (const item of sorted) {
    const c = perPlayerCount.get(item.player.id) || 0;
    if (c >= 2) continue;
    perPlayerCount.set(item.player.id, c + 1);
    diverse.push(item);
    if (diverse.length >= 16) break;
  }

  return diverse;
}
