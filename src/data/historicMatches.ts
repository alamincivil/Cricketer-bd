export type HistoricMatchCategory = 'men' | 'women' | 'u19';
export type HistoricMatchFormat = 'Test' | 'ODI' | 'T20I' | 'Youth ODI' | 'ICC Trophy';

export interface MatchBattingLine {
  nameEn: string;
  nameBn: string;
  playerId?: string;
  runs: number;
  balls: number;
  fours?: number;
  sixes?: number;
  notOut?: boolean;
  noteEn?: string;
  noteBn?: string;
}

export interface MatchBowlingLine {
  nameEn: string;
  nameBn: string;
  playerId?: string;
  overs: string;
  maidens?: number;
  runs: number;
  wickets: number;
}

export interface MatchInnings {
  teamEn: string;
  teamBn: string;
  isBangladesh: boolean;
  score: string;
  overs: string;
  inningsLabelEn?: string;
  inningsLabelBn?: string;
  topBatters: MatchBattingLine[];
  topBowlers: MatchBowlingLine[];
}

export interface HistoricMatch {
  id: string;
  milestoneId: string;
  category: HistoricMatchCategory;
  format: HistoricMatchFormat;
  date: string;
  year: number;
  titleEn: string;
  titleBn: string;
  tournamentEn: string;
  tournamentBn: string;
  opponentEn: string;
  opponentBn: string;
  venueEn: string;
  venueBn: string;
  resultEn: string;
  resultBn: string;
  summaryScoreEn: string;
  summaryScoreBn: string;
  tossEn: string;
  tossBn: string;
  playerOfMatchEn: string;
  playerOfMatchBn: string;
  playerOfMatchId?: string;
  playerOfMatchFiguresEn: string;
  playerOfMatchFiguresBn: string;
  turningPointEn: string;
  turningPointBn: string;
  legacyEn: string;
  legacyBn: string;
  innings: MatchInnings[];
  linkedPlayerIds: string[];
}

export const HISTORIC_MATCHES: HistoricMatch[] = [
  {
    id: '1997-icc-trophy-final',
    milestoneId: '1997-icc-trophy',
    category: 'men',
    format: 'ICC Trophy',
    date: '1997-04-13',
    year: 1997,
    titleEn: 'ICC Trophy Final: The Last-Ball Miracle',
    titleBn: '১৯৯৭ আইসিসি ট্রফি ফাইনাল: শেষ বলের ঐতিহাসিক জয়',
    tournamentEn: '1997 ICC Trophy Final',
    tournamentBn: '১৯৯৭ আইসিসি ট্রফি ফাইনাল',
    opponentEn: 'Kenya',
    opponentBn: 'কেনিয়া',
    venueEn: 'Kilat Club, Kuala Lumpur',
    venueBn: 'কিলাত ক্লাব, কুয়ালালামপুর',
    resultEn: 'Bangladesh won by 2 wickets (D/L method)',
    resultBn: 'বাংলাদেশ ২ উইকেটে জয়ী (ডি/এল পদ্ধতি)',
    summaryScoreEn: 'KEN 241/7 (50 ov) · BAN 166/8 (25 ov, target 166)',
    summaryScoreBn: 'কেনিয়া ২৪১/৭ (৫০ ওভার) · বাংলাদেশ ১৬৬/৮ (২৫ ওভার, লক্ষ্য ১৬৬)',
    tossEn: 'Bangladesh won the toss and elected to field',
    tossBn: 'বাংলাদেশ টস জিতে ফিল্ডিং নেয়',
    playerOfMatchEn: 'Mohammad Rafique',
    playerOfMatchBn: 'মোহাম্মদ রফিক',
    playerOfMatchId: 'mohammad-rafique',
    playerOfMatchFiguresEn: '3/41 & 26 (15 balls)',
    playerOfMatchFiguresBn: '৩/৪১ ও ২৬ রান (১৫ বল)',
    turningPointEn:
      'Rain reset Bangladesh’s target to 166 in 25 overs. Needing 11 off the final over, Khaled Mashud Pilot launched a six before Hasibul Hossain Shanto scrambled the winning leg-bye off the final ball.',
    turningPointBn:
      'বৃষ্টির কারণে লক্ষ্য দাঁড়ায় ২৫ ওভারে ১৬৬ রান। শেষ ওভারে ১১ রান বাকি থাকতে খালেদ মাসুদ পাইলটের ছক্কার পর শেষ বলে হাসিবুল হোসেন শান্তর লেগ-বাইয়ে ঐতিহাসিক জয় নিশ্চিত হয়।',
    legacyEn:
      'The victory triggered nationwide celebrations across Bangladesh, earned official ODI status, and booked Bangladesh’s maiden World Cup ticket for 1999.',
    legacyBn:
      'এই শিরোপা সারা বাংলাদেশে অভূতপূর্ব উচ্ছ্বাস এনে দেয়, বাংলাদেশকে ওয়ানডে স্ট্যাটাস এনে দেয় এবং ১৯৯৯ বিশ্বকাপে প্রথমবারের মতো খেলার টিকিট নিশ্চিত করে।',
    innings: [
      {
        teamEn: 'Kenya',
        teamBn: 'কেনিয়া',
        isBangladesh: false,
        score: '241/7',
        overs: '50.0',
        topBatters: [
          { nameEn: 'Steve Tikolo', nameBn: 'স্টিভ টিকোলো', runs: 147, balls: 152, fours: 13, sixes: 3 },
          { nameEn: 'Maurice Odumbe', nameBn: 'মরিস ওদুম্বে', runs: 43, balls: 61, fours: 3 },
        ],
        topBowlers: [
          { nameEn: 'Mohammad Rafique', nameBn: 'মোহাম্মদ রফিক', playerId: 'mohammad-rafique', overs: '10', runs: 41, wickets: 3 },
          { nameEn: 'Hasibul Hossain', nameBn: 'হাসিবুল হোসেন', playerId: 'hasibul-hossain', overs: '10', runs: 54, wickets: 2 },
        ],
      },
      {
        teamEn: 'Bangladesh',
        teamBn: 'বাংলাদেশ',
        isBangladesh: true,
        score: '166/8',
        overs: '25.0',
        inningsLabelEn: 'Revised target 166 in 25 overs',
        inningsLabelBn: 'সংশোধিত লক্ষ্য ২৫ ওভারে ১৬৬',
        topBatters: [
          { nameEn: 'Aminul Islam Bulbul', nameBn: 'আমিনুল ইসলাম বুলবুল', playerId: 'aminul-islam', runs: 37, balls: 37, fours: 4 },
          { nameEn: 'Mohammad Rafique', nameBn: 'মোহাম্মদ রফিক', playerId: 'mohammad-rafique', runs: 26, balls: 15, fours: 2, sixes: 2 },
          { nameEn: 'Minhajul Abedin Nannu', nameBn: 'মিনহাজুল আবেদীন নান্নু', playerId: 'minhajul-abedin', runs: 26, balls: 27, fours: 2 },
          { nameEn: 'Akram Khan', nameBn: 'আকরাম খান', playerId: 'akram-khan', runs: 22, balls: 27, fours: 2 },
          { nameEn: 'Khaled Mashud Pilot', nameBn: 'খালেদ মাসুদ পাইলট', playerId: 'khaled-mashud', runs: 15, balls: 7, sixes: 2, notOut: true },
        ],
        topBowlers: [
          { nameEn: 'Aasif Karim', nameBn: 'আসিফ করিম', overs: '5', runs: 27, wickets: 2 },
          { nameEn: 'Martin Suji', nameBn: 'মার্টিন সুজি', overs: '5', runs: 36, wickets: 2 },
        ],
      },
    ],
    linkedPlayerIds: ['akram-khan', 'aminul-islam', 'minhajul-abedin', 'mohammad-rafique', 'khaled-mashud', 'hasibul-hossain'],
  },
  {
    id: '1999-wc-pakistan',
    milestoneId: '1999-wc-pakistan',
    category: 'men',
    format: 'ODI',
    date: '1999-05-31',
    year: 1999,
    titleEn: 'Northampton Upset: Stunning Pakistan at the World Cup',
    titleBn: 'নর্দাম্পটনের বিস্ময়: বিশ্বকাপে পাকিস্তান বধ',
    tournamentEn: '1999 ICC Cricket World Cup',
    tournamentBn: '১৯৯৯ আইসিসি ক্রিকেট বিশ্বকাপ',
    opponentEn: 'Pakistan',
    opponentBn: 'পাকিস্তান',
    venueEn: 'County Ground, Northampton',
    venueBn: 'কাউন্টি গ্রাউন্ড, নর্দাম্পটন',
    resultEn: 'Bangladesh won by 62 runs',
    resultBn: 'বাংলাদেশ ৬২ রানে জয়ী',
    summaryScoreEn: 'BAN 223/9 (50 ov) · PAK 161 (44.3 ov)',
    summaryScoreBn: 'বাংলাদেশ ২২৩/৯ (৫০ ওভার) · পাকিস্তান ১৬১ (৪৪.৩ ওভার)',
    tossEn: 'Pakistan won the toss and elected to field',
    tossBn: 'পাকিস্তান টস জিতে ফিল্ডিং নেয়',
    playerOfMatchEn: 'Khaled Mahmud Sujon',
    playerOfMatchBn: 'খালেদ মাহমুদ সুজন',
    playerOfMatchId: 'khaled-mahmud',
    playerOfMatchFiguresEn: '3/31 (10 overs) & 27 runs',
    playerOfMatchFiguresBn: '৩/৩১ (১০ ওভার) ও ২৭ রান',
    turningPointEn:
      'Khaled Mahmud’s disciplined seam bowling removed Shahid Afridi, Inzamam-ul-Haq, and Saleem Malik in a relentless spell as Pakistan collapsed to 42/5.',
    turningPointBn:
      'খালেদ মাহমুদের নিয়ন্ত্রিত সুইং বোলিংয়ে শহীদ আফ্রিদি, ইনজামাম-উল-হক ও সেলিম মালিক দ্রুত ফিরলে পাকিস্তান ৪২/৫-এ ভেঙে পড়ে।',
    legacyEn:
      'Defeating eventual World Cup finalists Pakistan in their debut tournament convinced the cricket world Bangladesh was ready for full Test membership.',
    legacyBn:
      'অভিষেক বিশ্বকাপেই ফাইনালিস্ট পাকিস্তানকে হারিয়ে বিশ্ব ক্রিকেটকে চমকে দেয় বাংলাদেশ, যা ২০০০ সালে টেস্ট স্ট্যাটাস অর্জনের পথ ত্বরান্বিত করে।',
    innings: [
      {
        teamEn: 'Bangladesh',
        teamBn: 'বাংলাদেশ',
        isBangladesh: true,
        score: '223/9',
        overs: '50.0',
        topBatters: [
          { nameEn: 'Akram Khan', nameBn: 'আকরাম খান', playerId: 'akram-khan', runs: 42, balls: 66, fours: 5 },
          { nameEn: 'Shahriar Hossain', nameBn: 'শাহরিয়ার হোসেন', runs: 39, balls: 64, fours: 4 },
          { nameEn: 'Khaled Mahmud', nameBn: 'খালেদ মাহমুদ', playerId: 'khaled-mahmud', runs: 27, balls: 34, fours: 4 },
          { nameEn: 'Aminul Islam', nameBn: 'আমিনুল ইসলাম', playerId: 'aminul-islam', runs: 15, balls: 25, fours: 2 },
        ],
        topBowlers: [
          { nameEn: 'Saqlain Mushtaq', nameBn: 'সাকলাইন মুশতাক', overs: '10', runs: 35, wickets: 5 },
          { nameEn: 'Wasim Akram', nameBn: 'ওয়াসিম আকরাম', overs: '10', runs: 47, wickets: 2 },
        ],
      },
      {
        teamEn: 'Pakistan',
        teamBn: 'পাকিস্তান',
        isBangladesh: false,
        score: '161',
        overs: '44.3',
        topBatters: [
          { nameEn: 'Wasim Akram', nameBn: 'ওয়াসিম আকরাম', runs: 29, balls: 52, fours: 2 },
          { nameEn: 'Azhar Mahmood', nameBn: 'আজহার মাহমুদ', runs: 29, balls: 45, fours: 3 },
        ],
        topBowlers: [
          { nameEn: 'Khaled Mahmud', nameBn: 'খালেদ মাহমুদ', playerId: 'khaled-mahmud', overs: '10', maidens: 2, runs: 31, wickets: 3 },
          { nameEn: 'Minhajul Abedin', nameBn: 'মিনহাজুল আবেদীন', playerId: 'minhajul-abedin', overs: '6', runs: 29, wickets: 1 },
          { nameEn: 'Mohammad Rafique', nameBn: 'মোহাম্মদ রফিক', playerId: 'mohammad-rafique', overs: '10', runs: 35, wickets: 1 },
        ],
      },
    ],
    linkedPlayerIds: ['akram-khan', 'khaled-mahmud', 'aminul-islam', 'minhajul-abedin', 'mohammad-rafique', 'khaled-mashud', 'mehrab-hossain', 'naimur-rahman'],
  },
  {
    id: '2005-cardiff-australia',
    milestoneId: '2005-cardiff-upset',
    category: 'men',
    format: 'ODI',
    date: '2005-06-18',
    year: 2005,
    titleEn: 'The Cardiff Miracle: Ashraful Topples World Champions Australia',
    titleBn: 'কার্ডিফের রূপকথা: বিশ্বচ্যাম্পিয়ন অস্ট্রেলিয়া বধ',
    tournamentEn: '2005 NatWest Series (2nd Match)',
    tournamentBn: '২০০৫ ন্যাটওয়েস্ট সিরিজ',
    opponentEn: 'Australia',
    opponentBn: 'অস্ট্রেলিয়া',
    venueEn: 'Sophia Gardens, Cardiff',
    venueBn: 'সোফিয়া গার্ডেনস, কার্ডিফ',
    resultEn: 'Bangladesh won by 5 wickets (with 4 balls remaining)',
    resultBn: 'বাংলাদেশ ৫ উইকেটে জয়ী (৪ বল বাকি থাকতে)',
    summaryScoreEn: 'AUS 249/5 (50 ov) · BAN 250/5 (49.2 ov)',
    summaryScoreBn: 'অস্ট্রেলিয়া ২৪৯/৫ (৫০ ওভার) · বাংলাদেশ ২৫০/৫ (৪৯.২ ওভার)',
    tossEn: 'Australia won the toss and elected to bat',
    tossBn: 'অস্ট্রেলিয়া টস জিতে ব্যাটিং নেয়',
    playerOfMatchEn: 'Mohammad Ashraful',
    playerOfMatchBn: 'মোহাম্মদ আশরাফুল',
    playerOfMatchId: 'mohammad-ashraful',
    playerOfMatchFiguresEn: '100 (101 balls, 11 fours)',
    playerOfMatchFiguresBn: '১০০ রান (১০১ বল, ১১ চার)',
    turningPointEn:
      'Ashraful and Habibul Bashar stitched a 130-run fourth-wicket stand against McGrath, Gillespie, and Hogg before Aftab Ahmed smashed Jason Gillespie for a decisive six in the final over.',
    turningPointBn:
      'ম্যাকগ্রা-গিলেস্পি-হগদের বিপক্ষে আশরাফুল ও হাবিবুল বাশারের ১৩০ রানের জুটির পর শেষ ওভারে গিলেস্পিকে আফতাব আহমেদের বিশাল ছক্কায় অবিশ্বাস্য জয় আসে।',
    legacyEn:
      'Widely hailed as one of ODI cricket’s greatest upsets, proving Bangladesh could outplay the world’s dominant team in neutral English conditions.',
    legacyBn:
      'ওয়ানডে ইতিহাসের অন্যতম সেরা অঘটন হিসেবে স্বীকৃত এই জয় প্রমাণ করে যে বাংলাদেশ নিরপেক্ষ কন্ডিশনেও বিশ্বসেরা দলকে হারাতে সক্ষম।',
    innings: [
      {
        teamEn: 'Australia',
        teamBn: 'অস্ট্রেলিয়া',
        isBangladesh: false,
        score: '249/5',
        overs: '50.0',
        topBatters: [
          { nameEn: 'Damien Martyn', nameBn: 'ডেমিয়েন মার্টিন', runs: 77, balls: 112, fours: 5 },
          { nameEn: 'Michael Clarke', nameBn: 'মাইকেল ক্লার্ক', runs: 54, balls: 82, fours: 3 },
          { nameEn: 'Mike Hussey', nameBn: 'মাইক হাসি', runs: 31, balls: 21, fours: 3, notOut: true },
        ],
        topBowlers: [
          { nameEn: 'Tapash Baisya', nameBn: 'তাপস বৈশ্য', playerId: 'tapash-baisya', overs: '10', runs: 69, wickets: 3 },
          { nameEn: 'Mashrafe Mortaza', nameBn: 'মাশরাফি মর্তুজা', playerId: 'mashrafe-mortaza', overs: '10', maidens: 1, runs: 33, wickets: 1 },
          { nameEn: 'Mohammad Rafique', nameBn: 'মোহাম্মদ রফিক', playerId: 'mohammad-rafique', overs: '10', runs: 31, wickets: 1 },
        ],
      },
      {
        teamEn: 'Bangladesh',
        teamBn: 'বাংলাদেশ',
        isBangladesh: true,
        score: '250/5',
        overs: '49.2',
        topBatters: [
          { nameEn: 'Mohammad Ashraful', nameBn: 'মোহাম্মদ আশরাফুল', playerId: 'mohammad-ashraful', runs: 100, balls: 101, fours: 11 },
          { nameEn: 'Habibul Bashar', nameBn: 'হাবিবুল বাশার', playerId: 'habibul-bashar', runs: 47, balls: 72, fours: 5 },
          { nameEn: 'Shahriar Nafees', nameBn: 'শাহরিয়ার নাফীস', playerId: 'shariar-nafees', runs: 47, balls: 76, fours: 6 },
          { nameEn: 'Aftab Ahmed', nameBn: 'আফতাব আহমেদ', playerId: 'aftab-ahmed', runs: 21, balls: 13, fours: 1, sixes: 1, notOut: true },
        ],
        topBowlers: [
          { nameEn: 'Glenn McGrath', nameBn: 'গ্লেন ম্যাকগ্রা', overs: '10', runs: 42, wickets: 1 },
          { nameEn: 'Jason Gillespie', nameBn: 'জেসন গিলেস্পি', overs: '9.2', runs: 41, wickets: 1 },
        ],
      },
    ],
    linkedPlayerIds: ['mohammad-ashraful', 'habibul-bashar', 'aftab-ahmed', 'mashrafe-mortaza', 'tapash-baisya', 'mohammad-rafique', 'shariar-nafees', 'khaled-mashud'],
  },
  {
    id: '2007-wc-india',
    milestoneId: '2007-wc-india',
    category: 'men',
    format: 'ODI',
    date: '2007-03-17',
    year: 2007,
    titleEn: 'Port of Spain Thunder: Golden Generation Arrives vs India',
    titleBn: 'পোর্ট অব স্পেনে গর্জন: বিশ্বকাপে ভারতের বিপক্ষে জয়',
    tournamentEn: '2007 ICC Cricket World Cup',
    tournamentBn: '২০০৭ আইসিসি ক্রিকেট বিশ্বকাপ',
    opponentEn: 'India',
    opponentBn: 'ভারত',
    venueEn: "Queen's Park Oval, Port of Spain",
    venueBn: "কুইন্স পার্ক ওভাল, পোর্ট অব স্পেন",
    resultEn: 'Bangladesh won by 5 wickets (with 9 balls remaining)',
    resultBn: 'বাংলাদেশ ৫ উইকেটে জয়ী (৯ বল বাকি থাকতে)',
    summaryScoreEn: 'IND 191 (49.3 ov) · BAN 192/5 (48.3 ov)',
    summaryScoreBn: 'ভারত ১৯১ (৪৯.৩ ওভার) · বাংলাদেশ ১৯২/৫ (৪৮.৩ ওভার)',
    tossEn: 'India won the toss and elected to bat',
    tossBn: 'ভারত টস জিতে ব্যাটিং নেয়',
    playerOfMatchEn: 'Mashrafe Mortaza',
    playerOfMatchBn: 'মাশরাফি মর্তুজা',
    playerOfMatchId: 'mashrafe-mortaza',
    playerOfMatchFiguresEn: '4/38 (9.3 overs)',
    playerOfMatchFiguresBn: '৪/৩৮ (৯.৩ ওভার)',
    turningPointEn:
      'Mashrafe Mortaza’s fiery 4/38 backed by six wickets from Rafique and Razzak restricted India to 191 before teenagers Tamim, Mushfiqur, and Shakib all struck fearless fifties.',
    turningPointBn:
      'মাশরাফির ৪/৩৮ ও রফিক-রাজ্জাকের স্পিন জাদুতে ভারতকে ১৯১ রানে থামানোর পর তরুণ তামিম, মুশফিক ও সাকিবের তিনটি দুর্দান্ত অর্ধশতকে জয় নিশ্চিত হয়।',
    legacyEn:
      'The match introduced Bangladesh’s legendary Golden Generation to the global stage and propelled the Tigers into their first-ever World Cup Super Eight.',
    legacyBn:
      'এই ম্যাচের মাধ্যমেই বিশ্বমঞ্চে বাংলাদেশের সোনালী প্রজন্মের আবির্ভাব ঘটে এবং প্রথমবারের মতো বিশ্বকাপের সুপার এইটে ওঠে টাইগাররা।',
    innings: [
      {
        teamEn: 'India',
        teamBn: 'ভারত',
        isBangladesh: false,
        score: '191',
        overs: '49.3',
        topBatters: [
          { nameEn: 'Sourav Ganguly', nameBn: 'সৌরভ গাঙ্গুলী', runs: 66, balls: 129, fours: 5 },
          { nameEn: 'Yuvraj Singh', nameBn: 'যুবরাজ সিং', runs: 47, balls: 58, fours: 5, sixes: 1 },
        ],
        topBowlers: [
          { nameEn: 'Mashrafe Mortaza', nameBn: 'মাশরাফি মর্তুজা', playerId: 'mashrafe-mortaza', overs: '9.3', maidens: 2, runs: 38, wickets: 4 },
          { nameEn: 'Mohammad Rafique', nameBn: 'মোহাম্মদ রফিক', playerId: 'mohammad-rafique', overs: '10', runs: 35, wickets: 3 },
          { nameEn: 'Abdur Razzak', nameBn: 'আব্দুর রাজ্জাক', playerId: 'abdur-razzak', overs: '10', runs: 38, wickets: 3 },
        ],
      },
      {
        teamEn: 'Bangladesh',
        teamBn: 'বাংলাদেশ',
        isBangladesh: true,
        score: '192/5',
        overs: '48.3',
        topBatters: [
          { nameEn: 'Mushfiqur Rahim', nameBn: 'মুশফিকুর রহিম', playerId: 'mushfiqur-rahim', runs: 56, balls: 107, fours: 4, notOut: true },
          { nameEn: 'Shakib Al Hasan', nameBn: 'সাকিব আল হাসান', playerId: 'shakib-al-hasan', runs: 53, balls: 86, fours: 6 },
          { nameEn: 'Tamim Iqbal', nameBn: 'তামিম ইকবাল', playerId: 'tamim-iqbal', runs: 51, balls: 53, fours: 7, sixes: 2 },
        ],
        topBowlers: [
          { nameEn: 'Munaf Patel', nameBn: 'মুনাফ প্যাটেল', overs: '9', runs: 39, wickets: 2 },
          { nameEn: 'Virender Sehwag', nameBn: 'বীরেন্দর শেবাগ', overs: '4', runs: 17, wickets: 2 },
        ],
      },
    ],
    linkedPlayerIds: ['mashrafe-mortaza', 'tamim-iqbal', 'mushfiqur-rahim', 'shakib-al-hasan', 'mohammad-rafique', 'abdur-razzak', 'habibul-bashar', 'mohammad-ashraful', 'aftab-ahmed'],
  },
  {
    id: '2015-wc-england-adelaide',
    milestoneId: '2015-wc-quarterfinal',
    category: 'men',
    format: 'ODI',
    date: '2015-03-09',
    year: 2015,
    titleEn: 'Adelaide Epic: Knocking Out England for a First WC Quarter-Final',
    titleBn: 'অ্যাডিলেডের মহাকাব্য: ইংল্যান্ডকে হারিয়ে প্রথম বিশ্বকাপ কোয়ার্টার-ফাইনাল',
    tournamentEn: '2015 ICC Cricket World Cup',
    tournamentBn: '২০১৫ আইসিসি ক্রিকেট বিশ্বকাপ',
    opponentEn: 'England',
    opponentBn: 'ইংল্যান্ড',
    venueEn: 'Adelaide Oval, Adelaide',
    venueBn: 'অ্যাডিলেড ওভাল, অ্যাডিলেড',
    resultEn: 'Bangladesh won by 15 runs',
    resultBn: 'বাংলাদেশ ১৫ রানে জয়ী',
    summaryScoreEn: 'BAN 275/7 (50 ov) · ENG 260 (48.3 ov)',
    summaryScoreBn: 'বাংলাদেশ ২৭৫/৭ (৫০ ওভার) · ইংল্যান্ড ২৬০ (৪৮.৩ ওভার)',
    tossEn: 'England won the toss and elected to field',
    tossBn: 'ইংল্যান্ড টস জিতে ফিল্ডিং নেয়',
    playerOfMatchEn: 'Mahmudullah Riyad',
    playerOfMatchBn: 'মাহমুদউল্লাহ রিয়াদ',
    playerOfMatchId: 'mahmudullah-riyad',
    playerOfMatchFiguresEn: '103 (138 balls, 7 fours, 2 sixes)',
    playerOfMatchFiguresBn: '১০৩ রান (১৩৮ বল, ৭ চার, ২ ছক্কা)',
    turningPointEn:
      'After Mahmudullah’s historic maiden Bangladesh World Cup century and Mushfiqur’s 89 lifted Bangladesh to 275, Rubel Hossain shattered Stuart Broad and James Anderson’s stumps in a dramatic 49th over.',
    turningPointBn:
      'মাহমুদউল্লাহর ঐতিহাসিক শতক ও মুশফিকের ৮৯ রানে ২৭৫ তোলার পর ৪৯তম ওভারে রুবেল হোসেনের আগুনে বোলিংয়ে ব্রড ও অ্যান্ডারসন বোল্ড হলে বাংলাদেশ কোয়ার্টার-ফাইনালে ওঠে।',
    legacyEn:
      'Bangladesh reached the World Cup knockout stage for the first time, sparking a golden home ODI streak against Pakistan, India, and South Africa.',
    legacyBn:
      'প্রথমবারের মতো বিশ্বকাপের কোয়ার্টার-ফাইনালে উঠে বাংলাদেশ নতুন আত্মবিশ্বাস পায়, যার ধারাবাহিকতায় পাকিস্তান, ভারত ও দক্ষিণ আফ্রিকাকে সিরিজে হারায়।',
    innings: [
      {
        teamEn: 'Bangladesh',
        teamBn: 'বাংলাদেশ',
        isBangladesh: true,
        score: '275/7',
        overs: '50.0',
        topBatters: [
          { nameEn: 'Mahmudullah Riyad', nameBn: 'মাহমুদউল্লাহ রিয়াদ', playerId: 'mahmudullah-riyad', runs: 103, balls: 138, fours: 7, sixes: 2 },
          { nameEn: 'Mushfiqur Rahim', nameBn: 'মুশফিকুর রহিম', playerId: 'mushfiqur-rahim', runs: 89, balls: 77, fours: 8, sixes: 1 },
          { nameEn: 'Soumya Sarkar', nameBn: 'সৌম্য সরকার', playerId: 'soumya-sarkar', runs: 40, balls: 52, fours: 5, sixes: 1 },
        ],
        topBowlers: [
          { nameEn: 'James Anderson', nameBn: 'জেমস অ্যান্ডারসন', overs: '10', runs: 45, wickets: 2 },
          { nameEn: 'Chris Jordan', nameBn: 'ক্রিস জর্ডান', overs: '10', runs: 59, wickets: 2 },
        ],
      },
      {
        teamEn: 'England',
        teamBn: 'ইংল্যান্ড',
        isBangladesh: false,
        score: '260',
        overs: '48.3',
        topBatters: [
          { nameEn: 'Jos Buttler', nameBn: 'জস বাটলার', runs: 65, balls: 52, fours: 6, sixes: 1 },
          { nameEn: 'Ian Bell', nameBn: 'ইয়ান বেল', runs: 63, balls: 82, fours: 7 },
        ],
        topBowlers: [
          { nameEn: 'Rubel Hossain', nameBn: 'রুবেল হোসেন', playerId: 'rubel-hossain', overs: '9.3', runs: 53, wickets: 4 },
          { nameEn: 'Mashrafe Mortaza', nameBn: 'মাশরাফি মর্তুজা', playerId: 'mashrafe-mortaza', overs: '10', runs: 48, wickets: 2 },
          { nameEn: 'Taskin Ahmed', nameBn: 'তাসকিন আহমেদ', playerId: 'taskin-ahmed', overs: '9', runs: 59, wickets: 2 },
        ],
      },
    ],
    linkedPlayerIds: ['mahmudullah-riyad', 'mushfiqur-rahim', 'rubel-hossain', 'mashrafe-mortaza', 'taskin-ahmed', 'shakib-al-hasan', 'tamim-iqbal', 'soumya-sarkar', 'sabbir-rahman'],
  },
  {
    id: '2016-mirpur-test-england',
    milestoneId: '2016-test-win-england',
    category: 'men',
    format: 'Test',
    date: '2016-10-30',
    year: 2016,
    titleEn: 'Mirpur Magic: Miraz Spins Bangladesh to First Test Win vs England',
    titleBn: 'মিরপুরের জাদু: মিরাজের ১২ উইকেটে ইংল্যান্ডের বিপক্ষে প্রথম টেস্ট জয়',
    tournamentEn: 'England Tour of Bangladesh (2nd Test)',
    tournamentBn: 'ইংল্যান্ডের বাংলাদেশ সফর (২য় টেস্ট)',
    opponentEn: 'England',
    opponentBn: 'ইংল্যান্ড',
    venueEn: 'Sher-e-Bangla National Stadium, Mirpur',
    venueBn: 'শের-ই-বাংলা জাতীয় স্টেডিয়াম, মিরপুর',
    resultEn: 'Bangladesh won by 108 runs (3 days)',
    resultBn: 'বাংলাদেশ ১০৮ রানে জয়ী (৩ দিনে)',
    summaryScoreEn: 'BAN 220 & 296 · ENG 244 & 164',
    summaryScoreBn: 'বাংলাদেশ ২২০ ও ২৯৬ · ইংল্যান্ড ২৪৪ ও ১৬৪',
    tossEn: 'Bangladesh won the toss and elected to bat',
    tossBn: 'বাংলাদেশ টস জিতে ব্যাটিং নেয়',
    playerOfMatchEn: 'Mehidy Hasan Miraz',
    playerOfMatchBn: 'মেহেদী হাসান মিরাজ',
    playerOfMatchId: 'mehidy-hasan-miraz',
    playerOfMatchFiguresEn: '12/159 (6/82 & 6/77)',
    playerOfMatchFiguresBn: '১২/১৫৯ (৬/৮২ ও ৬/৭৭)',
    turningPointEn:
      'England cruised to 100/0 chasing 273 on Day 3 before Miraz and Shakib triggered an astonishing collapse of 10 wickets for 64 runs in a single evening session.',
    turningPointBn:
      '২৭৩ রানের লক্ষ্যে বিনা উইকেটে ১০০ রান তোলার পর মিরাজ ও সাকিবের ঘূর্ণিতে এক সেশনেই ৬৪ রানে ১০ উইকেট হারিয়ে গুটিয়ে যায় ইংল্যান্ড।',
    legacyEn:
      'A 19-year-old off-spinner announced himself with 19 wickets in his debut series as Bangladesh recorded their first Test win over a top-tier Test powerhouse.',
    legacyBn:
      'অভিষেক সিরিজেই ১৯ উইকেট নিয়ে ১৯ বছর বয়সী মিরাজ বিশ্বক্রিকেটে আলোড়ন তোলেন এবং শীর্ষ টেস্ট দলের বিপক্ষে বাংলাদেশের প্রথম জয় নিশ্চিত হয়।',
    innings: [
      {
        teamEn: 'Bangladesh',
        teamBn: 'বাংলাদেশ',
        isBangladesh: true,
        score: '220 & 296',
        overs: '63.5 & 66.5',
        inningsLabelEn: 'Combined 2 Innings',
        inningsLabelBn: 'দুই ইনিংস মিলিয়ে',
        topBatters: [
          { nameEn: 'Tamim Iqbal', nameBn: 'তামিম ইকবাল', playerId: 'tamim-iqbal', runs: 104, balls: 147, fours: 12, noteEn: '1st Inn', noteBn: '১ম ইনিংস' },
          { nameEn: 'Imrul Kayes', nameBn: 'ইমরুল কায়েস', runs: 78, balls: 120, fours: 7, noteEn: '2nd Inn', noteBn: '২য় ইনিংস' },
          { nameEn: 'Mominul Haque', nameBn: 'মমিনুল হক', playerId: 'mominul-haque', runs: 66, balls: 111, fours: 9, noteEn: '1st Inn', noteBn: '১ম ইনিংস' },
          { nameEn: 'Mahmudullah Riyad', nameBn: 'মাহমুদউল্লাহ রিয়াদ', playerId: 'mahmudullah-riyad', runs: 47, balls: 53, fours: 6, noteEn: '2nd Inn', noteBn: '২য় ইনিংস' },
        ],
        topBowlers: [
          { nameEn: 'Adil Rashid', nameBn: 'আদিল রশিদ', overs: '11.5', runs: 52, wickets: 4 },
          { nameEn: 'Moeen Ali', nameBn: 'মঈন আলী', overs: '19.5', runs: 57, wickets: 5 },
        ],
      },
      {
        teamEn: 'England',
        teamBn: 'ইংল্যান্ড',
        isBangladesh: false,
        score: '244 & 164',
        overs: '81.3 & 45.3',
        inningsLabelEn: '4th Innings Collapse: 100/0 to 164',
        inningsLabelBn: '৪র্থ ইনিংস ধস: ১০০/০ থেকে ১৬৪',
        topBatters: [
          { nameEn: 'Alastair Cook', nameBn: 'অ্যালাস্টেয়ার কুক', runs: 59, balls: 117, fours: 4, noteEn: '2nd Inn', noteBn: '২য় ইনিংস' },
          { nameEn: 'Ben Duckett', nameBn: 'বেন ডাকেট', runs: 56, balls: 64, fours: 7, noteEn: '2nd Inn', noteBn: '২য় ইনিংস' },
        ],
        topBowlers: [
          { nameEn: 'Mehidy Hasan Miraz', nameBn: 'মেহেদী হাসান মিরাজ', playerId: 'mehidy-hasan-miraz', overs: '21.3', maidens: 2, runs: 77, wickets: 6 },
          { nameEn: 'Shakib Al Hasan', nameBn: 'সাকিব আল হাসান', playerId: 'shakib-al-hasan', overs: '13', maidens: 1, runs: 49, wickets: 4 },
          { nameEn: 'Taijul Islam', nameBn: 'তাইজুল ইসলাম', playerId: 'taijul-islam', overs: '24', maidens: 5, runs: 65, wickets: 3 },
        ],
      },
    ],
    linkedPlayerIds: ['mehidy-hasan-miraz', 'tamim-iqbal', 'shakib-al-hasan', 'mominul-haque', 'mushfiqur-rahim', 'mahmudullah-riyad', 'taijul-islam', 'sabbir-rahman'],
  },
  {
    id: '2017-cardiff-champions-trophy-nz',
    milestoneId: '2017-ct-semifinal',
    category: 'men',
    format: 'ODI',
    date: '2017-06-09',
    year: 2017,
    titleEn: 'Cardiff Encore: Shakib & Mahmudullah’s Record 224-Run Chase',
    titleBn: 'কার্ডিফের পুনরাবৃত্তি: সাকিব-মাহমুদউল্লাহর রেকর্ড ২২৪ রানের জুটি',
    tournamentEn: '2017 ICC Champions Trophy',
    tournamentBn: '২০১৭ আইসিসি চ্যাম্পিয়ন্স ট্রফি',
    opponentEn: 'New Zealand',
    opponentBn: 'নিউজিল্যান্ড',
    venueEn: 'Sophia Gardens, Cardiff',
    venueBn: 'সোফিয়া গার্ডেনস, কার্ডিফ',
    resultEn: 'Bangladesh won by 5 wickets (with 16 balls remaining)',
    resultBn: 'বাংলাদেশ ৫ উইকেটে জয়ী (১৬ বল বাকি থাকতে)',
    summaryScoreEn: 'NZ 265/8 (50 ov) · BAN 268/5 (47.2 ov)',
    summaryScoreBn: 'নিউজিল্যান্ড ২৬৫/৮ (৫০ ওভার) · বাংলাদেশ ২৬৮/৫ (৪৭.২ ওভার)',
    tossEn: 'New Zealand won the toss and elected to bat',
    tossBn: 'নিউজিল্যান্ড টস জিতে ব্যাটিং নেয়',
    playerOfMatchEn: 'Shakib Al Hasan',
    playerOfMatchBn: 'সাকিব আল হাসান',
    playerOfMatchId: 'shakib-al-hasan',
    playerOfMatchFiguresEn: '114 (115 balls, 11 fours, 1 six)',
    playerOfMatchFiguresBn: '১১৪ রান (১১৫ বল, ১১ চার, ১ ছক্কা)',
    turningPointEn:
      'Reeling at 33/4 against Tim Southee’s swing, Shakib Al Hasan (114) and Mahmudullah (102*) forged a Bangladesh-record 224-run partnership for the fifth wicket.',
    turningPointBn:
      'টিম সাউদির সুইংয়ে ৩৩/৪-এ বিপর্যস্ত অবস্থায় সাকিব আল হাসান (১১৪) ও মাহমুদউল্লাহ রিয়াদ (১০২*) পঞ্চম উইকেটে বাংলাদেশের রেকর্ড ২২৪ রানের জুটি গড়েন।',
    legacyEn:
      'The victory carried Bangladesh into their first-ever ICC senior tournament semi-final at Edgbaston.',
    legacyBn:
      'এই অবিশ্বাস্য প্রত্যাবর্তনেই প্রথমবারের মতো কোনো আইসিসি সিনিয়র টুর্নামেন্টের সেমি-ফাইনালে ওঠে বাংলাদেশ।',
    innings: [
      {
        teamEn: 'New Zealand',
        teamBn: 'নিউজিল্যান্ড',
        isBangladesh: false,
        score: '265/8',
        overs: '50.0',
        topBatters: [
          { nameEn: 'Ross Taylor', nameBn: 'রস টেলর', runs: 63, balls: 82, fours: 6 },
          { nameEn: 'Kane Williamson', nameBn: 'কেইন উইলিয়ামসন', runs: 57, balls: 69, fours: 5 },
        ],
        topBowlers: [
          { nameEn: 'Mosaddek Hossain', nameBn: 'মোসাদ্দেক হোসেন', playerId: 'mosaddek-hossain', overs: '3', runs: 13, wickets: 3 },
          { nameEn: 'Taskin Ahmed', nameBn: 'তাসকিন আহমেদ', playerId: 'taskin-ahmed', overs: '8', runs: 43, wickets: 2 },
          { nameEn: 'Rubel Hossain', nameBn: 'রুবেল হোসেন', playerId: 'rubel-hossain', overs: '10', runs: 60, wickets: 1 },
        ],
      },
      {
        teamEn: 'Bangladesh',
        teamBn: 'বাংলাদেশ',
        isBangladesh: true,
        score: '268/5',
        overs: '47.2',
        topBatters: [
          { nameEn: 'Shakib Al Hasan', nameBn: 'সাকিব আল হাসান', playerId: 'shakib-al-hasan', runs: 114, balls: 115, fours: 11, sixes: 1 },
          { nameEn: 'Mahmudullah Riyad', nameBn: 'মাহমুদউল্লাহ রিয়াদ', playerId: 'mahmudullah-riyad', runs: 102, balls: 107, fours: 8, sixes: 2, notOut: true },
          { nameEn: 'Mushfiqur Rahim', nameBn: 'মুশফিকুর রহিম', playerId: 'mushfiqur-rahim', runs: 14, balls: 19, fours: 2 },
        ],
        topBowlers: [
          { nameEn: 'Tim Southee', nameBn: 'টিম সাউদি', overs: '9', runs: 45, wickets: 3 },
          { nameEn: 'Trent Boult', nameBn: 'ট্রেন্ট বোল্ট', overs: '9.2', runs: 52, wickets: 1 },
        ],
      },
    ],
    linkedPlayerIds: ['shakib-al-hasan', 'mahmudullah-riyad', 'mosaddek-hossain', 'taskin-ahmed', 'rubel-hossain', 'mustafizur-rahman', 'mashrafe-mortaza', 'tamim-iqbal', 'mushfiqur-rahim', 'soumya-sarkar'],
  },
  {
    id: '2017-mirpur-test-australia',
    milestoneId: '2017-test-win-australia',
    category: 'men',
    format: 'Test',
    date: '2017-08-30',
    year: 2017,
    titleEn: 'Shakib’s 10-Wicket Masterclass: First Test Win vs Australia',
    titleBn: 'সাকিবের ১০ উইকেটের মহাকাব্য: অস্ট্রেলিয়ার বিপক্ষে প্রথম টেস্ট জয়',
    tournamentEn: 'Australia Tour of Bangladesh (1st Test)',
    tournamentBn: 'অস্ট্রেলিয়ার বাংলাদেশ সফর (১ম টেস্ট)',
    opponentEn: 'Australia',
    opponentBn: 'অস্ট্রেলিয়া',
    venueEn: 'Sher-e-Bangla National Stadium, Mirpur',
    venueBn: 'শের-ই-বাংলা জাতীয় স্টেডিয়াম, মিরপুর',
    resultEn: 'Bangladesh won by 20 runs',
    resultBn: 'বাংলাদেশ ২০ রানে জয়ী',
    summaryScoreEn: 'BAN 260 & 221 · AUS 217 & 244',
    summaryScoreBn: 'বাংলাদেশ ২৬০ ও ২২১ · অস্ট্রেলিয়া ২১৭ ও ২৪৪',
    tossEn: 'Bangladesh won the toss and elected to bat',
    tossBn: 'বাংলাদেশ টস জিতে ব্যাটিং নেয়',
    playerOfMatchEn: 'Shakib Al Hasan',
    playerOfMatchBn: 'সাকিব আল হাসান',
    playerOfMatchId: 'shakib-al-hasan',
    playerOfMatchFiguresEn: '84 & 10/153 (5/68 & 5/85)',
    playerOfMatchFiguresBn: '৮৪ রান ও ১০/১৫৩ (৫/৬৮ ও ৫/৮৫)',
    turningPointEn:
      'David Warner’s counter-attacking 112 had Australia at 158/2 chasing 265 before Shakib dismissed Warner and Steve Smith in quick succession to ignite a thrilling 20-run triumph.',
    turningPointBn:
      '২৬৫ রানের লক্ষ্যে ডেভিড ওয়ার্নারের ১১২ রানে অস্ট্রেলিয়া ১৫৮/২-এ এগিয়ে থাকলেও সাকিব দ্রুত ওয়ার্নার ও স্মিথকে ফিরিয়ে ২০ রানের শ্বাসরুদ্ধকর জয় এনে দেন।',
    legacyEn:
      'Playing his 50th Test alongside Tamim Iqbal, Shakib delivered arguably the finest all-round Test performance in Bangladesh history.',
    legacyBn:
      'নিজের ৫০তম টেস্টে তামিমের জোড়া অর্ধশতকের সাথে সাকিবের ১০ উইকেট ও ৮৪ রান বাংলাদেশের টেস্ট ইতিহাসের অন্যতম সেরা অলরাউন্ড পারফরম্যান্স।',
    innings: [
      {
        teamEn: 'Bangladesh',
        teamBn: 'বাংলাদেশ',
        isBangladesh: true,
        score: '260 & 221',
        overs: '78.5 & 79.3',
        topBatters: [
          { nameEn: 'Shakib Al Hasan', nameBn: 'সাকিব আল হাসান', playerId: 'shakib-al-hasan', runs: 84, balls: 133, fours: 11, noteEn: '1st Inn', noteBn: '১ম ইনিংস' },
          { nameEn: 'Tamim Iqbal', nameBn: 'তামিম ইকবাল', playerId: 'tamim-iqbal', runs: 78, balls: 155, fours: 8, noteEn: '2nd Inn (71 in 1st)', noteBn: '২য় ইনিংস (১মে ৭১)' },
          { nameEn: 'Mushfiqur Rahim', nameBn: 'মুশফিকুর রহিম', playerId: 'mushfiqur-rahim', runs: 41, balls: 104, fours: 3, noteEn: '2nd Inn', noteBn: '২য় ইনিংস' },
        ],
        topBowlers: [
          { nameEn: 'Nathan Lyon', nameBn: 'নাথান লায়ন', overs: '34.3', runs: 82, wickets: 6 },
          { nameEn: 'Ashton Agar', nameBn: 'অ্যাশটন অ্যাগার', overs: '22', runs: 55, wickets: 2 },
        ],
      },
      {
        teamEn: 'Australia',
        teamBn: 'অস্ট্রেলিয়া',
        isBangladesh: false,
        score: '217 & 244',
        overs: '74.5 & 70.5',
        topBatters: [
          { nameEn: 'David Warner', nameBn: 'ডেভিড ওয়ার্নার', runs: 112, balls: 135, fours: 16, sixes: 1, noteEn: '2nd Inn', noteBn: '২য় ইনিংস' },
          { nameEn: 'Pat Cummins', nameBn: 'প্যাট কামিন্স', runs: 33, balls: 55, fours: 4, sixes: 2, notOut: true, noteEn: '2nd Inn', noteBn: '২য় ইনিংস' },
        ],
        topBowlers: [
          { nameEn: 'Shakib Al Hasan', nameBn: 'সাকিব আল হাসান', playerId: 'shakib-al-hasan', overs: '28', maidens: 4, runs: 85, wickets: 5 },
          { nameEn: 'Taijul Islam', nameBn: 'তাইজুল ইসলাম', playerId: 'taijul-islam', overs: '22.5', maidens: 4, runs: 60, wickets: 3 },
          { nameEn: 'Mehidy Hasan Miraz', nameBn: 'মেহেদী হাসান মিরাজ', playerId: 'mehidy-hasan-miraz', overs: '19', maidens: 1, runs: 80, wickets: 2 },
        ],
      },
    ],
    linkedPlayerIds: ['shakib-al-hasan', 'tamim-iqbal', 'taijul-islam', 'mehidy-hasan-miraz', 'mushfiqur-rahim', 'soumya-sarkar', 'mustafizur-rahman'],
  },
  {
    id: '2018-womens-asia-cup-final',
    milestoneId: '2018-womens-asia-cup',
    category: 'women',
    format: 'T20I',
    date: '2018-06-10',
    year: 2018,
    titleEn: 'Tigresses Make History: 2018 Women’s Asia Cup Final',
    titleBn: 'টাইগ্রেসদের ইতিহাস: ২০১৮ নারী এশিয়া কাপ ফাইনাল',
    tournamentEn: "2018 Women's Twenty20 Asia Cup Final",
    tournamentBn: '২০১৮ নারী টি২০ এশিয়া কাপ ফাইনাল',
    opponentEn: 'India Women',
    opponentBn: 'ভারত নারী দল',
    venueEn: 'Kinrara Academy Oval, Kuala Lumpur',
    venueBn: 'কিনরারা একাডেমি ওভাল, কুয়ালালামপুর',
    resultEn: 'Bangladesh Women won by 3 wickets (off the final ball)',
    resultBn: 'বাংলাদেশ নারী দল ৩ উইকেটে জয়ী (শেষ বলে)',
    summaryScoreEn: 'IND-W 112/9 (20 ov) · BAN-W 113/7 (20 ov)',
    summaryScoreBn: 'ভারত ১১২/৯ (২০ ওভার) · বাংলাদেশ ১১৩/৭ (২০ ওভার)',
    tossEn: 'Bangladesh Women won the toss and elected to field',
    tossBn: 'বাংলাদেশ নারী দল টস জিতে ফিল্ডিং নেয়',
    playerOfMatchEn: 'Rumana Ahmed',
    playerOfMatchBn: 'রুমানা আহমেদ',
    playerOfMatchId: 'rumana-ahmed',
    playerOfMatchFiguresEn: '2/22 (4 overs) & 23 (22 balls)',
    playerOfMatchFiguresBn: '২/২২ (৪ ওভার) ও ২৩ রান (২২ বল)',
    turningPointEn:
      'Needing 2 runs off the final ball against Harmanpreet Kaur, Jahanara Alam nudged the ball to deep mid-wicket and sprinted two runs to seal Bangladesh’s first senior international trophy.',
    turningPointBn:
      'শেষ বলে ২ রান দরকার থাকতে জাহানারা আলম ডিপ মিড-উইকেটে বল ঠেলে দ্রুত দুই রান নিয়ে বাংলাদেশের প্রথম সিনিয়র আন্তর্জাতিক শিরোপা জয় নিশ্চিত করেন।',
    legacyEn:
      'Ending India’s 6-edition Asia Cup monopoly, Salma Khatun’s Tigresses delivered Bangladesh’s very first senior multi-nation trophy.',
    legacyBn:
      'ছয়বারের চ্যাম্পিয়ন ভারতের একাধিপত্য ভেঙে সালমা খাতুনের নেতৃত্বাধীন টাইগ্রেসরা বাংলাদেশকে এনে দেয় প্রথম সিনিয়র আন্তর্জাতিক শিরোপা।',
    innings: [
      {
        teamEn: 'India Women',
        teamBn: 'ভারত নারী দল',
        isBangladesh: false,
        score: '112/9',
        overs: '20.0',
        topBatters: [
          { nameEn: 'Harmanpreet Kaur', nameBn: 'হারমানপ্রীত কৌর', runs: 56, balls: 42, fours: 7 },
          { nameEn: 'Mithali Raj', nameBn: 'মিতালী রাজ', runs: 11, balls: 13, fours: 1 },
        ],
        topBowlers: [
          { nameEn: 'Rumana Ahmed', nameBn: 'রুমানা আহমেদ', playerId: 'rumana-ahmed', overs: '4', runs: 22, wickets: 2 },
          { nameEn: 'Khadija Tul Kubra', nameBn: 'খাদিজা তুল কুবরা', overs: '4', runs: 23, wickets: 2 },
          { nameEn: 'Salma Khatun', nameBn: 'সালমা খাতুন', playerId: 'salma-khatun', overs: '4', runs: 21, wickets: 1 },
          { nameEn: 'Jahanara Alam', nameBn: 'জাহানারা আলম', playerId: 'jahanara-alam', overs: '4', runs: 17, wickets: 1 },
        ],
      },
      {
        teamEn: 'Bangladesh Women',
        teamBn: 'বাংলাদেশ নারী দল',
        isBangladesh: true,
        score: '113/7',
        overs: '20.0',
        topBatters: [
          { nameEn: 'Nigar Sultana Joty', nameBn: 'নিগার সুলতানা জ্যোতি', playerId: 'nigar-sultana', runs: 27, balls: 24, fours: 4 },
          { nameEn: 'Rumana Ahmed', nameBn: 'রুমানা আহমেদ', playerId: 'rumana-ahmed', runs: 23, balls: 22, fours: 1 },
          { nameEn: 'Shamima Sultana', nameBn: 'শামীমা সুলতানা', playerId: 'shamima-sultana', runs: 16, balls: 19, fours: 2 },
          { nameEn: 'Jahanara Alam', nameBn: 'জাহানারা আলম', playerId: 'jahanara-alam', runs: 2, balls: 1, notOut: true, noteEn: 'Winning 2 off last ball', noteBn: 'শেষ বলে জয়সূচক ২ রান' },
        ],
        topBowlers: [
          { nameEn: 'Poonam Yadav', nameBn: 'পুনম যাদব', overs: '4', runs: 9, wickets: 4 },
          { nameEn: 'Harmanpreet Kaur', nameBn: 'হারমানপ্রীত কৌর', overs: '4', runs: 19, wickets: 2 },
        ],
      },
    ],
    linkedPlayerIds: ['salma-khatun', 'rumana-ahmed', 'nigar-sultana', 'jahanara-alam', 'shamima-sultana', 'fargana-hoque', 'nahida-akter', 'fahima-khatun'],
  },
  {
    id: '2020-u19-wc-final',
    milestoneId: '2020-u19-wc-champions',
    category: 'u19',
    format: 'Youth ODI',
    date: '2020-02-09',
    year: 2020,
    titleEn: 'World Champions at Potchefstroom: 2020 ICC U19 World Cup Final',
    titleBn: 'পচেফস্ট্রুমে বিশ্বজয়: ২০২০ অনূর্ধ্ব-১৯ বিশ্বকাপ ফাইনাল',
    tournamentEn: '2020 ICC Under-19 Cricket World Cup Final',
    tournamentBn: '২০২০ আইসিসি অনূর্ধ্ব-১৯ ক্রিকেট বিশ্বকাপ ফাইনাল',
    opponentEn: 'India U19',
    opponentBn: 'ভারত অনূর্ধ্ব-১৯',
    venueEn: 'Senwes Park, Potchefstroom',
    venueBn: 'সেনওয়েস পার্ক, পচেফস্ট্রুম',
    resultEn: 'Bangladesh U19 won by 3 wickets (DLS method)',
    resultBn: 'বাংলাদেশ অনূর্ধ্ব-১৯ দল ৩ উইকেটে জয়ী (ডিএলএস পদ্ধতি)',
    summaryScoreEn: 'IND U19 177 (47.2 ov) · BAN U19 170/7 (42.1 ov, target 170)',
    summaryScoreBn: 'ভারত অনূর্ধ্ব-১৯ ১৭৭ (৪৭.২ ওভার) · বাংলাদেশ অনূর্ধ্ব-১৯ ১৭০/৭ (৪২.১ ওভার)',
    tossEn: 'Bangladesh U19 won the toss and elected to field',
    tossBn: 'বাংলাদেশ অনূর্ধ্ব-১৯ দল টস জিতে ফিল্ডিং নেয়',
    playerOfMatchEn: 'Akbar Ali',
    playerOfMatchBn: 'আকবর আলী',
    playerOfMatchId: 'akbar-ali',
    playerOfMatchFiguresEn: '43* (77 balls) — Captain’s Knock',
    playerOfMatchFiguresBn: '৪৩* (৭৭ বল) — অধিনায়কোচিত ইনিংস',
    turningPointEn:
      'After Ravi Bishnoi reduced Bangladesh from 50/0 to 102/6, captain Akbar Ali stayed icy calm alongside a cramping Parvez Hossain Emon to guide the chase home.',
    turningPointBn:
      'রবি বিষ্ণোইয়ের বোলিংয়ে ৫০/০ থেকে ১০২/৬ হয়ে যাওয়ার পর ক্র্যাম্প নিয়ে লড়া পারভেজ হোসেন ইমন ও অধিনায়ক আকবর আলীর অবিচল ব্যাটিংয়ে বিশ্বজয় আসে।',
    legacyEn:
      'Bangladesh lifted their first-ever ICC global World Cup trophy, producing future senior stars including Shoriful, Tanzid, Towhid Hridoy, and Tanzim Sakib.',
    legacyBn:
      'বাংলাদেশ প্রথমবারের মতো কোনো আইসিসি বিশ্বকাপ ট্রফি জিতে নেয়; এই দল থেকেই উঠে আসেন শরিফুল, তানজিদ, তাওহীদ হৃদয় ও তানজিম সাকিবরা।',
    innings: [
      {
        teamEn: 'India U19',
        teamBn: 'ভারত অনূর্ধ্ব-১৯',
        isBangladesh: false,
        score: '177',
        overs: '47.2',
        topBatters: [
          { nameEn: 'Yashasvi Jaiswal', nameBn: 'যশস্বী জয়সওয়াল', runs: 88, balls: 121, fours: 8, sixes: 1 },
          { nameEn: 'Tilak Varma', nameBn: 'তিলক ভার্মা', runs: 38, balls: 65, fours: 3 },
        ],
        topBowlers: [
          { nameEn: 'Avishek Das', nameBn: 'অভিষেক দাস', overs: '9', runs: 40, wickets: 3 },
          { nameEn: 'Tanzim Hasan Sakib', nameBn: 'তানজিম হাসান সাকিব', playerId: 'tanzim-hasan-sakib', overs: '8.2', maidens: 2, runs: 28, wickets: 2 },
          { nameEn: 'Shoriful Islam', nameBn: 'শরিফুল ইসলাম', playerId: 'shoriful-islam', overs: '10', maidens: 1, runs: 31, wickets: 2 },
        ],
      },
      {
        teamEn: 'Bangladesh U19',
        teamBn: 'বাংলাদেশ অনূর্ধ্ব-১৯',
        isBangladesh: true,
        score: '170/7',
        overs: '42.1',
        inningsLabelEn: 'Revised DLS target 170 in 46 overs',
        inningsLabelBn: 'ডিএলএস লক্ষ্য ৪৬ ওভারে ১৭০',
        topBatters: [
          { nameEn: 'Parvez Hossain Emon', nameBn: 'পারভেজ হোসেন ইমন', playerId: 'parvez-hossain-emon', runs: 47, balls: 79, fours: 7 },
          { nameEn: 'Akbar Ali', nameBn: 'আকবর আলী', playerId: 'akbar-ali', runs: 43, balls: 77, fours: 4, sixes: 1, notOut: true },
          { nameEn: 'Tanzid Hasan', nameBn: 'তানজিদ হাসান', playerId: 'tanzid-hasan', runs: 17, balls: 25, fours: 2, sixes: 1 },
        ],
        topBowlers: [
          { nameEn: 'Ravi Bishnoi', nameBn: 'রবি বিষ্ণোই', overs: '10', maidens: 3, runs: 30, wickets: 4 },
          { nameEn: 'Sushant Mishra', nameBn: 'সুশান্ত মিশ্র', overs: '7', runs: 25, wickets: 2 },
        ],
      },
    ],
    linkedPlayerIds: ['akbar-ali', 'parvez-hossain-emon', 'shoriful-islam', 'tanzim-hasan-sakib', 'tanzid-hasan', 'towhid-hridoy', 'mahmudul-hasan-joy', 'rakibul-hasan'],
  },
  {
    id: '2022-mount-maunganui-test-nz',
    milestoneId: '2022-nz-test-win',
    category: 'men',
    format: 'Test',
    date: '2022-01-05',
    year: 2022,
    titleEn: 'Mount Maunganui Triumph: Conquering World Test Champions New Zealand',
    titleBn: 'মাউন্ট মঙ্গানুইয়ের ইতিহাস: বিশ্ব টেস্ট চ্যাম্পিয়ন নিউজিল্যান্ড বধ',
    tournamentEn: 'Bangladesh Tour of New Zealand (1st Test)',
    tournamentBn: 'বাংলাদেশের নিউজিল্যান্ড সফর (১ম টেস্ট)',
    opponentEn: 'New Zealand',
    opponentBn: 'নিউজিল্যান্ড',
    venueEn: 'Bay Oval, Mount Maunganui',
    venueBn: 'বে ওভাল, মাউন্ট মঙ্গানুই',
    resultEn: 'Bangladesh won by 8 wickets',
    resultBn: 'বাংলাদেশ ৮ উইকেটে জয়ী',
    summaryScoreEn: 'NZ 328 & 169 · BAN 458 & 42/2',
    summaryScoreBn: 'নিউজিল্যান্ড ৩২৮ ও ১৬৯ · বাংলাদেশ ৪৫৮ ও ৪২/২',
    tossEn: 'Bangladesh won the toss and elected to field',
    tossBn: 'বাংলাদেশ টস জিতে ফিল্ডিং নেয়',
    playerOfMatchEn: 'Ebadat Hossain',
    playerOfMatchBn: 'ইবাদত হোসেন',
    playerOfMatchId: 'ebadat-hossain',
    playerOfMatchFiguresEn: '6/46 (2nd Innings) & 7/121 Match',
    playerOfMatchFiguresBn: '৬/৪৬ (২য় ইনিংস) ও ম্যাচে ৭/১২১',
    turningPointEn:
      'After Bangladesh batted 176.2 disciplined overs to build a 130-run lead, Ebadat Hossain unleashed a reverse-swinging 6/46 spell that ended New Zealand’s 17-Test home unbeaten streak.',
    turningPointBn:
      '১৭৬.২ ওভার ব্যাট করে ১৩০ রানের লিড নেওয়ার পর ইবাদত হোসেনের রিভার্স সুইংয়ে ৬/৪৬ বোলিংয়ে ঘরের মাঠে নিউজিল্যান্ডের ১৭ টেস্টের অপরাজিত ধারা ভাঙে।',
    legacyEn:
      'Bangladesh’s first victory in New Zealand across any international format—widely regarded as their greatest overseas Test win.',
    legacyBn:
      'নিউজিল্যান্ডের মাটিতে যেকোনো ফরম্যাটে বাংলাদেশের প্রথম জয়—বিদেশের মাটিতে বাংলাদেশের সেরা টেস্ট জয়গুলোর একটি।',
    innings: [
      {
        teamEn: 'Bangladesh',
        teamBn: 'বাংলাদেশ',
        isBangladesh: true,
        score: '458 & 42/2',
        overs: '176.2 & 16.5',
        topBatters: [
          { nameEn: 'Mominul Haque', nameBn: 'মমিনুল হক', playerId: 'mominul-haque', runs: 88, balls: 244, fours: 12, noteEn: '1st Inn (13* in 2nd)', noteBn: '১ম ইনিংস (২য়ে ১৩*)' },
          { nameEn: 'Litton Das', nameBn: 'লিটন দাস', playerId: 'litton-das', runs: 86, balls: 177, fours: 10, noteEn: '1st Inn', noteBn: '১ম ইনিংস' },
          { nameEn: 'Mahmudul Hasan Joy', nameBn: 'মাহমুদুল হাসান জয়', playerId: 'mahmudul-hasan-joy', runs: 78, balls: 228, fours: 7, noteEn: '1st Inn', noteBn: '১ম ইনিংস' },
          { nameEn: 'Najmul Hossain Shanto', nameBn: 'নাজমুল হোসেন শান্ত', playerId: 'najmul-hossain-shanto', runs: 64, balls: 109, fours: 7, sixes: 1, noteEn: '1st Inn', noteBn: '১ম ইনিংস' },
        ],
        topBowlers: [
          { nameEn: 'Trent Boult', nameBn: 'ট্রেন্ট বোল্ট', overs: '35.2', runs: 85, wickets: 4 },
          { nameEn: 'Neil Wagner', nameBn: 'নিল ওয়াগনার', overs: '40', runs: 101, wickets: 3 },
        ],
      },
      {
        teamEn: 'New Zealand',
        teamBn: 'নিউজিল্যান্ড',
        isBangladesh: false,
        score: '328 & 169',
        overs: '108.1 & 73.4',
        topBatters: [
          { nameEn: 'Devon Conway', nameBn: 'ডেভন কনওয়ে', runs: 122, balls: 227, fours: 16, sixes: 1, noteEn: '1st Inn', noteBn: '১ম ইনিংস' },
          { nameEn: 'Will Young', nameBn: 'উইল ইয়াং', runs: 69, balls: 172, fours: 7, noteEn: '2nd Inn', noteBn: '২য় ইনিংস' },
        ],
        topBowlers: [
          { nameEn: 'Ebadat Hossain', nameBn: 'ইবাদত হোসেন', playerId: 'ebadat-hossain', overs: '21', maidens: 6, runs: 46, wickets: 6 },
          { nameEn: 'Taskin Ahmed', nameBn: 'তাসকিন আহমেদ', playerId: 'taskin-ahmed', overs: '14', maidens: 3, runs: 36, wickets: 3 },
          { nameEn: 'Mehidy Hasan Miraz', nameBn: 'মেহেদী হাসান মিরাজ', playerId: 'mehidy-hasan-miraz', overs: '32', maidens: 9, runs: 86, wickets: 3 },
        ],
      },
    ],
    linkedPlayerIds: ['ebadat-hossain', 'mominul-haque', 'litton-das', 'mahmudul-hasan-joy', 'najmul-hossain-shanto', 'mehidy-hasan-miraz', 'taskin-ahmed', 'shoriful-islam', 'shadman-islam', 'yasir-ali'],
  },
  {
    id: '2022-womens-wc-pakistan-hamilton',
    milestoneId: '2022-womens-wc-first-win',
    category: 'women',
    format: 'ODI',
    date: '2022-03-14',
    year: 2022,
    titleEn: 'Hamilton Milestone: First-Ever Women’s ODI World Cup Win',
    titleBn: 'হ্যামিল্টনে মাইলফলক: নারী ওয়ানডে বিশ্বকাপে প্রথম জয়',
    tournamentEn: "2022 ICC Women's Cricket World Cup",
    tournamentBn: '২০২২ আইসিসি নারী ক্রিকেট বিশ্বকাপ',
    opponentEn: 'Pakistan Women',
    opponentBn: 'পাকিস্তান নারী দল',
    venueEn: 'Seddon Park, Hamilton',
    venueBn: 'সেডন পার্ক, হ্যামিল্টন',
    resultEn: 'Bangladesh Women won by 9 runs',
    resultBn: 'বাংলাদেশ নারী দল ৯ রানে জয়ী',
    summaryScoreEn: 'BAN-W 234/7 (50 ov) · PAK-W 225/9 (50 ov)',
    summaryScoreBn: 'বাংলাদেশ ২৩৪/৭ (৫০ ওভার) · পাকিস্তান ২২৫/৯ (৫০ ওভার)',
    tossEn: 'Pakistan Women won the toss and elected to field',
    tossBn: 'পাকিস্তান নারী দল টস জিতে ফিল্ডিং নেয়',
    playerOfMatchEn: 'Fahima Khatun',
    playerOfMatchBn: 'ফাহিমা খাতুন',
    playerOfMatchId: 'fahima-khatun',
    playerOfMatchFiguresEn: '3/38 (10 overs)',
    playerOfMatchFiguresBn: '৩/৩৮ (১০ ওভার)',
    turningPointEn:
      'Pakistan seemed poised to chase 235 at 183/2 before leg-spinner Fahima Khatun triggered a stunning collapse of 5 wickets for 5 runs in 25 balls.',
    turningPointBn:
      '২৩৫ রানের লক্ষ্যে পাকিস্তান ১৮৩/২ অবস্থায় জয়ের পথে থাকলেও লেগ-স্পিনার ফাহিমা খাতুনের জাদুতে মাত্র ৫ রানে ৫ উইকেট হারিয়ে ম্যাচ হাতছাড়া করে।',
    legacyEn:
      'Nigar Sultana’s Tigresses celebrated Bangladesh’s historic maiden victory on the ICC Women’s 50-over World Cup stage.',
    legacyBn:
      'নিগার সুলতানা জ্যোতির নেতৃত্বে নারী ৫০ ওভারের বিশ্বকাপে প্রথম জয়ের স্বাদ পায় বাংলাদেশ।',
    innings: [
      {
        teamEn: 'Bangladesh Women',
        teamBn: 'বাংলাদেশ নারী দল',
        isBangladesh: true,
        score: '234/7',
        overs: '50.0',
        topBatters: [
          { nameEn: 'Fargana Hoque Pinky', nameBn: 'ফারজানা হক পিংকি', playerId: 'fargana-hoque', runs: 71, balls: 115, fours: 5 },
          { nameEn: 'Nigar Sultana Joty', nameBn: 'নিগার সুলতানা জ্যোতি', playerId: 'nigar-sultana', runs: 46, balls: 64, fours: 1 },
          { nameEn: 'Sharmin Akhter Supta', nameBn: 'শারমিন আক্তার সুপ্তা', playerId: 'sharmin-akhter', runs: 44, balls: 55, fours: 6 },
        ],
        topBowlers: [
          { nameEn: 'Nashra Sandhu', nameBn: 'নাশরা সান্ধু', overs: '10', runs: 41, wickets: 3 },
          { nameEn: 'Nida Dar', nameBn: 'নিদা দার', overs: '10', runs: 40, wickets: 1 },
        ],
      },
      {
        teamEn: 'Pakistan Women',
        teamBn: 'পাকিস্তান নারী দল',
        isBangladesh: false,
        score: '225/9',
        overs: '50.0',
        topBatters: [
          { nameEn: 'Sidra Ameen', nameBn: 'সিদরা আমিন', runs: 104, balls: 140, fours: 8 },
          { nameEn: 'Nahida Khan', nameBn: 'নাহিদা খান', runs: 43, balls: 67, fours: 5 },
        ],
        topBowlers: [
          { nameEn: 'Fahima Khatun', nameBn: 'ফাহিমা খাতুন', playerId: 'fahima-khatun', overs: '10', runs: 38, wickets: 3 },
          { nameEn: 'Rumana Ahmed', nameBn: 'রুমানা আহমেদ', playerId: 'rumana-ahmed', overs: '10', runs: 29, wickets: 2 },
          { nameEn: 'Jahanara Alam', nameBn: 'জাহানারা আলম', playerId: 'jahanara-alam', overs: '10', runs: 47, wickets: 1 },
        ],
      },
    ],
    linkedPlayerIds: ['nigar-sultana', 'fargana-hoque', 'fahima-khatun', 'rumana-ahmed', 'salma-khatun', 'jahanara-alam', 'sharmin-akhter', 'nahida-akter'],
  },
  {
    id: '2024-rawalpindi-pakistan-sweep',
    milestoneId: '2024-pakistan-test-sweep',
    category: 'men',
    format: 'Test',
    date: '2024-09-03',
    year: 2024,
    titleEn: 'Rawalpindi 2–0 Sweep: From 26/6 to Historic Series Whitewash',
    titleBn: 'রাওয়ালপিন্ডিতে ২-০ হোয়াইটওয়াশ: ২৬/৬ থেকে ঐতিহাসিক সিরিজ জয়',
    tournamentEn: 'Bangladesh Tour of Pakistan (2nd Test)',
    tournamentBn: 'বাংলাদেশের পাকিস্তান সফর (২য় টেস্ট)',
    opponentEn: 'Pakistan',
    opponentBn: 'পাকিস্তান',
    venueEn: 'Rawalpindi Cricket Stadium, Rawalpindi',
    venueBn: 'রাওয়ালপিন্ডি ক্রিকেট স্টেডিয়াম, রাওয়ালপিন্ডি',
    resultEn: 'Bangladesh won by 6 wickets (won series 2–0)',
    resultBn: 'বাংলাদেশ ৬ উইকেটে জয়ী (সিরিজ ২-০)',
    summaryScoreEn: 'PAK 274 & 172 · BAN 262 & 185/4',
    summaryScoreBn: 'পাকিস্তান ২৭৪ ও ১৭২ · বাংলাদেশ ২৬২ ও ১৮৫/৪',
    tossEn: 'Bangladesh won the toss and elected to field',
    tossBn: 'বাংলাদেশ টস জিতে ফিল্ডিং নেয়',
    playerOfMatchEn: 'Litton Das',
    playerOfMatchBn: 'লিটন দাস',
    playerOfMatchId: 'litton-das',
    playerOfMatchFiguresEn: '138 (228 balls, 13 fours, 4 sixes)',
    playerOfMatchFiguresBn: '১৩৮ রান (২২৮ বল, ১৩ চার, ৪ ছক্কা)',
    turningPointEn:
      'Staring at disaster at 26/6 in reply to 274, Litton Das (138) and Mehidy Hasan Miraz (78) forged a 165-run rescue before Bangladesh’s pace trio (Hasan Mahmud 5/43, Nahid Rana 4/44, Taskin 1/40) swept all 10 second-innings wickets.',
    turningPointBn:
      '২৭৪ রানের জবাবে ২৬/৬ অবস্থায় লিটন দাস (১৩৮) ও মিরাজের (৭৮) ১৬৫ রানের মহাকাব্যিক জুটির পর হাসান মাহমুদ (৫/৪৩), নাহিদ রানা (৪/৪৪) ও তাসকিন মিলে পাকিস্তানের দ্বিতীয় ইনিংসের ১০ উইকেটই দখল করেন।',
    legacyEn:
      'Bangladesh completed an unforgettable 2–0 away Test sweep in Pakistan, marking the first time Bangladeshi pacers claimed all 10 wickets in a Test innings.',
    legacyBn:
      'পাকিস্তানের মাটিতে ২-০ ব্যবধানে ঐতিহাসিক টেস্ট সিরিজ জয়ের পাশাপাশি টেস্টের এক ইনিংসে প্রথমবার বাংলাদেশের পেসাররা সব ১০টি উইকেট নেন।',
    innings: [
      {
        teamEn: 'Pakistan',
        teamBn: 'পাকিস্তান',
        isBangladesh: false,
        score: '274 & 172',
        overs: '85.1 & 46.4',
        topBatters: [
          { nameEn: 'Saim Ayub', nameBn: 'সাইম আইয়ুব', runs: 58, balls: 110, fours: 4, sixes: 2, noteEn: '1st Inn', noteBn: '১ম ইনিংস' },
          { nameEn: 'Shan Masood', nameBn: 'শান মাসুদ', runs: 57, balls: 69, fours: 2, noteEn: '1st Inn', noteBn: '১ম ইনিংস' },
          { nameEn: 'Salman Agha', nameBn: 'সালমান আগা', runs: 47, balls: 71, fours: 6, sixes: 1, notOut: true, noteEn: '2nd Inn', noteBn: '২য় ইনিংস' },
        ],
        topBowlers: [
          { nameEn: 'Hasan Mahmud', nameBn: 'হাসান মাহমুদ', playerId: 'hasan-mahmud', overs: '10.4', maidens: 1, runs: 43, wickets: 5 },
          { nameEn: 'Nahid Rana', nameBn: 'নাহিদ রানা', playerId: 'nahid-rana', overs: '11', maidens: 1, runs: 44, wickets: 4 },
          { nameEn: 'Mehidy Hasan Miraz', nameBn: 'মেহেদী হাসান মিরাজ', playerId: 'mehidy-hasan-miraz', overs: '22.1', maidens: 2, runs: 61, wickets: 5 },
          { nameEn: 'Taskin Ahmed', nameBn: 'তাসকিন আহমেদ', playerId: 'taskin-ahmed', overs: '17', maidens: 2, runs: 57, wickets: 3 },
        ],
      },
      {
        teamEn: 'Bangladesh',
        teamBn: 'বাংলাদেশ',
        isBangladesh: true,
        score: '262 & 185/4',
        overs: '78.4 & 56.0',
        topBatters: [
          { nameEn: 'Litton Das', nameBn: 'লিটন দাস', playerId: 'litton-das', runs: 138, balls: 228, fours: 13, sixes: 4, noteEn: '1st Inn', noteBn: '১ম ইনিংস' },
          { nameEn: 'Mehidy Hasan Miraz', nameBn: 'মেহেদী হাসান মিরাজ', playerId: 'mehidy-hasan-miraz', runs: 78, balls: 124, fours: 12, sixes: 1, noteEn: '1st Inn', noteBn: '১ম ইনিংস' },
          { nameEn: 'Zakir Hasan', nameBn: 'জাকির হাসান', playerId: 'zakir-hasan', runs: 40, balls: 39, fours: 3, sixes: 2, noteEn: '2nd Inn', noteBn: '২য় ইনিংস' },
          { nameEn: 'Najmul Hossain Shanto', nameBn: 'নাজমুল হোসেন শান্ত', playerId: 'najmul-hossain-shanto', runs: 38, balls: 82, fours: 5, noteEn: '2nd Inn', noteBn: '২য় ইনিংস' },
        ],
        topBowlers: [
          { nameEn: 'Khurram Shahzad', nameBn: 'খুররম শেহজাদ', overs: '21', runs: 90, wickets: 6 },
          { nameEn: 'Mir Hamza', nameBn: 'মীর হামজা', overs: '16', runs: 50, wickets: 2 },
        ],
      },
    ],
    linkedPlayerIds: ['litton-das', 'mehidy-hasan-miraz', 'hasan-mahmud', 'nahid-rana', 'taskin-ahmed', 'najmul-hossain-shanto', 'mushfiqur-rahim', 'shakib-al-hasan', 'mominul-haque', 'zakir-hasan', 'shadman-islam'],
  },
];

export function getHistoricMatchById(id: string): HistoricMatch | undefined {
  return HISTORIC_MATCHES.find((m) => m.id === id);
}

export function getHistoricMatchByMilestoneId(milestoneId: string): HistoricMatch | undefined {
  return HISTORIC_MATCHES.find((m) => m.milestoneId === milestoneId);
}

export function getHistoricMatchesForPlayer(playerId: string): HistoricMatch[] {
  return HISTORIC_MATCHES.filter(
    (m) => m.linkedPlayerIds.includes(playerId) || m.playerOfMatchId === playerId
  );
}
