export type DomesticCompetitionId = 'bpl' | 'dpl' | 'ncl' | 'bcl';

export interface DomesticCompetition {
  id: DomesticCompetitionId;
  shortCode: string;
  nameEn: string;
  nameBn: string;
  foundedYear: number;
  formatEn: string;
  formatBn: string;
  teamsCountEn: string;
  teamsCountBn: string;
  mostSuccessfulEn: string;
  mostSuccessfulBn: string;
  taglineEn: string;
  taglineBn: string;
  overviewEn: string;
  overviewBn: string;
  pathwayRoleEn: string;
  pathwayRoleBn: string;
  iconicRivalryEn: string;
  iconicRivalryBn: string;
  featuredPlayerIds: string[];
}

export interface BplSeasonRecord {
  edition: number;
  seasonLabel: string;
  year: number;
  championEn: string;
  championBn: string;
  franchiseGroup: string;
  runnerUpEn: string;
  runnerUpBn: string;
  marginEn: string;
  marginBn: string;
  captainEn: string;
  captainBn: string;
  captainId?: string;
  pottEn: string;
  pottBn: string;
  pottId?: string;
  finalVenueEn: string;
  finalVenueBn: string;
  highlightEn: string;
  highlightBn: string;
  keyPlayerIds: string[];
}

export interface DomesticPowerhouse {
  id: string;
  competition: Exclude<DomesticCompetitionId, 'bpl'>;
  nameEn: string;
  nameBn: string;
  titlesEn: string;
  titlesBn: string;
  eraNoteEn: string;
  eraNoteBn: string;
  legacyEn: string;
  legacyBn: string;
  notablePlayerIds: string[];
}

export interface DomesticLegendSpotlight {
  playerId: string;
  competitions: DomesticCompetitionId[];
  titleEn: string;
  titleBn: string;
  teamsEn: string;
  teamsBn: string;
  headlineStatEn: string;
  headlineStatBn: string;
  storyEn: string;
  storyBn: string;
}

export const DOMESTIC_COMPETITIONS: DomesticCompetition[] = [
  {
    id: 'bpl',
    shortCode: 'BPL',
    nameEn: 'Bangladesh Premier League',
    nameBn: 'বাংলাদেশ প্রিমিয়ার লিগ (বিপিএল)',
    foundedYear: 2012,
    formatEn: 'Franchise T20',
    formatBn: 'ফ্র্যাঞ্চাইজি টি২০',
    teamsCountEn: '7 Franchise Teams',
    teamsCountBn: '৭টি ফ্র্যাঞ্চাইজি দল',
    mostSuccessfulEn: 'Comilla Victorians (4 titles)',
    mostSuccessfulBn: 'কুমিল্লা ভিক্টোরিয়ান্স (৪ শিরোপা)',
    taglineEn: 'Floodlit T20 spectacle powering modern Tigers white-ball cricket',
    taglineBn: 'আধুনিক বাংলাদেশের সাদা বলের ক্রিকেটের সবচেয়ে বড় ফ্র্যাঞ্চাইজি মঞ্চ',
    overviewEn:
      'Launched in February 2012, the Bangladesh Premier League transformed domestic T20 cricket into a nationwide winter festival across Mirpur, Chattogram, and Sylhet. Pairing global superstars with emerging local talent, the BPL has sharpened Bangladesh’s death bowling, power-hitting, and pressure temperament.',
    overviewBn:
      '২০১২ সালের ফেব্রুয়ারিতে যাত্রা শুরু করা বিপিএল মিরপুর, চট্টগ্রাম ও সিলেটের গ্যালারিতে বাংলাদেশের ঘরোয়া টি২০ ক্রিকেটকে জাতীয় উৎসবে রূপ দিয়েছে। বিশ্বমানের বিদেশি তারকাদের সঙ্গে স্থানীয় তরুণদের মিশেলে বিপিএল বাংলাদেশের ডেথ বোলিং, পাওয়ার হিটিং ও চাপ সামলানোর দক্ষতা গড়ে তুলেছে।',
    pathwayRoleEn: 'T20I talent discovery, death-overs mastery, and franchise leadership under lights.',
    pathwayRoleBn: 'টি২০ আন্তর্জাতিক প্রতিভা আবিষ্কার, ডেথ ওভারে দক্ষতা ও চাপের মধ্যে নেতৃত্ব তৈরি।',
    iconicRivalryEn: 'Comilla Victorians vs Dhaka & Fortune Barishal finals',
    iconicRivalryBn: 'কুমিল্লা ভিক্টোরিয়ান্স বনাম ঢাকা ও ফরচুন বরিশালের ফাইনাল দ্বৈরথ',
    featuredPlayerIds: [
      'mashrafe-mortaza',
      'shakib-al-hasan',
      'tamim-iqbal',
      'mushfiqur-rahim',
      'mahmudullah-riyad',
      'mustafizur-rahman',
    ],
  },
  {
    id: 'dpl',
    shortCode: 'DPL',
    nameEn: 'Dhaka Premier Division Cricket League',
    nameBn: 'ঢাকা প্রিমিয়ার ডিভিশন ক্রিকেট লিগ (ডিপিএল)',
    foundedYear: 1974,
    formatEn: '50-Over List A Club League',
    formatBn: '৫০ ওভারের লিস্ট-এ ক্লাব লিগ',
    teamsCountEn: '12 Premier Clubs',
    teamsCountBn: '১২টি প্রিমিয়ার ক্লাব',
    mostSuccessfulEn: 'Abahani Limited (20+ titles)',
    mostSuccessfulBn: 'আবাহনী লিমিটেড (২০+ শিরোপা)',
    taglineEn: 'Bangladesh’s historic 50-over heartland and legendary Dhaka Club Derby',
    taglineBn: 'বাংলাদেশের ঐতিহ্যবাহী ৫০ ওভারের ক্লাব ক্রিকেট ও আবাহনী-মোহামেডান দ্বৈরথ',
    overviewEn:
      'Running since the mid-1970s and carrying official List A status since 2013–14, the Dhaka Premier League is the economic and cultural backbone of Bangladesh cricket. Every summer across Mirpur, Fatullah, and BKSP, twelve clubs wage intense 50-over battles that built Bangladesh’s reputation as a formidable ODI nation.',
    overviewBn:
      '১৯৭০-এর দশকের মাঝামাঝি থেকে চলা এবং ২০১৩–১৪ মৌসুম থেকে লিস্ট-এ মর্যাদাপ্রাপ্ত ঢাকা প্রিমিয়ার লিগ (ডিপিএল) বাংলাদেশ ক্রিকেটের প্রাণকেন্দ্র। মিরপুর, ফতুল্লা ও বিকেএসপির মাঠে ১২টি ক্লাবের তীব্র ৫০ ওভারের লড়াই বাংলাদেশকে শক্তিশালী ওয়ানডে দলে পরিণত করেছে।',
    pathwayRoleEn: 'ODI temperament, 50-over chase pacing, and year-round livelihood for 200+ cricketers.',
    pathwayRoleBn: 'ওয়ানডে টেম্পারামেন্ট, রান তাড়ার কৌশল এবং দুই শতাধিক ক্রিকেটারের পেশাদার ভিত্তি।',
    iconicRivalryEn: 'Abahani Limited vs Mohammedan Sporting Club (The Dhaka Derby)',
    iconicRivalryBn: 'আবাহনী লিমিটেড বনাম মোহামেডান স্পোর্টিং ক্লাব (ঢাকা ডার্বি)',
    featuredPlayerIds: [
      'tamim-iqbal',
      'mushfiqur-rahim',
      'naeem-islam',
      'shuvagata-hom',
      'shamsur-rahman',
      'arafat-sunny',
    ],
  },
  {
    id: 'ncl',
    shortCode: 'NCL',
    nameEn: 'National Cricket League',
    nameBn: 'জাতীয় ক্রিকেট লিগ (এনসিএল)',
    foundedYear: 1999,
    formatEn: '4-Day First-Class & NCL T20',
    formatBn: '৪ দিনের প্রথম শ্রেণি ও এনসিএল টি২০',
    teamsCountEn: '8 Divisional Teams',
    teamsCountBn: '৮টি বিভাগীয় দল',
    mostSuccessfulEn: 'Khulna Division (7+ titles)',
    mostSuccessfulBn: 'খুলনা বিভাগ (৭+ শিরোপা)',
    taglineEn: 'The regional First-Class bedrock linking all 64 districts to Test cricket',
    taglineBn: '৬৪ জেলাকে টেস্ট ক্রিকেটের সঙ্গে যুক্ত করা আঞ্চলিক প্রথম শ্রেণির আসর',
    overviewEn:
      'Inaugurated in 1999–2000 right before Bangladesh earned Test status and elevated to First-Class in 2000–01, the National Cricket League pits regional divisions—Dhaka, Khulna, Rajshahi, Chattogram, Sylhet, Barishal, Rangpur, and Dhaka Metropolis—against each other across four-day red-ball cricket. The recent addition of NCL T20 has expanded it into an all-local showcase.',
    overviewBn:
      'টেস্ট মর্যাদা পাওয়ার ঠিক আগে ১৯৯৯–২০০০ মৌসুমে শুরু হওয়া এবং ২০০০–০১ থেকে প্রথম শ্রেণির মর্যাদা পাওয়া জাতীয় ক্রিকেট লিগ (এনসিএল) ঢাকা, খুলনা, রাজশাহী, চট্টগ্রাম, সিলেট, বরিশাল, রংপুর ও ঢাকা মেট্রো—এই আট দলের লাল বলের মর্যাদার লড়াই। সাম্প্রতিক এনসিএল টি২০ স্থানীয় প্রতিভাদের নতুন মঞ্চ দিয়েছে।',
    pathwayRoleEn: 'Four-day red-ball endurance, regional pride, and domestic First-Class record books.',
    pathwayRoleBn: 'চার দিনের লাল বলের ধৈর্য, বিভাগীয় গৌরব ও প্রথম শ্রেণির রেকর্ড নির্মাণের ক্ষেত্র।',
    iconicRivalryEn: 'Khulna Division vs Rajshahi & Dhaka Division title chases',
    iconicRivalryBn: 'খুলনা বিভাগ বনাম রাজশাহী ও ঢাকা বিভাগের শিরোপা লড়াই',
    featuredPlayerIds: [
      'tushar-imran',
      'abdur-razzak',
      'naeem-islam',
      'rajin-saleh',
      'farhad-reza',
      'ziaur-rahman',
    ],
  },
  {
    id: 'bcl',
    shortCode: 'BCL',
    nameEn: 'Bangladesh Cricket League',
    nameBn: 'বাংলাদেশ ক্রিকেট লিগ (বিসিএল)',
    foundedYear: 2012,
    formatEn: '4-Day Zonal First-Class & One-Day',
    formatBn: '৪ দিনের জোনাল প্রথম শ্রেণি ও ওয়ানডে',
    teamsCountEn: '4 Zonal Franchises',
    teamsCountBn: '৪টি জোনাল ফ্র্যাঞ্চাইজি',
    mostSuccessfulEn: 'South Zone (Multiple titles)',
    mostSuccessfulBn: 'সাউথ জোন (সর্বাধিক শিরোপা)',
    taglineEn: 'Elite four-zone red-ball competition designed to bridge NCL and Test cricket',
    taglineBn: 'এনসিএল থেকে টেস্ট ক্রিকেটের সেতুবন্ধন তৈরির অভিজাত চার জোনের আসর',
    overviewEn:
      'Introduced in 2012–13 on the model of premier zonal First-Class tournaments, the Bangladesh Cricket League condenses the nation’s strongest red-ball players into four competitive franchises: South Zone, Central Zone, North Zone, and East Zone. Playing on sporting pitches with tougher batting and bowling depths, BCL has produced marathon double and triple centuries alongside incisive pace and spin spells.',
    overviewBn:
      '২০১২–১৩ মৌসুমে চালু হওয়া বাংলাদেশ ক্রিকেট লিগ (বিসিএল) দেশের সেরা লাল বলের ক্রিকেটারদের সাউথ, সেন্ট্রাল, নর্থ ও ইস্ট—এই চারটি শক্তিশালী জোনে একত্রিত করে। প্রতিযোগিতামূলক উইকেটে টেস্ট প্রস্তুতির সেরা মঞ্চ হিসেবে বিসিএলে অসংখ্য ডাবল ও ট্রিপল সেঞ্চুরি এবং দারুণ বোলিং স্পেল দেখা গেছে।',
    pathwayRoleEn: 'Test match rehearsal, high-intensity zonal battles, and Bangladesh A selection.',
    pathwayRoleBn: 'টেস্ট ম্যাচের আদর্শ প্রস্তুতি, উচ্চমানের জোনাল লড়াই ও বাংলাদেশ ‘এ’ দল নির্বাচন।',
    iconicRivalryEn: 'South Zone vs Central Zone & North Zone red-ball showdowns',
    iconicRivalryBn: 'সাউথ জোন বনাম সেন্ট্রাল ও নর্থ জোনের লাল বলের প্রতিদ্বন্দ্বিতা',
    featuredPlayerIds: [
      'marshall-ayub',
      'roqibul-hassan',
      'abdur-razzak',
      'mominul-haque',
      'taijul-islam',
      'shadman-islam',
    ],
  },
];

export const BPL_SEASONS: BplSeasonRecord[] = [
  {
    edition: 11,
    seasonLabel: '2024–25',
    year: 2025,
    championEn: 'Fortune Barishal',
    championBn: 'ফরচুন বরিশাল',
    franchiseGroup: 'Fortune Barishal',
    runnerUpEn: 'Chittagong Kings',
    runnerUpBn: 'চিটাগং কিংস',
    marginEn: 'Won by 3 wickets',
    marginBn: '৩ উইকেটে জয়ী',
    captainEn: 'Tamim Iqbal',
    captainBn: 'তামিম ইকবাল',
    captainId: 'tamim-iqbal',
    pottEn: 'Mehidy Hasan Miraz',
    pottBn: 'মেহেদী হাসান মিরাজ',
    pottId: 'mehidy-hasan-miraz',
    finalVenueEn: 'Sher-e-Bangla National Cricket Stadium, Mirpur',
    finalVenueBn: 'শের-ই-বাংলা জাতীয় ক্রিকেট স্টেডিয়াম, মিরপুর',
    highlightEn:
      'Tamim Iqbal struck a blistering 54 off 29 balls in a tense 195-run final chase as Fortune Barishal defended their crown for back-to-back BPL titles.',
    highlightBn:
      '১৯৫ রানের উত্তেজনাপূর্ণ ফাইনাল রান তাড়ায় তামিম ইকবালের ২৯ বলে ৫৪ রানের ঝোড়ো ইনিংসে টানা দ্বিতীয় বিপিএল শিরোপা জেতে ফরচুন বরিশাল।',
    keyPlayerIds: ['tamim-iqbal', 'mehidy-hasan-miraz', 'mushfiqur-rahim', 'mahmudullah-riyad', 'rishad-hossain'],
  },
  {
    edition: 10,
    seasonLabel: '2024',
    year: 2024,
    championEn: 'Fortune Barishal',
    championBn: 'ফরচুন বরিশাল',
    franchiseGroup: 'Fortune Barishal',
    runnerUpEn: 'Comilla Victorians',
    runnerUpBn: 'কুমিল্লা ভিক্টোরিয়ান্স',
    marginEn: 'Won by 6 wickets',
    marginBn: '৬ উইকেটে জয়ী',
    captainEn: 'Tamim Iqbal',
    captainBn: 'তামিম ইকবাল',
    captainId: 'tamim-iqbal',
    pottEn: 'Tamim Iqbal',
    pottBn: 'তামিম ইকবাল',
    pottId: 'tamim-iqbal',
    finalVenueEn: 'Sher-e-Bangla National Cricket Stadium, Mirpur',
    finalVenueBn: 'শের-ই-বাংলা জাতীয় ক্রিকেট স্টেডিয়াম, মিরপুর',
    highlightEn:
      'Ending Comilla Victorians’ unbeaten BPL finals record, Tamim Iqbal led a veteran-packed Fortune Barishal side to their maiden trophy and topped the tournament run charts (492 runs).',
    highlightBn:
      'কুমিল্লা ভিক্টোরিয়ান্সের অপরাজেয় ফাইনাল ধারা ভেঙে ৪৯২ রান করে টুর্নামেন্ট সেরা তামিম ইকবালের নেতৃত্বে প্রথমবারের মতো বিপিএল চ্যাম্পিয়ন হয় ফরচুন বরিশাল।',
    keyPlayerIds: ['tamim-iqbal', 'mushfiqur-rahim', 'mahmudullah-riyad', 'mehidy-hasan-miraz', 'soumya-sarkar'],
  },
  {
    edition: 9,
    seasonLabel: '2023',
    year: 2023,
    championEn: 'Comilla Victorians',
    championBn: 'কুমিল্লা ভিক্টোরিয়ান্স',
    franchiseGroup: 'Comilla Victorians',
    runnerUpEn: 'Sylhet Strikers',
    runnerUpBn: 'সিলেট স্ট্রাইকার্স',
    marginEn: 'Won by 7 wickets',
    marginBn: '৭ উইকেটে জয়ী',
    captainEn: 'Imrul Kayes',
    captainBn: 'ইমরুল কায়েস',
    pottEn: 'Najmul Hossain Shanto',
    pottBn: 'নাজমুল হোসেন শান্ত',
    pottId: 'najmul-hossain-shanto',
    finalVenueEn: 'Sher-e-Bangla National Cricket Stadium, Mirpur',
    finalVenueBn: 'শের-ই-বাংলা জাতীয় ক্রিকেট স্টেডিয়াম, মিরপুর',
    highlightEn:
      'Comilla Victorians lifted a record fourth BPL title after winning 11 straight matches, while Najmul Hossain Shanto became the first Bangladeshi batter to cross 500 runs in a single BPL season.',
    highlightBn:
      'টানা ১১ ম্যাচ জিতে রেকর্ড চতুর্থ বিপিএল শিরোপা ঘরে তোলে কুমিল্লা ভিক্টোরিয়ান্স; আর প্রথম বাংলাদেশি ব্যাটার হিসেবে এক বিপিএল আসরে ৫০০+ রান করে টুর্নামেন্ট সেরা হন নাজমুল হোসেন শান্ত।',
    keyPlayerIds: ['najmul-hossain-shanto', 'litton-das', 'mustafizur-rahman', 'mashrafe-mortaza', 'towhid-hridoy'],
  },
  {
    edition: 8,
    seasonLabel: '2022',
    year: 2022,
    championEn: 'Comilla Victorians',
    championBn: 'কুমিল্লা ভিক্টোরিয়ান্স',
    franchiseGroup: 'Comilla Victorians',
    runnerUpEn: 'Fortune Barishal',
    runnerUpBn: 'ফরচুন বরিশাল',
    marginEn: 'Won by 1 run',
    marginBn: '১ রানে জয়ী',
    captainEn: 'Imrul Kayes',
    captainBn: 'ইমরুল কায়েস',
    pottEn: 'Shakib Al Hasan',
    pottBn: 'সাকিব আল হাসান',
    pottId: 'shakib-al-hasan',
    finalVenueEn: 'Sher-e-Bangla National Cricket Stadium, Mirpur',
    finalVenueBn: 'শের-ই-বাংলা জাতীয় ক্রিকেট স্টেডিয়াম, মিরপুর',
    highlightEn:
      'In the closest final in BPL history, Comilla edged Fortune Barishal by a single run in a last-ball thriller; Shakib Al Hasan claimed a record fourth BPL Player of the Tournament award.',
    highlightBn:
      'বিপিএল ইতিহাসের সবচেয়ে রোমাঞ্চকর ফাইনালে শেষ বলে মাত্র ১ রানে ফরচুন বরিশালকে হারায় কুমিল্লা ভিক্টোরিয়ান্স; রেকর্ড চতুর্থবারের মতো টুর্নামেন্ট সেরা হন সাকিব আল হাসান।',
    keyPlayerIds: ['shakib-al-hasan', 'litton-das', 'mustafizur-rahman', 'shohidul-islam'].filter(
      (id) => id !== 'shohidul-islam'
    ),
  },
  {
    edition: 7,
    seasonLabel: '2019–20',
    year: 2020,
    championEn: 'Rajshahi Royals',
    championBn: 'রাজশাহী রয়্যালস',
    franchiseGroup: 'Rajshahi',
    runnerUpEn: 'Khulna Tigers',
    runnerUpBn: 'খুলনা টাইগার্স',
    marginEn: 'Won by 21 runs',
    marginBn: '২১ রানে জয়ী',
    captainEn: 'Andre Russell',
    captainBn: 'আন্দ্রে রাসেল',
    pottEn: 'Andre Russell',
    pottBn: 'আন্দ্রে রাসেল',
    finalVenueEn: 'Sher-e-Bangla National Cricket Stadium, Mirpur',
    finalVenueBn: 'শের-ই-বাংলা জাতীয় ক্রিকেট স্টেডিয়াম, মিরপুর',
    highlightEn:
      'Played as the special BCB-run Bangabandhu BPL edition, Rajshahi Royals captured their first title with Litton Das, Afif Hossain, and Farhad Reza delivering key local contributions.',
    highlightBn:
      'বিশেষ বঙ্গবন্ধু বিপিএল আসরে লিটন দাস, আফিফ হোসেন ও ফরহাদ রেজার দারুণ অবদানে প্রথমবারের মতো শিরোপা জেতে রাজশাহী রয়্যালস।',
    keyPlayerIds: ['litton-das', 'afif-hossain', 'farhad-reza', 'mushfiqur-rahim'],
  },
  {
    edition: 6,
    seasonLabel: '2018–19',
    year: 2019,
    championEn: 'Comilla Victorians',
    championBn: 'কুমিল্লা ভিক্টোরিয়ান্স',
    franchiseGroup: 'Comilla Victorians',
    runnerUpEn: 'Dhaka Dynamites',
    runnerUpBn: 'ঢাকা ডায়নামাইটস',
    marginEn: 'Won by 17 runs',
    marginBn: '১৭ রানে জয়ী',
    captainEn: 'Imrul Kayes',
    captainBn: 'ইমরুল কায়েস',
    pottEn: 'Shakib Al Hasan',
    pottBn: 'সাকিব আল হাসান',
    pottId: 'shakib-al-hasan',
    finalVenueEn: 'Sher-e-Bangla National Cricket Stadium, Mirpur',
    finalVenueBn: 'শের-ই-বাংলা জাতীয় ক্রিকেট স্টেডিয়াম, মিরপুর',
    highlightEn:
      'Tamim Iqbal produced an unforgettable 141* off 61 balls in the final to propel Comilla to 199/3 and their second championship, while Shakib led all bowlers with 23 wickets.',
    highlightBn:
      'ফাইনালে তামিম ইকবালের ৬১ বলে অপরাজিত ১৪১ রানের অবিস্মরণীয় ইনিংসে দ্বিতীয় শিরোপা জেতে কুমিল্লা; আসরে ২৩ উইকেট নিয়ে টুর্নামেন্ট সেরা হন সাকিব আল হাসান।',
    keyPlayerIds: ['tamim-iqbal', 'shakib-al-hasan', 'anamul-haque', 'rubel-hossain'],
  },
  {
    edition: 5,
    seasonLabel: '2017–18',
    year: 2017,
    championEn: 'Rangpur Riders',
    championBn: 'রংপুর রাইডার্স',
    franchiseGroup: 'Rangpur Riders',
    runnerUpEn: 'Dhaka Dynamites',
    runnerUpBn: 'ঢাকা ডায়নামাইটস',
    marginEn: 'Won by 57 runs',
    marginBn: '৫৭ রানে জয়ী',
    captainEn: 'Mashrafe Mortaza',
    captainBn: 'মাশরাফি বিন মর্তুজা',
    captainId: 'mashrafe-mortaza',
    pottEn: 'Chris Gayle',
    pottBn: 'ক্রিস গেইল',
    finalVenueEn: 'Sher-e-Bangla National Cricket Stadium, Mirpur',
    finalVenueBn: 'শের-ই-বাংলা জাতীয় ক্রিকেট স্টেডিয়াম, মিরপুর',
    highlightEn:
      'Mashrafe Mortaza orchestrated his fourth BPL title as captain as Rangpur Riders powered through the eliminator and qualifiers to crush Dhaka in the final.',
    highlightBn:
      'এলিমিনেটর থেকে দুর্দান্ত প্রত্যাবর্তন করে মাশরাফি বিন মর্তুজার নেতৃত্বে চতুর্থ অধিনায়কত্ব শিরোপা হিসেবে রংপুর রাইডার্সকে চ্যাম্পিয়ন করান।',
    keyPlayerIds: ['mashrafe-mortaza', 'shakib-al-hasan', 'rubel-hossain', 'mithun-ali'],
  },
  {
    edition: 4,
    seasonLabel: '2016–17',
    year: 2016,
    championEn: 'Dhaka Dynamites',
    championBn: 'ঢাকা ডায়নামাইটস',
    franchiseGroup: 'Dhaka',
    runnerUpEn: 'Rajshahi Kings',
    runnerUpBn: 'রাজশাহী কিংস',
    marginEn: 'Won by 56 runs',
    marginBn: '৫৬ রানে জয়ী',
    captainEn: 'Shakib Al Hasan',
    captainBn: 'সাকিব আল হাসান',
    captainId: 'shakib-al-hasan',
    pottEn: 'Mahmudullah Riyad',
    pottBn: 'মাহমুদউল্লাহ রিয়াদ',
    pottId: 'mahmudullah-riyad',
    finalVenueEn: 'Sher-e-Bangla National Cricket Stadium, Mirpur',
    finalVenueBn: 'শের-ই-বাংলা জাতীয় ক্রিকেট স্টেডিয়াম, মিরপুর',
    highlightEn:
      'Shakib Al Hasan captained star-studded Dhaka Dynamites to a commanding 56-run final triumph, while Mahmudullah’s clutch batting and bowling earned him Player of the Tournament.',
    highlightBn:
      'সাকিব আল হাসানের নেতৃত্বে তারকাসমৃদ্ধ ঢাকা ডায়নামাইটস ৫৬ রানে ফাইনাল জিতে শিরোপা উদ্ধার করে; অলরাউন্ড নৈপুণ্যে টুর্নামেন্ট সেরা হন মাহমুদউল্লাহ রিয়াদ।',
    keyPlayerIds: ['shakib-al-hasan', 'mahmudullah-riyad', 'mehidy-hasan-miraz', 'mosaddek-hossain'],
  },
  {
    edition: 3,
    seasonLabel: '2015–16',
    year: 2015,
    championEn: 'Comilla Victorians',
    championBn: 'কুমিল্লা ভিক্টোরিয়ান্স',
    franchiseGroup: 'Comilla Victorians',
    runnerUpEn: 'Barisal Bulls',
    runnerUpBn: 'বরিশাল বুলস',
    marginEn: 'Won by 3 wickets',
    marginBn: '৩ উইকেটে জয়ী',
    captainEn: 'Mashrafe Mortaza',
    captainBn: 'মাশরাফি বিন মর্তুজা',
    captainId: 'mashrafe-mortaza',
    pottEn: 'Ashar Zaidi',
    pottBn: 'আশার জাইদি',
    finalVenueEn: 'Sher-e-Bangla National Cricket Stadium, Mirpur',
    finalVenueBn: 'শের-ই-বাংলা জাতীয় ক্রিকেট স্টেডিয়াম, মিরপুর',
    highlightEn:
      'On debut in the BPL, Comilla Victorians stunned favourites under Mashrafe Mortaza—completing Mashrafe’s hat-trick of BPL captaincy titles with a last-ball final chase.',
    highlightBn:
      'অভিষেক আসরেই মাশরাফি বিন মর্তুজার জাদুকরী নেতৃত্বে শেষ বলের রোমাঞ্চে চ্যাম্পিয়ন হয় কুমিল্লা ভিক্টোরিয়ান্স—অধিনায়ক হিসেবে মাশরাফির টানা তৃতীয় শিরোপা।',
    keyPlayerIds: ['mashrafe-mortaza', 'mahmudullah-riyad', 'alok-kapali', 'shuvagata-hom'],
  },
  {
    edition: 2,
    seasonLabel: '2013',
    year: 2013,
    championEn: 'Dhaka Gladiators',
    championBn: 'ঢাকা গ্ল্যাডিয়েটর্স',
    franchiseGroup: 'Dhaka',
    runnerUpEn: 'Chittagong Kings',
    runnerUpBn: 'চিটাগং কিংস',
    marginEn: 'Won by 43 runs',
    marginBn: '৪৩ রানে জয়ী',
    captainEn: 'Mashrafe Mortaza',
    captainBn: 'মাশরাফি বিন মর্তুজা',
    captainId: 'mashrafe-mortaza',
    pottEn: 'Shakib Al Hasan',
    pottBn: 'সাকিব আল হাসান',
    pottId: 'shakib-al-hasan',
    finalVenueEn: 'Sher-e-Bangla National Cricket Stadium, Mirpur',
    finalVenueBn: 'শের-ই-বাংলা জাতীয় ক্রিকেট স্টেডিয়াম, মিরপুর',
    highlightEn:
      'Dhaka Gladiators went back-to-back under Mashrafe Mortaza, with Shakib Al Hasan winning consecutive Player of the Tournament honours (329 runs & 15 wickets).',
    highlightBn:
      'মাশরাফির নেতৃত্বে টানা দ্বিতীয় শিরোপা জেতে ঢাকা গ্ল্যাডিয়েটর্স; ৩২৯ রান ও ১৫ উইকেট নিয়ে টানা দ্বিতীয়বার টুর্নামেন্ট সেরা হন সাকিব আল হাসান।',
    keyPlayerIds: ['mashrafe-mortaza', 'shakib-al-hasan', 'anamul-haque', 'mohammad-ashraful'],
  },
  {
    edition: 1,
    seasonLabel: '2012',
    year: 2012,
    championEn: 'Dhaka Gladiators',
    championBn: 'ঢাকা গ্ল্যাডিয়েটর্স',
    franchiseGroup: 'Dhaka',
    runnerUpEn: 'Barisal Burners',
    runnerUpBn: 'বরিশাল বার্নার্স',
    marginEn: 'Won by 8 wickets',
    marginBn: '৮ উইকেটে জয়ী',
    captainEn: 'Mashrafe Mortaza',
    captainBn: 'মাশরাফি বিন মর্তুজা',
    captainId: 'mashrafe-mortaza',
    pottEn: 'Shakib Al Hasan',
    pottBn: 'সাকিব আল হাসান',
    pottId: 'shakib-al-hasan',
    finalVenueEn: 'Sher-e-Bangla National Cricket Stadium, Mirpur',
    finalVenueBn: 'শের-ই-বাংলা জাতীয় ক্রিকেট স্টেডিয়াম, মিরপুর',
    highlightEn:
      'The inaugural BPL season ignited packed crowds in Dhaka and Chattogram; Mashrafe Mortaza guided Dhaka Gladiators to the maiden crown while Shakib Al Hasan dominated with bat and ball.',
    highlightBn:
      'ঢাকা ও চট্টগ্রামের কানায় কানায় পূর্ণ গ্যালারিতে প্রথম বিপিএলের শিরোপা জেতে মাশরাফির ঢাকা গ্ল্যাডিয়েটর্স; ব্যাটে-বলে দাপট দেখিয়ে প্রথম টুর্নামেন্ট সেরা হন সাকিব আল হাসান।',
    keyPlayerIds: ['mashrafe-mortaza', 'shakib-al-hasan', 'anamul-haque', 'elias-sunny'],
  },
];

export const DOMESTIC_POWERHOUSES: DomesticPowerhouse[] = [
  // DPL Clubs
  {
    id: 'dpl-abahani',
    competition: 'dpl',
    nameEn: 'Abahani Limited',
    nameBn: 'আবাহনী লিমিটেড',
    titlesEn: '20+ DPL Titles (Record)',
    titlesBn: '২০+ ডিপিএল শিরোপা (সর্বাধিক)',
    eraNoteEn: '1970s – Present',
    eraNoteBn: '১৯৭০-এর দশক – বর্তমান',
    legacyEn:
      'The most decorated club in Dhaka Premier League history. Abahani’s relentless professionalism across five decades—highlighted by a hat-trick of List A crowns in 2022–2025—has made Dhanmondi cricket synonymous with championship standards.',
    legacyBn:
      'ঢাকা প্রিমিয়ার লিগ ইতিহাসের সবচেয়ে সফল ক্লাব। পাঁচ দশক ধরে পেশাদারিত্ব ও চ্যাম্পিয়ন মানসিকতার প্রতীক আবাহনী ২০২২–২০২৫ সময়েও টানা শিরোপা জয়ের নজির গড়েছে।',
    notablePlayerIds: ['tamim-iqbal', 'mosaddek-hossain', 'naeem-islam', 'najmul-hossain-shanto', 'litton-das'],
  },
  {
    id: 'dpl-mohammedan',
    competition: 'dpl',
    nameEn: 'Mohammedan Sporting Club',
    nameBn: 'মোহামেডান স্পোর্টিং ক্লাব',
    titlesEn: '10+ Historic Titles',
    titlesBn: '১০+ ঐতিহাসিক শিরোপা',
    eraNoteEn: '1970s – Present',
    eraNoteBn: '১৯৭০-এর দশক – বর্তমান',
    legacyEn:
      'Co-architect of Bangladesh’s fiercest domestic rivalry. From the golden black-and-white squads of the 1980s and 1990s to modern title challenges, Mohammedan vs Abahani matches remain the biggest fixtures on the DPL calendar.',
    legacyBn:
      'বাংলাদেশের সবচেয়ে পুরনো ও জনপ্রিয় ক্লাব প্রতিদ্বন্দ্বিতার অন্যতম স্তম্ভ। আশির ও নব্বইয়ের দশকের সোনালী দল থেকে আধুনিক যুগের শিরোপা লড়াই—আবাহনী-মোহামেডান ম্যাচ আজও ডিপিএলের সেরা আকর্ষণ।',
    notablePlayerIds: ['shakib-al-hasan', 'mushfiqur-rahim', 'mahmudullah-riyad', 'shuvagata-hom', 'minhajul-abedin'],
  },
  {
    id: 'dpl-modern-contenders',
    competition: 'dpl',
    nameEn: 'Prime Bank, Sheikh Jamal & Legends of Rupganj',
    nameBn: 'প্রাইম ব্যাংক, শেখ জামাল ও লিজেন্ডস অব রূপগঞ্জ',
    titlesEn: 'Modern List A Champions',
    titlesBn: 'আধুনিক লিস্ট-এ চ্যাম্পিয়ন ক্লাবসমূহ',
    eraNoteEn: '2013–14 List A Era',
    eraNoteBn: '২০১৩–১৪ লিস্ট-এ যুগ',
    legacyEn:
      'Since DPL gained official List A status in 2013–14, corporate-backed clubs like Prime Bank, Gazi Group Cricketers, Sheikh Jamal Dhanmondi Club, and Legends of Rupganj have raised salaries, analytics, and competitive parity across the 12-team league.',
    legacyBn:
      '২০১৩–১৪ মৌসুমে ডিপিএল লিস্ট-এ মর্যাদা পাওয়ার পর প্রাইম ব্যাংক, গাজী গ্রুপ, শেখ জামাল ও লিজেন্ডস অব রূপগঞ্জের মতো ক্লাবগুলো পেশাদার কাঠামো, পারিশ্রমিক ও প্রতিযোগিতার মান নতুন উচ্চতায় নিয়ে গেছে।',
    notablePlayerIds: ['tamim-iqbal', 'naeem-islam', 'arafat-sunny', 'farhad-reza', 'shamsur-rahman'],
  },

  // NCL Divisions
  {
    id: 'ncl-khulna',
    competition: 'ncl',
    nameEn: 'Khulna Division',
    nameBn: 'খুলনা বিভাগ',
    titlesEn: '7+ NCL Titles (Record)',
    titlesBn: '৭+ এনসিএল শিরোপা (সর্বাধিক)',
    eraNoteEn: '2000s – 2020s Dynasty',
    eraNoteBn: '২০০০ – ২০২০ দশকের সাম্রাজ্য',
    legacyEn:
      'Bangladesh’s premier First-Class powerhouse. Powered by domestic immortals Tushar Imran and Abdur Razzak alongside national stars Mashrafe, Shakib, Miraz, and Mustafizur, Khulna built an unrivalled red-ball culture in the southwest.',
    legacyBn:
      'বাংলাদেশের প্রথম শ্রেণির ক্রিকেটের সবচেয়ে সফল বিভাগ। তুষার ইমরান ও আবদুর রাজ্জাকের মতো ঘরোয়া কিংবদন্তি এবং মাশরাফি-সাকিব-মিরাজ-মুস্তাফিজদের উঠে আসার মধ্য দিয়ে খুলনা অপ্রতিরোধ্য লাল বলের সংস্কৃতি গড়েছে।',
    notablePlayerIds: ['tushar-imran', 'abdur-razzak', 'ziaur-rahman', 'mehidy-hasan-miraz', 'anamul-haque'],
  },
  {
    id: 'ncl-rajshahi-dhaka',
    competition: 'ncl',
    nameEn: 'Rajshahi & Dhaka Divisions',
    nameBn: 'রাজশাহী ও ঢাকা বিভাগ',
    titlesEn: '6 Titles Each',
    titlesBn: 'উভয়ের ৬টি করে শিরোপা',
    eraNoteEn: 'Founding NCL Giants',
    eraNoteBn: 'প্রতিষ্ঠাকালীন এনসিএল পরাশক্তি',
    legacyEn:
      'Rajshahi dominated the formative 2000s behind Khaled Mashud and Farhad Reza, while Dhaka Division’s deep batting lineups—anchored by Marshall Ayub, Nadif Chowdhury, and Arafat Sunny—have consistently contested Tier 1 honours.',
    legacyBn:
      'খালেদ মাসুদ ও ফরহাদ রেজার নেতৃত্বে ২০০০-এর দশকে রাজত্ব করেছিল রাজশাহী; অন্যদিকে মার্শাল আইয়ুব, নাদিফ চৌধুরী ও আরাফাত সানিদের ঢাকা বিভাগ সবসময়ই শীর্ষ স্তরের শিরোপার দাবিদার।',
    notablePlayerIds: ['khaled-mashud', 'farhad-reza', 'marshall-ayub', 'arafat-sunny', 'nadif-chowdhury'],
  },
  {
    id: 'ncl-rangpur-sylhet',
    competition: 'ncl',
    nameEn: 'Rangpur & Sylhet Divisions',
    nameBn: 'রংপুর ও সিলেট বিভাগ',
    titlesEn: 'Modern NCL Champions (2015, 2023, 2025)',
    titlesBn: 'আধুনিক এনসিএল চ্যাম্পিয়ন (২০১৫, ২০২৩, ২০২৫)',
    eraNoteEn: '2011 – Present',
    eraNoteBn: '২০১১ – বর্তমান',
    legacyEn:
      'Rangpur Division’s rapid rise under Naeem Islam, Suhrawadi Shuvo, and Akbar Ali yielded multiple NCL titles and NCL T20 triumph, while Sylhet Division—long carried by Rajin Saleh and Alok Kapali—clinched a historic maiden First-Class NCL crown in 2024–25.',
    legacyBn:
      'নাঈম ইসলাম, সোহরাওয়ার্দী শুভ ও আকবর আলীর রংপুর বিভাগ একাধিক এনসিএল ও এনসিএল টি২০ শিরোপা জিতেছে; আর রাজিন সালেহ-অলোক কাপালিদের উত্তরসূরি সিলেট বিভাগ ২০২৪–২৫ মৌসুমে ইতিহাস গড়ে প্রথম এনসিএল শিরোপা জেতে।',
    notablePlayerIds: ['naeem-islam', 'akbar-ali', 'suhrawadi-shuvo', 'rajin-saleh', 'alok-kapali'],
  },

  // BCL Zones
  {
    id: 'bcl-south-zone',
    competition: 'bcl',
    nameEn: 'BCB South Zone',
    nameBn: 'বিসিবি সাউথ জোন',
    titlesEn: 'Record BCL Champions (6+ Titles)',
    titlesBn: 'সর্বাধিক বিসিএল চ্যাম্পিয়ন (৬+ শিরোপা)',
    eraNoteEn: '2013 – Present',
    eraNoteBn: '২০১৩ – বর্তমান',
    legacyEn:
      'Drawing from Khulna and Barishal’s rich red-ball pools, South Zone set the benchmark in the Bangladesh Cricket League with disciplined four-day bowling attacks led by Abdur Razzak and Sohag Gazi and big hundreds from Tushar Imran and Anamul Haque.',
    legacyBn:
      'খুলনা ও বরিশালের লাল বলের প্রতিভাদের নিয়ে গঠিত সাউথ জোন বিসিএলের সবচেয়ে সফল দল। আবদুর রাজ্জাক ও সোহাগ গাজীর বোলিং এবং তুষার ইমরান ও এনামুল হকের বড় ইনিংস সাউথ জোনকে সেরা করেছে।',
    notablePlayerIds: ['abdur-razzak', 'tushar-imran', 'sohag-gazi', 'anamul-haque', 'fazle-mahmud'].filter(
      (id) => id !== 'fazle-mahmud'
    ),
  },
  {
    id: 'bcl-central-north-east',
    competition: 'bcl',
    nameEn: 'Central, North & East Zones',
    nameBn: 'সেন্ট্রাল, নর্থ ও ইস্ট জোন',
    titlesEn: 'Zonal First-Class & One-Day Contenders',
    titlesBn: 'জোনাল প্রথম শ্রেণি ও ওয়ানডে প্রতিদ্বন্দ্বী',
    eraNoteEn: '2012–13 – Present',
    eraNoteBn: '২০১২–১৩ – বর্তমান',
    legacyEn:
      'Central Zone won the inaugural 2012–13 BCL crown behind Marshall Ayub’s epic 289 and later added titles in 2015–16 and 2021–22, while North Zone (led by Naeem Islam and Farhad Reza) and East Zone (anchored by Mominul Haque and Rajin Saleh) turned BCL into a true Test feeder.',
    legacyBn:
      'মার্শাল আইয়ুবের মহাকাব্যিক ২৮৯ রানের ওপর ভর করে প্রথম বিসিএল শিরোপা জেতে সেন্ট্রাল জোন; অন্যদিকে নাঈম-ফরহাদের নর্থ জোন এবং মুমিনুল-রাজিনদের ইস্ট জোন বিসিএলকে টেস্ট ক্রিকেটের সেরা পরীক্ষাগারে পরিণত করেছে।',
    notablePlayerIds: ['marshall-ayub', 'roqibul-hassan', 'mominul-haque', 'naeem-islam', 'taijul-islam'],
  },
];

export const DOMESTIC_LEGEND_SPOTLIGHTS: DomesticLegendSpotlight[] = [
  {
    playerId: 'tushar-imran',
    competitions: ['ncl', 'bcl', 'dpl'],
    titleEn: 'All-Time Bangladesh First-Class Run King',
    titleBn: 'বাংলাদেশের প্রথম শ্রেণির ইতিহাসের সর্বোচ্চ রান সংগ্রাহক',
    teamsEn: 'Khulna Division · South Zone · Abahani / Mohammedan',
    teamsBn: 'খুলনা বিভাগ · সাউথ জোন · আবাহনী / মোহামেডান',
    headlineStatEn: '11,972 FC Runs · 32 Centuries',
    headlineStatBn: '১১,৯৭২ প্রথম শ্রেণির রান · ৩২ সেঞ্চুরি',
    storyEn:
      'For two decades Tushar Imran was the gold standard of domestic red-ball batting in Bangladesh. Representing Khulna Division and South Zone, he became the first Bangladeshi to cross 10,000 First-Class runs and finished with 32 centuries—a monumental record that anchored Khulna’s NCL dynasty.',
    storyBn:
      'দুই দশক ধরে বাংলাদেশের ঘরোয়া লাল বলের ক্রিকেটে ধারাবাহিকতার প্রতীক ছিলেন তুষার ইমরান। খুলনা বিভাগ ও সাউথ জোনের হয়ে প্রথম বাংলাদেশি হিসেবে ১০,০০০ প্রথম শ্রেণির রান অতিক্রম করে ৩২ সেঞ্চুরিসহ ১১,৯৭২ রানের অনন্য রেকর্ড গড়েছেন তিনি।',
  },
  {
    playerId: 'abdur-razzak',
    competitions: ['ncl', 'bcl', 'dpl', 'bpl'],
    titleEn: 'First Bangladeshi to 500 & 600 First-Class Wickets',
    titleBn: 'প্রথম বাংলাদেশি হিসেবে ৫০০ ও ৬০০ প্রথম শ্রেণির উইকেট',
    teamsEn: 'Khulna Division · South Zone · Dhaka & Rangpur BPL',
    teamsBn: 'খুলনা বিভাগ · সাউথ জোন · বিপিএলে ঢাকা ও রংপুর',
    headlineStatEn: '634 FC Wickets · 41 Five-Fors',
    headlineStatBn: '৬৩৪ প্রথম শ্রেণির উইকেট · ৪১টি পাঁচ উইকেট',
    storyEn:
      'Already a beloved ODI legend, Abdur Razzak carved an even deeper monument in domestic red-ball cricket. Bowling relentlessly for Khulna Division and South Zone, he became the first Bangladeshi bowler to claim 500 and 600 First-Class wickets, retiring with 634 scalps and 11 ten-wicket hauls.',
    storyBn:
      'আন্তর্জাতিক ওয়ানডে তারকা হওয়ার পাশাপাশি ঘরোয়া লাল বলের ক্রিকেটে অমর কীর্তি গড়েছেন আবদুর রাজ্জাক। খুলনা বিভাগ ও সাউথ জোনের হয়ে প্রথম বাংলাদেশি হিসেবে ৫০০ ও ৬০০ প্রথম শ্রেণির উইকেটের মাইলফলক পেরিয়ে ৬৩৪ উইকেট নিয়ে ক্যারিয়ার শেষ করেন তিনি।',
  },
  {
    playerId: 'naeem-islam',
    competitions: ['ncl', 'bcl', 'dpl', 'bpl'],
    titleEn: '10,000+ First-Class Runs & Rangpur Captaincy Pillar',
    titleBn: '১০,০০০+ প্রথম শ্রেণির রান ও রংপুর বিভাগের স্তম্ভ',
    teamsEn: 'Rangpur Division · North Zone · Legends of Rupganj',
    teamsBn: 'রংপুর বিভাগ · নর্থ জোন · লিজেন্ডস অব রূপগঞ্জ',
    headlineStatEn: '10,000+ FC Runs · 30+ Centuries',
    headlineStatBn: '১০,০০০+ প্রথম শ্রেণির রান · ৩০+ সেঞ্চুরি',
    storyEn:
      'Joining Tushar Imran in the exclusive 10,000 First-Class runs club, Naeem Islam has been the heartbeat of Rangpur Division’s NCL titles, North Zone’s BCL campaigns, and countless DPL seasons—combining patient red-ball centuries with crafty off-spin.',
    storyBn:
      'তুষার ইমরানের পর বাংলাদেশের প্রথম শ্রেণির ক্রিকেটে ১০,০০০ রানের অভিজাত ক্লাবে প্রবেশ করা নাঈম ইসলাম রংপুর বিভাগের এনসিএল সাফল্য, নর্থ জোন ও ডিপিএলের অন্যতম নির্ভরযোগ্য ব্যাটিং-অলরাউন্ডার।',
  },
  {
    playerId: 'marshall-ayub',
    competitions: ['ncl', 'bcl', 'dpl'],
    titleEn: 'BCL Marathon Master & Dhaka Metropolis Run Machine',
    titleBn: 'বিসিএলের ম্যারাথন ব্যাটার ও ঢাকা মেট্রোর রান মেশিন',
    teamsEn: 'Dhaka Metropolis · Central Zone · DPL Premier Clubs',
    teamsBn: 'ঢাকা মেট্রো · সেন্ট্রাল জোন · ডিপিএল প্রিমিয়ার ক্লাব',
    headlineStatEn: '289 Highest FC · 9,000+ FC Runs',
    headlineStatBn: '২৮৯ সর্বোচ্চ প্রথম শ্রেণি · ৯,০০০+ রান',
    storyEn:
      'Marshall Ayub etched his name into BCL folklore during the inaugural 2012–13 season with a monumental 289 for Central Zone. Over 15+ First-Class seasons, his 25+ centuries and rock-solid middle-order temperament have made him one of Bangladesh’s finest domestic batters.',
    storyBn:
      'বিসিএলের প্রথম আসরে সেন্ট্রাল জোনের হয়ে ২৮৯ রানের মহাকাব্যিক ইনিংস খেলে ইতিহাসে নাম লেখান মার্শাল আইয়ুব। দেড় দশকেরও বেশি সময় ধরে ঢাকা মেট্রো ও ডিপিএলে ধারাবাহিক ব্যাটিংয়ে তিনি দেশের সেরা ঘরোয়া ব্যাটারদের একজন।',
  },
  {
    playerId: 'farhad-reza',
    competitions: ['ncl', 'bcl', 'dpl', 'bpl'],
    titleEn: 'Rajshahi Seam All-Rounder & BPL Centurion in Caps',
    titleBn: 'রাজশাহীর পেস অলরাউন্ডার ও বিপিএলের নির্ভরযোগ্য যোদ্ধা',
    teamsEn: 'Rajshahi Division · North Zone · Rajshahi Royals (BPL)',
    teamsBn: 'রাজশাহী বিভাগ · নর্থ জোন · রাজশাহী রয়্যালস (বিপিএল)',
    headlineStatEn: '350+ FC Wickets · BPL 2019–20 Champion',
    headlineStatBn: '৩৫০+ প্রথম শ্রেণির উইকেট · বিপিএল ২০১৯–২০ চ্যাম্পিয়ন',
    storyEn:
      'Few cricketers embody Bangladeshi domestic durability like Farhad Reza. A vital cog in Rajshahi Division’s NCL championships, a 350+ wicket First-Class seam bowler, and a clutch lower-order hitter who lifted the 2019–20 BPL trophy with Rajshahi Royals.',
    storyBn:
      'বাংলাদেশের ঘরোয়া ক্রিকেটে দীর্ঘস্থায়িত্বের আরেক নাম ফরহাদ রেজা। রাজশাহী বিভাগের এনসিএল শিরোপা জয়, প্রথম শ্রেণিতে ৩৫০-এর বেশি উইকেট ও ২০১৯–২০ বিপিএলে রাজশাহী রয়্যালসের শিরোপা জয়ে তার অবদান অনস্বীকার্য।',
  },
  {
    playerId: 'rajin-saleh',
    competitions: ['ncl', 'bcl', 'dpl'],
    titleEn: 'Sylhet Division’s Red-Ball Patriarch',
    titleBn: 'সিলেট বিভাগের লাল বলের অভিভাবক',
    teamsEn: 'Sylhet Division · East Zone · Abahani / Mohammedan',
    teamsBn: 'সিলেট বিভাগ · ইস্ট জোন · আবাহনী / মোহামেডান',
    headlineStatEn: '8,600+ FC Runs · 18 FC Centuries',
    headlineStatBn: '৮,৬০০+ প্রথম শ্রেণির রান · ১৮ সেঞ্চুরি',
    storyEn:
      'Long before Sylhet Division lifted their maiden NCL trophy, Rajin Saleh spent nearly two decades carrying Sylhet’s batting on his shoulders—amassing over 8,600 First-Class runs and mentoring generations of Sylheti cricketers.',
    storyBn:
      'সিলেট বিভাগের প্রথম এনসিএল শিরোপা জয়ের অনেক আগেই প্রায় দুই দশক ধরে দলের ব্যাটিং নেতৃত্ব দিয়েছেন রাজিন সালেহ। ৮,৬০০-এর বেশি প্রথম শ্রেণির রান করে সিলেটের প্রজন্মের পর প্রজন্মকে অনুপ্রাণিত করেছেন তিনি।',
  },
  {
    playerId: 'roqibul-hassan',
    competitions: ['ncl', 'bcl', 'dpl'],
    titleEn: 'Bangladesh’s First First-Class Triple Centurion',
    titleBn: 'বাংলাদেশের প্রথম শ্রেণির ইতিহাসের প্রথম ট্রিপল সেঞ্চুরিয়ান',
    teamsEn: 'Barishal / Dhaka Division · Central Zone · DPL Clubs',
    teamsBn: 'বরিশাল / ঢাকা বিভাগ · সেন্ট্রাল জোন · ডিপিএল ক্লাব',
    headlineStatEn: '313* Highest FC · Pioneer Triple Ton',
    headlineStatBn: '৩১৩* সর্বোচ্চ প্রথম শ্রেণি · প্রথম ট্রিপল সেঞ্চুরি',
    storyEn:
      'In March 2007 at Fatullah, Roqibul Hassan rewrote Bangladesh’s domestic record books by smashing an unbeaten 313* for Barishal Division against Sylhet—becoming the very first Bangladeshi batter to register a First-Class triple century.',
    storyBn:
      '২০০৭ সালের মার্চে ফতুল্লায় সিলেটের বিপক্ষে বরিশাল বিভাগের হয়ে অপরাজিত ৩১৩* রানের ইনিংস খেলে বাংলাদেশের প্রথম ক্রিকেটার হিসেবে প্রথম শ্রেণিতে ট্রিপল সেঞ্চুরির ইতিহাস গড়েন রকিবুল হাসান।',
  },
  {
    playerId: 'mashrafe-mortaza',
    competitions: ['bpl', 'dpl', 'ncl'],
    titleEn: 'Four-Time BPL Champion Captain & Tactical Legend',
    titleBn: 'চারবারের বিপিএল চ্যাম্পিয়ন অধিনায়ক ও কৌশলগত কিংবদন্তি',
    teamsEn: 'Dhaka Gladiators · Comilla Victorians · Rangpur Riders · Sylhet Strikers',
    teamsBn: 'ঢাকা গ্ল্যাডিয়েটর্স · কুমিল্লা ভিক্টোরিয়ান্স · রংপুর রাইডার্স · সিলেট স্ট্রাইকার্স',
    headlineStatEn: '4 BPL Titles as Captain (2012, 2013, 2015, 2017)',
    headlineStatBn: 'অধিনায়ক হিসেবে ৪ বিপিএল শিরোপা (২০১২, ২০১৩, ২০১৫, ২০১৭)',
    storyEn:
      'Mashrafe Bin Mortaza turned BPL captaincy into an art form—winning four of the first five editions across three different franchises and later inspiring Sylhet Strikers to the 2023 final, while also breaking records in the DPL for Abahani and Legends of Rupganj.',
    storyBn:
      'বিপিএলের প্রথম পাঁচ আসরের চারটিতেই তিনটি ভিন্ন ফ্র্যাঞ্চাইজিকে শিরোপা জিতিয়ে অধিনায়কত্বকে শিল্পের পর্যায়ে নিয়ে যান মাশরাফি। পাশাপাশি ডিপিএলেও রেকর্ড বোলিং মৌসুম উপহার দিয়েছেন তিনি।',
  },
  {
    playerId: 'tamim-iqbal',
    competitions: ['bpl', 'dpl', 'ncl', 'bcl'],
    titleEn: 'BPL All-Time Run King & Back-to-Back Title Captain',
    titleBn: 'বিপিএলের সর্বকালের সর্বোচ্চ রান ও টানা দুইবারের চ্যাম্পিয়ন অধিনায়ক',
    teamsEn: 'Fortune Barishal · Comilla Victorians · Prime Bank / Mohammedan',
    teamsBn: 'ফরচুন বরিশাল · কুমিল্লা ভিক্টোরিয়ান্স · প্রাইম ব্যাংক / মোহামেডান',
    headlineStatEn: '3,800+ BPL Runs · 141* in 2019 Final',
    headlineStatBn: '৩,৮০০+ বিপিএল রান · ২০১৯ ফাইনালে ১৪১*',
    storyEn:
      'The all-time leading run-scorer in Bangladesh Premier League history, Tamim Iqbal delivered the tournament’s most iconic final knock (141* in 2019) before captaining Fortune Barishal to consecutive championships in 2024 and 2025.',
    storyBn:
      'বিপিএল ইতিহাসের সর্বকালের সর্বোচ্চ রান সংগ্রাহক তামিম ইকবাল ২০১৯ ফাইনালে ১৪১* রানের মহাকাব্যিক ইনিংসের পর ২০২৪ ও ২০২৫ সালে ফরচুন বরিশালকে টানা দুইবার চ্যাম্পিয়ন করান।',
  },
  {
    playerId: 'shakib-al-hasan',
    competitions: ['bpl', 'dpl', 'ncl'],
    titleEn: 'Four-Time BPL Player of the Tournament',
    titleBn: 'চারবারের বিপিএল টুর্নামেন্ট সেরা অলরাউন্ডার',
    teamsEn: 'Dhaka Dynamites · Fortune Barishal · Rangpur Riders · Mohammedan',
    teamsBn: 'ঢাকা ডায়নামাইটস · ফরচুন বরিশাল · রংপুর রাইডার্স · মোহামেডান',
    headlineStatEn: '4x BPL POTT · All-Time Top Wicket-Taker',
    headlineStatBn: '৪ বার বিপিএল সেরা · সর্বকালের সর্বোচ্চ উইকেটশিকারী',
    storyEn:
      'No player has shaped the Bangladesh Premier League more completely than Shakib Al Hasan. Leading the all-time BPL wicket charts with 145+ scalps alongside 2,300+ runs, he won Player of the Tournament in 2012, 2013, 2019, and 2022 and captained Dhaka Dynamites to the 2016 title.',
    storyBn:
      'বিপিএলের ইতিহাসে সাকিব আল হাসানের মতো প্রভাব আর কারও নেই। সর্বকালের সর্বোচ্চ উইকেটশিকারী হিসেবে ২০১২, ২০১৩, ২০১৯ ও ২০২২ সালে রেকর্ড চারবার টুর্নামেন্ট সেরা হয়েছেন তিনি।',
  },
  {
    playerId: 'shuvagata-hom',
    competitions: ['ncl', 'bcl', 'dpl', 'bpl'],
    titleEn: 'All-Format Domestic Workhorse & DPL Captain',
    titleBn: 'ঘরোয়া ক্রিকেটের নির্ভরযোগ্য অলরাউন্ডার ও ডিপিএল অধিনায়ক',
    teamsEn: 'Dhaka Division · Central Zone · Mohammedan / Chattogram',
    teamsBn: 'ঢাকা বিভাগ · সেন্ট্রাল জোন · মোহামেডান / চট্টগ্রাম',
    headlineStatEn: '6,500+ FC Runs · 200+ FC Wickets',
    headlineStatBn: '৬,৫০০+ প্রথম শ্রেণির রান · ২০০+ উইকেট',
    storyEn:
      'Shuvagata Hom has been a cornerstone of Dhaka Division, Central Zone, and Mohammedan Sporting Club for over a decade—offering middle-order rescue acts, economical off-spin, and sharp leadership in both DPL and BPL.',
    storyBn:
      'এক দশকেরও বেশি সময় ধরে ঢাকা বিভাগ, সেন্ট্রাল জোন ও মোহামেডানের ভরসা শুভাগত হোম। মিডল অর্ডারে দায়িত্বশীল ব্যাটিং ও কার্যকরী অফ-স্পিনে ডিপিএল ও বিপিএলে নিয়মিত পারফর্ম করে যাচ্ছেন তিনি।',
  },
  {
    playerId: 'arafat-sunny',
    competitions: ['ncl', 'bcl', 'dpl', 'bpl'],
    titleEn: 'Dhaka Spin General & BPL Century of Wickets',
    titleBn: 'ঢাকার স্পিন কাণ্ডারি ও বিপিএলের অন্যতম সেরা বোলার',
    teamsEn: 'Dhaka Metropolis · Central Zone · Prime Bank / Chittagong Kings',
    teamsBn: 'ঢাকা মেট্রো · সেন্ট্রাল জোন · প্রাইম ব্যাংক / চিটাগং কিংস',
    headlineStatEn: '300+ FC Wickets · 250+ List A Wickets',
    headlineStatBn: '৩০০+ প্রথম শ্রেণির উইকেট · ২৫০+ লিস্ট-এ উইকেট',
    storyEn:
      'One of the sharpest left-arm spinners on the Bangladeshi domestic circuit, Arafat Sunny has repeatedly topped DPL and NCL wicket charts while delivering economical powerplay overs across a decade of BPL seasons.',
    storyBn:
      'বাংলাদেশের ঘরোয়া সার্কিটের অন্যতম সফল বাঁহাতি স্পিনার আরাফাত সানি ডিপিএল, এনসিএল ও বিপিএলে এক দশক ধরে মিতব্যয়ী ও উইকেটশিকারী বোলিং করে আসছেন।',
  },
  {
    playerId: 'shamsur-rahman',
    competitions: ['ncl', 'bcl', 'dpl', 'bpl'],
    titleEn: 'DPL & NCL Classical Opener',
    titleBn: 'ডিপিএল ও এনসিএলের নির্ভরযোগ্য ওপেনার',
    teamsEn: 'Dhaka Metropolis · Central Zone · Prime Bank / Abahani',
    teamsBn: 'ঢাকা মেট্রো · সেন্ট্রাল জোন · প্রাইম ব্যাংক / আবাহনী',
    headlineStatEn: '267 Highest FC · 7,500+ FC Runs',
    headlineStatBn: '২৬৭ সর্বোচ্চ প্রথম শ্রেণি · ৭,৫০০+ রান',
    storyEn:
      'A stylish stroke-maker across NCL, BCL, and the Dhaka Premier League, Shamsur Rahman’s 267 in First-Class cricket and repeated 500-run DPL seasons made him one of Dhaka club cricket’s most admired opening batters.',
    storyBn:
      'এনসিএল, বিসিএল ও ঢাকা প্রিমিয়ার লিগে দৃষ্টিনন্দন ব্যাটিংয়ের জন্য পরিচিত শামসুর রহমান প্রথম শ্রেণিতে ২৬৭ রানের ইনিংসসহ ডিপিএলে একাধিক ৫০০+ রানের মৌসুম উপহার দিয়েছেন।',
  },
  {
    playerId: 'ziaur-rahman',
    competitions: ['ncl', 'bcl', 'dpl', 'bpl'],
    titleEn: 'Khulna Power-Hitter & First-Class All-Round Stalwart',
    titleBn: 'খুলনার পাওয়ার-হিটার ও ঘরোয়া অলরাউন্ড তারকা',
    teamsEn: 'Khulna Division · South Zone · DPL & BPL Franchises',
    teamsBn: 'খুলনা বিভাগ · সাউথ জোন · ডিপিএল ও বিপিএল দলসমূহ',
    headlineStatEn: '5,000+ FC Runs · 220+ FC Wickets',
    headlineStatBn: '৫,০০০+ প্রথম শ্রেণির রান · ২২০+ উইকেট',
    storyEn:
      'A vital finisher and seam-bowling all-rounder for Khulna Division and South Zone, Ziaur Rahman’s clean striking in the DPL—including one of the league’s fastest List A centuries—made him a crowd favourite across domestic venues.',
    storyBn:
      'খুলনা বিভাগ ও সাউথ জোনের অন্যতম কার্যকরী পেস অলরাউন্ডার জিয়াউর রহমান। ডিপিএলে ঝোড়ো সেঞ্চুরি ও গুরুত্বপূর্ণ ব্রেকথ্রু এনে দিয়ে ঘরোয়া ক্রিকেটে নিজস্ব পরিচয় গড়েছেন তিনি।',
  },
];

export function getBplFranchiseTally(): {
  franchiseEn: string;
  franchiseBn: string;
  titles: number;
  years: number[];
}[] {
  const groups = new Map<
    string,
    { franchiseEn: string; franchiseBn: string; titles: number; years: number[] }
  >();

  const labelMap: Record<string, { en: string; bn: string }> = {
    'Comilla Victorians': { en: 'Comilla Victorians', bn: 'কুমিল্লা ভিক্টোরিয়ান্স' },
    Dhaka: { en: 'Dhaka (Gladiators & Dynamites)', bn: 'ঢাকা (গ্ল্যাডিয়েটর্স ও ডায়নামাইটস)' },
    'Fortune Barishal': { en: 'Fortune Barishal', bn: 'ফরচুন বরিশাল' },
    'Rangpur Riders': { en: 'Rangpur Riders', bn: 'রংপুর রাইডার্স' },
    Rajshahi: { en: 'Rajshahi Royals', bn: 'রাজশাহী রয়্যালস' },
  };

  for (const s of BPL_SEASONS) {
    const existing = groups.get(s.franchiseGroup);
    if (existing) {
      existing.titles += 1;
      existing.years.push(s.year);
    } else {
      const labels = labelMap[s.franchiseGroup] || { en: s.championEn, bn: s.championBn };
      groups.set(s.franchiseGroup, {
        franchiseEn: labels.en,
        franchiseBn: labels.bn,
        titles: 1,
        years: [s.year],
      });
    }
  }

  return Array.from(groups.values())
    .map((item) => ({ ...item, years: [...item.years].sort((a, b) => a - b) }))
    .sort((a, b) => b.titles - a.titles || b.years[b.years.length - 1] - a.years[a.years.length - 1]);
}

export function getPlayerDomesticContext(playerId: string): {
  spotlight: DomesticLegendSpotlight | null;
  bplSeasons: BplSeasonRecord[];
  powerhouses: DomesticPowerhouse[];
} {
  const spotlight =
    DOMESTIC_LEGEND_SPOTLIGHTS.find((item) => item.playerId === playerId) || null;
  const bplSeasons = BPL_SEASONS.filter(
    (s) =>
      s.captainId === playerId ||
      s.pottId === playerId ||
      s.keyPlayerIds.includes(playerId)
  );
  const powerhouses = DOMESTIC_POWERHOUSES.filter((p) =>
    p.notablePlayerIds.includes(playerId)
  );
  return { spotlight, bplSeasons, powerhouses };
}
