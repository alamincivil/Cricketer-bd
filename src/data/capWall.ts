export type CapFormatKey = 'men-test' | 'men-odi' | 'men-t20i' | 'women-odi' | 'women-t20i';

export interface CapFormatMeta {
  key: CapFormatKey;
  division: 'men' | 'women';
  format: 'Test' | 'ODI' | 'T20I';
  labelEn: string;
  labelBn: string;
  shortLabelEn: string;
  shortLabelBn: string;
  inauguralDate: string;
  inauguralMatchEn: string;
  inauguralMatchBn: string;
  inauguralVenueEn: string;
  inauguralVenueBn: string;
  totalCapsAwarded: number;
  accentHex: string;
}

export interface CapWallEntry {
  id: string;
  formatKey: CapFormatKey;
  capNumber: number;
  playerId?: string;
  nameEn: string;
  nameBn: string;
  debutDate: string;
  opponentEn: string;
  opponentBn: string;
  venueEn: string;
  venueBn: string;
  decade: '1980s' | '1990s' | '2000s' | '2010s' | '2020s';
  inaugural?: boolean;
  debutHighlightEn?: string;
  debutHighlightBn?: string;
}

export const CAP_FORMAT_META: Record<CapFormatKey, CapFormatMeta> = {
  'men-test': {
    key: 'men-test',
    division: 'men',
    format: 'Test',
    labelEn: "Men's Test Caps",
    labelBn: 'পুরুষ টেস্ট ক্যাপ',
    shortLabelEn: 'Test Cap',
    shortLabelBn: 'টেস্ট ক্যাপ',
    inauguralDate: '2000-11-10',
    inauguralMatchEn: 'vs India · Inaugural Test Match',
    inauguralMatchBn: 'বনাম ভারত · অভিষেক টেস্ট ম্যাচ',
    inauguralVenueEn: 'Bangabandhu National Stadium, Dhaka',
    inauguralVenueBn: 'বঙ্গবন্ধু জাতীয় স্টেডিয়াম, ঢাকা',
    totalCapsAwarded: 106,
    accentHex: '#006A4E',
  },
  'men-odi': {
    key: 'men-odi',
    division: 'men',
    format: 'ODI',
    labelEn: "Men's ODI Caps",
    labelBn: 'পুরুষ ওয়ানডে ক্যাপ',
    shortLabelEn: 'ODI Cap',
    shortLabelBn: 'ওয়ানডে ক্যাপ',
    inauguralDate: '1986-03-31',
    inauguralMatchEn: 'vs Pakistan · Asia Cup Debut',
    inauguralMatchBn: 'বনাম পাকিস্তান · এশিয়া কাপ অভিষেক',
    inauguralVenueEn: 'Tyronne Fernando Stadium, Moratuwa',
    inauguralVenueBn: 'মোরাতুয়া স্টেডিয়াম, শ্রীলঙ্কা',
    totalCapsAwarded: 150,
    accentHex: '#059669',
  },
  'men-t20i': {
    key: 'men-t20i',
    division: 'men',
    format: 'T20I',
    labelEn: "Men's T20I Caps",
    labelBn: 'পুরুষ টি-টোয়েন্টি ক্যাপ',
    shortLabelEn: 'T20I Cap',
    shortLabelBn: 'টি-টোয়েন্টি ক্যাপ',
    inauguralDate: '2006-11-28',
    inauguralMatchEn: 'vs Zimbabwe · First Men’s T20I',
    inauguralMatchBn: 'বনাম জিম্বাবুয়ে · প্রথম টি-টোয়েন্টি',
    inauguralVenueEn: 'Khulna Divisional Stadium',
    inauguralVenueBn: 'খুলনা বিভাগীয় স্টেডিয়াম',
    totalCapsAwarded: 89,
    accentHex: '#D97706',
  },
  'women-odi': {
    key: 'women-odi',
    division: 'women',
    format: 'ODI',
    labelEn: "Women's ODI Caps",
    labelBn: 'নারী ওয়ানডে ক্যাপ',
    shortLabelEn: 'WODI Cap',
    shortLabelBn: 'নারী ওয়ানডে ক্যাপ',
    inauguralDate: '2011-11-26',
    inauguralMatchEn: 'vs Ireland · Maiden Women’s ODI Victory',
    inauguralMatchBn: 'বনাম আয়ারল্যান্ড · অভিষেক নারী ওয়ানডে জয়',
    inauguralVenueEn: 'BKSP No. 3 Ground, Savar',
    inauguralVenueBn: 'বিকেএসপি ৩ নম্বর মাঠ, সাভার',
    totalCapsAwarded: 42,
    accentHex: '#E11D48',
  },
  'women-t20i': {
    key: 'women-t20i',
    division: 'women',
    format: 'T20I',
    labelEn: "Women's T20I Caps",
    labelBn: 'নারী টি-টোয়েন্টি ক্যাপ',
    shortLabelEn: 'WT20I Cap',
    shortLabelBn: 'নারী টি-টোয়েন্টি ক্যাপ',
    inauguralDate: '2012-08-28',
    inauguralMatchEn: 'vs Ireland · First Women’s T20I Win',
    inauguralMatchBn: 'বনাম আয়ারল্যান্ড · প্রথম নারী টি-টোয়েন্টি জয়',
    inauguralVenueEn: 'Clontarf Cricket Club, Dublin',
    inauguralVenueBn: 'ক্লনটার্ফ ক্রিকেট ক্লাব, ডাবলিন',
    totalCapsAwarded: 42,
    accentHex: '#BE123C',
  },
};

export const CAP_FORMAT_ORDER: CapFormatKey[] = [
  'men-test',
  'men-odi',
  'men-t20i',
  'women-odi',
  'women-t20i',
];

function makeEntry(
  formatKey: CapFormatKey,
  capNumber: number,
  nameEn: string,
  nameBn: string,
  debutDate: string,
  opponentEn: string,
  opponentBn: string,
  venueEn: string,
  venueBn: string,
  options?: {
    playerId?: string;
    inaugural?: boolean;
    debutHighlightEn?: string;
    debutHighlightBn?: string;
  }
): CapWallEntry {
  const year = Number(debutDate.slice(0, 4)) || 2000;
  const decade: CapWallEntry['decade'] =
    year < 1990
      ? '1980s'
      : year < 2000
        ? '1990s'
        : year < 2010
          ? '2000s'
          : year < 2020
            ? '2010s'
            : '2020s';

  return {
    id: `${formatKey}-${capNumber}`,
    formatKey,
    capNumber,
    playerId: options?.playerId,
    nameEn,
    nameBn,
    debutDate,
    opponentEn,
    opponentBn,
    venueEn,
    venueBn,
    decade,
    inaugural: options?.inaugural,
    debutHighlightEn: options?.debutHighlightEn,
    debutHighlightBn: options?.debutHighlightBn,
  };
}

// ============================================================================
// Official Chronological Cap Ledger (Authentic BCB / ICC Debut Numbers)
// ============================================================================

export const CAP_WALL_ENTRIES: CapWallEntry[] = [
  // --------------------------------------------------------------------------
  // 1. MEN'S TEST CAPS (Inaugural XI + Landmark Caps through 2024–25)
  // --------------------------------------------------------------------------
  makeEntry('men-test', 1, 'Akram Khan', 'আকরাম খান', '2000-11-10', 'India', 'ভারত', 'Bangabandhu Stadium, Dhaka', 'বঙ্গবন্ধু স্টেডিয়াম, ঢাকা', {
    playerId: 'akram-khan',
    inaugural: true,
    debutHighlightEn: '1997 ICC Trophy-winning captain and Bangladesh’s Test Cap #1.',
    debutHighlightBn: '১৯৯৭ আইসিসি ট্রফি জয়ী অধিনায়ক ও বাংলাদেশের টেস্ট ক্যাপ #১।',
  }),
  makeEntry('men-test', 2, 'Al Sahariar', 'আল শাহরিয়ার', '2000-11-10', 'India', 'ভারত', 'Bangabandhu Stadium, Dhaka', 'বঙ্গবন্ধু স্টেডিয়াম, ঢাকা', {
    playerId: 'al-sahariar',
    inaugural: true,
  }),
  makeEntry('men-test', 3, 'Aminul Islam Bulbul', 'আমিনুল ইসলাম বুলবুল', '2000-11-10', 'India', 'ভারত', 'Bangabandhu Stadium, Dhaka', 'বঙ্গবন্ধু স্টেডিয়াম, ঢাকা', {
    playerId: 'aminul-islam',
    inaugural: true,
    debutHighlightEn: 'Scored 145 on debut — Bangladesh’s historic maiden Test century.',
    debutHighlightBn: 'অভিষেক টেস্টেই ১৪৫ রান—বাংলাদেশের প্রথম টেস্ট সেঞ্চুরিয়ান।',
  }),
  makeEntry('men-test', 4, 'Habibul Bashar', 'হাবিবুল বাশার', '2000-11-10', 'India', 'ভারত', 'Bangabandhu Stadium, Dhaka', 'বঙ্গবন্ধু স্টেডিয়াম, ঢাকা', {
    playerId: 'habibul-bashar',
    inaugural: true,
    debutHighlightEn: 'Hit 71 on Test debut and later led Bangladesh to their first Test win.',
    debutHighlightBn: 'অভিষেকে ৭১ রান ও পরে বাংলাদেশের প্রথম টেস্ট জয়ী অধিনায়ক।',
  }),
  makeEntry('men-test', 5, 'Hasibul Hossain', 'হাসিবুল হোসেন', '2000-11-10', 'India', 'ভারত', 'Bangabandhu Stadium, Dhaka', 'বঙ্গবন্ধু স্টেডিয়াম, ঢাকা', {
    playerId: 'hasibul-hossain',
    inaugural: true,
    debutHighlightEn: 'Bowled Bangladesh’s very first delivery in Test cricket.',
    debutHighlightBn: 'টেস্ট ক্রিকেটে বাংলাদেশের ইতিহাসের প্রথম বলটি করেন।',
  }),
  makeEntry('men-test', 6, 'Khaled Mashud Pilot', 'খালেদ মাসুদ পাইলট', '2000-11-10', 'India', 'ভারত', 'Bangabandhu Stadium, Dhaka', 'বঙ্গবন্ধু স্টেডিয়াম, ঢাকা', {
    playerId: 'khaled-mashud',
    inaugural: true,
    debutHighlightEn: 'Inaugural Test wicketkeeper and fearless lower-order fighter.',
    debutHighlightBn: 'বাংলাদেশের প্রথম টেস্ট উইকেটকিপার ও নির্ভরযোগ্য ফিনিশার।',
  }),
  makeEntry('men-test', 7, 'Mehrab Hossain', 'মেহরাব হোসেন', '2000-11-10', 'India', 'ভারত', 'Bangabandhu Stadium, Dhaka', 'বঙ্গবন্ধু স্টেডিয়াম, ঢাকা', {
    playerId: 'mehrab-hossain',
    inaugural: true,
  }),
  makeEntry('men-test', 8, 'Mohammad Rafique', 'মোহাম্মদ রফিক', '2000-11-10', 'India', 'ভারত', 'Bangabandhu Stadium, Dhaka', 'বঙ্গবন্ধু স্টেডিয়াম, ঢাকা', {
    playerId: 'mohammad-rafique',
    inaugural: true,
    debutHighlightEn: 'First Bangladeshi bowler to reach 100 Test wickets.',
    debutHighlightBn: 'টেস্ট ক্রিকেটে বাংলাদেশের প্রথম ১০০ উইকেটশিকারী।',
  }),
  makeEntry('men-test', 9, 'Naimur Rahman Durjoy', 'নাঈমুর রহমান দুর্জয়', '2000-11-10', 'India', 'ভারত', 'Bangabandhu Stadium, Dhaka', 'বঙ্গবন্ধু স্টেডিয়াম, ঢাকা', {
    playerId: 'naimur-rahman',
    inaugural: true,
    debutHighlightEn: 'Inaugural Test captain who claimed 6/132 on debut against India.',
    debutHighlightBn: 'অভিষেক টেস্ট অধিনায়ক এবং ভারতের বিপক্ষে ৬/১৩২ শিকারী।',
  }),
  makeEntry('men-test', 10, 'Ranjan Das', 'রঞ্জন দাস', '2000-11-10', 'India', 'ভারত', 'Bangabandhu Stadium, Dhaka', 'বঙ্গবন্ধু স্টেডিয়াম, ঢাকা', {
    inaugural: true,
  }),
  makeEntry('men-test', 11, 'Shahriar Hossain', 'শাহরিয়ার হোসেন', '2000-11-10', 'India', 'ভারত', 'Bangabandhu Stadium, Dhaka', 'বঙ্গবন্ধু স্টেডিয়াম, ঢাকা', {
    inaugural: true,
    debutHighlightEn: 'Faced Bangladesh’s very first ball in Test cricket.',
    debutHighlightBn: 'টেস্ট ক্রিকেটে বাংলাদেশের প্রথম বলটি মোকাবিলা করেন।',
  }),
  makeEntry('men-test', 12, 'Javed Omar', 'জাভেদ ওমর', '2001-04-19', 'Zimbabwe', 'জিম্বাবুয়ে', 'Queens Sports Club, Bulawayo', 'বুলাওয়ে, জিম্বাবুয়ে', {
    playerId: 'javed-omar',
    debutHighlightEn: 'Carried his bat for 85* on Test debut in Bulawayo.',
    debutHighlightBn: 'অভিষেক টেস্টেই ৮৫* রানে অপরাজিত থেকে ইনিংস শেষ করেন।',
  }),
  makeEntry('men-test', 13, 'Manjural Islam', 'মঞ্জুরুল ইসলাম', '2001-04-19', 'Zimbabwe', 'জিম্বাবুয়ে', 'Queens Sports Club, Bulawayo', 'বুলাওয়ে, জিম্বাবুয়ে', {
    playerId: 'manjural-islam',
    debutHighlightEn: 'Claimed 6/81 on Test debut — best figures by a Bangladeshi pacer at the time.',
    debutHighlightBn: 'অভিষেক টেস্টে ৬/৮১ উইকেট নিয়ে ঝড় তোলেন।',
  }),
  makeEntry('men-test', 14, 'Mohammad Sharif', 'মোহাম্মদ শরীফ', '2001-04-19', 'Zimbabwe', 'জিম্বাবুয়ে', 'Queens Sports Club, Bulawayo', 'বুলাওয়ে, জিম্বাবুয়ে', {
    playerId: 'mohammad-sharif',
  }),
  makeEntry('men-test', 15, 'Mushfiqur Rahman', 'মুশফিকুর রহমান', '2001-04-19', 'Zimbabwe', 'জিম্বাবুয়ে', 'Queens Sports Club, Bulawayo', 'বুলাওয়ে, জিম্বাবুয়ে', {
    playerId: 'mushfiqur-rahman',
  }),
  makeEntry('men-test', 16, 'Enamul Haque Moni', 'এনামুল হক মনি', '2001-04-26', 'Zimbabwe', 'জিম্বাবুয়ে', 'Harare Sports Club', 'হারারে স্পোর্টস ক্লাব', {
    playerId: 'enamul-haque-moni',
  }),
  makeEntry('men-test', 19, 'Mohammad Ashraful', 'মোহাম্মদ আশরাফুল', '2001-09-06', 'Sri Lanka', 'শ্রীলঙ্কা', 'SSC, Colombo', 'এসএসসি, কলম্বো', {
    playerId: 'mohammad-ashraful',
    debutHighlightEn: 'Scored 114 at age 17 years 61 days — still the youngest Test centurion in history.',
    debutHighlightBn: '১৭ বছর ৬১ দিন বয়সে ১১৪ রান—বিশ্ব ক্রিকেটের কনিষ্ঠতম টেস্ট সেঞ্চুরিয়ান।',
  }),
  makeEntry('men-test', 20, 'Khaled Mahmud Sujon', 'খালেদ মাহমুদ সুজন', '2001-09-06', 'Sri Lanka', 'শ্রীলঙ্কা', 'SSC, Colombo', 'এসএসসি, কলম্বো', {
    playerId: 'khaled-mahmud',
  }),
  makeEntry('men-test', 21, 'Mashrafe Mortaza', 'মাশরাফি বিন মুর্তজা', '2001-11-08', 'Zimbabwe', 'জিম্বাবুয়ে', 'Bangabandhu Stadium, Dhaka', 'বঙ্গবন্ধু স্টেডিয়াম, ঢাকা', {
    playerId: 'mashrafe-mortaza',
    debutHighlightEn: 'Took 4/106 on debut straight out of U19 cricket — the Narail Express arrives.',
    debutHighlightBn: 'অভিষেক টেস্টে ৪/১০৬—নড়াইল এক্সপ্রেসের আন্তর্জাতিক আগমন।',
  }),
  makeEntry('men-test', 22, 'Sanwar Hossain', 'সানোয়ার হোসেন', '2001-11-08', 'Zimbabwe', 'জিম্বাবুয়ে', 'Bangabandhu Stadium, Dhaka', 'বঙ্গবন্ধু স্টেডিয়াম, ঢাকা', {
    playerId: 'sanwar-hossain',
  }),
  makeEntry('men-test', 23, 'Fahim Muntasir', 'ফাহিম মুনতাসির', '2002-01-09', 'Pakistan', 'পাকিস্তান', 'Bangabandhu Stadium, Dhaka', 'বঙ্গবন্ধু স্টেডিয়াম, ঢাকা', {
    playerId: 'fahim-muntasir',
  }),
  makeEntry('men-test', 24, 'Alamgir Kabir', 'আলমগীর কবির', '2002-07-21', 'Sri Lanka', 'শ্রীলঙ্কা', 'P. Sara Oval, Colombo', 'কলম্বো, শ্রীলঙ্কা', {
    playerId: 'alamgir-kabir',
  }),
  makeEntry('men-test', 25, 'Ehsanul Haque', 'এহসানুল হক', '2002-07-21', 'Sri Lanka', 'শ্রীলঙ্কা', 'P. Sara Oval, Colombo', 'কলম্বো, শ্রীলঙ্কা', {
    playerId: 'ehsanul-haque',
  }),
  makeEntry('men-test', 26, 'Hannan Sarkar', 'হান্নান সরকার', '2002-07-21', 'Sri Lanka', 'শ্রীলঙ্কা', 'P. Sara Oval, Colombo', 'কলম্বো, শ্রীলঙ্কা', {
    playerId: 'hannan-sarkar',
  }),
  makeEntry('men-test', 28, 'Tushar Imran', 'তুষার ইমরান', '2002-07-28', 'Sri Lanka', 'শ্রীলঙ্কা', 'SSC, Colombo', 'এসএসসি, কলম্বো', {
    playerId: 'tushar-imran',
  }),
  makeEntry('men-test', 29, 'Alok Kapali', 'অলোক কাপালি', '2002-07-28', 'Sri Lanka', 'শ্রীলঙ্কা', 'SSC, Colombo', 'এসএসসি, কলম্বো', {
    playerId: 'alok-kapali',
    debutHighlightEn: 'Later became the first Bangladeshi bowler to take a Test hat-trick (2003).',
    debutHighlightBn: '২০০৩ সালে বাংলাদেশের প্রথম টেস্ট হ্যাটট্রিক শিকারী।',
  }),
  makeEntry('men-test', 30, 'Tapash Baisya', 'তাপস বৈশ্য', '2002-07-28', 'Sri Lanka', 'শ্রীলঙ্কা', 'SSC, Colombo', 'এসএসসি, কলম্বো', {
    playerId: 'tapash-baisya',
  }),
  makeEntry('men-test', 31, 'Mohammad Salim', 'মোহাম্মদ সেলিম', '2003-04-24', 'South Africa', 'দক্ষিণ আফ্রিকা', 'MA Aziz Stadium, Chattogram', 'এমএ আজিজ স্টেডিয়াম, চট্টগ্রাম', {
    playerId: 'mohammad-salim',
  }),
  makeEntry('men-test', 33, 'Rajin Saleh', 'রাজিন সালেহ', '2003-08-20', 'Pakistan', 'পাকিস্তান', 'National Stadium, Karachi', 'করাচি, পাকিস্তান', {
    playerId: 'rajin-saleh',
  }),
  makeEntry('men-test', 34, 'Enamul Haque Jr', 'এনামুল হক জুনিয়র', '2003-10-21', 'England', 'ইংল্যান্ড', 'Bangabandhu Stadium, Dhaka', 'বঙ্গবন্ধু স্টেডিয়াম, ঢাকা', {
    playerId: 'enamul-haque-jr',
    debutHighlightEn: 'Match-winner of Bangladesh’s historic first Test victory (Chattogram 2005).',
    debutHighlightBn: '২০০৫ চট্টগ্রামে বাংলাদেশের প্রথম টেস্ট জয়ের নায়ক।',
  }),
  makeEntry('men-test', 38, 'Aftab Ahmed', 'আফতাব আহমেদ', '2004-10-19', 'New Zealand', 'নিউজিল্যান্ড', 'Bangabandhu Stadium, Dhaka', 'বঙ্গবন্ধু স্টেডিয়াম, ঢাকা', {
    playerId: 'aftab-ahmed',
  }),
  makeEntry('men-test', 39, 'Nafees Iqbal', 'নাফিস ইকবাল', '2004-10-19', 'New Zealand', 'নিউজিল্যান্ড', 'Bangabandhu Stadium, Dhaka', 'বঙ্গবন্ধু স্টেডিয়াম, ঢাকা', {
    playerId: 'nafees-iqbal',
  }),
  makeEntry('men-test', 40, 'Nazmul Hossain', 'নাজমুল হোসেন', '2004-12-10', 'India', 'ভারত', 'Bangabandhu Stadium, Dhaka', 'বঙ্গবন্ধু স্টেডিয়াম, ঢাকা', {
    playerId: 'nazmul-hossain',
  }),
  makeEntry('men-test', 41, 'Mushfiqur Rahim', 'মুশফিকুর রহিম', '2005-05-26', 'England', 'ইংল্যান্ড', "Lord's, London", 'লর্ডস, লন্ডন', {
    playerId: 'mushfiqur-rahim',
    debutHighlightEn: 'Debuted at Lord’s as an 18-year-old — now Bangladesh’s all-time Test runs leader.',
    debutHighlightBn: '১৮ বছর বয়সে লর্ডসে অভিষেক—বাংলাদেশের সর্বকালের সর্বোচ্চ টেস্ট রানসংগ্রাহক।',
  }),
  makeEntry('men-test', 42, 'Shahadat Hossain', 'শাহাদাত হোসেন', '2005-05-26', 'England', 'ইংল্যান্ড', "Lord's, London", 'লর্ডস, লন্ডন', {
    playerId: 'shahadat-hossain',
  }),
  makeEntry('men-test', 43, 'Shahriar Nafees', 'শাহরিয়ার নাফীস', '2005-09-12', 'Sri Lanka', 'শ্রীলঙ্কা', 'R. Premadasa, Colombo', 'কলম্বো, শ্রীলঙ্কা', {
    playerId: 'shariar-nafees',
  }),
  makeEntry('men-test', 44, 'Syed Rasel', 'সৈয়দ রাসেল', '2005-09-12', 'Sri Lanka', 'শ্রীলঙ্কা', 'R. Premadasa, Colombo', 'কলম্বো, শ্রীলঙ্কা', {
    playerId: 'syed-rasel',
  }),
  makeEntry('men-test', 45, 'Abdur Razzak', 'আব্দুর রাজ্জাক', '2006-04-16', 'Australia', 'অস্ট্রেলিয়া', 'Chattogram Divisional Stadium', 'চট্টগ্রাম স্টেডিয়াম', {
    playerId: 'abdur-razzak',
  }),
  makeEntry('men-test', 46, 'Shakib Al Hasan', 'সাকিব আল হাসান', '2007-05-18', 'India', 'ভারত', 'Zahur Ahmed Chowdhury, Chattogram', 'জহুর আহমেদ চৌধুরী, চট্টগ্রাম', {
    playerId: 'shakib-al-hasan',
    debutHighlightEn: 'Went on to become Bangladesh’s greatest Test all-rounder (4,600+ runs, 240+ wickets).',
    debutHighlightBn: 'বাংলাদেশের সর্বকালের সেরা টেস্ট অলরাউন্ডার (৪,৬০০+ রান ও ২৪০+ উইকেট)।',
  }),
  makeEntry('men-test', 50, 'Tamim Iqbal', 'তামিম ইকবাল', '2008-01-04', 'New Zealand', 'নিউজিল্যান্ড', 'University Oval, Dunedin', 'ডানেডিন, নিউজিল্যান্ড', {
    playerId: 'tamim-iqbal',
    debutHighlightEn: 'Struck 53 and 84 on debut in Dunedin — later scored back-to-back tons in England.',
    debutHighlightBn: 'ডানেডিনে অভিষেকেই ৫৩ ও ৮৪ রান—পরে লর্ডস ও ওল্ড ট্র্যাফোর্ডে সেঞ্চুরি।',
  }),
  makeEntry('men-test', 52, 'Roqibul Hassan', 'রকিবুল হাসান', '2008-02-22', 'South Africa', 'দক্ষিণ আফ্রিকা', 'Sher-e-Bangla, Mirpur', 'শেরেবাংলা, মিরপুর', {
    playerId: 'roqibul-hassan',
  }),
  makeEntry('men-test', 53, 'Naeem Islam', 'নাঈম ইসলাম', '2008-10-17', 'New Zealand', 'নিউজিল্যান্ড', 'Zahur Ahmed Chowdhury, Chattogram', 'জহুর আহমেদ চৌধুরী, চট্টগ্রাম', {
    playerId: 'naeem-islam',
  }),
  makeEntry('men-test', 55, 'Mahmudullah', 'মাহমুদউল্লাহ রিয়াদ', '2009-07-09', 'West Indies', 'ওয়েস্ট ইন্ডিজ', 'Arnos Vale, Kingstown', 'কিংসটাউন, ওয়েস্ট ইন্ডিজ', {
    playerId: 'mahmudullah-riyad',
    debutHighlightEn: 'Claimed 5/51 on Test debut to seal Bangladesh’s first-ever away Test series win.',
    debutHighlightBn: 'অভিষেক টেস্টেই ৫/৫১—বিদেশে বাংলাদেশের প্রথম টেস্ট সিরিজ জয়ের নায়ক।',
  }),
  makeEntry('men-test', 56, 'Rubel Hossain', 'রুবেল হোসেন', '2009-07-09', 'West Indies', 'ওয়েস্ট ইন্ডিজ', 'Arnos Vale, Kingstown', 'কিংসটাউন, ওয়েস্ট ইন্ডিজ', {
    playerId: 'rubel-hossain',
  }),
  makeEntry('men-test', 57, 'Shafiul Islam', 'শফিউল ইসলাম', '2010-01-17', 'India', 'ভারত', 'Zahur Ahmed Chowdhury, Chattogram', 'জহুর আহমেদ চৌধুরী, চট্টগ্রাম', {
    playerId: 'shafiul-islam',
  }),
  makeEntry('men-test', 60, 'Suhrawadi Shuvo', 'সোহরাওয়ার্দী শুভ', '2011-10-21', 'West Indies', 'ওয়েস্ট ইন্ডিজ', 'Zahur Ahmed Chowdhury, Chattogram', 'জহুর আহমেদ চৌধুরী, চট্টগ্রাম', {
    playerId: 'suhrawadi-shuvo',
  }),
  makeEntry('men-test', 61, 'Elias Sunny', 'ইলিয়াস সানি', '2011-10-21', 'West Indies', 'ওয়েস্ট ইন্ডিজ', 'Zahur Ahmed Chowdhury, Chattogram', 'জহুর আহমেদ চৌধুরী, চট্টগ্রাম', {
    playerId: 'elias-sunny',
    debutHighlightEn: 'Took 6/94 on Test debut in Chattogram.',
    debutHighlightBn: 'চট্টগ্রামে অভিষেক টেস্টেই ৬/৯৪ শিকার করেন।',
  }),
  makeEntry('men-test', 64, 'Sohag Gazi', 'সোহাগ গাজী', '2012-11-13', 'West Indies', 'ওয়েস্ট ইন্ডিজ', 'Sher-e-Bangla, Mirpur', 'শেরেবাংলা, মিরপুর', {
    playerId: 'sohag-gazi',
    debutHighlightEn: 'Only cricketer in Test history to score a century and take a hat-trick in the same Test.',
    debutHighlightBn: 'একই টেস্টে সেঞ্চুরি ও হ্যাটট্রিক করা বিশ্বের একমাত্র ক্রিকেটার।',
  }),
  makeEntry('men-test', 67, 'Mominul Haque', 'মমিনুল হক', '2013-03-08', 'Sri Lanka', 'শ্রীলঙ্কা', 'Galle International Stadium', 'গল স্টেডিয়াম, শ্রীলঙ্কা', {
    playerId: 'mominul-haque',
    debutHighlightEn: 'Bangladesh’s all-time Test century leader with 13 Test hundreds.',
    debutHighlightBn: '১৩টি টেস্ট সেঞ্চুরি নিয়ে বাংলাদেশের সর্বোচ্চ টেস্ট শতকের মালিক।',
  }),
  makeEntry('men-test', 68, 'Anamul Haque Bijoy', 'এনামুল হক বিজয়', '2013-03-08', 'Sri Lanka', 'শ্রীলঙ্কা', 'Galle International Stadium', 'গল স্টেডিয়াম, শ্রীলঙ্কা', {
    playerId: 'anamul-haque',
  }),
  makeEntry('men-test', 69, 'Ziaur Rahman', 'জিয়াউর রহমান', '2013-04-25', 'Zimbabwe', 'জিম্বাবুয়ে', 'Harare Sports Club', 'হারারে, জিম্বাবুয়ে', {
    playerId: 'ziaur-rahman',
  }),
  makeEntry('men-test', 70, 'Marshall Ayub', 'মার্শাল আইয়ুব', '2013-10-09', 'New Zealand', 'নিউজিল্যান্ড', 'Zahur Ahmed Chowdhury, Chattogram', 'চট্টগ্রাম', {
    playerId: 'marshall-ayub',
  }),
  makeEntry('men-test', 72, 'Shamsur Rahman', 'শামসুর রহমান', '2014-01-27', 'Sri Lanka', 'শ্রীলঙ্কা', 'Sher-e-Bangla, Mirpur', 'শেরেবাংলা, মিরপুর', {
    playerId: 'shamsur-rahman',
  }),
  makeEntry('men-test', 73, 'Shuvagata Hom', 'শুভাগত হোম', '2014-09-05', 'West Indies', 'ওয়েস্ট ইন্ডিজ', 'Arnos Vale, Kingstown', 'কিংসটাউন, ওয়েস্ট ইন্ডিজ', {
    playerId: 'shuvagata-hom',
  }),
  makeEntry('men-test', 74, 'Taijul Islam', 'তাইজুল ইসলাম', '2014-09-05', 'West Indies', 'ওয়েস্ট ইন্ডিজ', 'Arnos Vale, Kingstown', 'কিংসটাউন, ওয়েস্ট ইন্ডিজ', {
    playerId: 'taijul-islam',
    debutHighlightEn: 'Claimed 5/135 on debut; fastest Bangladeshi to 200 Test wickets.',
    debutHighlightBn: 'অভিষেকে ৫/১৩৫ এবং দ্রুততম ২০০ টেস্ট উইকেটের বাংলাদেশি রেকর্ডধারী।',
  }),
  makeEntry('men-test', 76, 'Soumya Sarkar', 'সৌম্য সরকার', '2015-04-28', 'Pakistan', 'পাকিস্তান', 'Sheikh Abu Naser, Khulna', 'খুলনা', {
    playerId: 'soumya-sarkar',
  }),
  makeEntry('men-test', 77, 'Litton Das', 'লিটন দাস', '2015-06-10', 'India', 'ভারত', 'Khan Shaheb Osman Ali, Fatullah', 'ফতুল্লা স্টেডিয়াম', {
    playerId: 'litton-das',
  }),
  makeEntry('men-test', 78, 'Mustafizur Rahman', 'মুস্তাফিজুর রহমান', '2015-07-21', 'South Africa', 'দক্ষিণ আফ্রিকা', 'Zahur Ahmed Chowdhury, Chattogram', 'জহুর আহমেদ চৌধুরী, চট্টগ্রাম', {
    playerId: 'mustafizur-rahman',
    debutHighlightEn: 'Named Player of the Match on both ODI and Test debuts.',
    debutHighlightBn: 'ওয়ানডে ও টেস্ট—উভয় অভিষেকেই ম্যাচসেরা হওয়া বিরল কীর্তি।',
  }),
  makeEntry('men-test', 80, 'Mehidy Hasan Miraz', 'মেহেদী হাসান মিরাজ', '2016-10-20', 'England', 'ইংল্যান্ড', 'Zahur Ahmed Chowdhury, Chattogram', 'জহুর আহমেদ চৌধুরী, চট্টগ্রাম', {
    playerId: 'mehidy-hasan-miraz',
    debutHighlightEn: 'Took 6/80 on debut and 19 wickets across his debut series vs England.',
    debutHighlightBn: 'ইংল্যান্ডের বিপক্ষে অভিষেক টেস্টে ৬/৮০ ও সিরিজে রেকর্ড ১৯ উইকেট।',
  }),
  makeEntry('men-test', 81, 'Sabbir Rahman', 'সাব্বির রহমান', '2016-10-20', 'England', 'ইংল্যান্ড', 'Zahur Ahmed Chowdhury, Chattogram', 'জহুর আহমেদ চৌধুরী, চট্টগ্রাম', {
    playerId: 'sabbir-rahman',
  }),
  makeEntry('men-test', 83, 'Taskin Ahmed', 'তাসকিন আহমেদ', '2017-01-12', 'New Zealand', 'নিউজিল্যান্ড', 'Basin Reserve, Wellington', 'ওয়েলিংটন, নিউজিল্যান্ড', {
    playerId: 'taskin-ahmed',
  }),
  makeEntry('men-test', 84, 'Najmul Hossain Shanto', 'নাজমুল হোসেন শান্ত', '2017-01-20', 'New Zealand', 'নিউজিল্যান্ড', 'Hagley Oval, Christchurch', 'ক্রাইস্টচার্চ, নিউজিল্যান্ড', {
    playerId: 'najmul-hossain-shanto',
    debutHighlightEn: 'Captained Bangladesh to their historic 2-0 Test whitewash in Pakistan (2024).',
    debutHighlightBn: '২০২৪ সালে পাকিস্তানে ২-০ ঐতিহাসিক টেস্ট হোয়াইটওয়াশ জয়ী অধিনায়ক।',
  }),
  makeEntry('men-test', 85, 'Nurul Hasan Sohan', 'নুরুল হাসান সোহান', '2017-01-20', 'New Zealand', 'নিউজিল্যান্ড', 'Hagley Oval, Christchurch', 'ক্রাইস্টচার্চ, নিউজিল্যান্ড', {
    playerId: 'nurul-hasan',
  }),
  makeEntry('men-test', 86, 'Mosaddek Hossain', 'মোসাদ্দেক হোসেন', '2017-03-15', 'Sri Lanka', 'শ্রীলঙ্কা', 'P. Sara Oval, Colombo', 'কলম্বো, শ্রীলঙ্কা', {
    playerId: 'mosaddek-hossain',
    debutHighlightEn: 'Debuted in Bangladesh’s 100th Test win with a pivotal 75.',
    debutHighlightBn: 'বাংলাদেশের শততম টেস্ট জয়ের ম্যাচে ৭৫ রানের মহামূল্যবান ইনিংস।',
  }),
  makeEntry('men-test', 90, 'Khaled Ahmed', 'খালেদ আহমেদ', '2018-11-11', 'Zimbabwe', 'জিম্বাবুয়ে', 'Sher-e-Bangla, Mirpur', 'শেরেবাংলা, মিরপুর', {
    playerId: 'khaled-ahmed',
  }),
  makeEntry('men-test', 91, 'Mohammad Mithun', 'মোহাম্মদ মিঠুন', '2018-11-11', 'Zimbabwe', 'জিম্বাবুয়ে', 'Sher-e-Bangla, Mirpur', 'শেরেবাংলা, মিরপুর', {
    playerId: 'mithun-ali',
  }),
  makeEntry('men-test', 92, 'Nayeem Hasan', 'নাঈম হাসান', '2018-11-22', 'West Indies', 'ওয়েস্ট ইন্ডিজ', 'Zahur Ahmed Chowdhury, Chattogram', 'জহুর আহমেদ চৌধুরী, চট্টগ্রাম', {
    playerId: 'nayeem-hasan',
    debutHighlightEn: 'Youngest bowler ever to claim a 5-wicket haul on Test debut (17y 355d).',
    debutHighlightBn: 'অভিষেক টেস্টে ৫ উইকেট নেওয়া সর্বকনিষ্ঠ বোলার (১৭ বছর ৩৫৫ দিন)।',
  }),
  makeEntry('men-test', 93, 'Shadman Islam', 'সাদমান ইসলাম', '2018-11-30', 'West Indies', 'ওয়েস্ট ইন্ডিজ', 'Sher-e-Bangla, Mirpur', 'শেরেবাংলা, মিরপুর', {
    playerId: 'shadman-islam',
  }),
  makeEntry('men-test', 94, 'Ebadat Hossain', 'এবাদত হোসেন', '2019-02-28', 'New Zealand', 'নিউজিল্যান্ড', 'Seddon Park, Hamilton', 'হ্যামিল্টন, নিউজিল্যান্ড', {
    playerId: 'ebadat-hossain',
    debutHighlightEn: 'Took 6/46 at Mount Maunganui (2022) to seal Bangladesh’s first Test win in NZ.',
    debutHighlightBn: '২০২২ মাউন্ট মাউঙ্গানুইয়ে ৬/৪৬—নিউজিল্যান্ডে প্রথম টেস্ট জয়ের নায়ক।',
  }),
  makeEntry('men-test', 96, 'Saif Hassan', 'সাইফ হাসান', '2020-02-07', 'Pakistan', 'পাকিস্তান', 'Rawalpindi Stadium', 'রাওয়ালপিন্ডি, পাকিস্তান', {
    playerId: 'saif-hassan',
  }),
  makeEntry('men-test', 98, 'Shoriful Islam', 'শরিফুল ইসলাম', '2021-04-29', 'Sri Lanka', 'শ্রীলঙ্কা', 'Pallekele Stadium', 'পাল্লেকেলে, শ্রীলঙ্কা', {
    playerId: 'shoriful-islam',
  }),
  makeEntry('men-test', 99, 'Yasir Ali', 'ইয়াসির আলী', '2021-11-26', 'Pakistan', 'পাকিস্তান', 'Zahur Ahmed Chowdhury, Chattogram', 'চট্টগ্রাম', {
    playerId: 'yasir-ali',
  }),
  makeEntry('men-test', 100, 'Mahmudul Hasan Joy', 'মাহমুদুল হাসান জয়', '2021-12-04', 'Pakistan', 'পাকিস্তান', 'Sher-e-Bangla, Mirpur', 'শেরেবাংলা, মিরপুর', {
    playerId: 'mahmudul-hasan-joy',
    debutHighlightEn: 'Bangladesh’s landmark 100th Test cricketer; starred in Mount Maunganui 2022.',
    debutHighlightBn: 'বাংলাদেশের শততম টেস্ট ক্যাপধারী; ২০২২ নিউজিল্যান্ড জয়ের অন্যতম কারিগর।',
  }),
  makeEntry('men-test', 101, 'Mohammad Naim', 'মোহাম্মদ নাঈম', '2022-01-09', 'New Zealand', 'নিউজিল্যান্ড', 'Hagley Oval, Christchurch', 'ক্রাইস্টচার্চ, নিউজিল্যান্ড', {
    playerId: 'mohammad-naim',
  }),
  makeEntry('men-test', 102, 'Zakir Hasan', 'জাকির হাসান', '2022-12-14', 'India', 'ভারত', 'Zahur Ahmed Chowdhury, Chattogram', 'জহুর আহমেদ চৌধুরী, চট্টগ্রাম', {
    playerId: 'zakir-hasan',
    debutHighlightEn: 'Scored a fourth-innings century (100) on Test debut against India.',
    debutHighlightBn: 'ভারতের বিপক্ষে অভিষেক টেস্টেই চতুর্থ ইনিংসে দুর্দান্ত সেঞ্চুরি।',
  }),
  makeEntry('men-test', 103, 'Shahadat Hossain Dipu', 'শাহাদাত হোসেন দিপু', '2023-11-28', 'New Zealand', 'নিউজিল্যান্ড', 'Sylhet International Stadium', 'সিলেট আন্তর্জাতিক স্টেডিয়াম', {
    playerId: 'shahadat-hossain-dipu',
  }),
  makeEntry('men-test', 104, 'Nahid Rana', 'নাহিদ রানা', '2024-03-22', 'Sri Lanka', 'শ্রীলঙ্কা', 'Sylhet International Stadium', 'সিলেট আন্তর্জাতিক স্টেডিয়াম', {
    playerId: 'nahid-rana',
    debutHighlightEn: 'Clocked 150+ km/h — Bangladesh’s fastest-ever express Test bowler.',
    debutHighlightBn: 'ঘণ্টায় ১৫০+ কিমি গতির বল—বাংলাদেশের দ্রুততম টেস্ট ফাস্ট বোলার।',
  }),
  makeEntry('men-test', 105, 'Hasan Mahmud', 'হাসান মাহমুদ', '2024-03-30', 'Sri Lanka', 'শ্রীলঙ্কা', 'Zahur Ahmed Chowdhury, Chattogram', 'চট্টগ্রাম', {
    playerId: 'hasan-mahmud',
    debutHighlightEn: 'Took back-to-back away 5-fers in Rawalpindi and Chennai in 2024.',
    debutHighlightBn: '২০২৪ সালে রাওয়ালপিন্ডি ও চেন্নাইয়ে টানা দুটি ৫ উইকেট শিকার।',
  }),
  makeEntry('men-test', 106, 'Jaker Ali', 'জাকের আলী', '2024-10-21', 'South Africa', 'দক্ষিণ আফ্রিকা', 'Sher-e-Bangla, Mirpur', 'শেরেবাংলা, মিরপুর', {
    playerId: 'jaker-ali',
    debutHighlightEn: 'Struck a gritty 58 on Test debut in Mirpur against South Africa.',
    debutHighlightBn: 'মিরপুরে দক্ষিণ আফ্রিকার বিপক্ষে অভিষেক টেস্টেই দৃঢ় ৫৮ রান।',
  }),

  // --------------------------------------------------------------------------
  // 2. MEN'S ODI CAPS (Inaugural 1986 XI + Iconic Milestones to 2024–25)
  // --------------------------------------------------------------------------
  makeEntry('men-odi', 1, 'Gazi Ashraf Lipu', 'গাজী আশরাফ হোসেন লিপু', '1986-03-31', 'Pakistan', 'পাকিস্তান', 'Moratuwa, Sri Lanka', 'মোরাতুয়া, শ্রীলঙ্কা', {
    playerId: 'gazi-ashraf',
    inaugural: true,
    debutHighlightEn: 'Bangladesh’s inaugural ODI captain and ODI Cap #1.',
    debutHighlightBn: 'বাংলাদেশের প্রথম ওয়ানডে অধিনায়ক ও ওয়ানডে ক্যাপ #১।',
  }),
  makeEntry('men-odi', 3, 'Golam Nowsher Prince', 'গোলাম নওশের প্রিন্স', '1986-03-31', 'Pakistan', 'পাকিস্তান', 'Moratuwa, Sri Lanka', 'মোরাতুয়া, শ্রীলঙ্কা', {
    playerId: 'golam-nowsher',
    inaugural: true,
  }),
  makeEntry('men-odi', 6, 'Jahangir Shah Badshah', 'জাহাঙ্গীর শাহ বাদশা', '1986-03-31', 'Pakistan', 'পাকিস্তান', 'Moratuwa, Sri Lanka', 'মোরাতুয়া, শ্রীলঙ্কা', {
    playerId: 'jahangir-shah',
    inaugural: true,
    debutHighlightEn: 'Claimed Bangladesh’s first-ever ODI wicket against Pakistan.',
    debutHighlightBn: 'পাকিস্তানের বিপক্ষে বাংলাদেশের ইতিহাসের প্রথম ওয়ানডে উইকেট নেন।',
  }),
  makeEntry('men-odi', 7, 'Minhajul Abedin Nannu', 'মিনহাজুল আবেদীন নান্নু', '1986-03-31', 'Pakistan', 'পাকিস্তান', 'Moratuwa, Sri Lanka', 'মোরাতুয়া, শ্রীলঙ্কা', {
    playerId: 'minhajul-abedin',
    inaugural: true,
    debutHighlightEn: '1999 World Cup star who scored 68* vs Scotland in Bangladesh’s first WC win.',
    debutHighlightBn: '১৯৯৯ বিশ্বকাপে বাংলাদেশের প্রথম জয়ের নায়ক (৬৮*)।',
  }),
  makeEntry('men-odi', 8, 'Nurul Abedin', 'নুরুল আবেদীন নোবেল', '1986-03-31', 'Pakistan', 'পাকিস্তান', 'Moratuwa, Sri Lanka', 'মোরাতুয়া, শ্রীলঙ্কা', {
    playerId: 'nurul-abedin',
    inaugural: true,
  }),
  makeEntry('men-odi', 14, 'Akram Khan', 'আকরাম খান', '1988-10-27', 'India', 'ভারত', 'MA Aziz Stadium, Chattogram', 'এমএ আজিজ, চট্টগ্রাম', {
    playerId: 'akram-khan',
  }),
  makeEntry('men-odi', 15, 'Aminul Islam Bulbul', 'আমিনুল ইসলাম বুলবুল', '1988-10-27', 'India', 'ভারত', 'MA Aziz Stadium, Chattogram', 'এমএ আজিজ, চট্টগ্রাম', {
    playerId: 'aminul-islam',
  }),
  makeEntry('men-odi', 16, 'Azhar Hossain', 'আজহার হোসেন', '1988-10-27', 'India', 'ভারত', 'MA Aziz Stadium, Chattogram', 'এমএ আজিজ, চট্টগ্রাম', {
    playerId: 'azhar-hossain',
  }),
  makeEntry('men-odi', 18, 'Faruk Ahmed', 'ফারুক আহমেদ', '1988-10-29', 'Pakistan', 'পাকিস্তান', 'MA Aziz Stadium, Chattogram', 'এমএ আজিজ, চট্টগ্রাম', {
    playerId: 'faruk-ahmed',
  }),
  makeEntry('men-odi', 27, 'Habibul Bashar', 'হাবিবুল বাশার', '1995-04-05', 'India', 'ভারত', 'Sharjah Cricket Stadium', 'শারজাহ স্টেডিয়াম', {
    playerId: 'habibul-bashar',
  }),
  makeEntry('men-odi', 28, 'Mohammad Rafique', 'মোহাম্মদ রফিক', '1995-04-05', 'India', 'ভারত', 'Sharjah Cricket Stadium', 'শারজাহ স্টেডিয়াম', {
    playerId: 'mohammad-rafique',
    debutHighlightEn: 'Match-winner of Bangladesh’s first-ever ODI win (77 & 3/56 vs Kenya, 1998).',
    debutHighlightBn: '১৯৯৮ সালে বাংলাদেশের প্রথম ওয়ানডে জয়ের নায়ক (৭৭ রান ও ৩/৫৬)।',
  }),
  makeEntry('men-odi', 30, 'Khaled Mashud Pilot', 'খালেদ মাসুদ পাইলট', '1995-04-06', 'Sri Lanka', 'শ্রীলঙ্কা', 'Sharjah Cricket Stadium', 'শারজাহ স্টেডিয়াম', {
    playerId: 'khaled-mashud',
  }),
  makeEntry('men-odi', 31, 'Naimur Rahman Durjoy', 'নাঈমুর রহমান দুর্জয়', '1995-04-08', 'Pakistan', 'পাকিস্তান', 'Sharjah Cricket Stadium', 'শারজাহ স্টেডিয়াম', {
    playerId: 'naimur-rahman',
  }),
  makeEntry('men-odi', 32, 'Hasibul Hossain', 'হাসিবুল হোসেন', '1995-04-08', 'Pakistan', 'পাকিস্তান', 'Sharjah Cricket Stadium', 'শারজাহ স্টেডিয়াম', {
    playerId: 'hasibul-hossain',
  }),
  makeEntry('men-odi', 40, 'Khaled Mahmud Sujon', 'খালেদ মাহমুদ সুজন', '1998-05-17', 'Kenya', 'কেনিয়া', 'Hyderabad, India', 'হায়দরাবাদ, ভারত', {
    playerId: 'khaled-mahmud',
    debutHighlightEn: 'Player of the Match in Bangladesh’s famous 1999 World Cup win over Pakistan.',
    debutHighlightBn: '১৯৯৯ বিশ্বকাপে পাকিস্তানের বিপক্ষে ঐতিহাসিক জয়ের ম্যাচসেরা।',
  }),
  makeEntry('men-odi', 43, 'Mehrab Hossain', 'মেহরাব হোসেন', '1998-05-25', 'India', 'ভারত', 'Wankhede, Mumbai', 'মুম্বাই, ভারত', {
    playerId: 'mehrab-hossain',
    debutHighlightEn: 'Scored Bangladesh’s first-ever ODI century (101 vs Zimbabwe, 1999).',
    debutHighlightBn: 'বাংলাদেশের ইতিহাসের প্রথম ওয়ানডে সেঞ্চুরিয়ান (১০১, ১৯৯৯)।',
  }),
  makeEntry('men-odi', 54, 'Mohammad Ashraful', 'মোহাম্মদ আশরাফুল', '2001-04-11', 'Zimbabwe', 'জিম্বাবুয়ে', 'Harare Sports Club', 'হারারে, জিম্বাবুয়ে', {
    playerId: 'mohammad-ashraful',
    debutHighlightEn: 'Scored the immortal 100 in Cardiff 2005 to stun world champions Australia.',
    debutHighlightBn: '২০০৫ কার্ডিফে বিশ্বচ্যাম্পিয়ন অস্ট্রেলিয়াকে হারানো অবিস্মরণীয় সেঞ্চুরির নায়ক।',
  }),
  makeEntry('men-odi', 58, 'Mashrafe Mortaza', 'মাশরাফি বিন মুর্তজা', '2001-11-23', 'Zimbabwe', 'জিম্বাবুয়ে', 'MA Aziz Stadium, Chattogram', 'এমএ আজিজ, চট্টগ্রাম', {
    playerId: 'mashrafe-mortaza',
    debutHighlightEn: 'Bangladesh’s most successful ODI captain (50 wins) and 270 ODI wickets.',
    debutHighlightBn: 'বাংলাদেশের সফলতম ওয়ানডে অধিনায়ক (৫০ জয়) ও ২৭০ ওয়ানডে উইকেট।',
  }),
  makeEntry('men-odi', 69, 'Abdur Razzak', 'আব্দুর রাজ্জাক', '2004-07-16', 'Hong Kong', 'হংকং', 'SSC, Colombo', 'কলম্বো, শ্রীলঙ্কা', {
    playerId: 'abdur-razzak',
    debutHighlightEn: 'First Bangladeshi bowler to reach 200 ODI wickets.',
    debutHighlightBn: 'ওয়ানডে ক্রিকেটে বাংলাদেশের প্রথম ২০০ উইকেটশিকারী।',
  }),
  makeEntry('men-odi', 80, 'Mushfiqur Rahim', 'মুশফিকুর রহিম', '2006-08-06', 'Zimbabwe', 'জিম্বাবুয়ে', 'Harare Sports Club', 'হারারে, জিম্বাবুয়ে', {
    playerId: 'mushfiqur-rahim',
    debutHighlightEn: 'Owner of Bangladesh’s fastest ODI century (60 balls) and 270+ ODI caps.',
    debutHighlightBn: 'বাংলাদেশের দ্রুততম ওয়ানডে সেঞ্চুরিয়ান (৬০ বল) ও ২৭০+ ম্যাচ।',
  }),
  makeEntry('men-odi', 81, 'Shakib Al Hasan', 'সাকিব আল হাসান', '2006-08-06', 'Zimbabwe', 'জিম্বাবুয়ে', 'Harare Sports Club', 'হারারে, জিম্বাবুয়ে', {
    playerId: 'shakib-al-hasan',
    debutHighlightEn: 'Debuted alongside Mushfiqur; 7,500+ ODI runs & 317 ODI wickets.',
    debutHighlightBn: 'মুশফিকের সাথে একই দিনে অভিষেক; ৭,৫০০+ রান ও ৩১৭ ওয়ানডে উইকেট।',
  }),
  makeEntry('men-odi', 85, 'Tamim Iqbal', 'তামিম ইকবাল', '2007-02-09', 'Zimbabwe', 'জিম্বাবুয়ে', 'Harare Sports Club', 'হারারে, জিম্বাবুয়ে', {
    playerId: 'tamim-iqbal',
    debutHighlightEn: 'Bangladesh’s all-time leading ODI run-scorer (8,357 runs, 14 hundreds).',
    debutHighlightBn: 'বাংলাদেশের সর্বকালের সর্বোচ্চ ওয়ানডে রানসংগ্রাহক (৮,৩৫৭ রান, ১৪ সেঞ্চুরি)।',
  }),
  makeEntry('men-odi', 87, 'Mahmudullah', 'মাহমুদউল্লাহ রিয়াদ', '2007-07-25', 'Sri Lanka', 'শ্রীলঙ্কা', 'R. Premadasa, Colombo', 'কলম্বো, শ্রীলঙ্কা', {
    playerId: 'mahmudullah-riyad',
    debutHighlightEn: 'First Bangladeshi to score a Cricket World Cup century (Adelaide 2015).',
    debutHighlightBn: 'বাংলাদেশের প্রথম বিশ্বকাপ সেঞ্চুরিয়ান (অ্যাডিলেড ২০১৫)।',
  }),
  makeEntry('men-odi', 94, 'Rubel Hossain', 'রুবেল হোসেন', '2009-01-14', 'Sri Lanka', 'শ্রীলঙ্কা', 'Sher-e-Bangla, Mirpur', 'শেরেবাংলা, মিরপুর', {
    playerId: 'rubel-hossain',
  }),
  makeEntry('men-odi', 114, 'Taskin Ahmed', 'তাসকিন আহমেদ', '2014-06-17', 'India', 'ভারত', 'Sher-e-Bangla, Mirpur', 'শেরেবাংলা, মিরপুর', {
    playerId: 'taskin-ahmed',
    debutHighlightEn: 'Claimed a sensational 5/28 on ODI debut against India in Mirpur.',
    debutHighlightBn: 'ভারতের বিপক্ষে অভিষেক ওয়ানডেতেই ৫/২৮ বিধ্বংসী বোলিং।',
  }),
  makeEntry('men-odi', 116, 'Soumya Sarkar', 'সৌম্য সরকার', '2014-12-01', 'Zimbabwe', 'জিম্বাবুয়ে', 'Sher-e-Bangla, Mirpur', 'শেরেবাংলা, মিরপুর', {
    playerId: 'soumya-sarkar',
  }),
  makeEntry('men-odi', 117, 'Taijul Islam', 'তাইজুল ইসলাম', '2014-12-01', 'Zimbabwe', 'জিম্বাবুয়ে', 'Sher-e-Bangla, Mirpur', 'শেরেবাংলা, মিরপুর', {
    playerId: 'taijul-islam',
    debutHighlightEn: 'First cricketer in world history to take a hat-trick on ODI debut (4/11).',
    debutHighlightBn: 'অভিষেক ওয়ানডেতেই হ্যাটট্রিক করা বিশ্বের প্রথম ক্রিকেটার (৪/১১)।',
  }),
  makeEntry('men-odi', 118, 'Litton Das', 'লিটন দাস', '2015-06-18', 'India', 'ভারত', 'Sher-e-Bangla, Mirpur', 'শেরেবাংলা, মিরপুর', {
    playerId: 'litton-das',
    debutHighlightEn: 'Holder of Bangladesh’s highest individual ODI score (176 vs Zimbabwe, 2020).',
    debutHighlightBn: 'বাংলাদেশের সর্বোচ্চ ব্যক্তিগত ওয়ানডে ইনিংস (১৭৬ রান, ২০২০)।',
  }),
  makeEntry('men-odi', 119, 'Mustafizur Rahman', 'মুস্তাফিজুর রহমান', '2015-06-18', 'India', 'ভারত', 'Sher-e-Bangla, Mirpur', 'শেরেবাংলা, মিরপুর', {
    playerId: 'mustafizur-rahman',
    debutHighlightEn: 'Took 5/50 on ODI debut and 13 wickets in his debut 3-match series vs India.',
    debutHighlightBn: 'ভারতের বিপক্ষে অভিষেকে ৫/৫০ ও ৩ ম্যাচের সিরিজে বিশ্বরেকর্ড ১৩ উইকেট।',
  }),
  makeEntry('men-odi', 124, 'Mehidy Hasan Miraz', 'মেহেদী হাসান মিরাজ', '2017-03-25', 'Sri Lanka', 'শ্রীলঙ্কা', 'Rangiri Dambulla', 'ডাম্বুলা, শ্রীলঙ্কা', {
    playerId: 'mehidy-hasan-miraz',
  }),
  makeEntry('men-odi', 127, 'Najmul Hossain Shanto', 'নাজমুল হোসেন শান্ত', '2018-09-20', 'Afghanistan', 'আফগানিস্তান', 'Sheikh Zayed, Abu Dhabi', 'আবুধাবি', {
    playerId: 'najmul-hossain-shanto',
  }),
  makeEntry('men-odi', 134, 'Shoriful Islam', 'শরিফুল ইসলাম', '2021-05-25', 'Sri Lanka', 'শ্রীলঙ্কা', 'Sher-e-Bangla, Mirpur', 'শেরেবাংলা, মিরপুর', {
    playerId: 'shoriful-islam',
  }),
  makeEntry('men-odi', 141, 'Towhid Hridoy', 'তাওহীদ হৃদয়', '2023-03-18', 'Ireland', 'আয়ারল্যান্ড', 'Sylhet International Stadium', 'সিলেট স্টেডিয়াম', {
    playerId: 'towhid-hridoy',
    debutHighlightEn: 'Smashed 92 on ODI debut — highest score by a Bangladeshi ODI debutant.',
    debutHighlightBn: 'অভিষেক ওয়ানডেতেই ৯২ রান—বাংলাদেশের অভিষিক্ত ব্যাটারদের সর্বোচ্চ।',
  }),
  makeEntry('men-odi', 143, 'Tanzid Hasan', 'তানজিদ হাসান তামিম', '2023-08-31', 'Sri Lanka', 'শ্রীলঙ্কা', 'Pallekele Stadium', 'পাল্লেকেলে, শ্রীলঙ্কা', {
    playerId: 'tanzid-hasan',
  }),
  makeEntry('men-odi', 144, 'Tanzim Hasan Sakib', 'তানজিম হাসান সাকিব', '2023-09-15', 'India', 'ভারত', 'R. Premadasa, Colombo', 'কলম্বো, শ্রীলঙ্কা', {
    playerId: 'tanzim-hasan-sakib',
    debutHighlightEn: 'Dismissed Rohit Sharma on ODI debut to spark an Asia Cup win over India.',
    debutHighlightBn: 'এশিয়া কাপে অভিষেকেই রোহিত শর্মাকে ফিরিয়ে ভারতের বিপক্ষে জয়ের সূচনা।',
  }),
  makeEntry('men-odi', 145, 'Rishad Hossain', 'রিশাদ হোসেন', '2023-12-20', 'New Zealand', 'নিউজিল্যান্ড', 'Saxton Oval, Nelson', 'নেলসন, নিউজিল্যান্ড', {
    playerId: 'rishad-hossain',
  }),
  makeEntry('men-odi', 148, 'Nahid Rana', 'নাহিদ রানা', '2024-11-11', 'Afghanistan', 'আফগানিস্তান', 'Sharjah Cricket Stadium', 'শারজাহ স্টেডিয়াম', {
    playerId: 'nahid-rana',
  }),
  makeEntry('men-odi', 149, 'Jaker Ali', 'জাকের আলী', '2024-11-09', 'Afghanistan', 'আফগানিস্তান', 'Sharjah Cricket Stadium', 'শারজাহ স্টেডিয়াম', {
    playerId: 'jaker-ali',
  }),

  // --------------------------------------------------------------------------
  // 3. MEN'S T20I CAPS (Inaugural Nov 28, 2006 XI + Landmark Caps)
  // --------------------------------------------------------------------------
  makeEntry('men-t20i', 1, 'Abdur Razzak', 'আব্দুর রাজ্জাক', '2006-11-28', 'Zimbabwe', 'জিম্বাবুয়ে', 'Khulna Divisional Stadium', 'খুলনা স্টেডিয়াম', {
    playerId: 'abdur-razzak',
    inaugural: true,
  }),
  makeEntry('men-t20i', 2, 'Aftab Ahmed', 'আফতাব আহমেদ', '2006-11-28', 'Zimbabwe', 'জিম্বাবুয়ে', 'Khulna Divisional Stadium', 'খুলনা স্টেডিয়াম', {
    playerId: 'aftab-ahmed',
    inaugural: true,
  }),
  makeEntry('men-t20i', 3, 'Farhad Reza', 'ফরহাদ রেজা', '2006-11-28', 'Zimbabwe', 'জিম্বাবুয়ে', 'Khulna Divisional Stadium', 'খুলনা স্টেডিয়াম', {
    playerId: 'farhad-reza',
    inaugural: true,
  }),
  makeEntry('men-t20i', 4, 'Mashrafe Mortaza', 'মাশরাফি বিন মুর্তজা', '2006-11-28', 'Zimbabwe', 'জিম্বাবুয়ে', 'Khulna Divisional Stadium', 'খুলনা স্টেডিয়াম', {
    playerId: 'mashrafe-mortaza',
    inaugural: true,
    debutHighlightEn: 'Player of the Match (36 & 1/29) in Bangladesh’s first-ever T20I victory.',
    debutHighlightBn: 'বাংলাদেশের প্রথম টি-টোয়েন্টি জয়ের ম্যাচসেরা (৩৬ রান ও ১/২৯)।',
  }),
  makeEntry('men-t20i', 5, 'Mohammad Rafique', 'মোহাম্মদ রফিক', '2006-11-28', 'Zimbabwe', 'জিম্বাবুয়ে', 'Khulna Divisional Stadium', 'খুলনা স্টেডিয়াম', {
    playerId: 'mohammad-rafique',
    inaugural: true,
  }),
  makeEntry('men-t20i', 6, 'Mushfiqur Rahim', 'মুশফিকুর রহিম', '2006-11-28', 'Zimbabwe', 'জিম্বাবুয়ে', 'Khulna Divisional Stadium', 'খুলনা স্টেডিয়াম', {
    playerId: 'mushfiqur-rahim',
    inaugural: true,
  }),
  makeEntry('men-t20i', 7, 'Nadif Chowdhury', 'নাদিফ চৌধুরী', '2006-11-28', 'Zimbabwe', 'জিম্বাবুয়ে', 'Khulna Divisional Stadium', 'খুলনা স্টেডিয়াম', {
    playerId: 'nadif-chowdhury',
    inaugural: true,
  }),
  makeEntry('men-t20i', 8, 'Nazmus Sadat', 'নাজমুস সাদাত', '2006-11-28', 'Zimbabwe', 'জিম্বাবুয়ে', 'Khulna Divisional Stadium', 'খুলনা স্টেডিয়াম', {
    inaugural: true,
  }),
  makeEntry('men-t20i', 9, 'Shahriar Nafees', 'শাহরিয়ার নাফীস', '2006-11-28', 'Zimbabwe', 'জিম্বাবুয়ে', 'Khulna Divisional Stadium', 'খুলনা স্টেডিয়াম', {
    playerId: 'shariar-nafees',
    inaugural: true,
    debutHighlightEn: 'Bangladesh’s inaugural T20I captain.',
    debutHighlightBn: 'বাংলাদেশের প্রথম টি-টোয়েন্টি অধিনায়ক।',
  }),
  makeEntry('men-t20i', 10, 'Shakib Al Hasan', 'সাকিব আল হাসান', '2006-11-28', 'Zimbabwe', 'জিম্বাবুয়ে', 'Khulna Divisional Stadium', 'খুলনা স্টেডিয়াম', {
    playerId: 'shakib-al-hasan',
    inaugural: true,
    debutHighlightEn: 'Played every T20 World Cup from 2007 to 2024; 149 T20I wickets.',
    debutHighlightBn: '২০০৭ থেকে ২০২৪—প্রতিটি টি-টোয়েন্টি বিশ্বকাপে খেলা ও ১৪৯ উইকেট।',
  }),
  makeEntry('men-t20i', 11, 'Syed Rasel', 'সৈয়দ রাসেল', '2006-11-28', 'Zimbabwe', 'জিম্বাবুয়ে', 'Khulna Divisional Stadium', 'খুলনা স্টেডিয়াম', {
    playerId: 'syed-rasel',
    inaugural: true,
  }),
  makeEntry('men-t20i', 14, 'Tamim Iqbal', 'তামিম ইকবাল', '2007-09-01', 'Kenya', 'কেনিয়া', 'Gymkhana Club, Nairobi', 'নাইরোবি, কেনিয়া', {
    playerId: 'tamim-iqbal',
    debutHighlightEn: 'Only Bangladeshi men’s batter to score a T20I century (103* vs Oman, 2016).',
    debutHighlightBn: 'বাংলাদেশের পুরুষ ক্রিকেটে একমাত্র টি-টোয়েন্টি সেঞ্চুরিয়ান (১০৩*)।',
  }),
  makeEntry('men-t20i', 15, 'Mahmudullah', 'মাহমুদউল্লাহ রিয়াদ', '2007-09-01', 'Kenya', 'কেনিয়া', 'Gymkhana Club, Nairobi', 'নাইরোবি, কেনিয়া', {
    playerId: 'mahmudullah-riyad',
  }),
  makeEntry('men-t20i', 17, 'Mohammad Ashraful', 'মোহাম্মদ আশরাফুল', '2007-09-13', 'West Indies', 'ওয়েস্ট ইন্ডিজ', 'Wanderers, Johannesburg', 'জোহানেসবার্গ', {
    playerId: 'mohammad-ashraful',
    debutHighlightEn: 'Blasted a 20-ball fifty on T20I debut to beat West Indies at the 2007 T20 WC.',
    debutHighlightBn: '২০০৭ টি-টোয়েন্টি বিশ্বকাপে অভিষেকেই ২০ বলে ফিফটি করে উইন্ডিজ বধ।',
  }),
  makeEntry('men-t20i', 40, 'Taskin Ahmed', 'তাসকিন আহমেদ', '2014-04-01', 'Australia', 'অস্ট্রেলিয়া', 'Sher-e-Bangla, Mirpur', 'শেরেবাংলা, মিরপুর', {
    playerId: 'taskin-ahmed',
  }),
  makeEntry('men-t20i', 44, 'Soumya Sarkar', 'সৌম্য সরকার', '2015-04-24', 'Pakistan', 'পাকিস্তান', 'Sher-e-Bangla, Mirpur', 'শেরেবাংলা, মিরপুর', {
    playerId: 'soumya-sarkar',
  }),
  makeEntry('men-t20i', 45, 'Mustafizur Rahman', 'মুস্তাফিজুর রহমান', '2015-04-24', 'Pakistan', 'পাকিস্তান', 'Sher-e-Bangla, Mirpur', 'শেরেবাংলা, মিরপুর', {
    playerId: 'mustafizur-rahman',
    debutHighlightEn: 'Dismissed Shahid Afridi & Mohammad Hafeez on debut; holds 6/10 national record.',
    debutHighlightBn: 'অভিষেকেই আফ্রিদি-হাফিজকে আউট; বাংলাদেশের সেরা টি-টোয়েন্টি বোলিং (৬/১০)।',
  }),
  makeEntry('men-t20i', 46, 'Litton Das', 'লিটন দাস', '2015-07-05', 'South Africa', 'দক্ষিণ আফ্রিকা', 'Sher-e-Bangla, Mirpur', 'শেরেবাংলা, মিরপুর', {
    playerId: 'litton-das',
  }),
  makeEntry('men-t20i', 54, 'Mehidy Hasan Miraz', 'মেহেদী হাসান মিরাজ', '2017-04-06', 'Sri Lanka', 'শ্রীলঙ্কা', 'R. Premadasa, Colombo', 'কলম্বো, শ্রীলঙ্কা', {
    playerId: 'mehidy-hasan-miraz',
  }),
  makeEntry('men-t20i', 56, 'Afif Hossain', 'আফিফ হোসেন', '2018-02-15', 'Sri Lanka', 'শ্রীলঙ্কা', 'Sher-e-Bangla, Mirpur', 'শেরেবাংলা, মিরপুর', {
    playerId: 'afif-hossain',
  }),
  makeEntry('men-t20i', 61, 'Mahedi Hasan', 'শেখ মেহেদী হাসান', '2018-02-18', 'Sri Lanka', 'শ্রীলঙ্কা', 'Sylhet International Stadium', 'সিলেট স্টেডিয়াম', {
    playerId: 'mahedi-hasan',
  }),
  makeEntry('men-t20i', 65, 'Najmul Hossain Shanto', 'নাজমুল হোসেন শান্ত', '2019-09-18', 'Zimbabwe', 'জিম্বাবুয়ে', 'Zahur Ahmed Chowdhury, Chattogram', 'চট্টগ্রাম', {
    playerId: 'najmul-hossain-shanto',
  }),
  makeEntry('men-t20i', 68, 'Nasum Ahmed', 'নাসুম আহমেদ', '2021-03-28', 'New Zealand', 'নিউজিল্যান্ড', 'Seddon Park, Hamilton', 'হ্যামিল্টন, নিউজিল্যান্ড', {
    playerId: 'nasum-ahmed',
  }),
  makeEntry('men-t20i', 69, 'Shoriful Islam', 'শরিফুল ইসলাম', '2021-03-28', 'New Zealand', 'নিউজিল্যান্ড', 'Seddon Park, Hamilton', 'হ্যামিল্টন, নিউজিল্যান্ড', {
    playerId: 'shoriful-islam',
  }),
  makeEntry('men-t20i', 71, 'Shamim Hossain', 'শামীম হোসেন', '2021-07-23', 'Zimbabwe', 'জিম্বাবুয়ে', 'Harare Sports Club', 'হারারে, জিম্বাবুয়ে', {
    playerId: 'shamim-hossain',
  }),
  makeEntry('men-t20i', 75, 'Parvez Hossain Emon', 'পারভেজ হোসেন ইমন', '2022-08-02', 'Zimbabwe', 'জিম্বাবুয়ে', 'Harare Sports Club', 'হারারে, জিম্বাবুয়ে', {
    playerId: 'parvez-hossain-emon',
  }),
  makeEntry('men-t20i', 79, 'Towhid Hridoy', 'তাওহীদ হৃদয়', '2023-03-09', 'England', 'ইংল্যান্ড', 'Zahur Ahmed Chowdhury, Chattogram', 'চট্টগ্রাম', {
    playerId: 'towhid-hridoy',
  }),
  makeEntry('men-t20i', 80, 'Rishad Hossain', 'রিশাদ হোসেন', '2023-03-31', 'Ireland', 'আয়ারল্যান্ড', 'Zahur Ahmed Chowdhury, Chattogram', 'চট্টগ্রাম', {
    playerId: 'rishad-hossain',
    debutHighlightEn: 'Claimed 14 wickets at the 2024 T20 World Cup — a Bangladesh tournament record.',
    debutHighlightBn: '২০২৪ টি-টোয়েন্টি বিশ্বকাপে বাংলাদেশের রেকর্ড ১৪ উইকেট শিকারী।',
  }),
  makeEntry('men-t20i', 82, 'Jaker Ali', 'জাকের আলী', '2023-10-04', 'Malaysia', 'মালয়েশিয়া', 'Hangzhou, China', 'হ্যাংঝু, চীন', {
    playerId: 'jaker-ali',
  }),
  makeEntry('men-t20i', 83, 'Tanzim Hasan Sakib', 'তানজিম হাসান সাকিব', '2023-12-27', 'New Zealand', 'নিউজিল্যান্ড', 'McLean Park, Napier', 'নেপিয়ার, নিউজিল্যান্ড', {
    playerId: 'tanzim-hasan-sakib',
  }),
  makeEntry('men-t20i', 84, 'Tanzid Hasan', 'তানজিদ হাসান তামিম', '2024-05-03', 'Zimbabwe', 'জিম্বাবুয়ে', 'Zahur Ahmed Chowdhury, Chattogram', 'চট্টগ্রাম', {
    playerId: 'tanzid-hasan',
    debutHighlightEn: 'Hit an unbeaten 67* on T20I debut against Zimbabwe.',
    debutHighlightBn: 'জিম্বাবুয়ের বিপক্ষে অভিষেক টি-টোয়েন্টিতেই অপরাজিত ৬৭*।',
  }),

  // --------------------------------------------------------------------------
  // 4. WOMEN'S ODI CAPS (Inaugural Nov 26, 2011 XI + Modern Tigresses)
  // --------------------------------------------------------------------------
  makeEntry('women-odi', 1, 'Fargana Hoque Pinky', 'ফারজানা হক পিংকি', '2011-11-26', 'Ireland', 'আয়ারল্যান্ড', 'BKSP No. 3, Savar', 'বিকেএসপি, সাভার', {
    playerId: 'fargana-hoque',
    inaugural: true,
    debutHighlightEn: 'Women’s ODI Cap #1 and the first Bangladeshi woman to score an ODI century (107 vs India, 2023).',
    debutHighlightBn: 'নারী ওয়ানডে ক্যাপ #১ ও বাংলাদেশের প্রথম নারী ওয়ানডে সেঞ্চুরিয়ান (১০৭, ২০২৩)।',
  }),
  makeEntry('women-odi', 2, 'Jahanara Alam', 'জাহানারা আলম', '2011-11-26', 'Ireland', 'আয়ারল্যান্ড', 'BKSP No. 3, Savar', 'বিকেএসপি, সাভার', {
    playerId: 'jahanara-alam',
    inaugural: true,
    debutHighlightEn: 'Trailblazing pace spearhead and 2018 Women’s Asia Cup winning-runs hero.',
    debutHighlightBn: 'বাংলাদেশের পেস বোলিংয়ের পথিকৃৎ ও ২০১৮ এশিয়া কাপ ফাইনালের জয়সূচক রানসংগ্রাহক।',
  }),
  makeEntry('women-odi', 3, 'Khadija Tul Kubra', 'খাদিজা তুল কুবরা', '2011-11-26', 'Ireland', 'আয়ারল্যান্ড', 'BKSP No. 3, Savar', 'বিকেএসপি, সাভার', {
    inaugural: true,
  }),
  makeEntry('women-odi', 4, 'Lata Mondal', 'লতা মণ্ডল', '2011-11-26', 'Ireland', 'আয়ারল্যান্ড', 'BKSP No. 3, Savar', 'বিকেএসপি, সাভার', {
    playerId: 'lata-mondal',
    inaugural: true,
  }),
  makeEntry('women-odi', 5, 'Panna Ghosh', 'পান্না ঘোষ', '2011-11-26', 'Ireland', 'আয়ারল্যান্ড', 'BKSP No. 3, Savar', 'বিকেএসপি, সাভার', {
    inaugural: true,
  }),
  makeEntry('women-odi', 6, 'Rumana Ahmed', 'রুমানা আহমেদ', '2011-11-26', 'Ireland', 'আয়ারল্যান্ড', 'BKSP No. 3, Savar', 'বিকেএসপি, সাভার', {
    playerId: 'rumana-ahmed',
    inaugural: true,
    debutHighlightEn: 'First Bangladeshi woman to take an international hat-trick (2016 vs Ireland).',
    debutHighlightBn: 'আন্তর্জাতিক ক্রিকেটে বাংলাদেশের প্রথম নারী হ্যাটট্রিক শিকারী।',
  }),
  makeEntry('women-odi', 7, 'Salma Khatun', 'সালমা খাতুন', '2011-11-26', 'Ireland', 'আয়ারল্যান্ড', 'BKSP No. 3, Savar', 'বিকেএসপি, সাভার', {
    playerId: 'salma-khatun',
    inaugural: true,
    debutHighlightEn: 'Inaugural Women’s ODI captain and leader of the 2018 Women’s Asia Cup triumph.',
    debutHighlightBn: 'অভিষেক নারী ওয়ানডে অধিনায়ক ও ২০১৮ এশিয়া কাপ জয়ী অধিনায়ক।',
  }),
  makeEntry('women-odi', 8, 'Sharmin Akhter Supta', 'শারমিন আক্তার সুপ্তা', '2011-11-26', 'Ireland', 'আয়ারল্যান্ড', 'BKSP No. 3, Savar', 'বিকেএসপি, সাভার', {
    playerId: 'sharmin-akhter',
    inaugural: true,
  }),
  makeEntry('women-odi', 9, 'Shathira Jakir', 'শাথিরা জাকির জেসি', '2011-11-26', 'Ireland', 'আয়ারল্যান্ড', 'BKSP No. 3, Savar', 'বিকেএসপি, সাভার', {
    inaugural: true,
  }),
  makeEntry('women-odi', 10, 'Shukhtara Rahman', 'শুকতারা রহমান', '2011-11-26', 'Ireland', 'আয়ারল্যান্ড', 'BKSP No. 3, Savar', 'বিকেএসপি, সাভার', {
    inaugural: true,
  }),
  makeEntry('women-odi', 11, 'Sultana Yesmin', 'সুলতানা ইয়াসমিন', '2011-11-26', 'Ireland', 'আয়ারল্যান্ড', 'BKSP No. 3, Savar', 'বিকেএসপি, সাভার', {
    inaugural: true,
  }),
  makeEntry('women-odi', 17, 'Ritu Moni', 'ঋতু মনি', '2012-08-20', 'Pakistan', 'পাকিস্তান', 'Dublin, Ireland', 'ডাবলিন, আয়ারল্যান্ড', {
    playerId: 'ritu-moni',
  }),
  makeEntry('women-odi', 18, 'Fahima Khatun', 'ফাহিমা খাতুন', '2013-04-08', 'India', 'ভারত', 'Ahmedabad, India', 'আহমেদাবাদ, ভারত', {
    playerId: 'fahima-khatun',
  }),
  makeEntry('women-odi', 21, 'Shamima Sultana', 'শামীমা সুলতানা', '2014-03-04', 'Pakistan', 'পাকিস্তান', 'Cox’s Bazar', 'কক্সবাজার', {
    playerId: 'shamima-sultana',
  }),
  makeEntry('women-odi', 23, 'Nigar Sultana Joty', 'নিগার সুলতানা জ্যোতি', '2015-10-06', 'Pakistan', 'পাকিস্তান', 'Southend Club, Karachi', 'করাচি, পাকিস্তান', {
    playerId: 'nigar-sultana',
    debutHighlightEn: 'Led Bangladesh Women to their maiden ODI World Cup win (2022 vs Pakistan).',
    debutHighlightBn: '২০২২ সালে নারী ওয়ানডে বিশ্বকাপে বাংলাদেশের প্রথম জয়ের অধিনায়ক।',
  }),
  makeEntry('women-odi', 24, 'Nahida Akter', 'নাহিদা আক্তার', '2015-10-06', 'Pakistan', 'পাকিস্তান', 'Southend Club, Karachi', 'করাচি, পাকিস্তান', {
    playerId: 'nahida-akter',
    debutHighlightEn: 'First Bangladeshi woman to win ICC Player of the Month and cross 100 WT20I wickets.',
    debutHighlightBn: 'আইসিসি প্লেয়ার অব দ্য মান্থ জয়ী প্রথম বাংলাদেশি নারী ও ১০০+ উইকেট।',
  }),
  makeEntry('women-odi', 29, 'Murshida Khatun', 'মুর্শিদা খাতুন', '2018-05-04', 'South Africa', 'দক্ষিণ আফ্রিকা', 'Potchefstroom', 'পচেফস্ট্রুম, দক্ষিণ আফ্রিকা', {
    playerId: 'murshida-khatun',
  }),
  makeEntry('women-odi', 30, 'Sobhana Mostary', 'সোভানা মোস্তারি', '2018-05-14', 'South Africa', 'দক্ষিণ আফ্রিকা', 'Bloemfontein', 'ব্লুমফন্টেইন, দক্ষিণ আফ্রিকা', {
    playerId: 'sobhana-mostary',
  }),
  makeEntry('women-odi', 32, 'Sanjida Akter Meghla', 'সঞ্জিদা আক্তার মেঘলা', '2021-11-10', 'Zimbabwe', 'জিম্বাবুয়ে', 'Queens Sports Club, Bulawayo', 'বুলাওয়ে, জিম্বাবুয়ে', {
    playerId: 'sanjida-meghla',
  }),
  makeEntry('women-odi', 35, 'Marufa Akter', 'মারুফা আক্তার', '2022-12-11', 'New Zealand', 'নিউজিল্যান্ড', 'Basin Reserve, Wellington', 'ওয়েলিংটন, নিউজিল্যান্ড', {
    playerId: 'marufa-akter',
    debutHighlightEn: 'Electric teen seam sensation who took 4/29 to beat India in Mirpur (2023).',
    debutHighlightBn: '২০২৩ মিরপুরে ভারতের বিপক্ষে ৪/২৯ নিয়ে ইতিহাস গড়া তরুণ পেস তারকা।',
  }),
  makeEntry('women-odi', 36, 'Rabeya Khan', 'রাবেয়া খান', '2022-12-14', 'New Zealand', 'নিউজিল্যান্ড', 'McLean Park, Napier', 'নেপিয়ার, নিউজিল্যান্ড', {
    playerId: 'rabeya-khan',
  }),
  makeEntry('women-odi', 37, 'Sultana Khatun', 'সুলতানা খাতুন', '2023-05-04', 'Sri Lanka', 'শ্রীলঙ্কা', 'P. Sara Oval, Colombo', 'কলম্বো, শ্রীলঙ্কা', {
    playerId: 'sultana-khatun',
  }),
  makeEntry('women-odi', 38, 'Shorna Akter', 'স্বর্ণা আক্তার', '2023-07-16', 'India', 'ভারত', 'Sher-e-Bangla, Mirpur', 'শেরেবাংলা, মিরপুর', {
    playerId: 'shorna-akter',
  }),
  makeEntry('women-odi', 39, 'Dilara Akter', 'দিলারা আক্তার', '2022-12-17', 'New Zealand', 'নিউজিল্যান্ড', 'Seddon Park, Hamilton', 'হ্যামিল্টন, নিউজিল্যান্ড', {
    playerId: 'dilara-akter',
  }),
  makeEntry('women-odi', 40, 'Disha Biswas', 'দিশা বিশ্বাস', '2023-05-07', 'Sri Lanka', 'শ্রীলঙ্কা', 'SSC, Colombo', 'কলম্বো, শ্রীলঙ্কা', {
    playerId: 'disha-biswas',
  }),

  // --------------------------------------------------------------------------
  // 5. WOMEN'S T20I CAPS (Inaugural Aug 28, 2012 XI + Modern Tigresses)
  // --------------------------------------------------------------------------
  makeEntry('women-t20i', 1, 'Fargana Hoque Pinky', 'ফারজানা হক পিংকি', '2012-08-28', 'Ireland', 'আয়ারল্যান্ড', 'Clontarf, Dublin', 'ডাবলিন, আয়ারল্যান্ড', {
    playerId: 'fargana-hoque',
    inaugural: true,
    debutHighlightEn: 'First Bangladeshi woman to score a T20I century (110* vs Maldives, 2019).',
    debutHighlightBn: 'বাংলাদেশের নারী টি-টোয়েন্টিতে প্রথম সেঞ্চুরিয়ান (১১০*, ২০১৯)।',
  }),
  makeEntry('women-t20i', 2, 'Jahanara Alam', 'জাহানারা আলম', '2012-08-28', 'Ireland', 'আয়ারল্যান্ড', 'Clontarf, Dublin', 'ডাবলিন, আয়ারল্যান্ড', {
    playerId: 'jahanara-alam',
    inaugural: true,
    debutHighlightEn: 'First Bangladeshi woman to claim a 5-wicket haul in T20Is (5/28 vs Ireland).',
    debutHighlightBn: 'নারী টি-টোয়েন্টিতে বাংলাদেশের প্রথম ৫ উইকেটশিকারী (৫/২৮)।',
  }),
  makeEntry('women-t20i', 3, 'Khadija Tul Kubra', 'খাদিজা তুল কুবরা', '2012-08-28', 'Ireland', 'আয়ারল্যান্ড', 'Clontarf, Dublin', 'ডাবলিন, আয়ারল্যান্ড', {
    inaugural: true,
  }),
  makeEntry('women-t20i', 4, 'Lata Mondal', 'লতা মণ্ডল', '2012-08-28', 'Ireland', 'আয়ারল্যান্ড', 'Clontarf, Dublin', 'ডাবলিন, আয়ারল্যান্ড', {
    playerId: 'lata-mondal',
    inaugural: true,
  }),
  makeEntry('women-t20i', 5, 'Nuzhat Tasnia', 'নুজহাত তাসনিয়া', '2012-08-28', 'Ireland', 'আয়ারল্যান্ড', 'Clontarf, Dublin', 'ডাবলিন, আয়ারল্যান্ড', {
    inaugural: true,
  }),
  makeEntry('women-t20i', 6, 'Ritu Moni', 'ঋতু মনি', '2012-08-28', 'Ireland', 'আয়ারল্যান্ড', 'Clontarf, Dublin', 'ডাবলিন, আয়ারল্যান্ড', {
    playerId: 'ritu-moni',
    inaugural: true,
  }),
  makeEntry('women-t20i', 7, 'Rumana Ahmed', 'রুমানা আহমেদ', '2012-08-28', 'Ireland', 'আয়ারল্যান্ড', 'Clontarf, Dublin', 'ডাবলিন, আয়ারল্যান্ড', {
    playerId: 'rumana-ahmed',
    inaugural: true,
    debutHighlightEn: 'Player of the Final in Bangladesh’s 2018 Women’s Asia Cup triumph.',
    debutHighlightBn: '২০১৮ নারী এশিয়া কাপ ফাইনালের ম্যাচসেরা।',
  }),
  makeEntry('women-t20i', 8, 'Salma Khatun', 'সালমা খাতুন', '2012-08-28', 'Ireland', 'আয়ারল্যান্ড', 'Clontarf, Dublin', 'ডাবলিন, আয়ারল্যান্ড', {
    playerId: 'salma-khatun',
    inaugural: true,
    debutHighlightEn: 'Inaugural Women’s T20I captain who lifted the 2018 Asia Cup trophy.',
    debutHighlightBn: 'অভিষেক নারী টি-টোয়েন্টি অধিনায়ক ও ২০১৮ এশিয়া কাপ চ্যাম্পিয়ন।',
  }),
  makeEntry('women-t20i', 9, 'Sanjida Islam', 'সঞ্জিদা ইসলাম', '2012-08-28', 'Ireland', 'আয়ারল্যান্ড', 'Clontarf, Dublin', 'ডাবলিন, আয়ারল্যান্ড', {
    inaugural: true,
  }),
  makeEntry('women-t20i', 10, 'Sharmin Akhter Supta', 'শারমিন আক্তার সুপ্তা', '2012-08-28', 'Ireland', 'আয়ারল্যান্ড', 'Clontarf, Dublin', 'ডাবলিন, আয়ারল্যান্ড', {
    playerId: 'sharmin-akhter',
    inaugural: true,
  }),
  makeEntry('women-t20i', 11, 'Shukhtara Rahman', 'শুকতারা রহমান', '2012-08-28', 'Ireland', 'আয়ারল্যান্ড', 'Clontarf, Dublin', 'ডাবলিন, আয়ারল্যান্ড', {
    inaugural: true,
  }),
  makeEntry('women-t20i', 13, 'Fahima Khatun', 'ফাহিমা খাতুন', '2013-04-02', 'India', 'ভারত', 'Vadodara, India', 'ভাদোদরা, ভারত', {
    playerId: 'fahima-khatun',
    debutHighlightEn: 'First Bangladeshi woman to take a T20I hat-trick (2018 vs UAE).',
    debutHighlightBn: 'নারী টি-টোয়েন্টিতে বাংলাদেশের প্রথম হ্যাটট্রিক শিকারী (২০১৮)।',
  }),
  makeEntry('women-t20i', 16, 'Shamima Sultana', 'শামীমা সুলতানা', '2014-03-08', 'Pakistan', 'পাকিস্তান', 'Cox’s Bazar', 'কক্সবাজার', {
    playerId: 'shamima-sultana',
  }),
  makeEntry('women-t20i', 18, 'Nahida Akter', 'নাহিদা আক্তার', '2015-09-30', 'Pakistan', 'পাকিস্তান', 'Southend Club, Karachi', 'করাচি, পাকিস্তান', {
    playerId: 'nahida-akter',
  }),
  makeEntry('women-t20i', 19, 'Nigar Sultana Joty', 'নিগার সুলতানা জ্যোতি', '2015-09-30', 'Pakistan', 'পাকিস্তান', 'Southend Club, Karachi', 'করাচি, পাকিস্তান', {
    playerId: 'nigar-sultana',
    debutHighlightEn: 'Bangladesh Women’s all-time T20I runs leader and 2024 T20 WC captain.',
    debutHighlightBn: 'নারী টি-টোয়েন্টিতে বাংলাদেশের সর্বোচ্চ রানসংগ্রাহক ও অধিনায়ক।',
  }),
  makeEntry('women-t20i', 23, 'Murshida Khatun', 'মুর্শিদা খাতুন', '2018-05-20', 'South Africa', 'দক্ষিণ আফ্রিকা', 'Bloemfontein', 'ব্লুমফন্টেইন, দক্ষিণ আফ্রিকা', {
    playerId: 'murshida-khatun',
  }),
  makeEntry('women-t20i', 24, 'Sobhana Mostary', 'সোভানা মোস্তারি', '2019-08-23', 'Netherlands', 'নেদারল্যান্ডস', 'Utrecht, Netherlands', 'উট্রেখট, নেদারল্যান্ডস', {
    playerId: 'sobhana-mostary',
  }),
  makeEntry('women-t20i', 26, 'Sanjida Akter Meghla', 'সঞ্জিদা আক্তার মেঘলা', '2019-09-03', 'Scotland', 'স্কটল্যান্ড', 'Dundee, Scotland', 'ডান্ডি, স্কটল্যান্ড', {
    playerId: 'sanjida-meghla',
  }),
  makeEntry('women-t20i', 32, 'Dilara Akter', 'দিলারা আক্তার', '2022-12-02', 'New Zealand', 'নিউজিল্যান্ড', 'Hagley Oval, Christchurch', 'ক্রাইস্টচার্চ, নিউজিল্যান্ড', {
    playerId: 'dilara-akter',
  }),
  makeEntry('women-t20i', 33, 'Marufa Akter', 'মারুফা আক্তার', '2022-12-04', 'New Zealand', 'নিউজিল্যান্ড', 'University Oval, Dunedin', 'ডানেডিন, নিউজিল্যান্ড', {
    playerId: 'marufa-akter',
  }),
  makeEntry('women-t20i', 34, 'Shorna Akter', 'স্বর্ণা আক্তার', '2023-02-12', 'Sri Lanka', 'শ্রীলঙ্কা', 'Newlands, Cape Town', 'কেপটাউন, দক্ষিণ আফ্রিকা', {
    playerId: 'shorna-akter',
  }),
  makeEntry('women-t20i', 35, 'Rabeya Khan', 'রাবেয়া খান', '2019-12-03', 'Nepal', 'নেপাল', 'Pokhara, Nepal', 'পোখারা, নেপাল', {
    playerId: 'rabeya-khan',
  }),
  makeEntry('women-t20i', 36, 'Sultana Khatun', 'সুলতানা খাতুন', '2023-05-09', 'Sri Lanka', 'শ্রীলঙ্কা', 'SSC, Colombo', 'কলম্বো, শ্রীলঙ্কা', {
    playerId: 'sultana-khatun',
  }),
  makeEntry('women-t20i', 39, 'Sumaiya Akter', 'সুমাইয়া আক্তার', '2023-12-03', 'South Africa', 'দক্ষিণ আফ্রিকা', 'Benoni, South Africa', 'বেনোনি, দক্ষিণ আফ্রিকা', {
    playerId: 'sumaiya-akhter',
  }),
];

export function getCapsByFormat(formatKey: CapFormatKey): CapWallEntry[] {
  return CAP_WALL_ENTRIES.filter((entry) => entry.formatKey === formatKey).sort(
    (a, b) => a.capNumber - b.capNumber
  );
}

export function getPlayerOfficialCaps(playerId: string): CapWallEntry[] {
  const orderIndex = new Map(CAP_FORMAT_ORDER.map((k, idx) => [k, idx]));
  return CAP_WALL_ENTRIES.filter((entry) => entry.playerId === playerId).sort(
    (a, b) => (orderIndex.get(a.formatKey) ?? 99) - (orderIndex.get(b.formatKey) ?? 99)
  );
}

export function formatCapDebutDate(isoDate: string, lang: 'en' | 'bn'): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
  if (!m) return isoDate;
  const dt = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  return dt.toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-US', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}
