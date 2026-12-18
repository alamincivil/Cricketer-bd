import mirpurImg from '../assets/images/venue_mirpur_sbncs_1797568510622.jpg';
import chattogramImg from '../assets/images/venue_chattogram_zacs_1797568511979.jpg';
import sylhetImg from '../assets/images/venue_sylhet_sics_1797568513438.jpg';
import khulnaImg from '../assets/images/venue_khulna_sans_1797568513398.jpg';
import coxsbazarImg from '../assets/images/venue_coxsbazar_skics_1797568515158.jpg';
import bkspImg from '../assets/images/venue_bksp_savar_1797568513366.jpg';

export type VenuePitchArchetype = 'spin' | 'batting' | 'pace' | 'balanced' | 'coastal' | 'academy';
export type VenueTier = 'test-hub' | 'regional-international' | 'academy-coastal';

export interface VenueHistoricMatch {
  id: string;
  year: number;
  dateEn: string;
  dateBn: string;
  format: 'Test' | 'ODI' | 'T20I' | 'WT20I' | 'WODI' | 'U19 WC';
  titleEn: string;
  titleBn: string;
  summaryEn: string;
  summaryBn: string;
  milestoneId?: string;
  keyPlayerIds: string[];
}

export interface VenueRecord {
  id: string;
  shortNameEn: string;
  shortNameBn: string;
  officialNameEn: string;
  officialNameBn: string;
  nicknameEn: string;
  nicknameBn: string;
  cityEn: string;
  cityBn: string;
  divisionEn: string;
  divisionBn: string;
  districtLink: string;
  matchDistricts: string[];
  featuredPlayerIds: string[];
  playerSectionMode: 'local' | 'alumni';
  tier: VenueTier;
  established: number;
  firstIntlYear: number;
  capacity: number;
  floodlights: boolean;
  formatsHosted: string[];
  coordinates: string;
  endsEn: string;
  endsBn: string;
  dimensionsEn: string;
  dimensionsBn: string;
  pitchArchetype: VenuePitchArchetype;
  pitchHeadlineEn: string;
  pitchHeadlineBn: string;
  pitchDescriptionEn: string;
  pitchDescriptionBn: string;
  overviewEn: string;
  overviewBn: string;
  parScores: {
    testFirstInnings?: number;
    odiFirstInnings?: number;
    t20FirstInnings?: number;
  };
  pitchRatings: {
    spin: number; // 1-5
    pace: number; // 1-5
    batting: number; // 1-5
    dew: number; // 1-5
  };
  imageUrl?: string;
  imageAltEn: string;
  imageAltBn: string;
  historicMatches: VenueHistoricMatch[];
}

export const BANGLADESH_VENUES: VenueRecord[] = [
  {
    id: 'mirpur-sbncs',
    shortNameEn: 'Mirpur (SBNCS)',
    shortNameBn: 'মিরপুর (শেরেবাংলা)',
    officialNameEn: 'Sher-e-Bangla National Cricket Stadium',
    officialNameBn: 'শেরেবাংলা জাতীয় ক্রিকেট স্টেডিয়াম',
    nicknameEn: 'The Home of Bangladesh Cricket',
    nicknameBn: 'হোম অব বাংলাদেশ ক্রিকেট',
    cityEn: 'Mirpur, Dhaka',
    cityBn: 'মিরপুর, ঢাকা',
    divisionEn: 'Dhaka',
    divisionBn: 'ঢাকা',
    districtLink: 'Dhaka',
    matchDistricts: ['Dhaka'],
    featuredPlayerIds: [
      'mahmudullah',
      'taskin-ahmed',
      'mohammad-ashraful',
      'habibul-bashar',
      'aminul-islam',
      'khaled-mahmud',
    ],
    playerSectionMode: 'local',
    tier: 'test-hub',
    established: 2006,
    firstIntlYear: 2006,
    capacity: 25416,
    floodlights: true,
    formatsHosted: ['Test', 'ODI', 'T20I'],
    coordinates: '23.8069° N, 90.3636° E',
    endsEn: 'Ispahani End & Aqua Paints (North) End',
    endsBn: 'ইস্পাহানি এন্ড ও উত্তর (অ্যাকোয়া পেইন্টস) এন্ড',
    dimensionsEn: '68m square · 74m straight',
    dimensionsBn: '৬৮ মি. স্কয়ার · ৭৪ মি. স্ট্রেট',
    pitchArchetype: 'spin',
    pitchHeadlineEn: 'Low, Slow Spin Fortress',
    pitchHeadlineBn: 'ধীর ও স্পিন-সহায়ক দুর্গ',
    pitchDescriptionEn:
      'Black-soil decks that grip early, keep low, and reward disciplined left-arm orthodox and off-spin bowlers. Batters thrive with soft hands, sweep shots, and patient strike rotation rather than raw power.',
    pitchDescriptionBn:
      'কালো মাটির উইকেটে শুরু থেকেই বল গ্রিপ করে ও নিচু বাউন্স থাকে। বাঁহাতি স্পিন ও অফ-স্পিনাররা এখানে দারুণ কার্যকর, আর ব্যাটারদের সফল হতে লাগে সুইপ শট ও ধৈর্যশীল স্ট্রাইক রোটেশন।',
    overviewEn:
      'Built as the beating heart of Bangladesh cricket and home to the BCB headquarters, Mirpur has hosted more international matches than any other venue in the country. From historic Test triumphs over England and Australia to roaring white-ball series sweeps, its cauldron-like atmosphere makes it one of world cricket’s toughest fortresses.',
    overviewBn:
      'বিসিবির সদর দপ্তর ও বাংলাদেশ ক্রিকেটের প্রাণকেন্দ্র মিরপুর স্টেডিয়াম দেশের সবচেয়ে বেশি আন্তর্জাতিক ম্যাচ আয়োজন করেছে। ইংল্যান্ড ও অস্ট্রেলিয়ার বিপক্ষে ঐতিহাসিক টেস্ট জয় থেকে শুরু করে সাদা বলের স্মরণীয় সিরিজ জয়—মিরপুরের গর্জন প্রতিপক্ষের জন্য এক কঠিন দুর্গ।',
    parScores: {
      testFirstInnings: 295,
      odiFirstInnings: 245,
      t20FirstInnings: 152,
    },
    pitchRatings: {
      spin: 5,
      pace: 2,
      batting: 3,
      dew: 4,
    },
    imageUrl: mirpurImg,
    imageAltEn: 'Sher-e-Bangla National Cricket Stadium in Mirpur under twilight floodlights',
    imageAltBn: 'সন্ধ্যার ফ্লাডলাইটের আলোয় মিরপুরের শেরেবাংলা জাতীয় ক্রিকেট স্টেডিয়াম',
    historicMatches: [
      {
        id: 'mirpur-eng-2016',
        year: 2016,
        dateEn: '30 Oct 2016',
        dateBn: '৩০ অক্টোবর ২০১৬',
        format: 'Test',
        titleEn: 'Maiden Test Victory Over England',
        titleBn: 'ইংল্যান্ডের বিপক্ষে প্রথম টেস্ট জয়',
        summaryEn:
          'Teenage sensation Mehidy Hasan Miraz claimed 12/159 and Shakib Al Hasan took 4/49 as England collapsed by 10 wickets in a single session to hand Bangladesh a 108-run win.',
        summaryBn:
          'তরুণ মেহেদী হাসান মিরাজের ১২ উইকেট ও সাকিব আল হাসানের দুর্দান্ত স্পেলে এক সেশনেই ইংল্যান্ডকে গুটিয়ে দিয়ে ১০৮ রানের ঐতিহাসিক টেস্ট জয় পায় বাংলাদেশ।',
        milestoneId: '2016-test-win-england',
        keyPlayerIds: ['mehidy-hasan-miraz', 'shakib-al-hasan', 'tamim-iqbal'],
      },
      {
        id: 'mirpur-aus-2017',
        year: 2017,
        dateEn: '30 Aug 2017',
        dateBn: '৩০ আগস্ট ২০১৭',
        format: 'Test',
        titleEn: 'First-Ever Test Win Against Australia',
        titleBn: 'অস্ট্রেলিয়ার বিপক্ষে প্রথম টেস্ট জয়',
        summaryEn:
          'Shakib Al Hasan delivered a 10-wicket match haul and 84 runs while Tamim Iqbal struck twin seventies to topple Australia by 20 runs.',
        summaryBn:
          'সাকিব আল হাসানের ১০ উইকেট ও ৮৪ রান এবং তামিম ইকবালের জোড়া অর্ধশতকে অস্ট্রেলিয়াকে ২০ রানে হারিয়ে ইতিহাস গড়ে টাইগাররা।',
        milestoneId: '2017-test-win-australia',
        keyPlayerIds: ['shakib-al-hasan', 'tamim-iqbal', 'taijul-islam'],
      },
      {
        id: 'mirpur-ind-2015',
        year: 2015,
        dateEn: 'Jun 2015',
        dateBn: 'জুন ২০১৫',
        format: 'ODI',
        titleEn: 'Mustafizur’s Debut Storm & Big Three Dominance',
        titleBn: 'মুস্তাফিজের অভিষেক ঝড় ও ঐতিহাসিক সিরিজ জয়',
        summaryEn:
          'Mustafizur Rahman stunned India with 5/50 and 6/43 on debut to seal a 2–1 ODI series win, part of a golden home run that also defeated Pakistan and South Africa.',
        summaryBn:
          'অভিষেক সিরিজেই ৫ ও ৬ উইকেট নিয়ে ভারতকে কাঁপিয়ে দেন মুস্তাফিজুর রহমান; পাকিস্তান, ভারত ও দক্ষিণ আফ্রিকার বিপক্ষে টানা সিরিজ জয়ে সাক্ষী হয় মিরপুর।',
        milestoneId: '2015-home-dominance',
        keyPlayerIds: ['mustafizur-rahman', 'mashrafe-mortaza', 'tamim-iqbal'],
      },
      {
        id: 'mirpur-eng-t20-2023',
        year: 2023,
        dateEn: '14 Mar 2023',
        dateBn: '১৪ মার্চ ২০২৩',
        format: 'T20I',
        titleEn: '3–0 T20I Whitewash of World Champions England',
        titleBn: 'বিশ্বচ্যাম্পিয়ন ইংল্যান্ডকে ৩-০ ব্যবধানে হোয়াইটওয়াশ',
        summaryEn:
          'Bangladesh swept defending T20 World Champions England 3–0, sealing the series and completing the whitewash in front of a jubilant Mirpur crowd.',
        summaryBn:
          'বর্তমান টি-টোয়েন্টি বিশ্বচ্যাম্পিয়ন ইংল্যান্ডকে ৩-০ ব্যবধানে হোয়াইটওয়াশ করে মিরপুরের দর্শকদের উল্লাসে ভাসায় বাংলাদেশ।',
        milestoneId: '2023-t20-sweep-england',
        keyPlayerIds: ['shakib-al-hasan', 'litton-das', 'najmul-hossain-shanto'],
      },
    ],
  },
  {
    id: 'chattogram-zacs',
    shortNameEn: 'Chattogram (ZACS)',
    shortNameBn: 'চট্টগ্রাম (জহুর আহমেদ)',
    officialNameEn: 'Zahur Ahmed Chowdhury Stadium',
    officialNameBn: 'জহুর আহমেদ চৌধুরী স্টেডিয়াম',
    nicknameEn: 'The Port City Batting Haven',
    nicknameBn: 'বন্দরনগরীর ব্যাটিং স্বর্গ',
    cityEn: 'Sagorika, Chattogram',
    cityBn: 'সাগরিকা, চট্টগ্রাম',
    divisionEn: 'Chattogram',
    divisionBn: 'চট্টগ্রাম',
    districtLink: 'Chittagong',
    matchDistricts: ['Chittagong', 'Chattogram'],
    featuredPlayerIds: [
      'tamim-iqbal',
      'akram-khan',
      'minhajul-abedin',
      'aftab-ahmed',
      'nayeem-hasan',
      'parvez-hossain-emon',
    ],
    playerSectionMode: 'local',
    tier: 'test-hub',
    established: 2004,
    firstIntlYear: 2006,
    capacity: 22000,
    floodlights: true,
    formatsHosted: ['Test', 'ODI', 'T20I'],
    coordinates: '22.3557° N, 91.7745° E',
    endsEn: 'Ispahani End & UCB (North) End',
    endsBn: 'ইস্পাহানি এন্ড ও ইউসিবি (উত্তর) এন্ড',
    dimensionsEn: '66m square · 72m straight',
    dimensionsBn: '৬৬ মি. স্কয়ার · ৭২ মি. স্ট্রেট',
    pitchArchetype: 'batting',
    pitchHeadlineEn: 'True Batting Paradise Turning Late',
    pitchHeadlineBn: 'ব্যাটিং স্বর্গ ও শেষ দিকে স্পিন সহায়তা',
    pitchDescriptionEn:
      'Bangladesh’s highest-scoring Test venue for the opening three days, offering even bounce and fast value for shots. Under coastal humidity, cracks widen on Days 4 and 5 to bring spinners decisively into the game.',
    pitchDescriptionBn:
      'প্রথম তিন দিন দেশের সেরা ব্যাটিং সহায়ক উইকেট—নিখুঁত বাউন্স ও দ্রুত আউটফিল্ডে রানের বন্যা বয়ে যায়। চতুর্থ ও পঞ্চম দিনে উপকূলীয় রোদে ফাটল ধরে স্পিনারদের আধিপত্য শুরু হয়।',
    overviewEn:
      'Set near the Bay of Bengal in Sagorika, Chattogram’s premier ground hosted 2011 ICC World Cup drama and countless Test centuries. It is famous for marathon innings, electric coastal evenings, and being the home turf of Bangladesh’s legendary cricketing families.',
    overviewBn:
      'সাগরিকায় বঙ্গোপসাগরের কোলঘেঁষে গড়ে ওঠা জহুর আহমেদ চৌধুরী স্টেডিয়াম ২০১১ বিশ্বকাপের রোমাঞ্চ ও অসংখ্য টেস্ট সেঞ্চুরির সাক্ষী। বড় ইনিংস ও চট্টগ্রামের ক্রিকেটিং ঐতিহ্যের প্রতীক এই মাঠ।',
    parScores: {
      testFirstInnings: 375,
      odiFirstInnings: 282,
      t20FirstInnings: 174,
    },
    pitchRatings: {
      spin: 4,
      pace: 3,
      batting: 5,
      dew: 4,
    },
    imageUrl: chattogramImg,
    imageAltEn: 'Zahur Ahmed Chowdhury Stadium in Chattogram with sunlit white roof canopies',
    imageAltBn: 'রৌদ্রোজ্জ্বল সকালে চট্টগ্রামের জহুর আহমেদ চৌধুরী স্টেডিয়াম',
    historicMatches: [
      {
        id: 'zacs-eng-2011',
        year: 2011,
        dateEn: '11 Mar 2011',
        dateBn: '১১ মার্চ ২০১১',
        format: 'ODI',
        titleEn: '2011 World Cup Thriller vs England',
        titleBn: '২০১১ বিশ্বকাপে ইংল্যান্ডের বিপক্ষে রোমাঞ্চকর জয়',
        summaryEn:
          'Mahmudullah and Shafiul Islam forged an unbroken 58-run ninth-wicket stand under lights to chase down 226 and ignite nationwide celebrations.',
        summaryBn:
          'ফ্লাডলাইটের নিচে নবম উইকেটে মাহমুদউল্লাহ ও শফিউল ইসলামের অবিচ্ছিন্ন ৫৮ রানের জুটিতে ইংল্যান্ডকে ২ উইকেটে হারিয়ে দেশজুড়ে আনন্দের বন্যা বইয়ে দেয় বাংলাদেশ।',
        keyPlayerIds: ['mahmudullah', 'shafiul-islam', 'imrul-kayes'],
      },
      {
        id: 'zacs-mominul-2013',
        year: 2013,
        dateEn: '9 Oct 2013',
        dateBn: '৯ অক্টোবর ২০১৩',
        format: 'Test',
        titleEn: 'Mominul’s 181* & Chattogram Century Dynasty',
        titleBn: 'মুমিনুলের অপরাজিত ১৮১ ও চট্টগ্রামে সেঞ্চুরির রাজত্ব',
        summaryEn:
          'Mominul Haque launched his remarkable Chattogram record with an unbeaten 181 against New Zealand, going on to score more Test centuries at ZACS than any other batter.',
        summaryBn:
          'নিউজিল্যান্ডের বিপক্ষে অপরাজিত ১৮১ রানের ইনিংস দিয়ে চট্টগ্রামে নিজের রাজত্ব শুরু করেন মুমিনুল হক—এই মাঠে টেস্টে সর্বাধিক সেঞ্চুরির মালিক তিনি।',
        keyPlayerIds: ['mominul-haque', 'sohag-gazi', 'tamim-iqbal'],
      },
      {
        id: 'zacs-wi-2018',
        year: 2018,
        dateEn: '24 Nov 2018',
        dateBn: '২৪ নভেম্বর ২০১৮',
        format: 'Test',
        titleEn: '17-Year-Old Nayeem Hasan’s Debut 5-For',
        titleBn: '১৭ বছর বয়সী নাঈম হাসানের অভিষেকে ৫ উইকেট',
        summaryEn:
          'Local teenager Nayeem Hasan became the youngest Test debutant to claim a five-wicket haul (5/61) as Bangladesh beat West Indies by 64 runs.',
        summaryBn:
          'চট্টগ্রামের তরুণ নাঈম হাসান টেস্ট ইতিহাসের সর্বকনিষ্ঠ অভিষিক্ত হিসেবে ৫ উইকেট নিয়ে ওয়েস্ট ইন্ডিজের বিপক্ষে ৬৪ রানের জয়ে বড় ভূমিকা রাখেন।',
        keyPlayerIds: ['nayeem-hasan', 'mominul-haque', 'taijul-islam'],
      },
    ],
  },
  {
    id: 'sylhet-sics',
    shortNameEn: 'Sylhet (SICS)',
    shortNameBn: 'সিলেট (এসআইসিএস)',
    officialNameEn: 'Sylhet International Cricket Stadium',
    officialNameBn: 'সিলেট আন্তর্জাতিক ক্রিকেট স্টেডিয়াম',
    nicknameEn: 'The Tea-Garden Bowl & Green Gallery',
    nicknameBn: 'চা-বাগান ঘেরা গ্রিন গ্যালারি',
    cityEn: 'Lakkatura, Sylhet',
    cityBn: 'লাক্কাতুরা, সিলেট',
    divisionEn: 'Sylhet',
    divisionBn: 'সিলেট',
    districtLink: 'Sylhet',
    matchDistricts: ['Sylhet', 'Habiganj', 'Moulvibazar'],
    featuredPlayerIds: [
      'rajin-saleh',
      'alok-kapali',
      'tapash-baisya',
      'nasum-ahmed',
      'khaled-ahmed',
      'tanzim-hasan-sakib',
    ],
    playerSectionMode: 'local',
    tier: 'test-hub',
    established: 2007,
    firstIntlYear: 2014,
    capacity: 18500,
    floodlights: true,
    formatsHosted: ['Test', 'ODI', 'T20I'],
    coordinates: '24.9182° N, 91.8725° E',
    endsEn: 'Lakkatura End & Green Gallery End',
    endsBn: 'লাক্কাতুরা এন্ড ও গ্রিন গ্যালারি এন্ড',
    dimensionsEn: '67m square · 73m straight',
    dimensionsBn: '৬৭ মি. স্কয়ার · ৭৩ মি. স্ট্রেট',
    pitchArchetype: 'pace',
    pitchHeadlineEn: 'Lively Seam, True Bounce & Heavy Dew',
    pitchHeadlineBn: 'পেস ও বাউন্সের স্পোর্টিং উইকেট',
    pitchDescriptionEn:
      'Widely regarded as Bangladesh’s most sporting surface for fast bowlers. Morning moisture and hill breezes offer genuine seam movement and carry, while true bounce rewards fearless strokeplay before evening dew aids chasers.',
    pitchDescriptionBn:
      'বাংলাদেশের সবচেয়ে পেস-সহায়ক ও স্পোর্টিং উইকেট। সকালের আর্দ্রতা ও পাহাড়ি বাতাসে পেসাররা সিম ও বাউন্স পান, আর সত্যিকারের বাউন্সে ব্যাটাররাও সাবলীল শট খেলতে পারেন।',
    overviewEn:
      'Cradled by rolling terraced tea estates in Lakkatura and famed for Bangladesh’s only natural grass hillock (“Green Gallery”), Sylhet is universally admired as one of the world’s most picturesque cricket grounds. Since its 2014 World T20 debut, it has evolved into a premier all-format Test center.',
    overviewBn:
      'লাক্কাতুরার সবুজ চা-বাগান ও দেশের একমাত্র প্রাকৃতিক টিলা-গ্যালারি (গ্রিন গ্যালারি) ঘেরা সিলেট স্টেডিয়াম বিশ্বের অন্যতম নয়নাভিরাম ক্রিকেট ভেন্যু। ২০১৪ টি-টোয়েন্টি বিশ্বকাপে অভিষেকের পর এটি এখন পূর্ণাঙ্গ টেস্ট কেন্দ্রে পরিণত হয়েছে।',
    parScores: {
      testFirstInnings: 318,
      odiFirstInnings: 292,
      t20FirstInnings: 178,
    },
    pitchRatings: {
      spin: 3,
      pace: 5,
      batting: 4,
      dew: 5,
    },
    imageUrl: sylhetImg,
    imageAltEn: 'Sylhet International Cricket Stadium surrounded by misty emerald tea hills',
    imageAltBn: 'চা-বাগান ও কুয়াশাচ্ছন্ন টিলায় ঘেরা সিলেট আন্তর্জাতিক ক্রিকেট স্টেডিয়াম',
    historicMatches: [
      {
        id: 'sylhet-nz-2023',
        year: 2023,
        dateEn: '2 Dec 2023',
        dateBn: '২ ডিসেম্বর ২০২৩',
        format: 'Test',
        titleEn: 'First Home Test Victory Over New Zealand',
        titleBn: 'ঘরের মাঠে নিউজিল্যান্ডের বিপক্ষে প্রথম টেস্ট জয়',
        summaryEn:
          'Stand-in captain Najmul Hossain Shanto struck 105 and Taijul Islam bagged 10 wickets in the match as Bangladesh stormed to a commanding 150-run win.',
        summaryBn:
          'অধিনায়ক নাজমুল হোসেন শান্তর ১০৫ রান ও তাইজুল ইসলামের ১০ উইকেটের সৌজন্যে ঘরের মাঠে নিউজিল্যান্ডকে ১৫০ রানে হারিয়ে ইতিহাস রচনা করে বাংলাদেশ।',
        keyPlayerIds: ['najmul-hossain-shanto', 'taijul-islam', 'mehidy-hasan-miraz'],
      },
      {
        id: 'sylhet-wt20-2014',
        year: 2014,
        dateEn: '17 Mar 2014',
        dateBn: '১৭ মার্চ ২০১৪',
        format: 'T20I',
        titleEn: 'ICC World T20 International Curtain-Raiser',
        titleBn: '২০১৪ টি-টোয়েন্টি বিশ্বকাপে আন্তর্জাতিক অভিষেক',
        summaryEn:
          'Sylhet announced itself to world cricket during the 2014 ICC World T20 with vibrant crowds packing the iconic Green Gallery hillock.',
        summaryBn:
          '২০১৪ আইসিসি টি-টোয়েন্টি বিশ্বকাপ আয়োজনের মাধ্যমে বিশ্ব ক্রিকেটে অভিষেক ঘটে সিলেটের; গ্রিন গ্যালারিতে বসে খেলা দেখার দৃশ্য বিশ্বজুড়ে প্রশংসিত হয়।',
        keyPlayerIds: ['tamim-iqbal', 'shakib-al-hasan'],
      },
      {
        id: 'sylhet-wasiacup-2022',
        year: 2022,
        dateEn: 'Oct 2022',
        dateBn: 'অক্টোবর ২০২২',
        format: 'WT20I',
        titleEn: 'Host of the 2022 Women’s Asia Cup',
        titleBn: '২০২২ নারী এশিয়া কাপের সফল আয়োজক',
        summaryEn:
          'Both the main SICS oval and outer ground hosted the entire Women’s Asia Cup, headlined by Nigar Sultana Joty’s Tigresses defending their regional pride.',
        summaryBn:
          'মূল ও আউটার স্টেডিয়ামে সম্পূর্ণ নারী এশিয়া কাপ আয়োজন করে সিলেট, যেখানে নিগার সুলতানা জ্যোতির নেতৃত্বে টাইগ্রেসরা দারুণ লড়াই উপহার দেয়।',
        keyPlayerIds: ['nigar-sultana', 'salma-khatun', 'rumana-ahmed'],
      },
    ],
  },
  {
    id: 'khulna-sans',
    shortNameEn: 'Khulna (SANS)',
    shortNameBn: 'খুলনা (শেখ আবু নাসের)',
    officialNameEn: 'Sheikh Abu Naser Stadium',
    officialNameBn: 'শেখ আবু নাসের স্টেডিয়াম',
    nicknameEn: 'The Unbeaten Test Bastion',
    nicknameBn: 'অপরাজিত টেস্ট দুর্গ',
    cityEn: 'Mujgunni, Khulna',
    cityBn: 'মুজগুন্নি, খুলনা',
    divisionEn: 'Khulna',
    divisionBn: 'খুলনা',
    districtLink: 'Khulna',
    matchDistricts: ['Khulna'],
    featuredPlayerIds: [
      'abdur-razzak',
      'mehidy-hasan-miraz',
      'salma-khatun',
      'rumana-ahmed',
      'jahanara-alam',
      'nurul-hasan',
    ],
    playerSectionMode: 'local',
    tier: 'test-hub',
    established: 2004,
    firstIntlYear: 2006,
    capacity: 15000,
    floodlights: true,
    formatsHosted: ['Test', 'ODI', 'T20I'],
    coordinates: '22.8453° N, 89.5396° E',
    endsEn: 'Pavilion End & Boyra End',
    endsBn: 'প্যাভিলিয়ন এন্ড ও বয়রা এন্ড',
    dimensionsEn: '69m square · 75m straight',
    dimensionsBn: '৬৯ মি. স্কয়ার · ৭৫ মি. স্ট্রেট',
    pitchArchetype: 'batting',
    pitchHeadlineEn: 'Marathon Run-Fest & Patient Attrition',
    pitchHeadlineBn: 'ম্যারাথন ব্যাটিং ও ধৈর্যের পরীক্ষা',
    pitchDescriptionEn:
      'Known for generous, flat Test surfaces where batters can build monumental innings and towering partnerships. Bowlers must rely on relentless discipline, reverse swing, and subtle changes of pace.',
    pitchDescriptionBn:
      'দীর্ঘ ইনিংস ও রেকর্ড জুটি গড়ার জন্য পরিচিত ব্যাটিং-সহায়ক টেস্ট উইকেট। বোলারদের এখানে সাফল্য পেতে লাগে নিখুঁত লাইন-লেংথ, রিভার্স সুইং ও গতির বৈচিত্র্য।',
    overviewEn:
      'Situated in cricket-mad southwestern Bangladesh—home to icons across both men’s and women’s cricket—Khulna’s Sheikh Abu Naser Stadium became the nation’s seventh Test venue in 2012. Remarkably, Bangladesh have never lost a Test match here in five outings.',
    overviewBn:
      'পুরুষ ও নারী ক্রিকেটের অসংখ্য তারকার জন্মভূমি খুলনার শেখ আবু নাসের স্টেডিয়াম ২০১২ সালে দেশের সপ্তম টেস্ট ভেন্যু হয়। বিস্ময়করভাবে, এখানে খেলা ৫টি টেস্টের একটিতেও হারেনি বাংলাদেশ।',
    parScores: {
      testFirstInnings: 410,
      odiFirstInnings: 268,
      t20FirstInnings: 164,
    },
    pitchRatings: {
      spin: 3,
      pace: 2,
      batting: 5,
      dew: 3,
    },
    imageUrl: khulnaImg,
    imageAltEn: 'Sheikh Abu Naser Stadium in Khulna bathed in late afternoon golden sunlight',
    imageAltBn: 'বিকেলের সোনালি রোদে খুলনার শেখ আবু নাসের স্টেডিয়াম',
    historicMatches: [
      {
        id: 'khulna-pak-2015',
        year: 2015,
        dateEn: '2 May 2015',
        dateBn: '২ মে ২০১৫',
        format: 'Test',
        titleEn: 'Tamim’s 206 & Record 312-Run Opening Stand',
        titleBn: 'তামিমের ২০৬ ও ৩১২ রানের রেকর্ড ওপেনিং জুটি',
        summaryEn:
          'Facing a massive deficit against Pakistan, Tamim Iqbal (206) and Imrul Kayes (150) batted for over 76 overs to smash Bangladesh’s highest opening stand and secure a famous draw.',
        summaryBn:
          'পাকিস্তানের বিপক্ষে বড় লিডের চাপে পড়ে তামিম ইকবাল (২০৬) ও ইমরুল কায়েস (১৫০) গড়েন বাংলাদেশের টেস্ট ইতিহাসের সর্বোচ্চ ৩১২ রানের ওপেনিং জুটি।',
        keyPlayerIds: ['tamim-iqbal', 'imrul-kayes', 'shakib-al-hasan'],
      },
      {
        id: 'khulna-shakib-2014',
        year: 2014,
        dateEn: '7 Nov 2014',
        dateBn: '৭ নভেম্বর ২০১৪',
        format: 'Test',
        titleEn: 'Shakib’s Rare Test 100 & 10-Wicket Match Double',
        titleBn: 'একই টেস্টে সাকিবের সেঞ্চুরি ও ১০ উইকেটের বিরল কীর্তি',
        summaryEn:
          'Shakib Al Hasan scored 137 and captured 10/124 against Zimbabwe, joining Ian Botham and Imran Khan as only the third player in Test history to achieve the double.',
        summaryBn:
          'জিম্বাবুয়ের বিপক্ষে ১৩৭ রান ও ১০ উইকেট নিয়ে ইয়ান বোথাম ও ইমরান খানের পর টেস্ট ইতিহাসের তৃতীয় ক্রিকেটার হিসেবে এই বিরল কীর্তি গড়েন সাকিব আল হাসান।',
        keyPlayerIds: ['shakib-al-hasan', 'tamim-iqbal', 'mahmudullah'],
      },
      {
        id: 'khulna-wi-2012',
        year: 2012,
        dateEn: '21 Nov 2012',
        dateBn: '২১ নভেম্বর ২০১২',
        format: 'Test',
        titleEn: 'Abul Hasan’s World-Record No. 10 Debut Century',
        titleBn: 'দশ নম্বরে নেমে আবুল হাসানের ঐতিহাসিক অভিষেক সেঞ্চুরি',
        summaryEn:
          'In Khulna’s inaugural Test against West Indies, tail-ender Abul Hasan blazed 113 at No. 10 on debut, rescuing Bangladesh from 193/8.',
        summaryBn:
          'খুলনার অভিষেক টেস্টে ওয়েস্ট ইন্ডিজের বিপক্ষে ১৯৩/৮ থেকে দলকে টেনে তুলে ১০ নম্বরে ব্যাটিং করে ১১৩ রানের বিশ্বরেকর্ড গড়েন আবুল হাসান।',
        keyPlayerIds: ['mahmudullah', 'shakib-al-hasan'],
      },
    ],
  },
  {
    id: 'fatullah-ksoas',
    shortNameEn: 'Fatullah (KSOAS)',
    shortNameBn: 'ফতুল্লা (খান সাহেব ওসমান আলী)',
    officialNameEn: 'Khan Shaheb Osman Ali Stadium',
    officialNameBn: 'খান সাহেব ওসমান আলী স্টেডিয়াম',
    nicknameEn: 'Where Bangladesh Shook Australia',
    nicknameBn: 'অস্ট্রেলিয়াকে কাঁপিয়ে দেওয়া ঐতিহাসিক মাঠ',
    cityEn: 'Fatullah, Narayanganj',
    cityBn: 'ফতুল্লা, নারায়ণগঞ্জ',
    divisionEn: 'Dhaka',
    divisionBn: 'ঢাকা',
    districtLink: 'Narayanganj',
    matchDistricts: ['Narayanganj'],
    featuredPlayerIds: ['shahadat-hossain', 'mohammad-sharif'],
    playerSectionMode: 'local',
    tier: 'regional-international',
    established: 2000,
    firstIntlYear: 2006,
    capacity: 25000,
    floodlights: true,
    formatsHosted: ['Test', 'ODI', 'T20I'],
    coordinates: '23.6502° N, 90.4875° E',
    endsEn: 'North End & South (Narayanganj) End',
    endsBn: 'উত্তর এন্ড ও দক্ষিণ (নারায়ণগঞ্জ) এন্ড',
    dimensionsEn: '67m square · 73m straight',
    dimensionsBn: '৬৭ মি. স্কয়ার · ৭৩ মি. স্ট্রেট',
    pitchArchetype: 'balanced',
    pitchHeadlineEn: 'Honest Subcontinental Contest',
    pitchHeadlineBn: 'ভারসাম্যপূর্ণ উপমহাদেশীয় উইকেট',
    pitchDescriptionEn:
      'Produces classic, absorbing cricket—crisp pace and clean hitting early on, gradually wearing to reward skilful spinners across four- and five-day matches. Known for lightning-fast outfields in white-ball fixtures.',
    pitchDescriptionBn:
      'শুরুর দিকে পেস ও স্ট্রোকপ্লে এবং ম্যাচ গড়ানোর সঙ্গে সঙ্গে স্পিনারদের টার্ন—উপমহাদেশীয় ক্রিকেটের ধ্রুপদী ভারসাম্য দেখা যায় ফতুল্লার উইকেটে।',
    overviewEn:
      'Just south of Dhaka along the Shitalakshya belt, Fatullah holds an immortal place in Bangladesh folklore. In April 2006, it staged one of Test cricket’s greatest near-upsets when Habibul Bashar’s young Tigers outplayed Ricky Ponting’s all-conquering Australia for four gripping days.',
    overviewBn:
      'ঢাকার উপকণ্ঠে নারায়ণগঞ্জের ফতুল্লা স্টেডিয়াম বাংলাদেশ ক্রিকেটের রূপকথায় অমর হয়ে আছে। ২০০৬ সালের এপ্রিলে এখানেই রিকি পন্টিংয়ের অপরাজেয় অস্ট্রেলিয়াকে চার দিন ধরে কোণঠাসা করে রেখেছিল হাবিবুল বাশারের তরুণ বাংলাদেশ।',
    parScores: {
      testFirstInnings: 342,
      odiFirstInnings: 278,
      t20FirstInnings: 162,
    },
    pitchRatings: {
      spin: 4,
      pace: 3,
      batting: 4,
      dew: 4,
    },
    imageAltEn: 'Architectural field blueprint of Khan Shaheb Osman Ali Stadium in Fatullah',
    imageAltBn: 'ফতুল্লার খান সাহেব ওসমান আলী স্টেডিয়ামের মাঠ ও পিচ নকশা',
    historicMatches: [
      {
        id: 'fatullah-aus-2006',
        year: 2006,
        dateEn: '9–13 Apr 2006',
        dateBn: '৯–১৩ এপ্রিল ২০০৬',
        format: 'Test',
        titleEn: 'Pushing Ponting’s Invincible Australia to the Brink',
        titleBn: 'পন্টিংয়ের অপরাজেয় অস্ট্রেলিয়াকে খাদের কিনারায় ঠেলে দেওয়া',
        summaryEn:
          'Shahriar Nafees scored a majestic 138 as Bangladesh posted 427 and took a stunning 158-run first-innings lead via Mohammad Rafique’s 5/62 before Australia scraped home by 3 wickets.',
        summaryBn:
          'শাহরিয়ার নাফীসের ১৩৮ ও মোহাম্মদ রফিকের ৫ উইকেটে অস্ট্রেলিয়ার বিপক্ষে ১৫৮ রানের প্রথম ইনিংস লিড নেয় বাংলাদেশ; শেষ পর্যন্ত রুদ্ধশ্বাস লড়াইয়ে মাত্র ৩ উইকেটে জিতে হাঁফ ছাড়ে বিশ্বচ্যাম্পিয়নরা।',
        keyPlayerIds: ['shahriar-nafees', 'mohammad-rafique', 'habibul-bashar'],
      },
      {
        id: 'fatullah-asiacup-2014',
        year: 2014,
        dateEn: '4 Mar 2014',
        dateBn: '৪ মার্চ ২০১৪',
        format: 'ODI',
        titleEn: '326/3 Asia Cup Run-Fest vs Pakistan',
        titleBn: 'এশিয়া কাপে পাকিস্তানের বিপক্ষে ৩২৬/৩ রানের ঝড়',
        summaryEn:
          'Anamul Haque struck 100 alongside fifties from Imrul Kayes, Mominul Haque, Mushfiqur Rahim, and Shakib Al Hasan in one of Fatullah’s most electric ODI spectacles.',
        summaryBn:
          'এনামুল হকের সেঞ্চুরি এবং ইমরুল, মুমিনুল, মুশফিক ও সাকিবের অর্ধশতকে ৩২৬ রানের পাহাড় গড়েছিল বাংলাদেশ।',
        keyPlayerIds: ['anamul-haque', 'mushfiqur-rahim', 'shakib-al-hasan'],
      },
      {
        id: 'fatullah-ind-2015',
        year: 2015,
        dateEn: '10–14 Jun 2015',
        dateBn: '১০–১৪ জুন ২০১৫',
        format: 'Test',
        titleEn: 'Litton Das’s Test Debut vs India',
        titleBn: 'ভারতের বিপক্ষে লিটন দাসের টেস্ট অভিষেক',
        summaryEn:
          'Rain curtailed much of the contest, yet Fatullah witnessed Imrul Kayes’s gritty 72 and wicketkeeper-batter Litton Das making his Test bow with a fluent 44.',
        summaryBn:
          'বৃষ্টিবিঘ্নিত ম্যাচে ইমরুল কায়েসের ৭২ রানের পাশাপাশি সাবলীল ৪৪ রানের ইনিংসে টেস্ট ক্রিকেটে পথচলা শুরু করেন লিটন দাস।',
        keyPlayerIds: ['litton-das', 'imrul-kayes', 'shakib-al-hasan'],
      },
    ],
  },
  {
    id: 'bogura-scs',
    shortNameEn: 'Bogura (SCS)',
    shortNameBn: 'বগুড়া (শহীদ চান্দু)',
    officialNameEn: 'Shaheed Chandu Stadium',
    officialNameBn: 'শহীদ চান্দু স্টেডিয়াম',
    nicknameEn: 'North Bengal’s Sporting Fortress',
    nicknameBn: 'উত্তরবঙ্গের প্রাণবন্ত ক্রিকেট দুর্গ',
    cityEn: 'Bogura',
    cityBn: 'বগুড়া',
    divisionEn: 'Rajshahi',
    divisionBn: 'রাজশাহী',
    districtLink: 'Bogura',
    matchDistricts: ['Bogura'],
    featuredPlayerIds: [
      'mushfiqur-rahim',
      'towhid-hridoy',
      'tanzid-hasan',
      'shafiul-islam',
      'ritu-moni',
      'sultana-khatun',
    ],
    playerSectionMode: 'local',
    tier: 'regional-international',
    established: 2004,
    firstIntlYear: 2006,
    capacity: 18000,
    floodlights: true,
    formatsHosted: ['Test', 'ODI'],
    coordinates: '24.8414° N, 89.3652° E',
    endsEn: 'Pavilion End & Media Center End',
    endsBn: 'প্যাভিলিয়ন এন্ড ও মিডিয়া সেন্টার এন্ড',
    dimensionsEn: '66m square · 72m straight',
    dimensionsBn: '৬৬ মি. স্কয়ার · ৭২ মি. স্ট্রেট',
    pitchArchetype: 'balanced',
    pitchHeadlineEn: 'Crisp Carry & Electrifying North Bengal Bounce',
    pitchHeadlineBn: 'সুষম বাউন্স ও দ্রুতগতির আউটফিল্ড',
    pitchDescriptionEn:
      'Long celebrated by curators and players as one of Bangladesh’s finest natural sporting tracks. Offers crisp carry for seamers with the new ball, genuine pace onto the bat, and rewarding turn as matches deepen.',
    pitchDescriptionBn:
      'কিউরেটর ও ক্রিকেটারদের কাছে দেশের অন্যতম সেরা স্পোর্টিং উইকেট হিসেবে পরিচিত। নতুন বলে পেসারদের ভালো ক্যারি, ব্যাটে সুন্দর বল আসা এবং শেষ দিকে স্পিন—সব মিলিয়ে দারুণ প্রতিদ্বন্দ্বিতাপূর্ণ পিচ।',
    overviewEn:
      'Named after liberation war martyr Chandu, Bogura’s stadium became an instant lucky charm in 2006 when Bangladesh won four of five ODIs here—including their historic first victory over Sri Lanka. It remains a revered nursery for North Bengal talent, from Mushfiqur Rahim to Towhid Hridoy and Tanzid Hasan.',
    overviewBn:
      'মুক্তিযুদ্ধের শহীদ চান্দুর নামে নামকরণ করা বগুড়ার এই স্টেডিয়াম ২০০৬ সালে বাংলাদেশের সৌভাগ্যের প্রতীক হয়ে ওঠে—এখানে ৫ ওয়ানডের ৪টিতেই জেতে টাইগাররা, যার মধ্যে ছিল শ্রীলঙ্কার বিপক্ষে প্রথম ওয়ানডে জয়। মুশফিকুর রহিম থেকে তাওহিদ হৃদয় ও তানজিদ তামিম—উত্তরবঙ্গের তারকাদের প্রিয় আঙিনা এটি।',
    parScores: {
      testFirstInnings: 305,
      odiFirstInnings: 255,
    },
    pitchRatings: {
      spin: 3,
      pace: 4,
      batting: 4,
      dew: 3,
    },
    imageAltEn: 'Architectural field blueprint of Shaheed Chandu Stadium in Bogura',
    imageAltBn: 'বগুড়ার শহীদ চান্দু স্টেডিয়ামের মাঠ ও পিচ নকশা',
    historicMatches: [
      {
        id: 'bogura-sl-odi-2006',
        year: 2006,
        dateEn: '22 Feb 2006',
        dateBn: '২২ ফেব্রুয়ারি ২০০৬',
        format: 'ODI',
        titleEn: 'Historic First-Ever ODI Win Against Sri Lanka',
        titleBn: 'শ্রীলঙ্কার বিপক্ষে বাংলাদেশের প্রথম ওয়ানডে জয়',
        summaryEn:
          'Mohammad Ashraful and Aftab Ahmed anchored a composed chase of 213 in front of a delirious Bogura crowd to record Bangladesh’s maiden ODI triumph over Sri Lanka.',
        summaryBn:
          'বগুড়ার কানায় কানায় পূর্ণ গ্যালারির সামনে মোহাম্মদ আশরাফুল ও আফতাব আহমেদের ব্যাটে ২১৩ রান তাড়া করে শ্রীলঙ্কার বিপক্ষে প্রথম ওয়ানডে জয়ের ইতিহাস গড়ে বাংলাদেশ।',
        keyPlayerIds: ['mohammad-ashraful', 'aftab-ahmed', 'mashrafe-mortaza'],
      },
      {
        id: 'bogura-sl-test-2006',
        year: 2006,
        dateEn: '8–11 Mar 2006',
        dateBn: '৮–১১ মার্চ ২০০৬',
        format: 'Test',
        titleEn: 'Bogura’s Debut Test Match',
        titleBn: 'বগুড়ার অভিষেক টেস্ট ম্যাচ',
        summaryEn:
          'Shahriar Nafees and Habibul Bashar led Bangladesh’s batting charge against Muttiah Muralitharan and Lasith Malinga in Bogura’s landmark debut Test.',
        summaryBn:
          'মুরালিধরন ও মালিঙ্গার বোলিং আক্রমণের বিপক্ষে শাহরিয়ার নাফীস ও হাবিবুল বাশারের দৃঢ় ব্যাটিংয়ে সাক্ষী হয় বগুড়ার প্রথম টেস্ট ম্যাচ।',
        keyPlayerIds: ['shahriar-nafees', 'habibul-bashar', 'mushfiqur-rahim'],
      },
      {
        id: 'bogura-zim-2006',
        year: 2006,
        dateEn: '3 Dec 2006',
        dateBn: '৩ ডিসেম্বর ২০০৬',
        format: 'ODI',
        titleEn: 'Clinical Home Sweep Over Zimbabwe',
        titleBn: 'জিম্বাবুয়ের বিপক্ষে দাপুটে ওয়ানডে জয়',
        summaryEn:
          'A young Shakib Al Hasan and Mashrafe Mortaza spearheaded a ruthless bowling performance to keep Bangladesh’s golden Bogura ODI winning streak rolling.',
        summaryBn:
          'তরুণ সাকিব আল হাসান ও মাশরাফি বিন মর্তুজার দারুণ বোলিংয়ে জিম্বাবুয়েকে হারিয়ে বগুড়ায় বাংলাদেশের জয়ের ধারা অব্যাহত থাকে।',
        keyPlayerIds: ['shakib-al-hasan', 'mashrafe-mortaza', 'abdur-razzak'],
      },
    ],
  },
  {
    id: 'coxsbazar-skics',
    shortNameEn: "Cox's Bazar (SKICS)",
    shortNameBn: 'কক্সবাজার (শেখ কামাল)',
    officialNameEn: 'Sheikh Kamal International Cricket Stadium',
    officialNameBn: 'শেখ কামাল আন্তর্জাতিক ক্রিকেট স্টেডিয়াম',
    nicknameEn: 'Cricket Beside the Bay of Bengal',
    nicknameBn: 'বঙ্গোপসাগরের তীরে আন্তর্জাতিক ক্রিকেট',
    cityEn: "Cox's Bazar",
    cityBn: 'কক্সবাজার',
    divisionEn: 'Chattogram',
    divisionBn: 'চট্টগ্রাম',
    districtLink: "Cox's Bazar",
    matchDistricts: ["Cox's Bazar"],
    featuredPlayerIds: ['mominul-haque'],
    playerSectionMode: 'local',
    tier: 'academy-coastal',
    established: 2014,
    firstIntlYear: 2014,
    capacity: 7800,
    floodlights: false,
    formatsHosted: ['WODI', 'WT20I', 'U19 WC'],
    coordinates: '21.4309° N, 91.9701° E',
    endsEn: 'Sea Beach End & Hill End',
    endsBn: 'সমুদ্র সৈকত এন্ড ও পাহাড় এন্ড',
    dimensionsEn: '64m square · 70m straight',
    dimensionsBn: '৬৪ মি. স্কয়ার · ৭০ মি. স্ট্রেট',
    pitchArchetype: 'coastal',
    pitchHeadlineEn: 'Sea-Breeze Swing & Coastal Grip',
    pitchHeadlineBn: 'সমুদ্রের বাতাসে সুইং ও উপকূলীয় টার্ন',
    pitchDescriptionEn:
      'Persistent Bay of Bengal crosswinds create unique tactical tests—new-ball bowlers find pronounced drift and swing, while sandy coastal sub-soil dries quickly under afternoon sun to assist wrist and finger spinners.',
    pitchDescriptionBn:
      'বঙ্গোপসাগরের জোরালো বাতাস নতুন বলে বাড়তি সুইং ও ড্রিফট এনে দেয়, আর দুপুরের রোদে উপকূলীয় মাটি শুকিয়ে স্পিনারদের জন্য কার্যকর টার্ন তৈরি করে।',
    overviewEn:
      'Steps away from the world’s longest unbroken natural sea beach, Cox’s Bazar’s scenic complex has become a flagship home for Bangladesh Women’s international cricket, ICC Under-19 World Cup fixtures, and BCB High Performance camps—as well as the hometown of Test mainstay Mominul Haque.',
    overviewBn:
      'বিশ্বের দীর্ঘতম প্রাকৃতিক সমুদ্র সৈকতের পাশেই অবস্থিত কক্সবাজার স্টেডিয়াম বাংলাদেশ নারী দলের আন্তর্জাতিক সিরিজ, অনূর্ধ্ব-১৯ বিশ্বকাপ ও বিসিবি হাই-পারফরম্যান্স ক্যাম্পের অন্যতম প্রাণকেন্দ্র—এবং টেস্ট তারকা মুমিনুল হকের নিজ জেলা।',
    parScores: {
      odiFirstInnings: 215,
      t20FirstInnings: 132,
    },
    pitchRatings: {
      spin: 4,
      pace: 4,
      batting: 3,
      dew: 3,
    },
    imageUrl: coxsbazarImg,
    imageAltEn: "Sheikh Kamal International Cricket Stadium in Cox's Bazar overlooking the Bay of Bengal",
    imageAltBn: 'বঙ্গোপসাগরের তীরে কক্সবাজারের শেখ কামাল আন্তর্জাতিক ক্রিকেট স্টেডিয়াম',
    historicMatches: [
      {
        id: 'coxs-pakw-2014',
        year: 2014,
        dateEn: '8 Mar 2014',
        dateBn: '৮ মার্চ ২০১৪',
        format: 'WT20I',
        titleEn: 'Inaugural International Match by the Sea',
        titleBn: 'সমুদ্র তীরে প্রথম আন্তর্জাতিক ক্রিকেট ম্যাচ',
        summaryEn:
          'Bangladesh Women hosted Pakistan Women to launch international cricket at Cox’s Bazar, drawing enthusiastic coastal crowds to the brand-new seaside venue.',
        summaryBn:
          'পাকিস্তান নারী দলের বিপক্ষে ম্যাচ দিয়ে কক্সবাজারে আন্তর্জাতিক ক্রিকেটের সূচনা করে বাংলাদেশ নারী দল।',
        keyPlayerIds: ['salma-khatun', 'rumana-ahmed', 'jahanara-alam'],
      },
      {
        id: 'coxs-u19-2016',
        year: 2016,
        dateEn: 'Jan–Feb 2016',
        dateBn: 'জানুয়ারি–ফেব্রুয়ারি ২০১৬',
        format: 'U19 WC',
        titleEn: '2016 ICC U19 Cricket World Cup Showcase',
        titleBn: '২০১৬ আইসিসি অনূর্ধ্ব-১৯ বিশ্বকাপের মঞ্চ',
        summaryEn:
          'Both grounds at SKICS hosted multiple ICC Under-19 World Cup matches, showcasing the coastal venue to global audiences during Bangladesh’s memorable semi-final campaign.',
        summaryBn:
          '২০১৬ আইসিসি অনূর্ধ্ব-১৯ বিশ্বকাপের একাধিক ম্যাচ আয়োজন করে বিশ্বজুড়ে প্রশংসা কুড়ায় কক্সবাজারের এই সমুদ্রতীরবর্তী মাঠ।',
        keyPlayerIds: ['mehidy-hasan-miraz', 'najmul-hossain-shanto'],
      },
      {
        id: 'coxs-tigresses-2018',
        year: 2018,
        dateEn: 'Oct 2018',
        dateBn: 'অক্টোবর ২০১৮',
        format: 'WODI',
        titleEn: 'Asia Cup Champions Return Home to Cox’s Bazar',
        titleBn: 'এশিয়া কাপ চ্যাম্পিয়ন টাইগ্রেসদের কক্সবাজার সিরিজ',
        summaryEn:
          'Fresh off their landmark 2018 Women’s Asia Cup title, the Tigresses delivered disciplined coastal bowling displays led by Rumana Ahmed and Salma Khatun.',
        summaryBn:
          '২০১৮ নারী এশিয়া কাপ জয়ের পর কক্সবাজারে পাকিস্তানের বিপক্ষে রুমানা আহমেদ ও সালমা খাতুনের নিয়ন্ত্রিত বোলিংয়ে দুর্দান্ত পারফরম্যান্স দেখায় টাইগ্রেসরা।',
        keyPlayerIds: ['rumana-ahmed', 'salma-khatun', 'fargana-hoque'],
      },
    ],
  },
  {
    id: 'bksp-savar',
    shortNameEn: 'BKSP (Savar)',
    shortNameBn: 'বিকেএসপি (সাভার)',
    officialNameEn: 'BKSP Cricket Ground Complex',
    officialNameBn: 'বাংলাদেশ ক্রীড়া শিক্ষা প্রতিষ্ঠান (বিকেএসপি) ক্রিকেট মাঠ',
    nicknameEn: 'The Cradle of Bangladesh Champions',
    nicknameBn: 'বাংলাদেশের চ্যাম্পিয়ন তৈরির কারখানা',
    cityEn: 'Zirani, Savar (Dhaka)',
    cityBn: 'জিরানী, সাভার (ঢাকা)',
    divisionEn: 'Dhaka',
    divisionBn: 'ঢাকা',
    districtLink: 'Dhaka',
    matchDistricts: [],
    featuredPlayerIds: [
      'shakib-al-hasan',
      'mushfiqur-rahim',
      'litton-das',
      'abdur-razzak',
      'mominul-haque',
      'soumya-sarkar',
      'naimur-rahman',
      'anamul-haque',
      'afif-hossain',
      'akbar-ali',
      'parvez-hossain-emon',
      'tanzim-hasan-sakib',
    ],
    playerSectionMode: 'alumni',
    tier: 'academy-coastal',
    established: 1986,
    firstIntlYear: 2011,
    capacity: 5000,
    floodlights: false,
    formatsHosted: ['WODI', 'List A', 'First-Class', 'U19 WC'],
    coordinates: '23.9918° N, 90.2512° E',
    endsEn: 'Academy Pavilion End & Lake End',
    endsBn: 'অ্যাকাডেমি প্যাভিলিয়ন এন্ড ও লেক এন্ড',
    dimensionsEn: '65m square · 71m straight',
    dimensionsBn: '৬৫ মি. স্কয়ার · ৭১ মি. স্ট্রেট',
    pitchArchetype: 'academy',
    pitchHeadlineEn: 'Balanced Academy Turf Built for Fundamentals',
    pitchHeadlineBn: 'মৌলিক দক্ষতা তৈরির আদর্শ অ্যাকাডেমি উইকেট',
    pitchDescriptionEn:
      'Four lush, tree-lined turf ovals engineered to develop complete cricketers—early morning seam tests defensive technique before true midday bounce rewards classical drives and patient spinners.',
    pitchDescriptionBn:
      'চারটি সবুজ মাঠের উইকেট এমনভাবে তৈরি করা হয়েছে যাতে পূর্ণাঙ্গ ক্রিকেটার গড়ে ওঠে—সকালে সিম মুভমেন্টে ডিফেন্সের পরীক্ষা, আর দুপুরে সুষম বাউন্সে ব্যাটার ও স্পিনার উভয়ের জন্যই সমান সুযোগ।',
    overviewEn:
      'More than a venue, Bangladesh Krira Shikkha Protishtan (BKSP) in Savar is the nursery that transformed Bangladesh cricket. Its leafy campus shaped generations of legends—from inaugural Test captain Naimur Rahman, Shakib Al Hasan, and Mushfiqur Rahim to the 2020 U19 World Cup champions—while staging Women’s ODIs, Dhaka Premier League classics, and international youth cricket.',
    overviewBn:
      'শুধু একটি মাঠ নয়, সাভারের বিকেএসপি বাংলাদেশের ক্রিকেট রূপান্তরের আঁতুড়ঘর। অভিষেক টেস্ট অধিনায়ক নাঈমুর রহমান, সাকিব আল হাসান, মুশফিকুর রহিম থেকে শুরু করে ২০২০ অনূর্ধ্ব-১৯ বিশ্বকাপজয়ী তারকাদের অনেকেই এই সবুজ ক্যাম্পাস থেকে উঠে এসেছেন।',
    parScores: {
      odiFirstInnings: 262,
      t20FirstInnings: 158,
    },
    pitchRatings: {
      spin: 3,
      pace: 4,
      batting: 4,
      dew: 3,
    },
    imageUrl: bkspImg,
    imageAltEn: 'BKSP National Sports Institute cricket ground surrounded by green trees in Savar',
    imageAltBn: 'সাভারের সবুজ বৃক্ষরাজি ঘেরা বিকেএসপি ক্রিকেট গ্রাউন্ড',
    historicMatches: [
      {
        id: 'bksp-wodi-2011',
        year: 2011,
        dateEn: 'Nov 2011',
        dateBn: 'নভেম্বর ২০১১',
        format: 'WODI',
        titleEn: '2011 Women’s World Cup Qualifier & ODI Status',
        titleBn: '২০১১ নারী বিশ্বকাপ বাছাইপর্ব ও ওডিআই মর্যাদা অর্জন',
        summaryEn:
          'BKSP Grounds 2 and 3 hosted pivotal Women’s World Cup Qualifier fixtures where Bangladesh defeated Ireland and USA to earn official Women’s ODI status.',
        summaryBn:
          'বিকেএসপির মাঠে অনুষ্ঠিত বিশ্বকাপ বাছাইপর্বে আয়ারল্যান্ড ও যুক্তরাষ্ট্রকে হারিয়ে ঐতিহাসিক নারী ওয়ানডে মর্যাদা অর্জন করে বাংলাদেশ।',
        milestoneId: '2011-womens-odi-debut',
        keyPlayerIds: ['salma-khatun', 'rumana-ahmed', 'jahanara-alam'],
      },
      {
        id: 'bksp-u19-2016',
        year: 2016,
        dateEn: 'Jan–Feb 2016',
        dateBn: 'জানুয়ারি–ফেব্রুয়ারি ২০১৬',
        format: 'U19 WC',
        titleEn: 'ICC U19 World Cup Global Nursery',
        titleBn: 'আইসিসি অনূর্ধ্ব-১৯ বিশ্বকাপের আন্তর্জাতিক ম্যাচ',
        summaryEn:
          'BKSP Grounds 3 and 4 staged numerous group and plate matches of the 2016 ICC Under-19 Cricket World Cup in front of academy cadets dreaming of wearing green and red.',
        summaryBn:
          '২০১৬ অনূর্ধ্ব-১৯ বিশ্বকাপের বহু গুরুত্বপূর্ণ ম্যাচ বিকেএসপির ৩ ও ৪ নম্বর মাঠে অনুষ্ঠিত হয়, যা অ্যাকাডেমির তরুণ শিক্ষার্থীদের অনুপ্রাণিত করে।',
        keyPlayerIds: ['mehidy-hasan-miraz', 'najmul-hossain-shanto'],
      },
      {
        id: 'bksp-dpl-classics',
        year: 2020,
        dateEn: '1986–Present',
        dateBn: '১৯৮৬–বর্তমান',
        format: 'U19 WC',
        titleEn: 'Forging the 2020 U19 World Champions & DPL Heroes',
        titleBn: '২০২০ অনূর্ধ্ব-১৯ বিশ্বচ্যাম্পিয়ন ও ডিপিএল তারকাদের আঁতুড়ঘর',
        summaryEn:
          'BKSP’s grounds serve as the backbone of the Dhaka Premier Division Cricket League and forged Akbar Ali, Parvez Hossain Emon, Tanzim Hasan Sakib, and Shamim Hossain into world champions.',
        summaryBn:
          'ঢাকা প্রিমিয়ার লিগের প্রাণকেন্দ্র বিকেএসপির মাঠেই অনুশীলন করে আকবর আলী, পারভেজ ইমন, তানজিম সাকিব ও শামীম হোসেনরা ২০২০ অনূর্ধ্ব-১৯ বিশ্বকাপ জিতে দেশকে গর্বিত করেন।',
        milestoneId: '2020-u19-wc-champions',
        keyPlayerIds: ['akbar-ali', 'parvez-hossain-emon', 'tanzim-hasan-sakib', 'shamim-hossain'],
      },
    ],
  },
];
