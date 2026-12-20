export type PartnershipCategory = 'batting' | 'bowling' | 'tigresses';
export type PartnershipMetricType = 'stand-runs' | 'career-runs' | 'career-wickets';

export interface PartnershipPartner {
  playerId: string;
  labelEn: string;
  labelBn: string;
  value: number;
  suffix?: string;
}

export interface PartnershipEntry {
  id: string;
  category: PartnershipCategory;
  format: 'Test' | 'ODI' | 'T20I' | 'W-ODI' | 'W-T20I';
  metricType: PartnershipMetricType;
  totalValue: number;
  unbroken?: boolean;
  headlineStatEn: string;
  headlineStatBn: string;
  splitNoteEn: string;
  splitNoteBn: string;
  titleEn: string;
  titleBn: string;
  wicketLabelEn?: string;
  wicketLabelBn?: string;
  opponentEn: string;
  opponentBn: string;
  venueEn: string;
  venueBn: string;
  yearLabelEn: string;
  yearLabelBn: string;
  storyEn: string;
  storyBn: string;
  matchId?: string;
  playerA: PartnershipPartner;
  playerB: PartnershipPartner;
}

export const PARTNERSHIP_VAULT: PartnershipEntry[] = [
  // =========================================================================
  // MEN'S ICONIC BATTING STANDS (7)
  // =========================================================================
  {
    id: 'shakib-mushfiq-359-nz',
    category: 'batting',
    format: 'Test',
    metricType: 'stand-runs',
    totalValue: 359,
    headlineStatEn: '359 Runs',
    headlineStatBn: '৩৫৯ রান',
    splitNoteEn: 'Individual innings scores during the stand',
    splitNoteBn: 'জুটি চলাকালীন দুজনের ব্যক্তিগত ইনিংস',
    titleEn: 'The Wellington Mountain',
    titleBn: 'ওয়েলিংটনের মহাকাব্যিক জুটি',
    wicketLabelEn: '5th Wicket',
    wicketLabelBn: '৫ম উইকেট',
    opponentEn: 'New Zealand',
    opponentBn: 'নিউজিল্যান্ড',
    venueEn: 'Basin Reserve, Wellington',
    venueBn: 'বেসিন রিজার্ভ, ওয়েলিংটন',
    yearLabelEn: '2017',
    yearLabelBn: '২০১৭',
    storyEn:
      'Bangladesh’s highest-ever partnership in any format. Shakib Al Hasan struck a record-shattering 217 alongside Mushfiqur Rahim’s captaincy masterclass of 159 against Boult, Southee, and Wagner.',
    storyBn:
      'যেকোনো ফরম্যাটে বাংলাদেশের সর্বোচ্চ জুটি। বোল্ট, সাউদি ও ওয়াগনারদের সামলে সাকিবের রেকর্ড ২১৭ ও মুশফিকের ১৫৯ রানের অবিশ্বাস্য প্রতিরোধ।',
    playerA: {
      playerId: 'shakib-al-hasan',
      labelEn: 'Shakib Al Hasan',
      labelBn: 'সাকিব আল হাসান',
      value: 217,
    },
    playerB: {
      playerId: 'mushfiqur-rahim',
      labelEn: 'Mushfiqur Rahim',
      labelBn: 'মুশফিকুর রহিম',
      value: 159,
    },
  },
  {
    id: 'litton-tamim-292-zim',
    category: 'batting',
    format: 'ODI',
    metricType: 'stand-runs',
    totalValue: 292,
    headlineStatEn: '292 Runs',
    headlineStatBn: '২৯২ রান',
    splitNoteEn: 'Final individual ODI scores in Sylhet',
    splitNoteBn: 'সিলেটে দুজনের চূড়ান্ত ব্যক্তিগত রান',
    titleEn: 'The Sylhet Opening Record',
    titleBn: 'সিলেটে রেকর্ড উদ্বোধনী জুটি',
    wicketLabelEn: '1st Wicket',
    wicketLabelBn: '১ম উইকেট',
    opponentEn: 'Zimbabwe',
    opponentBn: 'জিম্বাবুয়ে',
    venueEn: 'Sylhet International Cricket Stadium',
    venueBn: 'সিলেট আন্তর্জাতিক ক্রিকেট স্টেডিয়াম',
    yearLabelEn: '2020',
    yearLabelBn: '২০২০',
    storyEn:
      'Bangladesh’s highest ODI partnership of all time. Litton Das hammered 176—a national ODI record—while Tamim Iqbal remained unbeaten on 128* in a rain-shortened demolition.',
    storyBn:
      'বাংলাদেশের ওয়ানডে ইতিহাসের সর্বোচ্চ জুটি। লিটন দাসের জাতীয় রেকর্ড ১৭৬ ও তামিম ইকবালের অপরাজিত ১২৮* রানে উড়ে যায় জিম্বাবুয়ে।',
    playerA: {
      playerId: 'litton-das',
      labelEn: 'Litton Das',
      labelBn: 'লিটন দাস',
      value: 176,
    },
    playerB: {
      playerId: 'tamim-iqbal',
      labelEn: 'Tamim Iqbal',
      labelBn: 'তামিম ইকবাল',
      value: 128,
      suffix: '*',
    },
  },
  {
    id: 'mushfiq-mominul-266-zim',
    category: 'batting',
    format: 'Test',
    metricType: 'stand-runs',
    totalValue: 266,
    headlineStatEn: '266 Runs',
    headlineStatBn: '২৬৬ রান',
    splitNoteEn: 'Final individual Test scores in Mirpur',
    splitNoteBn: 'মিরপুর টেস্টে দুজনের চূড়ান্ত ইনিংস',
    titleEn: 'Mirpur Rescue from 26/3',
    titleBn: '২৬/৩ থেকে মিরপুর উদ্ধার',
    wicketLabelEn: '4th Wicket',
    wicketLabelBn: '৪র্থ উইকেট',
    opponentEn: 'Zimbabwe',
    opponentBn: 'জিম্বাবুয়ে',
    venueEn: 'Sher-e-Bangla Stadium, Mirpur',
    venueBn: 'শেরেবাংলা স্টেডিয়াম, মিরপুর',
    yearLabelEn: '2018',
    yearLabelBn: '২০১৮',
    storyEn:
      'After losing three quick wickets on the opening morning, Mushfiqur Rahim batted through to 219*—the first Bangladesh keeper to score two Test double tons—supported by Mominul Haque’s 161.',
    storyBn:
      'সকালে ৩ উইকেট হারানোর পর মমিনুলের ১৬১ ও মুশফিকের অপরাজিত ২১৯* রানের ইতিহাস গড়া জুটিতে বড় সংগ্রহ পায় বাংলাদেশ।',
    playerA: {
      playerId: 'mushfiqur-rahim',
      labelEn: 'Mushfiqur Rahim',
      labelBn: 'মুশফিকুর রহিম',
      value: 219,
      suffix: '*',
    },
    playerB: {
      playerId: 'mominul-haque',
      labelEn: 'Mominul Haque',
      labelBn: 'মমিনুল হক',
      value: 161,
    },
  },
  {
    id: 'shakib-mahmudullah-224-nz',
    category: 'batting',
    format: 'ODI',
    metricType: 'stand-runs',
    totalValue: 224,
    headlineStatEn: '224 Runs',
    headlineStatBn: '২২৪ রান',
    splitNoteEn: 'Twin centuries rescuing Bangladesh from 33/4',
    splitNoteBn: '৩৩/৪ থেকে জোড়া সেঞ্চুরিতে ঐতিহাসিক জয়',
    titleEn: 'Cardiff Champions Trophy Miracle',
    titleBn: 'কার্ডিফ চ্যাম্পিয়ন্স ট্রফি রূপকথা',
    wicketLabelEn: '5th Wicket',
    wicketLabelBn: '৫ম উইকেট',
    opponentEn: 'New Zealand',
    opponentBn: 'নিউজিল্যান্ড',
    venueEn: 'Sophia Gardens, Cardiff',
    venueBn: 'সোফিয়া গার্ডেনস, কার্ডিফ',
    yearLabelEn: '2017',
    yearLabelBn: '২০১৭',
    storyEn:
      'Chasing 266 in a do-or-die Champions Trophy clash, Bangladesh slumped to 33/4 before Shakib (114) and Mahmudullah (102*) stitched the nation’s most famous ODI rescue to reach their maiden ICC semi-final.',
    storyBn:
      '২৬৬ রান তাড়ায় ৩৩/৪ অবস্থা থেকে সাকিব (১১৪) ও মাহমুদউল্লাহর (১০২*) জোড়া সেঞ্চুরিতে প্রথমবার আইসিসি সেমিফাইনালে ওঠে বাংলাদেশ।',
    matchId: '2017-cardiff-champions-trophy-nz',
    playerA: {
      playerId: 'shakib-al-hasan',
      labelEn: 'Shakib Al Hasan',
      labelBn: 'সাকিব আল হাসান',
      value: 114,
    },
    playerB: {
      playerId: 'mahmudullah-riyad',
      labelEn: 'Mahmudullah',
      labelBn: 'মাহমুদউল্লাহ',
      value: 102,
      suffix: '*',
    },
  },
  {
    id: 'shakib-litton-189-wi',
    category: 'batting',
    format: 'ODI',
    metricType: 'stand-runs',
    totalValue: 189,
    unbroken: true,
    headlineStatEn: '189* Runs',
    headlineStatBn: '১৮৯* রান',
    splitNoteEn: 'Unbeaten innings scores during the Taunton chase',
    splitNoteBn: 'টনটনে ৩২২ তাড়ায় দুজনের অপরাজিত ইনিংস',
    titleEn: 'Taunton 322 World Cup Demolition',
    titleBn: 'টনটনে ৩২২ রানের অবিচ্ছিন্ন তাড়া',
    wicketLabelEn: '4th Wicket',
    wicketLabelBn: '৪র্থ উইকেট',
    opponentEn: 'West Indies',
    opponentBn: 'ওয়েস্ট ইন্ডিজ',
    venueEn: 'County Ground, Taunton',
    venueBn: 'কাউন্টি গ্রাউন্ড, টনটন',
    yearLabelEn: '2019',
    yearLabelBn: '২০১৯',
    storyEn:
      'With 51 balls to spare, Shakib Al Hasan (124*) and World Cup debutant Litton Das (94*) turned a daunting 322-run target into a clinical, unbroken highlight reel.',
    storyBn:
      '৫১ বল হাতে রেখেই সাকিব আল হাসান (১২৪*) ও লিটন দাসের (৯৪*) অবিচ্ছিন্ন জুটিতে বিশ্বকাপে বাংলাদেশের সর্বোচ্চ রান তাড়া।',
    playerA: {
      playerId: 'shakib-al-hasan',
      labelEn: 'Shakib Al Hasan',
      labelBn: 'সাকিব আল হাসান',
      value: 124,
      suffix: '*',
    },
    playerB: {
      playerId: 'litton-das',
      labelEn: 'Litton Das',
      labelBn: 'লিটন দাস',
      value: 94,
      suffix: '*',
    },
  },
  {
    id: 'litton-miraz-165-pak',
    category: 'batting',
    format: 'Test',
    metricType: 'stand-runs',
    totalValue: 165,
    headlineStatEn: '165 Runs',
    headlineStatBn: '১৬৫ রান',
    splitNoteEn: 'Individual innings scores after arriving at 26/6',
    splitNoteBn: '২৬/৬ অবস্থায় নেমে দুজনের ইনিংস',
    titleEn: 'Rawalpindi 26/6 Counter-Attack',
    titleBn: 'রাওয়ালপিন্ডিতে ২৬/৬ থেকে প্রত্যাবর্তন',
    wicketLabelEn: '7th Wicket',
    wicketLabelBn: '৭ম উইকেট',
    opponentEn: 'Pakistan',
    opponentBn: 'পাকিস্তান',
    venueEn: 'Rawalpindi Cricket Stadium',
    venueBn: 'রাওয়ালপিন্ডি ক্রিকেট স্টেডিয়াম',
    yearLabelEn: '2024',
    yearLabelBn: '২০২৪',
    storyEn:
      'One of Test cricket’s boldest rescues. Staring down oblivion at 26/6 in Rawalpindi, Litton Das (138) and Mehidy Hasan Miraz (78) silenced the home pacers to inspire a historic 2-0 away Test whitewash.',
    storyBn:
      'টেস্ট ক্রিকেটের অন্যতম সেরা প্রত্যাবর্তন—২৬/৬ থেকে লিটনের ১৩৮ ও মিরাজের ৭৮ রানে পাকিস্তানের মাটিতে ২-০ ঐতিহাসিক সিরিজ জয়।',
    matchId: '2024-rawalpindi-pakistan-sweep',
    playerA: {
      playerId: 'litton-das',
      labelEn: 'Litton Das',
      labelBn: 'লিটন দাস',
      value: 138,
    },
    playerB: {
      playerId: 'mehidy-hasan-miraz',
      labelEn: 'Mehidy Hasan Miraz',
      labelBn: 'মেহেদী হাসান মিরাজ',
      value: 78,
    },
  },
  {
    id: 'ashraful-bashar-130-aus',
    category: 'batting',
    format: 'ODI',
    metricType: 'stand-runs',
    totalValue: 130,
    headlineStatEn: '130 Runs',
    headlineStatBn: '১৩০ রান',
    splitNoteEn: 'Individual scores in the Cardiff giant-killing',
    splitNoteBn: 'কার্ডিফে অস্ট্রেলিয়া বধের ব্যক্তিগত স্কোর',
    titleEn: 'Cardiff 2005 Giant-Killing Stand',
    titleBn: 'কার্ডিফ ২০০৫: বিশ্বচ্যাম্পিয়ন বধের জুটি',
    wicketLabelEn: '4th Wicket',
    wicketLabelBn: '৪র্থ উইকেট',
    opponentEn: 'Australia',
    opponentBn: 'অস্ট্রেলিয়া',
    venueEn: 'Sophia Gardens, Cardiff',
    venueBn: 'সোফিয়া গার্ডেনস, কার্ডিফ',
    yearLabelEn: '2005',
    yearLabelBn: '২০০৫',
    storyEn:
      'Against McGrath, Gillespie, and Kasprowicz, young prodigy Mohammad Ashraful (100) and captain Habibul Bashar (47) calmly steered Bangladesh to the most shocking ODI upset of the decade.',
    storyBn:
      'ম্যাকগ্রা-গিলেস্পিদের বিপক্ষে মোহাম্মদ আশরাফুল (১০০) ও অধিনায়ক হাবিবুল বাশারের (৪৭) জুটিতে বিশ্বক্রিকেট কাঁপানো জয়।',
    matchId: '2005-cardiff-australia',
    playerA: {
      playerId: 'mohammad-ashraful',
      labelEn: 'Mohammad Ashraful',
      labelBn: 'মোহাম্মদ আশরাফুল',
      value: 100,
    },
    playerB: {
      playerId: 'habibul-bashar',
      labelEn: 'Habibul Bashar',
      labelBn: 'হাবিবুল বাশার',
      value: 47,
    },
  },

  // =========================================================================
  // MEN'S ICONIC BOWLING DUOS (5 — Exact career totals from players.json)
  // =========================================================================
  {
    id: 'shakib-mashrafe-odi-tandem',
    category: 'bowling',
    format: 'ODI',
    metricType: 'career-wickets',
    totalValue: 587,
    headlineStatEn: '587 Wickets',
    headlineStatBn: '৫৮৭ উইকেট',
    splitNoteEn: 'Combined career ODI wickets in Cricketer.bd archive',
    splitNoteBn: 'দুই কিংবদন্তির সম্মিলিত ক্যারিয়ার ওয়ানডে উইকেট',
    titleEn: 'The Golden-Era ODI Spearheads',
    titleBn: 'সোনালি যুগের ওয়ানডে বোলিং যুগলবন্দি',
    opponentEn: 'All Opponents',
    opponentBn: 'সব প্রতিপক্ষ',
    venueEn: 'World Cricket Arenas',
    venueBn: 'বিশ্ব ক্রিকেটের সব মঞ্চ',
    yearLabelEn: '2006–2023',
    yearLabelBn: '২০০৬–২০২৩',
    storyEn:
      'Bangladesh’s defining white-ball bowling combination for over a decade—Mashrafe’s new-ball fire and captaincy paired with Shakib’s relentless middle-overs control delivered the 2015–2019 golden era.',
    storyBn:
      'নতুন বলে মাশরাফির আগ্রাসন আর মাঝের ওভারে সাকিবের মিতব্যয়ী স্পিন—বাংলাদেশ ক্রিকেটের সোনালি যুগের মূল চালিকাশক্তি।',
    playerA: {
      playerId: 'shakib-al-hasan',
      labelEn: 'Shakib Al Hasan',
      labelBn: 'সাকিব আল হাসান',
      value: 317,
    },
    playerB: {
      playerId: 'mashrafe-mortaza',
      labelEn: 'Mashrafe Mortaza',
      labelBn: 'মাশরাফি বিন মুর্তজা',
      value: 270,
    },
  },
  {
    id: 'shakib-razzak-odi-spin',
    category: 'bowling',
    format: 'ODI',
    metricType: 'career-wickets',
    totalValue: 524,
    headlineStatEn: '524 Wickets',
    headlineStatBn: '৫২৪ উইকেট',
    splitNoteEn: 'Combined career ODI wickets in Cricketer.bd archive',
    splitNoteBn: 'সম্মিলিত ক্যারিয়ার ওয়ানডে উইকেট',
    titleEn: 'The Left-Arm Spin Stranglehold',
    titleBn: 'বাঁহাতি স্পিনের জাদুকরী ফাঁদ',
    opponentEn: 'All Opponents',
    opponentBn: 'সব প্রতিপক্ষ',
    venueEn: 'Mirpur & Subcontinent',
    venueBn: 'মিরপুর ও উপমহাদেশ',
    yearLabelEn: '2006–2014',
    yearLabelBn: '২০০৬–২০১৪',
    storyEn:
      'Before Bangladesh had world-class pacers, Abdur Razzak (207) and Shakib Al Hasan (317) turned Mirpur into a fortress, choking visiting batting orders for twenty consecutive overs.',
    storyBn:
      'মিরপুরকে দুর্গে পরিণত করার পেছনে সাকিব আল হাসান (৩১৭) ও আব্দুর রাজ্জাকের (২০৭) বাঁহাতি স্পিন জুটির অবদান অবিস্মরণীয়।',
    playerA: {
      playerId: 'shakib-al-hasan',
      labelEn: 'Shakib Al Hasan',
      labelBn: 'সাকিব আল হাসান',
      value: 317,
    },
    playerB: {
      playerId: 'abdur-razzak',
      labelEn: 'Abdur Razzak',
      labelBn: 'আব্দুর রাজ্জাক',
      value: 207,
    },
  },
  {
    id: 'taijul-shakib-test-spin',
    category: 'bowling',
    format: 'Test',
    metricType: 'career-wickets',
    totalValue: 516,
    headlineStatEn: '516 Wickets',
    headlineStatBn: '৫১৬ উইকেট',
    splitNoteEn: 'Combined career Test wickets in Cricketer.bd archive',
    splitNoteBn: 'সম্মিলিত ক্যারিয়ার টেস্ট উইকেট',
    titleEn: 'All-Time Test Spin Titans',
    titleBn: 'সর্বকালের সেরা টেস্ট স্পিন জুটি',
    opponentEn: 'All Test Nations',
    opponentBn: 'সব টেস্ট দেশ',
    venueEn: 'Home & Overseas Tests',
    venueBn: 'দেশ ও বিদেশের টেস্ট',
    yearLabelEn: '2014–2026',
    yearLabelBn: '২০১৪–২০২৬',
    storyEn:
      'Bangladesh’s two highest Test wicket-takers in history. Together Taijul Islam (270) and Shakib Al Hasan (246) formed a relentless left-arm orthodox axis across five-day battles worldwide.',
    storyBn:
      'বাংলাদেশের টেস্ট ইতিহাসের শীর্ষ দুই উইকেটশিকারি—তাইজুল ইসলাম (২৭০) ও সাকিব আল হাসান (২৪৬) মিলে গড়েছেন অপ্রতিরোধ্য স্পিন অক্ষ।',
    playerA: {
      playerId: 'taijul-islam',
      labelEn: 'Taijul Islam',
      labelBn: 'তাইজুল ইসলাম',
      value: 270,
    },
    playerB: {
      playerId: 'shakib-al-hasan',
      labelEn: 'Shakib Al Hasan',
      labelBn: 'সাকিব আল হাসান',
      value: 246,
    },
  },
  {
    id: 'shakib-miraz-test-allround',
    category: 'bowling',
    format: 'Test',
    metricType: 'career-wickets',
    totalValue: 470,
    headlineStatEn: '470 Wickets',
    headlineStatBn: '৪৭০ উইকেট',
    splitNoteEn: 'Combined career Test wickets in Cricketer.bd archive',
    splitNoteBn: 'সম্মিলিত ক্যারিয়ার টেস্ট উইকেট',
    titleEn: 'Mirpur Giant-Slayers Tandem',
    titleBn: 'মিরপুর টেস্ট জয়ের অলরাউন্ড জুটি',
    opponentEn: 'England, Australia & Pakistan',
    opponentBn: 'ইংল্যান্ড, অস্ট্রেলিয়া ও পাকিস্তান',
    venueEn: 'Mirpur & Rawalpindi',
    venueBn: 'মিরপুর ও রাওয়ালপিন্ডি',
    yearLabelEn: '2016–2026',
    yearLabelBn: '২০১৬–২০২৬',
    storyEn:
      'From Mirpur 2016 against England to Rawalpindi 2024 in Pakistan, left-arm Shakib (246) and off-spinner Miraz (224) delivered Bangladesh’s most memorable red-ball triumphs.',
    storyBn:
      '২০১৬ ইংল্যান্ড বধ থেকে ২০২৪ রাওয়ালপিন্ডি টেস্ট জয়—সাকিব (২৪৬) ও মিরাজের (২২৪) অলরাউন্ড স্পিন জুটি ছিল বাংলাদেশের বড় শক্তি।',
    matchId: '2016-mirpur-test-england',
    playerA: {
      playerId: 'shakib-al-hasan',
      labelEn: 'Shakib Al Hasan',
      labelBn: 'সাকিব আল হাসান',
      value: 246,
    },
    playerB: {
      playerId: 'mehidy-hasan-miraz',
      labelEn: 'Mehidy Hasan Miraz',
      labelBn: 'মেহেদী হাসান মিরাজ',
      value: 224,
    },
  },
  {
    id: 'mustafizur-taskin-t20i-pace',
    category: 'bowling',
    format: 'T20I',
    metricType: 'career-wickets',
    totalValue: 266,
    headlineStatEn: '266 Wickets',
    headlineStatBn: '২৬৬ উইকেট',
    splitNoteEn: 'Combined career T20I wickets in Cricketer.bd archive',
    splitNoteBn: 'সম্মিলিত ক্যারিয়ার টি-টোয়েন্টি উইকেট',
    titleEn: 'Modern T20I Pace Strike Force',
    titleBn: 'আধুনিক টি-টোয়েন্টি পেস আক্রমণ',
    opponentEn: 'All Opponents',
    opponentBn: 'সব প্রতিপক্ষ',
    venueEn: 'Powerplays & Death Overs',
    venueBn: 'পাওয়ারপ্লে ও ডেথ ওভার',
    yearLabelEn: '2015–2026',
    yearLabelBn: '২০১৫–২০২৬',
    storyEn:
      'Taskin Ahmed’s high-velocity powerplay bursts (106) combined with Mustafizur Rahman’s deceptive death-over cutters (160) transformed Bangladesh into a genuine T20 bowling threat.',
    storyBn:
      'পাওয়ারপ্লেতে তাসকিনের গতি (১০৬) ও ডেথ ওভারে মুস্তাফিজের কাটার (১৬০) বাংলাদেশকে আধুনিক টি-টোয়েন্টিতে নতুন শক্তি দিয়েছে।',
    playerA: {
      playerId: 'mustafizur-rahman',
      labelEn: 'Mustafizur Rahman',
      labelBn: 'মুস্তাফিজুর রহমান',
      value: 160,
    },
    playerB: {
      playerId: 'taskin-ahmed',
      labelEn: 'Taskin Ahmed',
      labelBn: 'তাসকিন আহমেদ',
      value: 106,
    },
  },

  // =========================================================================
  // WOMEN'S TIGRESSES STANDS & DUOS (4 — Exact archive totals from players.json)
  // =========================================================================
  {
    id: 'fargana-nigar-wodi-batting',
    category: 'tigresses',
    format: 'W-ODI',
    metricType: 'career-runs',
    totalValue: 2404,
    headlineStatEn: '2,404 Runs',
    headlineStatBn: '২,৪০৪ রান',
    splitNoteEn: 'Combined career W-ODI runs in Cricketer.bd archive',
    splitNoteBn: 'সম্মিলিত ক্যারিয়ার নারী ওয়ানডে রান',
    titleEn: 'The Tigresses Batting Pillars',
    titleBn: 'টাইগ্রেস ব্যাটিংয়ের দুই স্তম্ভ',
    opponentEn: 'Pakistan, India & World Cup',
    opponentBn: 'পাকিস্তান, ভারত ও বিশ্বকাপ',
    venueEn: 'Hamilton & Mirpur',
    venueBn: 'হ্যামিল্টন ও মিরপুর',
    yearLabelEn: '2015–2026',
    yearLabelBn: '২০১৫–২০২৬',
    storyEn:
      'Fargana Hoque (1,507 — Bangladesh’s first W-ODI centurion) and captain Nigar Sultana Joty (897) carried the Tigresses through their maiden World Cup victory in 2022 and landmark 2023 series wins.',
    storyBn:
      'দেশের প্রথম নারী ওয়ানডে সেঞ্চুরিয়ান ফারজানা হক (১,৫০৭) ও অধিনায়ক নিগার সুলতানা জ্যোতি (৮৯৭) মিলে এগিয়ে নিয়েছেন টাইগ্রেসদের ব্যাটিং।',
    matchId: '2022-womens-wc-pakistan-hamilton',
    playerA: {
      playerId: 'fargana-hoque',
      labelEn: 'Fargana Hoque',
      labelBn: 'ফারজানা হক',
      value: 1507,
    },
    playerB: {
      playerId: 'nigar-sultana',
      labelEn: 'Nigar Sultana',
      labelBn: 'নিগার সুলতানা',
      value: 897,
    },
  },
  {
    id: 'salma-rumana-wt20i-spin',
    category: 'tigresses',
    format: 'W-T20I',
    metricType: 'career-wickets',
    totalValue: 155,
    headlineStatEn: '155 Wickets',
    headlineStatBn: '১৫৫ উইকেট',
    splitNoteEn: 'Combined career W-T20I wickets in Cricketer.bd archive',
    splitNoteBn: 'সম্মিলিত ক্যারিয়ার নারী টি-টোয়েন্টি উইকেট',
    titleEn: '2018 Asia Cup Champion Spin Twins',
    titleBn: '২০১৮ এশিয়া কাপজয়ী স্পিন জুটি',
    opponentEn: 'India & Asia Cup Rivals',
    opponentBn: 'ভারত ও এশিয়া কাপ প্রতিপক্ষ',
    venueEn: 'Kinrara Oval & Global Venues',
    venueBn: 'কিনরারা ওভাল ও বিশ্বমঞ্চ',
    yearLabelEn: '2012–2023',
    yearLabelBn: '২০১২–২০২৩',
    storyEn:
      'Trailblazing captain Salma Khatun (80) and leg-spinner Rumana Ahmed (75) powered Bangladesh’s unforgettable 2018 Women’s Asia Cup triumph—the nation’s first senior continental title.',
    storyBn:
      'সালমা খাতুন (৮০) ও রুমানা আহমেদের (৭৫) দুর্দান্ত স্পিন জুটিতে ২০১৮ সালে ভারতের বিপক্ষে জিতে প্রথম এশিয়া কাপ শিরোপা আনে বাংলাদেশ।',
    matchId: '2018-womens-asia-cup-final',
    playerA: {
      playerId: 'salma-khatun',
      labelEn: 'Salma Khatun',
      labelBn: 'সালমা খাতুন',
      value: 80,
    },
    playerB: {
      playerId: 'rumana-ahmed',
      labelEn: 'Rumana Ahmed',
      labelBn: 'রুমানা আহমেদ',
      value: 75,
    },
  },
  {
    id: 'nahida-rabeya-wodi-spin',
    category: 'tigresses',
    format: 'W-ODI',
    metricType: 'career-wickets',
    totalValue: 116,
    headlineStatEn: '116 Wickets',
    headlineStatBn: '১১৬ উইকেট',
    splitNoteEn: 'Combined career W-ODI wickets in Cricketer.bd archive',
    splitNoteBn: 'সম্মিলিত ক্যারিয়ার নারী ওয়ানডে উইকেট',
    titleEn: 'The Next-Gen Tigresses Spin Axis',
    titleBn: 'নতুন প্রজন্মের টাইগ্রেস স্পিন জুটি',
    opponentEn: 'India, Pakistan & All Rivals',
    opponentBn: 'ভারত, পাকিস্তান ও সব প্রতিপক্ষ',
    venueEn: 'Mirpur & Chattogram',
    venueBn: 'মিরপুর ও চট্টগ্রাম',
    yearLabelEn: '2022–2026',
    yearLabelBn: '২০২২–২০২৬',
    storyEn:
      'Left-arm orthodox strike bowler Nahida Akter (81) and fearless leg-spinner Rabeya Khan (35) spearhead the Tigresses’ modern bilateral series upsets at home and abroad.',
    storyBn:
      'বাঁহাতি স্পিনার নাহিদা আক্তার (৮১) ও লেগ-স্পিনার রাবেয়া খান (৩৫) মিলে তৈরি করেছেন আধুনিক টাইগ্রেস দলের সবচেয়ে কার্যকর স্পিন আক্রমণ।',
    playerA: {
      playerId: 'nahida-akter',
      labelEn: 'Nahida Akter',
      labelBn: 'নাহিদা আক্তার',
      value: 81,
    },
    playerB: {
      playerId: 'rabeya-khan',
      labelEn: 'Rabeya Khan',
      labelBn: 'রাবেয়া খান',
      value: 35,
    },
  },
  {
    id: 'jahanara-marufa-wt20i-pace',
    category: 'tigresses',
    format: 'W-T20I',
    metricType: 'career-wickets',
    totalValue: 73,
    headlineStatEn: '73 Wickets',
    headlineStatBn: '৭৩ উইকেট',
    splitNoteEn: 'Combined career W-T20I wickets in Cricketer.bd archive',
    splitNoteBn: 'সম্মিলিত ক্যারিয়ার নারী টি-টোয়েন্টি উইকেট',
    titleEn: 'Passing the Tigresses Pace Torch',
    titleBn: 'টাইগ্রেস পেস বোলিংয়ের মশাল বদল',
    opponentEn: 'All Women’s Int’l Sides',
    opponentBn: 'সব নারী আন্তর্জাতিক দল',
    venueEn: 'World Cups & Bilateral Tours',
    venueBn: 'বিশ্বকাপ ও দ্বিপাক্ষিক সিরিজ',
    yearLabelEn: '2012–2026',
    yearLabelBn: '২০১২–২০২৬',
    storyEn:
      'Pioneer seamer Jahanara Alam (55) paved the way for Bangladesh’s women fast bowlers before teenage sensation Marufa Akter (18) brought fierce swing and pace onto the global stage.',
    storyBn:
      'অভিজ্ঞ পেসার জাহানারা আলমের (৫৫) দেখানো পথেই বিশ্বমঞ্চে গতি ও সুইংয়ের নতুন ঝলক দেখাচ্ছেন তরুণী মারুফা আক্তার (১৮)।',
    playerA: {
      playerId: 'jahanara-alam',
      labelEn: 'Jahanara Alam',
      labelBn: 'জাহানারা আলম',
      value: 55,
    },
    playerB: {
      playerId: 'marufa-akter',
      labelEn: 'Marufa Akter',
      labelBn: 'মারুফা আক্তার',
      value: 18,
    },
  },
];

export function computePartnershipSplit(entry: PartnershipEntry): {
  pctA: number;
  pctB: number;
} {
  const sum = entry.playerA.value + entry.playerB.value;
  if (sum <= 0) return { pctA: 50, pctB: 50 };
  const pctA = Math.round((entry.playerA.value / sum) * 100);
  return { pctA, pctB: 100 - pctA };
}
