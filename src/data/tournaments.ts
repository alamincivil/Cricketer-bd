export type TournamentCategory = 'odi-wc' | 'icc-other' | 'womens-youth' | 'series';
export type TournamentFormat = 'ODI' | 'T20I' | 'Test';
export type TournamentTier = 'champion' | 'knockout' | 'landmark';

export interface TournamentCampaign {
  id: string;
  year: number;
  dateLabelEn: string;
  dateLabelBn: string;
  titleEn: string;
  titleBn: string;
  category: TournamentCategory;
  format: TournamentFormat;
  tier: TournamentTier;
  hostEn: string;
  hostBn: string;
  finishEn: string;
  finishBn: string;
  record: {
    played: number;
    won: number;
    lost: number;
    other?: number;
    otherLabelEn?: string;
    otherLabelBn?: string;
  };
  captainId: string;
  captainNameEn: string;
  captainNameBn: string;
  summaryEn: string;
  summaryBn: string;
  signatureMomentsEn: string[];
  signatureMomentsBn: string[];
  standoutPlayerIds: string[];
}

export const TOURNAMENT_CAMPAIGNS: TournamentCampaign[] = [
  {
    id: '1997-icc-trophy',
    year: 1997,
    dateLabelEn: 'March – April 1997',
    dateLabelBn: 'মার্চ – এপ্রিল ১৯৯৭',
    titleEn: '1997 ICC Trophy',
    titleBn: '১৯৯৭ আইসিসি ট্রফি',
    category: 'odi-wc',
    format: 'ODI',
    tier: 'champion',
    hostEn: 'Kuala Lumpur, Malaysia',
    hostBn: 'কুয়ালালামপুর, মালয়েশিয়া',
    finishEn: 'Champions',
    finishBn: 'চ্যাম্পিয়ন',
    record: { played: 10, won: 9, lost: 1 },
    captainId: 'akram-khan',
    captainNameEn: 'Akram Khan',
    captainNameBn: 'আকরাম খান',
    summaryEn:
      'The breakthrough tournament that put Bangladesh on the world cricket map. Unbeaten in the second round and triumphant in a rain-affected final against Kenya, Bangladesh booked their maiden World Cup berth.',
    summaryBn:
      'বিশ্ব ক্রিকেটের মানচিত্রে বাংলাদেশের উত্থানের মঞ্চ। বৃষ্টিবিঘ্নিত ফাইনালে কেনিয়াকে হারিয়ে চ্যাম্পিয়ন হয়ে প্রথমবারের মতো বিশ্বকাপের টিকিট নিশ্চিত করে বাংলাদেশ।',
    signatureMomentsEn: [
      'Final vs Kenya: Chased 166 in 25 overs (D/L) by 2 wickets off the final ball, sealed by Hasibul Hossain.',
      'Super Eight vs Netherlands: Akram Khan’s gritty 68* rescued Bangladesh from 15/4 in a must-win chase.',
      'Semi-final vs Scotland: Khaled Mashud and Minhajul Abedin powered a commanding 72-run win.',
    ],
    signatureMomentsBn: [
      'ফাইনাল বনাম কেনিয়া: বৃষ্টি আইনে ২৫ ওভারে ১৬৬ রানের লক্ষ্য শেষ বলে ২ উইকেটে জিতে শিরোপা উৎসব।',
      'সুপার এইট বনাম নেদারল্যান্ডস: ১৫/৪ থেকে আকরাম খানের অপরাজিত ৬৮* রানে অবিশ্বাস্য জয়।',
      'সেমিফাইনাল বনাম স্কটল্যান্ড: ৭২ রানের দাপুটে জয়ে বিশ্বকাপ নিশ্চিত।',
    ],
    standoutPlayerIds: ['akram-khan', 'aminul-islam', 'minhajul-abedin', 'mohammad-rafique'],
  },
  {
    id: '1999-cricket-world-cup',
    year: 1999,
    dateLabelEn: 'May 1999',
    dateLabelBn: 'মে ১৯৯৯',
    titleEn: '1999 ICC Cricket World Cup',
    titleBn: '১৯৯৯ আইসিসি ক্রিকেট বিশ্বকাপ',
    category: 'odi-wc',
    format: 'ODI',
    tier: 'landmark',
    hostEn: 'England & Wales',
    hostBn: 'ইংল্যান্ড ও ওয়েলস',
    finishEn: 'Group Stage (2 Wins)',
    finishBn: 'গ্রুপ পর্ব (২ জয়)',
    record: { played: 5, won: 2, lost: 3 },
    captainId: 'aminul-islam',
    captainNameEn: 'Aminul Islam',
    captainNameBn: 'আমিনুল ইসলাম বুলবুল',
    summaryEn:
      'Bangladesh’s World Cup debut ended in unforgettable glory. Victories over Scotland and heavy favorites Pakistan accelerated Bangladesh’s elevation to full Test membership a year later.',
    summaryBn:
      'অভিষেক বিশ্বকাপেই বিশ্বকে চমকে দিয়েছিল বাংলাদেশ। স্কটল্যান্ড ও শক্তিশালী পাকিস্তানকে হারিয়ে পরের বছরই টেস্ট মর্যাদা পাওয়ার পথ প্রশস্ত করে টাইগাররা।',
    signatureMomentsEn: [
      'May 31 vs Pakistan (Northampton): Defended 223/9 to win by 62 runs as Khaled Mahmud took 3/31.',
      'May 24 vs Scotland (Edinburgh): Minhajul Abedin’s 68* anchored a 22-run maiden World Cup triumph.',
    ],
    signatureMomentsBn: [
      '৩১ মে বনাম পাকিস্তান (নর্দাম্পটন): ২২৩/৯ রান রক্ষা করে ৬২ রানের ঐতিহাসিক জয়; খালেদ মাহমুদের ৩/৩১।',
      '২৪ মে বনাম স্কটল্যান্ড (এডিনবরা): মিনহাজুল আবেদীনের ৬৮* রানে বিশ্বকাপে প্রথম জয় (২২ রানে)।',
    ],
    standoutPlayerIds: ['aminul-islam', 'khaled-mahmud', 'minhajul-abedin', 'akram-khan'],
  },
  {
    id: '2003-cricket-world-cup',
    year: 2003,
    dateLabelEn: 'February – March 2003',
    dateLabelBn: 'ফেব্রুয়ারি – মার্চ ২০০৩',
    titleEn: '2003 ICC Cricket World Cup',
    titleBn: '২০০৩ আইসিসি ক্রিকেট বিশ্বকাপ',
    category: 'odi-wc',
    format: 'ODI',
    tier: 'landmark',
    hostEn: 'South Africa',
    hostBn: 'দক্ষিণ আফ্রিকা',
    finishEn: 'Group Stage',
    finishBn: 'গ্রুপ পর্ব',
    record: { played: 6, won: 0, lost: 5, other: 1, otherLabelEn: 'NR', otherLabelBn: 'পরিত্যক্ত' },
    captainId: 'khaled-mashud',
    captainNameEn: 'Khaled Mashud',
    captainNameBn: 'খালেদ মাসুদ',
    summaryEn:
      'A tough early transition tournament in South African conditions that exposed gaps at the elite level and catalyzed the rise of a bolder young generation led by Habibul Bashar and Mashrafe Mortaza.',
    summaryBn:
      'দক্ষিণ আফ্রিকার কন্ডিশনে কঠিন এক আসর, যা বাংলাদেশের ক্রিকেটকে নতুন প্রজন্ম গড়ে তোলার প্রয়োজনীয়তা দেখিয়ে দেয়।',
    signatureMomentsEn: [
      'Rain-abandoned match against West Indies at Benoni saw Bangladesh post 32/2 after restricting WI to 244/9.',
      'Alok Kapali top-scored with 202 runs across the campaign as young batters gained experience.',
    ],
    signatureMomentsBn: [
      'বেনোনিতে ওয়েস্ট ইন্ডিজের বিপক্ষে ম্যাচটি বৃষ্টিতে পরিত্যক্ত হয়।',
      'তরুণ অলোক কাপালি পুরো আসরে দলের সর্বোচ্চ রান সংগ্রহ করেন।',
    ],
    standoutPlayerIds: ['khaled-mashud', 'alok-kapali', 'habibul-bashar', 'mashrafe-mortaza'],
  },
  {
    id: '2005-cardiff-natwest',
    year: 2005,
    dateLabelEn: 'June 2005',
    dateLabelBn: 'জুন ২০০৫',
    titleEn: '2005 NatWest Series (Cardiff Miracle)',
    titleBn: '২০০৫ ন্যাটওয়েস্ট সিরিজ (কার্ডিফ রূপকথা)',
    category: 'series',
    format: 'ODI',
    tier: 'landmark',
    hostEn: 'England & Wales',
    hostBn: 'ইংল্যান্ড ও ওয়েলস',
    finishEn: 'Tri-Series Campaign',
    finishBn: 'ত্রিদেশীয় সিরিজ',
    record: { played: 6, won: 1, lost: 5 },
    captainId: 'habibul-bashar',
    captainNameEn: 'Habibul Bashar',
    captainNameBn: 'হাবিবুল বাশার',
    summaryEn:
      'Against invincible back-to-back world champions Australia, Bangladesh pulled off one of ODI cricket’s greatest upsets in Cardiff, proving they could chase against world-class pace.',
    summaryBn:
      'অপ্রতিরোধ্য বিশ্বচ্যাম্পিয়ন অস্ট্রেলিয়ার বিপক্ষে কার্ডিফে ওয়ানডে ইতিহাসের অন্যতম সেরা অঘটন ঘটায় বাংলাদেশ।',
    signatureMomentsEn: [
      'June 18 vs Australia (Cardiff): Mohammad Ashraful struck 100 off 101 balls to chase 250 with 5 wickets in hand.',
      'Habibul Bashar (47) and Aftab Ahmed (21* off 13, including a last-over six off Jason Gillespie) closed the win.',
    ],
    signatureMomentsBn: [
      '১৮ জুন বনাম অস্ট্রেলিয়া (কার্ডিফ): আশরাফুলের ১০১ বলে ১০০ রানে ২৫০ রান তাড়া করে ৫ উইকেটে জয়।',
      'হাবিবুল বাশারের ৪৭ এবং শেষ ওভারে আফতাব আহমেদের ছক্কায় জয়ের ইতিহাস।',
    ],
    standoutPlayerIds: ['mohammad-ashraful', 'habibul-bashar', 'aftab-ahmed', 'mashrafe-mortaza'],
  },
  {
    id: '2007-cricket-world-cup',
    year: 2007,
    dateLabelEn: 'March – April 2007',
    dateLabelBn: 'মার্চ – এপ্রিল ২০০৭',
    titleEn: '2007 ICC Cricket World Cup',
    titleBn: '২০০৭ আইসিসি ক্রিকেট বিশ্বকাপ',
    category: 'odi-wc',
    format: 'ODI',
    tier: 'knockout',
    hostEn: 'West Indies',
    hostBn: 'ওয়েস্ট ইন্ডিজ',
    finishEn: 'Super Eight',
    finishBn: 'সুপার এইট',
    record: { played: 9, won: 3, lost: 6 },
    captainId: 'habibul-bashar',
    captainNameEn: 'Habibul Bashar',
    captainNameBn: 'হাবিবুল বাশার',
    summaryEn:
      'A coming-of-age campaign in the Caribbean. Teenagers Tamim Iqbal, Shakib Al Hasan, and Mushfiqur Rahim announced themselves on the world stage by knocking out India and defeating top-ranked South Africa.',
    summaryBn:
      'ক্যারিবীয় দ্বীপপুঞ্জে তারুণ্যের জয়গান। ভারতকে বিদায় করে এবং শীর্ষ র‍্যাংকধারী দক্ষিণ আফ্রিকাকে হারিয়ে প্রথমবার সুপার এইটে ওঠে বাংলাদেশ।',
    signatureMomentsEn: [
      'March 17 vs India (Port of Spain): Mashrafe took 4/38 and teenagers Tamim, Mushfiqur & Shakib hit fifties in a 5-wicket stunner.',
      'April 7 vs South Africa (Providence): Mohammad Ashraful’s 87 anchored a 67-run Super Eight upset.',
    ],
    signatureMomentsBn: [
      '১৭ মার্চ বনাম ভারত: মাশরাফির ৪/৩৮ ও তামিম-মুশফিক-সাকিবের ফিফটিতে ৫ উইকেটের ঐতিহাসিক জয়।',
      '৭ এপ্রিল বনাম দক্ষিণ আফ্রিকা: আশরাফুলের ৮৭ ও রাজ্জাকের বোলিংয়ে ৬৭ রানের স্মরণীয় জয়।',
    ],
    standoutPlayerIds: ['habibul-bashar', 'mashrafe-mortaza', 'mohammad-ashraful', 'tamim-iqbal'],
  },
  {
    id: '2011-cricket-world-cup',
    year: 2011,
    dateLabelEn: 'February – March 2011',
    dateLabelBn: 'ফেব্রুয়ারি – মার্চ ২০১১',
    titleEn: '2011 ICC Cricket World Cup',
    titleBn: '২০১১ আইসিসি ক্রিকেট বিশ্বকাপ',
    category: 'odi-wc',
    format: 'ODI',
    tier: 'landmark',
    hostEn: 'Bangladesh (Co-Host), India & Sri Lanka',
    hostBn: 'বাংলাদেশ (যৌথ আয়োজক), ভারত ও শ্রীলঙ্কা',
    finishEn: 'Group Stage (3 Wins)',
    finishBn: 'গ্রুপ পর্ব (৩ জয়)',
    record: { played: 6, won: 3, lost: 3 },
    captainId: 'shakib-al-hasan',
    captainNameEn: 'Shakib Al Hasan',
    captainNameBn: 'সাকিব আল হাসান',
    summaryEn:
      'Co-hosting the World Cup for the first time electrified Dhaka and Chattogram. Bangladesh won three matches—including a nerve-wracking two-wicket thriller over England—before missing quarter-final qualification on net run rate.',
    summaryBn:
      'প্রথমবার বিশ্বকাপের যৌথ আয়োজক হয়ে উৎসবমুখর হয়েছিল ঢাকা ও চট্টগ্রাম। ইংল্যান্ড, আয়ারল্যান্ড ও নেদারল্যান্ডসকে হারিয়ে ৩টি জয় পেলেও নেট রান রেটে কোয়ার্টার ফাইনাল হাতছাড়া হয়।',
    signatureMomentsEn: [
      'March 11 vs England (Chattogram): Shafiul Islam and Mahmudullah forged a fearless 58* ninth-wicket stand to chase 226.',
      'February 25 vs Ireland (Dhaka): Bowlers defended 205 in a gripping 27-run home victory.',
    ],
    signatureMomentsBn: [
      '১১ মার্চ বনাম ইংল্যান্ড (চট্টগ্রাম): নবম উইকেটে মাহমুদউল্লাহ ও শফিউলের অবিশ্বাস্য জুটিতে ২ উইকেটের জয়।',
      '২৫ ফেব্রুয়ারি বনাম আয়ারল্যান্ড (ঢাকা): ২০৫ রান পুঁজি নিয়ে ২৭ রানের রোমাঞ্চকর জয়।',
    ],
    standoutPlayerIds: ['shakib-al-hasan', 'tamim-iqbal', 'mahmudullah-riyad', 'shafiul-islam'],
  },
  {
    id: '2015-cricket-world-cup',
    year: 2015,
    dateLabelEn: 'February – March 2015',
    dateLabelBn: 'ফেব্রুয়ারি – মার্চ ২০১৫',
    titleEn: '2015 ICC Cricket World Cup',
    titleBn: '২০১৫ আইসিসি ক্রিকেট বিশ্বকাপ',
    category: 'odi-wc',
    format: 'ODI',
    tier: 'knockout',
    hostEn: 'Australia & New Zealand',
    hostBn: 'অস্ট্রেলিয়া ও নিউজিল্যান্ড',
    finishEn: 'Quarter-Finalists',
    finishBn: 'কোয়ার্টার ফাইনাল',
    record: { played: 7, won: 3, lost: 3, other: 1, otherLabelEn: 'NR', otherLabelBn: 'পরিত্যক্ত' },
    captainId: 'mashrafe-mortaza',
    captainNameEn: 'Mashrafe Mortaza',
    captainNameBn: 'মাশরাফি বিন মর্তুজা',
    summaryEn:
      'A landmark breakthrough into the World Cup knockout rounds. Guided by Mashrafe Mortaza, Bangladesh chased 319 vs Scotland and stunned England in Adelaide to reach the Quarter-Finals for the first time.',
    summaryBn:
      'প্রথমবারের মতো বিশ্বকাপের নকআউট পর্বে বাংলাদেশ। মাশরাফির নেতৃত্বে অ্যাডিলেডে ইংল্যান্ডকে হারিয়ে কোয়ার্টার ফাইনালে ওঠে টাইগাররা।',
    signatureMomentsEn: [
      'March 9 vs England (Adelaide): Mahmudullah hit 103 (Bangladesh’s first WC hundred) and Rubel Hossain’s 4/53 sealed a 15-run win.',
      'March 13 vs New Zealand (Hamilton): Mahmudullah struck a second consecutive century (128*) as Bangladesh pushed NZ close.',
    ],
    signatureMomentsBn: [
      '৯ মার্চ বনাম ইংল্যান্ড (অ্যাডিলেড): মাহমুদউল্লাহর প্রথম বিশ্বকাপ সেঞ্চুরি (১০৩) ও রুবেলের ৪/৫৩-তে ১৫ রানের জয়।',
      '১৩ মার্চ বনাম নিউজিল্যান্ড (হ্যামিল্টন): মাহমুদউল্লাহর টানা দ্বিতীয় বিশ্বকাপ সেঞ্চুরি (১২৮*)।',
    ],
    standoutPlayerIds: ['mashrafe-mortaza', 'mahmudullah-riyad', 'rubel-hossain', 'mushfiqur-rahim'],
  },
  {
    id: '2015-home-odi-dominance',
    year: 2015,
    dateLabelEn: 'April – July 2015',
    dateLabelBn: 'এপ্রিল – জুলাই ২০১৫',
    titleEn: '2015 Home ODI Dominance (Big Three Sweep)',
    titleBn: '২০১৫ ঘরের মাঠে ওয়ানডে আধিপত্য',
    category: 'series',
    format: 'ODI',
    tier: 'landmark',
    hostEn: 'Dhaka & Chattogram, Bangladesh',
    hostBn: 'ঢাকা ও চট্টগ্রাম, বাংলাদেশ',
    finishEn: '3 Consecutive Series Wins',
    finishBn: 'টানা ৩টি সিরিজ জয়',
    record: { played: 9, won: 7, lost: 2 },
    captainId: 'mashrafe-mortaza',
    captainNameEn: 'Mashrafe Mortaza',
    captainNameBn: 'মাশরাফি বিন মর্তুজা',
    summaryEn:
      'Following the 2015 World Cup, Sher-e-Bangla Stadium became an impenetrable fortress as Bangladesh beat Pakistan (3–0), India (2–1), and South Africa (2–1) in back-to-back ODI series.',
    summaryBn:
      'বিশ্বকাপের পর মিরপুর হয়ে ওঠে অজেয় দুর্গ। ঘরের মাঠে টানা তিনটি ওয়ানডে সিরিজে পাকিস্তান (৩-০), ভারত (২-১) ও দক্ষিণ আফ্রিকাকে (২-১) হারায় বাংলাদেশ।',
    signatureMomentsEn: [
      'April 2015 vs Pakistan: Completed a historic 3–0 Banglawash behind Tamim Iqbal’s twin hundreds.',
      'June 2015 vs India: Debutant Mustafizur Rahman claimed 13 wickets in 3 matches (5/50 & 6/43) to win the series 2–1.',
      'July 2015 vs South Africa: Soumya Sarkar’s 90* in Chattogram sealed a 9-wicket series clincher.',
    ],
    signatureMomentsBn: [
      'এপ্রিল ২০১৫ বনাম পাকিস্তান: তামিমের জোড়া সেঞ্চুরিতে ৩-০ হোয়াইটওয়াশ।',
      'জুন ২০১৫ বনাম ভারত: অভিষেকেই মুস্তাফিজের ৩ ম্যাচে ১৩ উইকেট (৫/৫০ ও ৬/৪৩) ও ২-১ সিরিজ জয়।',
      'জুলাই ২০১৫ বনাম দক্ষিণ আফ্রিকা: চট্টগ্রামে সৌম্য সরকারের ৯০*-এ ২-১ সিরিজ জয়।',
    ],
    standoutPlayerIds: ['mustafizur-rahman', 'tamim-iqbal', 'soumya-sarkar', 'mashrafe-mortaza'],
  },
  {
    id: '2017-champions-trophy',
    year: 2017,
    dateLabelEn: 'June 2017',
    dateLabelBn: 'জুন ২০১৭',
    titleEn: '2017 ICC Champions Trophy',
    titleBn: '২০১৭ আইসিসি চ্যাম্পিয়ন্স ট্রফি',
    category: 'icc-other',
    format: 'ODI',
    tier: 'knockout',
    hostEn: 'England & Wales',
    hostBn: 'ইংল্যান্ড ও ওয়েলস',
    finishEn: 'Semi-Finalists',
    finishBn: 'সেমিফাইনাল',
    record: { played: 4, won: 1, lost: 2, other: 1, otherLabelEn: 'NR', otherLabelBn: 'পরিত্যক্ত' },
    captainId: 'mashrafe-mortaza',
    captainNameEn: 'Mashrafe Mortaza',
    captainNameBn: 'মাশরাফি বিন মর্তুজা',
    summaryEn:
      'Bangladesh reached their first-ever senior ICC tournament semi-final. After chasing down England’s 305 in vain in the opener, an unforgettable partnership in Cardiff knocked New Zealand out.',
    summaryBn:
      'প্রথমবারের মতো সিনিয়র আইসিসি টুর্নামেন্টের সেমিফাইনালে উঠে ইতিহাস গড়ে বাংলাদেশ। কার্ডিফে নিউজিল্যান্ডের বিপক্ষে রেকর্ড জুটিতে জয় আসে অবিস্মরণীয়ভাবে।',
    signatureMomentsEn: [
      'June 9 vs New Zealand (Cardiff): From 33/4 chasing 266, Shakib Al Hasan (114) and Mahmudullah (102*) shared a Bangladesh-record 224-run stand.',
      'June 1 vs England (The Oval): Tamim Iqbal hit 128 in Bangladesh’s 305/6 opening statement.',
    ],
    signatureMomentsBn: [
      '৯ জুন বনাম নিউজিল্যান্ড (কার্ডিফ): ৩৩/৪ থেকে সাকিব (১১৪) ও মাহমুদউল্লাহর (১০২*) ২২৪ রানের রেকর্ড জুটিতে ৫ উইকেটের জয়।',
      '১ জুন বনাম ইংল্যান্ড (ওভাল): তামিম ইকবালের ১২৮ রানের দুর্দান্ত ইনিংস।',
    ],
    standoutPlayerIds: ['shakib-al-hasan', 'mahmudullah-riyad', 'tamim-iqbal', 'mashrafe-mortaza'],
  },
  {
    id: '2018-womens-asia-cup',
    year: 2018,
    dateLabelEn: 'June 2018',
    dateLabelBn: 'জুন ২০১৮',
    titleEn: "2018 Women's T20 Asia Cup",
    titleBn: '২০১৮ নারী টি২০ এশিয়া কাপ',
    category: 'womens-youth',
    format: 'T20I',
    tier: 'champion',
    hostEn: 'Kuala Lumpur, Malaysia',
    hostBn: 'কুয়ালালামপুর, মালয়েশিয়া',
    finishEn: 'Champions',
    finishBn: 'চ্যাম্পিয়ন',
    record: { played: 6, won: 5, lost: 1 },
    captainId: 'salma-khatun',
    captainNameEn: 'Salma Khatun',
    captainNameBn: 'সালমা খাতুন',
    summaryEn:
      'Bangladesh’s first senior international cricket trophy. Salma Khatun’s Tigresses broke India’s six-edition monopoly on the Women’s Asia Cup by defeating them twice in five days, capped by a final-ball thriller.',
    summaryBn:
      'বাংলাদেশ ক্রিকেটের প্রথম সিনিয়র আন্তর্জাতিক শিরোপা। টানা ছয়বারের চ্যাম্পিয়ন ভারতকে গ্রুপ ও ফাইনালে দুবার হারিয়ে ইতিহাস গড়ে সালমা খাতুনের দল।',
    signatureMomentsEn: [
      'June 10 Final vs India: Rumana Ahmed (2/22 & 23) and Jahanara Alam held nerve as Bangladesh chased 113 on the last ball.',
      'June 6 Group Stage vs India: Rumana Ahmed (42* & 3/21) sparked a famous 7-wicket win.',
    ],
    signatureMomentsBn: [
      '১০ জুন ফাইনাল বনাম ভারত: শেষ বলে ২ রান নিয়ে ৩ উইকেটে জয়; রুমানা আহমেদের অলরাউন্ড নৈপুণ্য।',
      '৬ জুন গ্রুপ পর্ব বনাম ভারত: রুমানা আহমেদের ৪২* ও ৩/২১-এ ভারতের বিপক্ষে প্রথম টি২০ জয়।',
    ],
    standoutPlayerIds: ['salma-khatun', 'rumana-ahmed', 'jahanara-alam', 'nigar-sultana'],
  },
  {
    id: '2019-cricket-world-cup',
    year: 2019,
    dateLabelEn: 'May – July 2019',
    dateLabelBn: 'মে – জুলাই ২০১৯',
    titleEn: '2019 ICC Cricket World Cup',
    titleBn: '২০১৯ আইসিসি ক্রিকেট বিশ্বকাপ',
    category: 'odi-wc',
    format: 'ODI',
    tier: 'landmark',
    hostEn: 'England & Wales',
    hostBn: 'ইংল্যান্ড ও ওয়েলস',
    finishEn: '8th Place (3 Wins)',
    finishBn: 'অষ্টম স্থান (৩ জয়)',
    record: { played: 9, won: 3, lost: 5, other: 1, otherLabelEn: 'NR', otherLabelBn: 'পরিত্যক্ত' },
    captainId: 'mashrafe-mortaza',
    captainNameEn: 'Mashrafe Mortaza',
    captainNameBn: 'মাশরাফি বিন মর্তুজা',
    summaryEn:
      'Defined by one of the greatest individual World Cup campaigns in cricket history: Shakib Al Hasan piled up 606 runs and 11 wickets as Bangladesh beat South Africa, West Indies, and Afghanistan.',
    summaryBn:
      'বিশ্বকাপ ইতিহাসের অন্যতম সেরা ব্যক্তিগত নৈপুণ্যে সাকিব আল হাসান করেন ৬০৬ রান ও ১১ উইকেট; দক্ষিণ আফ্রিকা, ওয়েস্ট ইন্ডিজ ও আফগানিস্তানের বিপক্ষে জয় পায় বাংলাদেশ।',
    signatureMomentsEn: [
      'June 2 vs South Africa (The Oval): Posted a then-record ODI total of 330/6 to win by 21 runs.',
      'June 17 vs West Indies (Taunton): Shakib (124*) and Litton Das (94*) chased 322 in just 41.3 overs.',
      'June 24 vs Afghanistan (Southampton): Shakib’s 51 and 5/29 secured a 62-run triumph.',
    ],
    signatureMomentsBn: [
      '২ জুন বনাম দক্ষিণ আফ্রিকা (ওভাল): ৩৩০/৬ রান তুলে ২১ রানের দাপুটে জয়।',
      '১৭ জুন বনাম ওয়েস্ট ইন্ডিজ (টন্টন): সাকিব (১২৪*) ও লিটন দাসের (৯৪*) জুটিতে মাত্র ৪১.৩ ওভারে ৩২২ রান তাড়া।',
      '২৪ জুন বনাম আফগানিস্তান: সাকিবের ৫১ রান ও ৫/২৯ বোলিংয়ে ৬২ রানের জয়।',
    ],
    standoutPlayerIds: ['shakib-al-hasan', 'mushfiqur-rahim', 'litton-das', 'mustafizur-rahman'],
  },
  {
    id: '2020-u19-world-cup',
    year: 2020,
    dateLabelEn: 'January – February 2020',
    dateLabelBn: 'জানুয়ারি – ফেব্রুয়ারি ২০২০',
    titleEn: '2020 ICC Under-19 Cricket World Cup',
    titleBn: '২০২০ আইসিসি অনূর্ধ্ব-১৯ ক্রিকেট বিশ্বকাপ',
    category: 'womens-youth',
    format: 'ODI',
    tier: 'champion',
    hostEn: 'South Africa',
    hostBn: 'দক্ষিণ আফ্রিকা',
    finishEn: 'World Champions',
    finishBn: 'বিশ্বচ্যাম্পিয়ন',
    record: { played: 6, won: 5, lost: 0, other: 1, otherLabelEn: 'NR', otherLabelBn: 'পরিত্যক্ত' },
    captainId: 'akbar-ali',
    captainNameEn: 'Akbar Ali',
    captainNameBn: 'আকবর আলী',
    summaryEn:
      'Bangladesh’s first global ICC World Cup title. Unbeaten throughout the tournament, Akbar Ali’s Young Tigers routed defending champions India in an intense final in Potchefstroom.',
    summaryBn:
      'বাংলাদেশের প্রথম আইসিসি বিশ্বশিরোপা। পুরো আসরে অপরাজিত থেকে পচেফস্ট্রুমে শক্তিশালী ভারতকে হারিয়ে বিশ্বচ্যাম্পিয়ন হয় যুব টাইগাররা।',
    signatureMomentsEn: [
      'February 9 Final vs India (Potchefstroom): Defending 177, Akbar Ali’s composed 43* guided a 3-wicket (D/L) chase.',
      'Semi-final vs New Zealand: Mahmudul Hasan Joy scored a fluent 100 in a 6-wicket victory.',
    ],
    signatureMomentsBn: [
      '৯ ফেব্রুয়ারি ফাইনাল বনাম ভারত: বোলারদের দাপটে ভারতকে ১৭৭ রানে থামিয়ে আকবর আলীর ৪৩*-এ ৩ উইকেটে বিশ্বজয়।',
      'সেমিফাইনাল বনাম নিউজিল্যান্ড: মাহমুদুল হাসান জয়ের ১০০ রানে ৬ উইকেটের জয়।',
    ],
    standoutPlayerIds: ['akbar-ali', 'shoriful-islam', 'mahmudul-hasan-joy', 'parvez-hossain-emon'],
  },
  {
    id: '2022-nz-test-series',
    year: 2022,
    dateLabelEn: 'January 2022',
    dateLabelBn: 'জানুয়ারি ২০২২',
    titleEn: '2022 Historic Test Victory in New Zealand',
    titleBn: '২০২২ নিউজিল্যান্ডে ঐতিহাসিক টেস্ট জয়',
    category: 'series',
    format: 'Test',
    tier: 'landmark',
    hostEn: 'Mount Maunganui, New Zealand',
    hostBn: 'মাউন্ট মাউঙ্গানুই, নিউজিল্যান্ড',
    finishEn: '1–1 Series Draw',
    finishBn: '১-১ সিরিজ ড্র',
    record: { played: 2, won: 1, lost: 1 },
    captainId: 'mominul-haque',
    captainNameEn: 'Mominul Haque',
    captainNameBn: 'মুমিনুল হক',
    summaryEn:
      'Bangladesh ended a 32-match winless streak across all formats on New Zealand soil by defeating the reigning World Test Champions at Bay Oval, snapping their 17-Test home unbeaten run.',
    summaryBn:
      'নিউজিল্যান্ডের মাটিতে ৩২ ম্যাচের জয়হীনতার অবসান ঘটিয়ে বিশ্ব টেস্ট চ্যাম্পিয়নদের তাদেরই দুর্গে ৮ উইকেটে হারায় বাংলাদেশ।',
    signatureMomentsEn: [
      '1st Test (Mount Maunganui): Ebadot Hossain ripped through New Zealand with 6/46 after Mominul Haque (88) and Litton Das (86) set a 130-run lead.',
    ],
    signatureMomentsBn: [
      '১ম টেস্ট (মাউন্ট মাউঙ্গানুই): মুমিনুল (৮৮) ও লিটনের (৮৬) ব্যাটিংয়ের পর এবাদতের ৬/৪৬ বোলিংয়ে ৮ উইকেটের ঐতিহাসিক জয়।',
    ],
    standoutPlayerIds: ['ebadat-hossain', 'mominul-haque', 'litton-das', 'mehidy-hasan-miraz'],
  },
  {
    id: '2022-womens-odi-world-cup',
    year: 2022,
    dateLabelEn: 'March 2022',
    dateLabelBn: 'মার্চ ২০২২',
    titleEn: "2022 ICC Women's Cricket World Cup",
    titleBn: '২০২২ আইসিসি নারী ওয়ানডে বিশ্বকাপ',
    category: 'womens-youth',
    format: 'ODI',
    tier: 'landmark',
    hostEn: 'New Zealand',
    hostBn: 'নিউজিল্যান্ড',
    finishEn: 'Group Stage (Maiden Win)',
    finishBn: 'গ্রুপ পর্ব (প্রথম বিশ্বকাপ জয়)',
    record: { played: 7, won: 1, lost: 6 },
    captainId: 'nigar-sultana',
    captainNameEn: 'Nigar Sultana Joty',
    captainNameBn: 'নিগার সুলতানা জ্যোতি',
    summaryEn:
      'Bangladesh Women’s first appearance at the 50-over World Cup yielded a historic milestone in Hamilton as Nigar Sultana’s side defended 234 to defeat Pakistan by 9 runs.',
    summaryBn:
      'নারী ওয়ানডে বিশ্বকাপে প্রথমবারের মতো অংশ নিয়েই পাকিস্তানকে ৯ রানে হারিয়ে স্মরণীয় প্রথম জয় তুলে নেয় নিগার সুলতানার দল।',
    signatureMomentsEn: [
      'March 14 vs Pakistan (Hamilton): Fargana Hoque Pinky hit 71 and Fahima Khatun took 3/38 to seal a 9-run win.',
      'Also pushed West Indies to a nail-biting 4-run finish in Mount Maunganui.',
    ],
    signatureMomentsBn: [
      '১৪ মার্চ বনাম পাকিস্তান (হ্যামিল্টন): ফারজানা হকের ৭১ ও ফাহিমা খাতুনের ৩/৩৮-এ ৯ রানের ঐতিহাসিক জয়।',
      'ওয়েস্ট ইন্ডিজের বিপক্ষেও ৪ রানের শ্বাসরুদ্ধকর লড়াই করে টাইগ্রেসরা।',
    ],
    standoutPlayerIds: ['nigar-sultana', 'fargana-hoque', 'fahima-khatun', 'rumana-ahmed'],
  },
  {
    id: '2023-cricket-world-cup',
    year: 2023,
    dateLabelEn: 'October – November 2023',
    dateLabelBn: 'অক্টোবর – নভেম্বর ২০২৩',
    titleEn: '2023 ICC Cricket World Cup',
    titleBn: '২০২৩ আইসিসি ক্রিকেট বিশ্বকাপ',
    category: 'odi-wc',
    format: 'ODI',
    tier: 'landmark',
    hostEn: 'India',
    hostBn: 'ভারত',
    finishEn: '8th Place (2025 CT Qualified)',
    finishBn: 'অষ্টম স্থান (চ্যাম্পিয়ন্স ট্রফি নিশ্চিত)',
    record: { played: 9, won: 2, lost: 7 },
    captainId: 'shakib-al-hasan',
    captainNameEn: 'Shakib Al Hasan',
    captainNameBn: 'সাকিব আল হাসান',
    summaryEn:
      'A challenging tournament in India highlighted by an opening victory over Afghanistan in Dharamsala, a thrilling win over Sri Lanka in Delhi that secured 2025 Champions Trophy qualification, and Mahmudullah’s third WC century.',
    summaryBn:
      'ভারতে কঠিন আসরে ধর্মশালায় আফগানিস্তান ও দিল্লিতে শ্রীলঙ্কার বিপক্ষে জয় নিয়ে ২০২৫ চ্যাম্পিয়ন্স ট্রফির টিকিট নিশ্চিত করে বাংলাদেশ।',
    signatureMomentsEn: [
      'November 6 vs Sri Lanka (Delhi): Shakib (82 & 2/57) and Najmul Hossain Shanto (90) steered a crucial 3-wicket win.',
      'October 24 vs South Africa (Wankhede): Mahmudullah struck a valiant 111—his third career World Cup hundred.',
      'October 7 vs Afghanistan (Dharamsala): Mehidy Hasan Miraz’s 3/25 & 57 set up a 6-wicket start.',
    ],
    signatureMomentsBn: [
      '৬ নভেম্বর বনাম শ্রীলঙ্কা (দিল্লি): সাকিবের ৮২ ও শান্তর ৯০ রানে ৩ উইকেটের গুরুত্বপূর্ণ জয়।',
      '২৪ অক্টোবর বনাম দক্ষিণ আফ্রিকা: মাহমুদউল্লাহর লড়াকু ১১১ রান—বিশ্বকাপে তৃতীয় সেঞ্চুরি।',
      '৭ অক্টোবর বনাম আফগানিস্তান: মিরাজের ৩/২৫ ও ৫৭ রানে ৬ উইকেটের জয় দিয়ে শুরু।',
    ],
    standoutPlayerIds: ['shakib-al-hasan', 'mahmudullah-riyad', 'mehidy-hasan-miraz', 'najmul-hossain-shanto'],
  },
  {
    id: '2024-mens-t20-world-cup',
    year: 2024,
    dateLabelEn: 'June 2024',
    dateLabelBn: 'জুন ২০২৪',
    titleEn: "2024 ICC Men's T20 World Cup",
    titleBn: '২০২৪ আইসিসি টি২০ বিশ্বকাপ',
    category: 'icc-other',
    format: 'T20I',
    tier: 'knockout',
    hostEn: 'USA & West Indies',
    hostBn: 'যুক্তরাষ্ট্র ও ওয়েস্ট ইন্ডিজ',
    finishEn: 'Super 8 Stage (3 Wins)',
    finishBn: 'সুপার ৮ পর্ব (৩ জয়)',
    record: { played: 7, won: 3, lost: 4 },
    captainId: 'najmul-hossain-shanto',
    captainNameEn: 'Najmul Hossain Shanto',
    captainNameBn: 'নাজমুল হোসেন শান্ত',
    summaryEn:
      'Bangladesh’s strongest-ever Men’s T20 World Cup run by match wins. Powered by a ferocious bowling unit featuring Rishad Hossain (14 wickets) and Tanzim Hasan Sakib, the Tigers beat Sri Lanka, Netherlands, and Nepal to reach the Super 8s.',
    summaryBn:
      'টি২০ বিশ্বকাপে বাংলাদেশের সেরা সাফল্য। রিশাদ হোসেন (১৪ উইকেট) ও তানজিম সাকিবদের দুর্দান্ত বোলিংয়ে শ্রীলঙ্কা, নেদারল্যান্ডস ও নেপালকে হারিয়ে সুপার এইটে ওঠে টাইগাররা।',
    signatureMomentsEn: [
      'June 7 vs Sri Lanka (Dallas): Rishad Hossain took 3/22 and Mahmudullah held nerve in a 2-wicket victory.',
      'June 16 vs Nepal (Kingstown): Defended 106 in a 21-run clinic as Tanzim Hasan Sakib bowled 4/7 with 21 dot balls.',
    ],
    signatureMomentsBn: [
      '৭ জুন বনাম শ্রীলঙ্কা (ডালাস): রিশাদ হোসেনের ৩/২২ ও মাহমুদউল্লাহর ধৈর্যে ২ উইকেটের জয়।',
      '১৬ জুন বনাম নেপাল (কিংসটাউন): মাত্র ১০৬ রান রক্ষা করে ২১ রানের জয়; তানজিম সাকিবের ৪/৭।',
    ],
    standoutPlayerIds: ['rishad-hossain', 'tanzim-hasan-sakib', 'najmul-hossain-shanto', 'mustafizur-rahman'],
  },
  {
    id: '2024-pakistan-test-sweep',
    year: 2024,
    dateLabelEn: 'August – September 2024',
    dateLabelBn: 'আগস্ট – সেপ্টেম্বর ২০২৪',
    titleEn: '2024 Test Series Sweep in Pakistan (2–0)',
    titleBn: '২০২৪ পাকিস্তানে ঐতিহাসিক টেস্ট সিরিজ জয় (২-০)',
    category: 'series',
    format: 'Test',
    tier: 'champion',
    hostEn: 'Rawalpindi, Pakistan',
    hostBn: 'রাওয়ালপিন্ডি, পাকিস্তান',
    finishEn: '2–0 Away Series Sweep',
    finishBn: '২-০ অ্যাওয়ে সিরিজ হোয়াইটওয়াশ',
    record: { played: 2, won: 2, lost: 0 },
    captainId: 'najmul-hossain-shanto',
    captainNameEn: 'Najmul Hossain Shanto',
    captainNameBn: 'নাজমুল হোসেন শান্ত',
    summaryEn:
      'One of Bangladesh Test cricket’s crowning achievements. After never having beaten Pakistan in 13 prior Tests, Bangladesh won back-to-back matches in Rawalpindi—including recovering from 26/6 in the second Test.',
    summaryBn:
      'বাংলাদেশ টেস্ট ইতিহাসের অন্যতম শ্রেষ্ঠ অর্জন। আগের ১৩ টেস্টে জয়শূন্য থাকার পর রাওয়ালপিন্ডিতে টানা দুই টেস্ট জিতে পাকিস্তানকে ২-০ ব্যবধানে হোয়াইটওয়াশ করে টাইগাররা।',
    signatureMomentsEn: [
      '1st Test (Rawalpindi): Mushfiqur Rahim’s 191 and Mehidy Hasan Miraz’s 4/21 sealed Bangladesh’s first 10-wicket away Test win.',
      '2nd Test (Rawalpindi): From 26/6, Litton Das (138) & Miraz (78 & 5/61) engineered an unforgettable 6-wicket victory.',
    ],
    signatureMomentsBn: [
      '১ম টেস্ট (রাওয়ালপিন্ডি): মুশফিকুর রহিমের ১৯১ ও মিরাজের বোলিংয়ে পাকিস্তানের বিপক্ষে প্রথম ও ১০ উইকেটের জয়।',
      '২য় টেস্ট (রাওয়ালপিন্ডি): ২৬/৬ থেকে লিটন দাসের ১৩৮ ও মিরাজের অলরাউন্ড নৈপুণ্যে ৬ উইকেটে সিরিজ জয়।',
    ],
    standoutPlayerIds: ['mehidy-hasan-miraz', 'mushfiqur-rahim', 'litton-das', 'nahid-rana'],
  },
];
