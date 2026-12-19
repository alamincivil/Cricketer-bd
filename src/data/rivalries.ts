export type RivalryDivision = 'men' | 'women';

export interface FormatH2HRecord {
  played: number;
  won: number;
  lost: number;
  drawn: number;
  nr: number;
}

export interface RivalTopPerformer {
  playerId: string;
  roleEn: string;
  roleBn: string;
  highlightEn: string;
  highlightBn: string;
}

export interface RivalFamousWin {
  year: number;
  format: 'Test' | 'ODI' | 'T20I' | 'W-ODI' | 'W-T20I';
  venueEn: string;
  venueBn: string;
  headlineEn: string;
  headlineBn: string;
  detailEn: string;
  detailBn: string;
  matchId?: string;
}

export interface RivalryDossier {
  id: string;
  division: RivalryDivision;
  code: string;
  opponentEn: string;
  opponentBn: string;
  rivalryTitleEn: string;
  rivalryTitleBn: string;
  intensityLabelEn: string;
  intensityLabelBn: string;
  accentHex: string;
  secondaryHex: string;
  firstMeetingYear: number;
  summaryEn: string;
  summaryBn: string;
  homeWins: number;
  awayNeutralWins: number;
  formats: {
    test?: FormatH2HRecord;
    odi: FormatH2HRecord;
    t20i: FormatH2HRecord;
  };
  topPerformers: RivalTopPerformer[];
  famousWins: RivalFamousWin[];
}

export const RIVALRY_DOSSIERS: RivalryDossier[] = [
  {
    id: 'india',
    division: 'men',
    code: 'IND',
    opponentEn: 'India',
    opponentBn: 'ভারত',
    rivalryTitleEn: 'The Subcontinent Blockbuster',
    rivalryTitleBn: 'উপমহাদেশের মহালড়াই',
    intensityLabelEn: 'Fierce Neighbor Derby',
    intensityLabelBn: 'তীব্র প্রতিবেশী দ্বৈরথ',
    accentHex: '#2563EB',
    secondaryHex: '#F97316',
    firstMeetingYear: 1988,
    summaryEn:
      'From the inaugural 2000 Dhaka Test and the 2007 Port of Spain World Cup stunner to Mustafizur Rahman’s unforgettable 2015 ODI series triumph and Mehidy Hasan Miraz’s 2022 Mirpur miracle, India vs Bangladesh delivers unmatched noise and drama.',
    summaryBn:
      '২০০০ সালের অভিষেক টেস্ট ও ২০০৭ বিশ্বকাপে পোর্ট অব স্পেনের মহাজয় থেকে শুরু করে ২০১৫ সালে মুস্তাফিজের জাদুতে সিরিজ জয় ও ২০২২ সালে মিরাজের অবিশ্বাস্য সেঞ্চুরি—ভারত বনাম বাংলাদেশ মানেই চরম উত্তেজনা।',
    homeWins: 7,
    awayNeutralWins: 3,
    formats: {
      test: { played: 15, won: 0, lost: 13, drawn: 2, nr: 0 },
      odi: { played: 42, won: 8, lost: 33, drawn: 0, nr: 1 },
      t20i: { played: 17, won: 1, lost: 16, drawn: 0, nr: 0 },
    },
    topPerformers: [
      {
        playerId: 'mustafizur-rahman',
        roleEn: 'Left-arm Fast',
        roleBn: 'বাঁহাতি পেসার',
        highlightEn: '13 wickets in 2015 debut ODI series (5/50 & 6/43)',
        highlightBn: '২০১৫ অভিষেক ওয়ানডে সিরিজে ১৩ উইকেট (৫/৫০ ও ৬/৪৩)',
      },
      {
        playerId: 'shakib-al-hasan',
        roleEn: 'All-rounder',
        roleBn: 'অলরাউন্ডার',
        highlightEn: '750+ ODI runs & 29+ wickets vs India across formats',
        highlightBn: 'ভারতের বিপক্ষে ৭৫০+ ওয়ানডে রান ও ২৯+ উইকেট',
      },
      {
        playerId: 'mehidy-hasan-miraz',
        roleEn: 'All-rounder',
        roleBn: 'অলরাউন্ডার',
        highlightEn: 'Unbeaten 100* at No. 8 to seal 2022 ODI series win',
        highlightBn: '২০২২ সালে ৮ নম্বরে নেমে অপরাজিত ১০০* রানে সিরিজ জয়',
      },
    ],
    famousWins: [
      {
        year: 2007,
        format: 'ODI',
        venueEn: 'Port of Spain, Trinidad',
        venueBn: 'পোর্ট অব স্পেন, ত্রিনিদাদ',
        headlineEn: 'World Cup Shock Victory by 5 Wickets',
        headlineBn: '২০০৭ বিশ্বকাপে ভারতকে ৫ উইকেটে হারানো',
        detailEn:
          'Mashrafe Mortaza’s 4/38 and fearless fifties from Tamim, Mushfiqur, and Shakib toppled the heavyweights on the World Cup stage.',
        detailBn:
          'মাশরাফির ৪/৩৮ এবং তামিম, মুশফিক ও সাকিবের দুর্দান্ত ফিফটিতে বিশ্বমঞ্চে ঐতিহাসিক জয়।',
        matchId: '2007-wc-india',
      },
      {
        year: 2015,
        format: 'ODI',
        venueEn: 'Mirpur, Dhaka',
        venueBn: 'মিরপুর, ঢাকা',
        headlineEn: 'Maiden Bilateral ODI Series Triumph (2-1)',
        headlineBn: 'ভারতের বিপক্ষে প্রথম দ্বিপাক্ষিক ওয়ানডে সিরিজ জয় (২-১)',
        detailEn:
          'Teenage sensation Mustafizur Rahman baffled India’s star batting lineup with back-to-back five-fors to clinch a historic series.',
        detailBn:
          'টানা দুই ম্যাচে ৫ ও ৬ উইকেট নিয়ে অভিষেক সিরিজেই ভারতবধের নায়ক মুস্তাফিজুর রহমান।',
      },
      {
        year: 2022,
        format: 'ODI',
        venueEn: 'Mirpur, Dhaka',
        venueBn: 'মিরপুর, ঢাকা',
        headlineEn: 'Back-to-Back Thrillers Clinch 2-1 Series',
        headlineBn: 'টানা দুই রোমাঞ্চকর জয়ে ২-১ সিরিজ নিশ্চিত',
        detailEn:
          'Mehidy Hasan Miraz rescued Bangladesh from 69/6 with a breathtaking 100* after a one-wicket escape in the opener.',
        detailBn:
          'প্রথম ম্যাচে ১ উইকেটের অবিশ্বাস্য জয়ের পর দ্বিতীয় ম্যাচে মিরাজের শতকে সিরিজ জয়।',
      },
    ],
  },
  {
    id: 'pakistan',
    division: 'men',
    code: 'PAK',
    opponentEn: 'Pakistan',
    opponentBn: 'পাকিস্তান',
    rivalryTitleEn: 'From Northampton 1999 to Rawalpindi 2024',
    rivalryTitleBn: 'নর্দাম্পটন ১৯৯৯ থেকে রাওয়ালপিন্ডি ২০২৪',
    intensityLabelEn: 'Historic Turning-Point Rival',
    intensityLabelBn: 'ঐতিহাসিক মোড় ঘোরানো প্রতিদ্বন্দ্বী',
    accentHex: '#15803D',
    secondaryHex: '#FACC15',
    firstMeetingYear: 1986,
    summaryEn:
      'Bangladesh’s rise to Test status began with the 1999 World Cup upset in Northampton, surged with the 2015 Banglawash ODI sweep, and reached a historic zenith with the unforgettable 2-0 Test series whitewash in Rawalpindi in 2024.',
    summaryBn:
      '১৯৯৯ বিশ্বকাপে নর্দাম্পটনের সেই জয় বাংলাদেশের টেস্ট মর্যাদার পথ খুলে দেয়; ২০১৫ সালের বাংলাওয়াশ আর ২০২৪ সালে রাওয়ালপিন্ডিতে ২-০ টেস্ট হোয়াইটওয়াশ এই প্রতিদ্বন্দ্বিতাকে অমর করেছে।',
    homeWins: 6,
    awayNeutralWins: 5,
    formats: {
      test: { played: 15, won: 2, lost: 12, drawn: 1, nr: 0 },
      odi: { played: 39, won: 5, lost: 34, drawn: 0, nr: 0 },
      t20i: { played: 19, won: 3, lost: 16, drawn: 0, nr: 0 },
    },
    topPerformers: [
      {
        playerId: 'mushfiqur-rahim',
        roleEn: 'Wicketkeeper-Batter',
        roleBn: 'উইকেটরক্ষক-ব্যাটার',
        highlightEn: 'Match-defining 191 in Rawalpindi 2024 & 106 in 2015 ODI sweep',
        highlightBn: '২০২৪ রাওয়ালপিন্ডি টেস্টে ১৯১ ও ২০১৫ ওয়ানডে সিরিজে ১০৬ রান',
      },
      {
        playerId: 'litton-das',
        roleEn: 'Wicketkeeper-Batter',
        roleBn: 'উইকেটরক্ষক-ব্যাটার',
        highlightEn: 'Counter-attacking 138 from 26/6 in 2024 Rawalpindi Test',
        highlightBn: '২৬/৬ থেকে ঘুরে দাঁড়িয়ে রাওয়ালপিন্ডিতে ১৩৮ রানের মহাকাব্য',
      },
      {
        playerId: 'mehidy-hasan-miraz',
        roleEn: 'All-rounder',
        roleBn: 'অলরাউন্ডার',
        highlightEn: 'Player of the Series (10 wkts & 155 runs) in 2024 Pakistan sweep',
        highlightBn: '২০২৪ পাকিস্তান টেস্ট সিরিজে ১০ উইকেট ও ১৫৫ রানে সিরিজসেরা',
      },
    ],
    famousWins: [
      {
        year: 1999,
        format: 'ODI',
        venueEn: 'Northampton, England',
        venueBn: 'নর্দাম্পটন, ইংল্যান্ড',
        headlineEn: '1999 World Cup Upset by 62 Runs',
        headlineBn: '১৯৯৯ বিশ্বকাপে পাকিস্তানকে ৬২ রানে হারানো',
        detailEn:
          'Khaled Mahmud’s 3/31 and Akram Khan’s 42 stunned the eventual finalists and accelerated Bangladesh’s Test status.',
        detailBn:
          'খালেদ মাহমুদ সুজনের ৩/৩১ ও আকরাম খানের ৪২ রানে বিশ্বক্রিকেটে বাংলাদেশের অগ্নিপরীক্ষায় জয়।',
        matchId: '1999-wc-pakistan',
      },
      {
        year: 2015,
        format: 'ODI',
        venueEn: 'Mirpur, Dhaka',
        venueBn: 'মিরপুর, ঢাকা',
        headlineEn: '3-0 Banglawash ODI Series Sweep',
        headlineBn: 'পাকিস্তানকে ৩-০ ব্যবধানে বাংলাওয়াশ',
        detailEn:
          'Tamim Iqbal struck twin centuries and Soumya Sarkar hit 127* as Bangladesh swept Pakistan 3-0 for the first time.',
        detailBn:
          'তামিমের টানা দুই সেঞ্চুরি ও সৌম্য সরকারের ১২৭* রানে পাকিস্তানের বিপক্ষে প্রথম হোয়াইটওয়াশ।',
      },
      {
        year: 2024,
        format: 'Test',
        venueEn: 'Rawalpindi, Pakistan',
        venueBn: 'রাওয়ালপিন্ডি, পাকিস্তান',
        headlineEn: 'Historic 2-0 Away Test Series Whitewash',
        headlineBn: 'পাকিস্তানের মাটিতে ঐতিহাসিক ২-০ টেস্ট হোয়াইটওয়াশ',
        detailEn:
          'A 10-wicket triumph followed by a miraculous recovery from 26/6 gave Bangladesh their finest away Test series sweep.',
        detailBn:
          'প্রথম টেস্টে ১০ উইকেটে জয় ও দ্বিতীয় টেস্টে ২৬/৬ থেকে ঘুরে দাঁড়িয়ে ঐতিহাসিক সিরিজ জয়।',
        matchId: '2024-rawalpindi-pakistan-sweep',
      },
    ],
  },
  {
    id: 'sri-lanka',
    division: 'men',
    code: 'SL',
    opponentEn: 'Sri Lanka',
    opponentBn: 'শ্রীলঙ্কা',
    rivalryTitleEn: 'The Nidahas & 100th Test Derby',
    rivalryTitleBn: 'নিদাহাস ও শততম টেস্টের অগ্নিগর্ভ লড়াই',
    intensityLabelEn: 'High-Voltage Modern Rivalry',
    intensityLabelBn: 'আধুনিক ক্রিকেটের সবচেয়ে উত্তপ্ত দ্বৈরথ',
    accentHex: '#1D4ED8',
    secondaryHex: '#EAB308',
    firstMeetingYear: 1986,
    summaryEn:
      'Now cricket’s spiciest modern Asian rivalry—defined by Bangladesh’s 100th Test victory at P Sara Oval in 2017, the unforgettable 215-run Nidahas Trophy chase in Colombo, and thrilling bilateral battles across all three formats.',
    summaryBn:
      'আধুনিক এশীয় ক্রিকেটের সবচেয়ে উত্তেজনাপূর্ণ প্রতিদ্বন্দ্বিতা—২০১৭ সালে শততম টেস্ট জয়, কলম্বোয় নিদাহাস ট্রফিতে ২১৫ রান তাড়া আর বিশ্বকাপ মঞ্চের নাটকীয় লড়াইয়ে ভরপুর।',
    homeWins: 9,
    awayNeutralWins: 11,
    formats: {
      test: { played: 26, won: 1, lost: 20, drawn: 5, nr: 0 },
      odi: { played: 57, won: 12, lost: 43, drawn: 0, nr: 2 },
      t20i: { played: 17, won: 6, lost: 11, drawn: 0, nr: 0 },
    },
    topPerformers: [
      {
        playerId: 'mushfiqur-rahim',
        roleEn: 'Wicketkeeper-Batter',
        roleBn: 'উইকেটরক্ষক-ব্যাটার',
        highlightEn: '200 in Galle 2013 & 72* (35) in 2018 Nidahas 215 chase',
        highlightBn: '২০১৩ গলে ডাবল সেঞ্চুরি (২০০) ও ২০১৮ নিদাহাসে ৩৫ বলে ৭২*',
      },
      {
        playerId: 'shakib-al-hasan',
        roleEn: 'All-rounder',
        roleBn: 'অলরাউন্ডার',
        highlightEn: '116 & 6 wickets in Bangladesh’s 100th Test win (Colombo)',
        highlightBn: 'বাংলাদেশের শততম টেস্টে ১১৬ রান ও ৬ উইকেট নিয়ে সেরা',
      },
      {
        playerId: 'mahmudullah-riyad',
        roleEn: 'Middle-order Finisher',
        roleBn: 'মিডল-অর্ডার ফিনিশার',
        highlightEn: 'Last-over sixes in 2018 Nidahas semi-final & 2024 T20 WC finish',
        highlightBn: '২০১৮ নিদাহাসে শেষ ওভারের ছক্কা ও ২০২৪ বিশ্বকাপ জয়সূচক ইনিংস',
      },
    ],
    famousWins: [
      {
        year: 2017,
        format: 'Test',
        venueEn: 'P Sara Oval, Colombo',
        venueBn: 'পি সারা ওভাল, কলম্বো',
        headlineEn: '100th Test Victory by 4 Wickets',
        headlineBn: 'বাংলাদেশের শততম টেস্টে ৪ উইকেটে ঐতিহাসিক জয়',
        detailEn:
          'Shakib’s century and Tamim Iqbal’s composed 82 in the fourth innings sealed Bangladesh’s landmark 100th Test in Colombo.',
        detailBn:
          'সাকিবের ১১৬ ও চতুর্থ ইনিংসে তামিমের ৮২ রানে কলম্বোয় শততম টেস্ট রাঙাল বাংলাদেশ।',
      },
      {
        year: 2018,
        format: 'T20I',
        venueEn: 'R Premadasa, Colombo',
        venueBn: 'প্রেমাদাসা, কলম্বো',
        headlineEn: 'Record 215 Chase in Nidahas Trophy',
        headlineBn: 'নিদাহাস ট্রফিতে ২১৫ রান তাড়া করে রেকর্ড জয়',
        detailEn:
          'Mushfiqur Rahim’s electrifying 72* off 35 balls orchestrated Bangladesh’s highest-ever successful T20I run chase.',
        detailBn:
          'মুশফিকের ৩৫ বলে ৭২* রানের বিস্ফোরক ইনিংসে বাংলাদেশের সর্বোচ্চ টি-টোয়েন্টি রান তাড়া।',
      },
      {
        year: 2024,
        format: 'T20I',
        venueEn: 'Dallas, USA',
        venueBn: 'ডালাস, যুক্তরাষ্ট্র',
        headlineEn: 'T20 World Cup Nail-Biter by 2 Wickets',
        headlineBn: '২০২৪ টি-টোয়েন্টি বিশ্বকাপে ২ উইকেটে রোমাঞ্চকর জয়',
        detailEn:
          'Rishad Hossain’s 3/22, Towhid Hridoy’s 40, and Mahmudullah’s calm finish sparked Bangladesh’s Super Eight run.',
        detailBn:
          'রিশাদের ৩/২২, হৃদয়ের ৪০ ও মাহমুদউল্লাহর ধৈর্যশীল ব্যাটিংয়ে বিশ্বকাপে স্মরণীয় জয়।',
      },
    ],
  },
  {
    id: 'england',
    division: 'men',
    code: 'ENG',
    opponentEn: 'England',
    opponentBn: 'ইংল্যান্ড',
    rivalryTitleEn: 'Adelaide 2015 & Mirpur 2016 Classics',
    rivalryTitleBn: 'অ্যাডিলেড ২০১৫ ও মিরপুর ২০১৬ ক্লাসিক',
    intensityLabelEn: 'Giant-Slaying Benchmark',
    intensityLabelBn: 'জায়ান্ট-কিলার মঞ্চ',
    accentHex: '#1E3A8A',
    secondaryHex: '#DC2626',
    firstMeetingYear: 2000,
    summaryEn:
      'Whenever England meet Bangladesh on a big stage, history beckons—from Bristol 2010 and Chattogram 2011 to knocking England out of the 2015 World Cup in Adelaide, beating them in the 2016 Mirpur Test, and sweeping the 2023 T20I series 3-0.',
    summaryBn:
      'ইংল্যান্ডের বিপক্ষে বড় মঞ্চ মানেই বাংলাদেশের স্মরণীয় কীর্তি—২০১৫ অ্যাডিলেড বিশ্বকাপ জয়, ২০১৬ মিরপুর টেস্টে ১৯ বছর বয়সী মিরাজের ঝড় আর ২০২৩ সালে বিশ্বচ্যাম্পিয়নদের ৩-০ টি-টোয়েন্টি হোয়াইটওয়াশ।',
    homeWins: 6,
    awayNeutralWins: 3,
    formats: {
      test: { played: 10, won: 1, lost: 9, drawn: 0, nr: 0 },
      odi: { played: 25, won: 5, lost: 20, drawn: 0, nr: 0 },
      t20i: { played: 4, won: 3, lost: 1, drawn: 0, nr: 0 },
    },
    topPerformers: [
      {
        playerId: 'mehidy-hasan-miraz',
        roleEn: 'Off-spin All-rounder',
        roleBn: 'অফ-স্পিন অলরাউন্ডার',
        highlightEn: '12/159 in Mirpur 2016 Test & 19 wickets in debut 2-Test series',
        highlightBn: '২০১৬ মিরপুর টেস্টে ১২/১৫৯ এবং অভিষেক ২ টেস্টের সিরিজে ১৯ উইকেট',
      },
      {
        playerId: 'mahmudullah-riyad',
        roleEn: 'Middle-order Batter',
        roleBn: 'মিডল-অর্ডার ব্যাটার',
        highlightEn: 'Bangladesh’s maiden World Cup century (103) at Adelaide 2015',
        highlightBn: '২০১৫ অ্যাডিলেডে বাংলাদেশের প্রথম বিশ্বকাপ সেঞ্চুরি (১০৩)',
      },
      {
        playerId: 'rubel-hossain',
        roleEn: 'Right-arm Fast',
        roleBn: 'ডানহাতি ফাস্ট বোলার',
        highlightEn: 'Iconic 4/53 spell bowling Broad & Anderson at Adelaide 2015',
        highlightBn: '২০১৫ অ্যাডিলেডে ৪/৫৩ স্পেলে ব্রড ও অ্যান্ডারসনকে বোল্ড',
      },
    ],
    famousWins: [
      {
        year: 2015,
        format: 'ODI',
        venueEn: 'Adelaide Oval, Australia',
        venueBn: 'অ্যাডিলেড ওভাল, অস্ট্রেলিয়া',
        headlineEn: '2015 World Cup Quarter-Final Clincher',
        headlineBn: 'অ্যাডিলেডে ইংল্যান্ডকে হারিয়ে কোয়ার্টার ফাইনালে বাংলাদেশ',
        detailEn:
          'Mahmudullah’s 103, Mushfiqur’s 89, and Rubel Hossain’s dramatic late yorkers sent Bangladesh into their first World Cup knockout.',
        detailBn:
          'মাহমুদউল্লাহর ১০৩, মুশফিকের ৮৯ ও রুবেল হোসেনের শেষ ওভারের জাদুতে প্রথম কোয়ার্টার ফাইনাল।',
        matchId: '2015-wc-england-adelaide',
      },
      {
        year: 2016,
        format: 'Test',
        venueEn: 'Mirpur, Dhaka',
        venueBn: 'মিরপুর, ঢাকা',
        headlineEn: 'Historic First Test Win Over England (108 Runs)',
        headlineBn: 'ইংল্যান্ডের বিপক্ষে প্রথম টেস্ট জয় (১০৮ রানে)',
        detailEn:
          'England collapsed from 100/0 to 164 all out in one Mirpur session as Mehidy Hasan Miraz claimed 12 wickets in the match.',
        detailBn:
          'এক সেশনেই ইংল্যান্ডের ১০ উইকেট তুলে নিয়ে মিরাজের ১২ উইকেটে ১০৮ রানের ঐতিহাসিক জয়।',
        matchId: '2016-mirpur-test-england',
      },
      {
        year: 2023,
        format: 'T20I',
        venueEn: 'Chattogram & Mirpur',
        venueBn: 'চট্টগ্রাম ও মিরপুর',
        headlineEn: '3-0 T20I Whitewash of Reigning World Champions',
        headlineBn: 'বিশ্বচ্যাম্পিয়ন ইংল্যান্ডকে ৩-০ টি-টোয়েন্টি হোয়াইটওয়াশ',
        detailEn:
          'Najmul Hossain Shanto, Litton Das, and a disciplined bowling unit swept the reigning T20 World Cup champions cleanly.',
        detailBn:
          'শান্ত, লিটন ও বোলারদের দাপটে বর্তমান টি-টোয়েন্টি বিশ্বচ্যাম্পিয়নদের ৩-০ ব্যবধানে পরাজিত।',
      },
    ],
  },
  {
    id: 'australia',
    division: 'men',
    code: 'AUS',
    opponentEn: 'Australia',
    opponentBn: 'অস্ট্রেলিয়া',
    rivalryTitleEn: 'Cardiff 2005 & Mirpur Fortress',
    rivalryTitleBn: 'কার্ডিফ ২০০৫ ও মিরপুর দুর্গের লড়াই',
    intensityLabelEn: 'Iconic Upset History',
    intensityLabelBn: 'স্মরণীয় অঘটনের ইতিহাস',
    accentHex: '#CA8A04',
    secondaryHex: '#15803D',
    firstMeetingYear: 1990,
    summaryEn:
      'Bangladesh’s victories over Australia are etched in folklore: Mohammad Ashraful’s 100 at Cardiff in 2005 against the world champions, Shakib Al Hasan’s all-round masterclass in the 2017 Mirpur Test, and the 4-1 T20I series dominance in 2021.',
    summaryBn:
      'অস্ট্রেলিয়ার বিপক্ষে বাংলাদেশের প্রতিটি জয়ই রূপকথার মতো—২০০৫ কার্ডিফে আশরাফুলের ১০০, ২০১৭ মিরপুর টেস্টে সাকিবের ১০ উইকেট ও ৮৪ রান, আর ২০২১ সালে ৪-১ টি-টোয়েন্টি সিরিজ জয়।',
    homeWins: 5,
    awayNeutralWins: 1,
    formats: {
      test: { played: 6, won: 1, lost: 5, drawn: 0, nr: 0 },
      odi: { played: 22, won: 1, lost: 20, drawn: 0, nr: 1 },
      t20i: { played: 11, won: 4, lost: 7, drawn: 0, nr: 0 },
    },
    topPerformers: [
      {
        playerId: 'shakib-al-hasan',
        roleEn: 'All-rounder',
        roleBn: 'অলরাউন্ডার',
        highlightEn: '84 & 10/153 in 2017 Mirpur Test win + 2021 T20I Player of the Series',
        highlightBn: '২০১৭ মিরপুর টেস্টে ৮৪ রান ও ১০ উইকেট এবং ২০২১ সিরিজে সেরা',
      },
      {
        playerId: 'mohammad-ashraful',
        roleEn: 'Right-hand Batter',
        roleBn: 'ডানহাতি ব্যাটার',
        highlightEn: 'Immortal 100 off 101 balls at Cardiff 2005 against McGrath & Gillespie',
        highlightBn: '২০০৫ কার্ডিফে ম্যাকগ্রা-গিলেস্পিদের বিপক্ষে ১০১ বলে ১০০ রান',
      },
      {
        playerId: 'tamim-iqbal',
        roleEn: 'Opening Batter',
        roleBn: 'ওপেনিং ব্যাটার',
        highlightEn: 'Crucial twin seventies (71 & 78) on a raging turner in 2017 Mirpur Test',
        highlightBn: '২০১৭ মিরপুর টেস্টে ঘূর্ণি উইকেটে দুই ইনিংসে ৭১ ও ৭৮ রান',
      },
    ],
    famousWins: [
      {
        year: 2005,
        format: 'ODI',
        venueEn: 'Sophia Gardens, Cardiff',
        venueBn: 'সোফিয়া গার্ডেনস, কার্ডিফ',
        headlineEn: 'Greatest ODI Upset — Beating World Champions Australia',
        headlineBn: 'কার্ডিফে বিশ্বচ্যাম্পিয়ন অস্ট্রেলিয়াকে ৫ উইকেটে হারানো',
        detailEn:
          'Ashraful’s sublime century and Aftab Ahmed’s final-over six off Jason Gillespie shook world cricket.',
        detailBn:
          'আশরাফুলের জাদুকরী শতক ও শেষ ওভারে আফতাব আহমেদের ছক্কায় বিশ্বক্রিকেটে তোলপাড়।',
        matchId: '2005-cardiff-australia',
      },
      {
        year: 2017,
        format: 'Test',
        venueEn: 'Mirpur, Dhaka',
        venueBn: 'মিরপুর, ঢাকা',
        headlineEn: 'First-Ever Test Victory Over Australia by 20 Runs',
        headlineBn: 'অস্ট্রেলিয়ার বিপক্ষে প্রথম টেস্ট জয় (২০ রানে)',
        detailEn:
          'Shakib Al Hasan struck 84 and claimed 10 wickets as Bangladesh defended 265 against Steve Smith and David Warner.',
        detailBn:
          'সাকিবের ৮৪ রান ও ১০ উইকেটে স্মিথ-ওয়ার্নারদের ২৬৫ রানের লক্ষ্যে ২০ রানে পরাজিত।',
        matchId: '2017-mirpur-test-australia',
      },
      {
        year: 2021,
        format: 'T20I',
        venueEn: 'Mirpur, Dhaka',
        venueBn: 'মিরপুর, ঢাকা',
        headlineEn: '4-1 T20I Bilateral Series Triumph',
        headlineBn: 'অস্ট্রেলিয়ার বিপক্ষে ৪-১ টি-টোয়েন্টি সিরিজ জয়',
        detailEn:
          'Mustafizur, Shakib, and Nasum Ahmed spun a relentless web as Australia were dismissed for 62 in the finale.',
        detailBn:
          'মুস্তাফিজ, সাকিব ও নাসুমদের দাপটে শেষ ম্যাচে অস্ট্রেলিয়াকে ৬২ রানে অলআউট করে ৪-১ জয়।',
      },
    ],
  },
  {
    id: 'new-zealand',
    division: 'men',
    code: 'NZ',
    opponentEn: 'New Zealand',
    opponentBn: 'নিউজিল্যান্ড',
    rivalryTitleEn: 'Banglawash Kings & Mount Maunganui',
    rivalryTitleBn: 'বাংলাওয়াশ ও মাউন্ট মাউঙ্গানুই মহাকাব্য',
    intensityLabelEn: 'Milestone Conqueror Rival',
    intensityLabelBn: 'ঐতিহাসিক মাইলফলক প্রতিপক্ষ',
    accentHex: '#334155',
    secondaryHex: '#38BDF8',
    firstMeetingYear: 1990,
    summaryEn:
      'New Zealand have been the stage for some of Bangladesh’s proudest statements: twin home ODI series sweeps in 2010 and 2013, Shakib and Mahmudullah’s 224-run Cardiff Champions Trophy miracle, and the unforgettable 2022 Mount Maunganui Test triumph.',
    summaryBn:
      'নিউজিল্যান্ডের বিপক্ষে বাংলাদেশের গৌরবের অধ্যায় অসংখ্য—২০১০ ও ২০১৩ সালে টানা দুবার বাংলাওয়াশ, ২০১৭ কার্ডিফে সাকিব-মাহমুদউল্লাহর ২২৪ রানের জুটি আর ২০২২ সালে মাউন্ট মাউঙ্গানুইতে ঐতিহাসিক টেস্ট জয়।',
    homeWins: 13,
    awayNeutralWins: 5,
    formats: {
      test: { played: 19, won: 2, lost: 14, drawn: 3, nr: 0 },
      odi: { played: 45, won: 11, lost: 33, drawn: 0, nr: 1 },
      t20i: { played: 20, won: 4, lost: 15, drawn: 0, nr: 1 },
    },
    topPerformers: [
      {
        playerId: 'shakib-al-hasan',
        roleEn: 'All-rounder',
        roleBn: 'অলরাউন্ডার',
        highlightEn: '217 in Wellington Test, 114 at Cardiff 2017 & 2010 Banglawash MVP',
        highlightBn: 'ওয়েলিংটনে ২১৭, ২০১৭ কার্ডিফে ১১৪ এবং ২০১০ বাংলাওয়াশের নায়ক',
      },
      {
        playerId: 'mahmudullah-riyad',
        roleEn: 'Middle-order Batter',
        roleBn: 'মিডল-অর্ডার ব্যাটার',
        highlightEn: 'Unbeaten 102* in 224-run Cardiff Champions Trophy stand',
        highlightBn: '২০১৭ চ্যাম্পিয়ন্স ট্রফিতে ২২৪ রানের জুটিতে অপরাজিত ১০২*',
      },
      {
        playerId: 'mominul-haque',
        roleEn: 'Test Specialist',
        roleBn: 'টেস্ট স্পেশালিস্ট',
        highlightEn: 'Captain of Mount Maunganui 2022 triumph & 181* vs NZ in 2013',
        highlightBn: '২০২২ মাউন্ট মাউঙ্গানুই জয়ের অধিনায়ক ও ২০১৩ সালে ১৮১* রান',
      },
    ],
    famousWins: [
      {
        year: 2010,
        format: 'ODI',
        venueEn: 'Mirpur, Dhaka',
        venueBn: 'মিরপুর, ঢাকা',
        headlineEn: '4-0 Banglawash — Coining an Iconic Term',
        headlineBn: '৪-০ বাংলাওয়াশ — কিংবদন্তি শব্দের জন্ম',
        detailEn:
          'Shakib Al Hasan led from the front with bat and ball as Bangladesh swept a full-member Test nation 4-0 for the first time.',
        detailBn:
          'সাকিবের নেতৃত্বে প্রথমবারের মতো কোনো শক্তিশালী টেস্ট দলকে ৪-০ ব্যবধানে হোয়াইটওয়াশ।',
      },
      {
        year: 2017,
        format: 'ODI',
        venueEn: 'Cardiff, Wales',
        venueBn: 'কার্ডিফ, ওয়েলস',
        headlineEn: 'Champions Trophy Rescue from 33/4',
        headlineBn: '৩৩/৪ থেকে ঘুরে দাঁড়িয়ে চ্যাম্পিয়ন্স ট্রফির সেমিফাইনাল',
        detailEn:
          'Shakib (114) and Mahmudullah (102*) stitched Bangladesh’s greatest ODI partnership (224) to reach the Champions Trophy semi-finals.',
        detailBn:
          'সাকিব (১১৪) ও মাহমুদউল্লাহর (১০২*) রেকর্ড ২২৪ রানের জুটিতে সেমিফাইনালে বাংলাদেশ।',
        matchId: '2017-cardiff-champions-trophy-nz',
      },
      {
        year: 2022,
        format: 'Test',
        venueEn: 'Mount Maunganui, New Zealand',
        venueBn: 'মাউন্ট মাউঙ্গানুই, নিউজিল্যান্ড',
        headlineEn: '8-Wicket Away Test Victory Over World Test Champions',
        headlineBn: 'বিশ্ব টেস্ট চ্যাম্পিয়নদের মাটিতে ৮ উইকেটে ঐতিহাসিক জয়',
        detailEn:
          'Ebadot Hossain’s 6/46 and disciplined fifties from Litton, Mominul, and Joy ended New Zealand’s 17-match home Test unbeaten streak.',
        detailBn:
          'ইবাদত হোসেনের ৬/৪৬ এবং লিটন-মুমিনুলদের দারুণ ব্যাটিংয়ে নিউজিল্যান্ডের মাটিতে প্রথম টেস্ট জয়।',
        matchId: '2022-mount-maunganui-test-nz',
      },
    ],
  },
  {
    id: 'south-africa',
    division: 'men',
    code: 'SA',
    opponentEn: 'South Africa',
    opponentBn: 'দক্ষিণ আফ্রিকা',
    rivalryTitleEn: 'Centurion 2022 & Oval 2019 Triumphs',
    rivalryTitleBn: 'সেঞ্চুরিয়ন ২০২২ ও ওভাল ২০১৯ বিজয়গাথা',
    intensityLabelEn: 'ODI Breakthrough Rival',
    intensityLabelBn: 'ওয়ানডে অগ্রযাত্রার মঞ্চ',
    accentHex: '#047857',
    secondaryHex: '#FACC15',
    firstMeetingYear: 2002,
    summaryEn:
      'Long a daunting Test opponent, South Africa became the canvas for Bangladesh’s greatest overseas ODI statement—beating them at Guyana 2007, sweeping the 2015 home series 2-1, triumphing at The Oval in the 2019 World Cup, and winning the 2022 away ODI series 2-1.',
    summaryBn:
      '২০০৭ বিশ্বকাপে গায়ানায় জয়, ২০১৫ সালে দেশের মাটিতে ২-১ সিরিজ জয়, ২০১৯ বিশ্বকাপে ওভালে ৩৩০ রান করে জয় আর ২০২২ সালে দক্ষিণ আফ্রিকার মাটিতেই ২-১ ওয়ানডে সিরিজ জয় বাংলাদেশের স্মরণীয় কীর্তি।',
    homeWins: 2,
    awayNeutralWins: 4,
    formats: {
      test: { played: 16, won: 0, lost: 14, drawn: 2, nr: 0 },
      odi: { played: 25, won: 6, lost: 19, drawn: 0, nr: 0 },
      t20i: { played: 9, won: 0, lost: 9, drawn: 0, nr: 0 },
    },
    topPerformers: [
      {
        playerId: 'taskin-ahmed',
        roleEn: 'Right-arm Fast',
        roleBn: 'ডানহাতি ফাস্ট বোলার',
        highlightEn: '5/35 in Centurion decider & Player of the 2022 SA ODI Series',
        highlightBn: '২০২২ সেঞ্চুরিয়ন নির্ধারণী ম্যাচে ৫/৩৫ ও সিরিজসেরা',
      },
      {
        playerId: 'shakib-al-hasan',
        roleEn: 'All-rounder',
        roleBn: 'অলরাউন্ডার',
        highlightEn: '75 & 1/50 in 2019 Oval WC win + 77 at Centurion 2022',
        highlightBn: '২০১৯ ওভালে ৭৫ ও ২০২২ সেঞ্চুরিয়নে ৭৭ রানের ম্যাচসেরা ইনিংস',
      },
      {
        playerId: 'mohammad-ashraful',
        roleEn: 'Right-hand Batter',
        roleBn: 'ডানহাতি ব্যাটার',
        highlightEn: 'Match-winning 87 in the 2007 World Cup Super 8 triumph in Guyana',
        highlightBn: '২০০৭ বিশ্বকাপ সুপার এইটে গায়ানায় ৮৭ রানের স্মরণীয় ইনিংস',
      },
    ],
    famousWins: [
      {
        year: 2015,
        format: 'ODI',
        venueEn: 'Mirpur & Chattogram',
        venueBn: 'মিরপুর ও চট্টগ্রাম',
        headlineEn: '2-1 Home ODI Series Comeback Win',
        headlineBn: 'দক্ষিণ আফ্রিকার বিপক্ষে ২-১ ওয়ানডে সিরিজ জয়',
        detailEn:
          'Soumya Sarkar’s fearless 88* and 90 powered Bangladesh to consecutive 7- and 9-wicket wins after dropping the opener.',
        detailBn:
          'সৌম্য সরকারের ৮৮* ও ৯০ রানের দাপুটে ইনিংসে প্রথম ম্যাচ হেরেও ২-১ ব্যবধানে সিরিজ জয়।',
      },
      {
        year: 2019,
        format: 'ODI',
        venueEn: 'The Oval, London',
        venueBn: 'দ্য ওভাল, লন্ডন',
        headlineEn: '2019 World Cup Opener Victory (330/6)',
        headlineBn: '২০১৯ বিশ্বকাপের উদ্বোধনী ম্যাচে ৩৩০ রানে জয়',
        detailEn:
          'Shakib (75) and Mushfiqur (78) built a 142-run stand to post Bangladesh’s highest World Cup total and win by 21 runs.',
        detailBn:
          'সাকিব (৭৫) ও মুশফিকের (৭৮) ১৪২ রানের জুটিতে বিশ্বকাপে বাংলাদেশের সর্বোচ্চ স্কোর ও জয়।',
      },
      {
        year: 2022,
        format: 'ODI',
        venueEn: 'Centurion, South Africa',
        venueBn: 'সেঞ্চুরিয়ন, দক্ষিণ আফ্রিকা',
        headlineEn: 'First-Ever Away ODI Series Win in South Africa (2-1)',
        headlineBn: 'দক্ষিণ আফ্রিকার মাটিতে প্রথম ওয়ানডে সিরিজ জয় (২-১)',
        detailEn:
          'Taskin Ahmed’s devastating 5/35 bowled South Africa out for 154 in the Centurion decider as Tamim Iqbal’s 87* sealed history.',
        detailBn:
          'তাসকিনের ৫/৩৫ ও তামিমের ৮৭* রানে প্রোটিয়াদের ঘরের মাঠে ঐতিহাসিক সিরিজ জয়।',
      },
    ],
  },
  {
    id: 'west-indies',
    division: 'men',
    code: 'WI',
    opponentEn: 'West Indies',
    opponentBn: 'ওয়েস্ট ইন্ডিজ',
    rivalryTitleEn: 'Grenada 2009 to Kingston 2024',
    rivalryTitleBn: 'গ্রেনাডা ২০০৯ থেকে কিংস্টন ২০২৪',
    intensityLabelEn: 'All-Format Winning Rival',
    intensityLabelBn: 'তিন ফরম্যাটেই জয়ের প্রতিপক্ষ',
    accentHex: '#881337',
    secondaryHex: '#FBBF24',
    firstMeetingYear: 1999,
    summaryEn:
      'Bangladesh’s very first overseas Test series victory came in the Caribbean in 2009—and the Tigers have since built a commanding ODI record, a 3-0 T20I away sweep in 2024, and a stirring Kingston Test win.',
    summaryBn:
      '২০০৯ সালে ক্যারিবীয় মাটিতে বাংলাদেশের প্রথম বিদেশের মাটিতে টেস্ট সিরিজ জয়—তারপর থেকে ওয়ানডেতে টানা আধিপত্য, ২০২৪ সালে টি-টোয়েন্টিতে ৩-০ সুইপ ও কিংস্টনে দুর্দান্ত টেস্ট জয়।',
    homeWins: 16,
    awayNeutralWins: 21,
    formats: {
      test: { played: 22, won: 5, lost: 15, drawn: 2, nr: 0 },
      odi: { played: 47, won: 21, lost: 24, drawn: 0, nr: 2 },
      t20i: { played: 19, won: 8, lost: 9, drawn: 0, nr: 2 },
    },
    topPerformers: [
      {
        playerId: 'shakib-al-hasan',
        roleEn: 'All-rounder',
        roleBn: 'অলরাউন্ডার',
        highlightEn: '96* in Grenada 2009 Test & 124* in Taunton 2019 World Cup chase',
        highlightBn: '২০০৯ গ্রেনাডায় ৯৬* এবং ২০১৯ টনটনে ৩২২ তাড়ায় ১২৪*',
      },
      {
        playerId: 'tamim-iqbal',
        roleEn: 'Opening Batter',
        roleBn: 'ওপেনিং ব্যাটার',
        highlightEn: '128 in Grenada 2009 & 1,100+ ODI runs vs West Indies',
        highlightBn: '২০০৯ গ্রেনাডায় ১২৮ রান ও ওয়েস্ট ইন্ডিজের বিপক্ষে ১১০০+ ওয়ানডে রান',
      },
      {
        playerId: 'taijul-islam',
        roleEn: 'Left-arm Orthodox',
        roleBn: 'বাঁহাতি স্পিনার',
        highlightEn: '5/50 in Kingston 2024 Test victory to level the away series',
        highlightBn: '২০২৪ কিংস্টন টেস্টে ৫/৫০ নিয়ে বিদেশে স্মরণীয় জয়',
      },
    ],
    famousWins: [
      {
        year: 2009,
        format: 'Test',
        venueEn: 'Kingstown & Grenada',
        venueBn: 'কিংসটাউন ও গ্রেনাডা',
        headlineEn: 'First-Ever Away Test Series Sweep (2-0)',
        headlineBn: 'বিদেশের মাটিতে বাংলাদেশের প্রথম টেস্ট সিরিজ জয় (২-০)',
        detailEn:
          'Standing in as captain, Shakib Al Hasan guided Bangladesh to their maiden overseas Test victory and 2-0 series sweep.',
        detailBn:
          'ভারপ্রাপ্ত অধিনায়ক সাকিবের নেতৃত্বে ক্যারিবীয় মাটিতে ঐতিহাসিক ২-০ টেস্ট সিরিজ জয়।',
      },
      {
        year: 2019,
        format: 'ODI',
        venueEn: 'Taunton, England',
        venueBn: 'টনটন, ইংল্যান্ড',
        headlineEn: '322-Run World Cup Chase in 41.3 Overs',
        headlineBn: '২০১৯ বিশ্বকাপে মাত্র ৪১.৩ ওভারে ৩২২ রান তাড়া',
        detailEn:
          'Shakib (124*) and Litton Das (94*) demolished a 322-run target with 51 balls to spare in an unforgettable World Cup showcase.',
        detailBn:
          'সাকিব (১২৪*) ও লিটন দাসের (৯৪*) ঝোড়ো জুটিতে ৫১ বল হাতে রেখে ৩২২ রান তাড়া।',
      },
      {
        year: 2024,
        format: 'T20I',
        venueEn: 'Kingstown, St Vincent',
        venueBn: 'কিংসটাউন, সেন্ট ভিনসেন্ট',
        headlineEn: '3-0 Away T20I Whitewash in the Caribbean',
        headlineBn: 'ক্যারিবীয় মাটিতে ৩-০ টি-টোয়েন্টি হোয়াইটওয়াশ',
        detailEn:
          'Litton Das’s captaincy and incisive spells from Mahedi, Rishad, and Taskin swept West Indies cleanly on home soil.',
        detailBn:
          'লিটন দাসের নেতৃত্বে বোলারদের দুর্দান্ত নৈপুণ্যে ওয়েস্ট ইন্ডিজকে ৩-০ ব্যবধানে হোয়াইটওয়াশ।',
      },
    ],
  },
  {
    id: 'zimbabwe',
    division: 'men',
    code: 'ZIM',
    opponentEn: 'Zimbabwe',
    opponentBn: 'জিম্বাবুয়ে',
    rivalryTitleEn: 'First Test Win & Decades of Supremacy',
    rivalryTitleBn: 'প্রথম টেস্ট জয় ও দীর্ঘ আধিপত্যের ইতিহাস',
    intensityLabelEn: 'Historic First-Milestone Rival',
    intensityLabelBn: 'প্রথম সাফল্যের সঙ্গী প্রতিপক্ষ',
    accentHex: '#B91C1C',
    secondaryHex: '#EAB308',
    firstMeetingYear: 1997,
    summaryEn:
      'Zimbabwe were Bangladesh’s opponents for their first-ever Test victory in Chattogram in 2005 and their first Test series win—evolving into a decades-long rivalry where Bangladesh hold a commanding all-format advantage.',
    summaryBn:
      '২০০৫ সালে চট্টগ্রামে জিম্বাবুয়েকে হারিয়েই বাংলাদেশের প্রথম টেস্ট জয় ও সিরিজ জয়—এরপর থেকে তিন ফরম্যাটেই জিম্বাবুয়ের বিপক্ষে বাংলাদেশের দৃঢ় আধিপত্য।',
    homeWins: 53,
    awayNeutralWins: 25,
    formats: {
      test: { played: 18, won: 8, lost: 7, drawn: 3, nr: 0 },
      odi: { played: 81, won: 51, lost: 30, drawn: 0, nr: 0 },
      t20i: { played: 25, won: 17, lost: 8, drawn: 0, nr: 0 },
    },
    topPerformers: [
      {
        playerId: 'habibul-bashar',
        roleEn: 'Former Captain',
        roleBn: 'সাবেক অধিনায়ক',
        highlightEn: 'Led Bangladesh to their maiden Test victory & series win in 2005',
        highlightBn: '২০০৫ সালে প্রথম টেস্ট জয় ও প্রথম টেস্ট সিরিজ জয়ের অধিনায়ক',
      },
      {
        playerId: 'mushfiqur-rahim',
        roleEn: 'Wicketkeeper-Batter',
        roleBn: 'উইকেটরক্ষক-ব্যাটার',
        highlightEn: 'Twin Test double centuries (219* & 203*) against Zimbabwe',
        highlightBn: 'জিম্বাবুয়ের বিপক্ষে দুটি টেস্ট ডাবল সেঞ্চুরি (২১৯* ও ২০৩*)',
      },
      {
        playerId: 'taijul-islam',
        roleEn: 'Left-arm Orthodox',
        roleBn: 'বাঁহাতি স্পিনার',
        highlightEn: 'Bangladesh’s record Test innings figures of 8/39 in Mirpur 2014',
        highlightBn: '২০১৪ সালে মিরপুরে ৮/৩৯ — বাংলাদেশের সেরা টেস্ট বোলিং',
      },
    ],
    famousWins: [
      {
        year: 2005,
        format: 'Test',
        venueEn: 'M.A. Aziz Stadium, Chattogram',
        venueBn: 'এমএ আজিজ স্টেডিয়াম, চট্টগ্রাম',
        headlineEn: 'Bangladesh’s First-Ever Test Victory (226 Runs)',
        headlineBn: 'বাংলাদেশের ইতিহাসের প্রথম টেস্ট জয় (২২৬ রানে)',
        detailEn:
          'Enamul Haque Jr’s 6/45 and Mohammad Rafique’s 5/65 sealed Bangladesh’s breakthrough Test triumph in their 35th Test.',
        detailBn:
          'এনামুল হক জুনিয়রের ৬/৪৫ ও রফিকের ৫/৬৫-এ ৩৫তম টেস্টে প্রথম টেস্ট জয়ের স্বাদ।',
      },
      {
        year: 2014,
        format: 'Test',
        venueEn: 'Mirpur, Khulna & Chattogram',
        venueBn: 'মিরপুর, খুলনা ও চট্টগ্রাম',
        headlineEn: '3-0 Test Sweep & 5-0 ODI Whitewash',
        headlineBn: '৩-০ টেস্ট ও ৫-০ ওয়ানডেতে পূর্ণাঙ্গ হোয়াইটওয়াশ',
        detailEn:
          'Shakib Al Hasan became only the third cricketer in history to score a century and take 10 wickets in the same Test in Khulna.',
        detailBn:
          'খুলনা টেস্টে সাকিবের সেঞ্চুরি ও ১০ উইকেটের ঐতিহাসিক কীর্তিসহ পূর্ণাঙ্গ সিরিজ জয়।',
      },
      {
        year: 2021,
        format: 'Test',
        venueEn: 'Harare, Zimbabwe',
        venueBn: 'হারারে, জিম্বাবুয়ে',
        headlineEn: 'Mahmudullah’s 150* & All-Format Tour Sweep',
        headlineBn: 'হারারেতে মাহমুদউল্লাহর ১৫০* ও তিন ফরম্যাটে সিরিজ জয়',
        detailEn:
          'Bangladesh won the lone Test by 220 runs, swept the ODIs 3-0, and clinched the T20Is 2-1 in Harare.',
        detailBn:
          'একমাত্র টেস্ট ২২০ রানে জয়ের পর ওয়ানডেতে ৩-০ ও টি-টোয়েন্টিতে ২-১ ব্যবধানে সিরিজ জয়।',
      },
    ],
  },
  {
    id: 'afghanistan',
    division: 'men',
    code: 'AFG',
    opponentEn: 'Afghanistan',
    opponentBn: 'আফগানিস্তান',
    rivalryTitleEn: 'Record 546-Run Test & Spin Wars',
    rivalryTitleBn: '৫৪৬ রানের রেকর্ড জয় ও স্পিন যুদ্ধ',
    intensityLabelEn: 'Rising Asian Duel',
    intensityLabelBn: 'উদীয়মান এশীয় দ্বৈরথ',
    accentHex: '#0284C7',
    secondaryHex: '#DC2626',
    firstMeetingYear: 2014,
    summaryEn:
      'A fiercely competitive modern Asian duel pitting Bangladesh’s seasoned batting core against Afghanistan’s world-class spin attack—highlighted by Bangladesh’s 546-run Test victory in Mirpur (the largest Test margin of the 21st century).',
    summaryBn:
      'আফগানিস্তানের বিশ্বমানের স্পিন আক্রমণের বিপরীতে বাংলাদেশের ব্যাটিং ও পেস শক্তির তীব্র লড়াই—যার সেরা মুহূর্ত ২০২৩ সালে মিরপুরে ৫৪৬ রানের রেকর্ড টেস্ট জয়।',
    homeWins: 11,
    awayNeutralWins: 6,
    formats: {
      test: { played: 2, won: 1, lost: 1, drawn: 0, nr: 0 },
      odi: { played: 19, won: 11, lost: 8, drawn: 0, nr: 0 },
      t20i: { played: 12, won: 5, lost: 7, drawn: 0, nr: 0 },
    },
    topPerformers: [
      {
        playerId: 'najmul-hossain-shanto',
        roleEn: 'Top-order Batter',
        roleBn: 'টপ-অর্ডার ব্যাটার',
        highlightEn: 'Twin centuries (146 & 124) in the 546-run Mirpur Test rout (2023)',
        highlightBn: '২০২৩ মিরপুর টেস্টে দুই ইনিংসে সেঞ্চুরি (১৪৬ ও ১২৪)',
      },
      {
        playerId: 'shakib-al-hasan',
        roleEn: 'All-rounder',
        roleBn: 'অলরাউন্ডার',
        highlightEn: '51 & 5/29 in 2019 Southampton World Cup victory',
        highlightBn: '২০১৯ সাউদাম্পটন বিশ্বকাপে ৫১ রান ও ৫/২৯ বোলিং ফিগার',
      },
      {
        playerId: 'mehidy-hasan-miraz',
        roleEn: 'All-rounder',
        roleBn: 'অলরাউন্ডার',
        highlightEn: '112* in 2023 Asia Cup Lahore win & 3/25 in 2023 WC Dharamsala',
        highlightBn: '২০২৩ এশিয়া কাপে লাহোরে ১১২* ও বিশ্বকাপে ধর্মশালায় ৩/২৫',
      },
    ],
    famousWins: [
      {
        year: 2019,
        format: 'ODI',
        venueEn: 'Southampton, England',
        venueBn: 'সাউদাম্পটন, ইংল্যান্ড',
        headlineEn: 'Shakib’s 50 & 5-Wicket World Cup Masterclass',
        headlineBn: 'সাকিবের ফিফটি ও ৫ উইকেটে বিশ্বকাপে ৬২ রানের জয়',
        detailEn:
          'Shakib Al Hasan became only the second player in World Cup history to score 50+ and take a 5-fer in the same match.',
        detailBn:
          'বিশ্বকাপ ইতিহাসের দ্বিতীয় ক্রিকেটার হিসেবে একই ম্যাচে ফিফটি ও ৫ উইকেট নেন সাকিব।',
      },
      {
        year: 2023,
        format: 'Test',
        venueEn: 'Mirpur, Dhaka',
        venueBn: 'মিরপুর, ঢাকা',
        headlineEn: '546-Run Test Victory — 21st Century Record Margin',
        headlineBn: '৫৪৬ রানের রেকর্ড ব্যবধানে ঐতিহাসিক টেস্ট জয়',
        detailEn:
          'Najmul Hossain Shanto’s twin centuries and fiery pace bowling delivered the biggest Test win by runs in nearly 90 years.',
        detailBn:
          'শান্তর দুই ইনিংসে শতক ও পেসারদের তাণ্ডবে একবিংশ শতাব্দীর সবচেয়ে বড় টেস্ট জয়।',
      },
      {
        year: 2023,
        format: 'ODI',
        venueEn: 'Dharamsala, India',
        venueBn: 'ধর্মশালা, ভারত',
        headlineEn: 'Clinical 6-Wicket Opener at 2023 World Cup',
        headlineBn: '২০২৩ বিশ্বকাপের শুরুতেই ৬ উইকেটে দাপুটে জয়',
        detailEn:
          'Shakib (3/30) and Miraz (3/25 & 57) guided Bangladesh to an emphatic opening victory in Dharamsala.',
        detailBn:
          'সাকিব ও মিরাজের দারুণ অলরাউন্ড পারফরম্যান্সে বিশ্বকাপের প্রথম ম্যাচেই সহজ জয়।',
      },
    ],
  },
  {
    id: 'ireland',
    division: 'men',
    code: 'IRE',
    opponentEn: 'Ireland',
    opponentBn: 'আয়ারল্যান্ড',
    rivalryTitleEn: 'Mirpur Test Triumph & Chelmsford Thrillers',
    rivalryTitleBn: 'মিরপুর টেস্ট জয় ও চেমসফোর্ড রোমাঞ্চ',
    intensityLabelEn: 'Clean-Sweep All-Format Rival',
    intensityLabelBn: 'তিন ফরম্যাটেই দাপুটে লড়াই',
    accentHex: '#16A34A',
    secondaryHex: '#0284C7',
    firstMeetingYear: 2007,
    summaryEn:
      'Bangladesh’s newest Test rival has produced exhilarating white-ball chases and a clinical 7-wicket Mirpur Test victory in 2023, powered by Mushfiqur Rahim, Shakib Al Hasan, and Najmul Hossain Shanto’s maiden ODI hundred in Chelmsford.',
    summaryBn:
      'বাংলাদেশের নবীনতম টেস্ট প্রতিপক্ষ আয়ারল্যান্ডের বিপক্ষে মিরপুরে ৭ উইকেটের টেস্ট জয় এবং ২০২৩ সালে চেমসফোর্ডে ৩২০ রান তাড়ার রোমাঞ্চকর স্মৃতি রয়েছে।',
    homeWins: 11,
    awayNeutralWins: 6,
    formats: {
      test: { played: 1, won: 1, lost: 0, drawn: 0, nr: 0 },
      odi: { played: 16, won: 11, lost: 2, drawn: 0, nr: 3 },
      t20i: { played: 8, won: 5, lost: 2, drawn: 0, nr: 1 },
    },
    topPerformers: [
      {
        playerId: 'mushfiqur-rahim',
        roleEn: 'Wicketkeeper-Batter',
        roleBn: 'উইকেটরক্ষক-ব্যাটার',
        highlightEn: '126 & 51* in 2023 Mirpur Test + 60-ball record Bangladesh ODI 100',
        highlightBn: '২০২৩ মিরপুর টেস্টে ১২৬ ও ৫১* এবং ৬০ বলে দেশের দ্রুততম ওয়ানডে শতক',
      },
      {
        playerId: 'najmul-hossain-shanto',
        roleEn: 'Top-order Batter',
        roleBn: 'টপ-অর্ডার ব্যাটার',
        highlightEn: 'Maiden ODI century (117) chasing 320 in Chelmsford 2023',
        highlightBn: '২০২৩ চেমসফোর্ডে ৩২০ তাড়ায় ১১৭ রানের প্রথম ওয়ানডে সেঞ্চুরি',
      },
      {
        playerId: 'taijul-islam',
        roleEn: 'Left-arm Orthodox',
        roleBn: 'বাঁহাতি স্পিনার',
        highlightEn: '9 wickets across both innings in the 2023 Mirpur Test win',
        highlightBn: '২০২৩ মিরপুর টেস্ট জয়ে দুই ইনিংসে ৯ উইকেট',
      },
    ],
    famousWins: [
      {
        year: 2023,
        format: 'ODI',
        venueEn: 'Sylhet, Bangladesh',
        venueBn: 'সিলেট, বাংলাদেশ',
        headlineEn: 'Mushfiqur’s 60-Ball Fastest Bangladesh ODI Hundred',
        headlineBn: 'সিলেটে মুশফিকের ৬০ বলে বাংলাদেশের দ্রুততম ওয়ানডে শতক',
        detailEn:
          'Mushfiqur Rahim shattered the national record as Bangladesh piled up 349/6 in Sylhet.',
        detailBn:
          'মুশফিকুর রহিমের ৬০ বলের ঝোড়ো শতকে সিলেটে ৩৪৯ রানের পাহাড় গড়ে বাংলাদেশ।',
      },
      {
        year: 2023,
        format: 'Test',
        venueEn: 'Mirpur, Dhaka',
        venueBn: 'মিরপুর, ঢাকা',
        headlineEn: '7-Wicket Victory in Inaugural Bangladesh-Ireland Test',
        headlineBn: 'আয়ারল্যান্ডের বিপক্ষে প্রথম টেস্টেই ৭ উইকেটে জয়',
        detailEn:
          'Mushfiqur’s 126 & 51* and Taijul’s 9-wicket haul guided Bangladesh to a comprehensive win inside four days.',
        detailBn:
          'মুশফিকের ১২৬ ও তাইজুলের ৯ উইকেটে চার দিনেই দুর্দান্ত টেস্ট জয়।',
      },
      {
        year: 2023,
        format: 'ODI',
        venueEn: 'Chelmsford, England',
        venueBn: 'চেমসফোর্ড, ইংল্যান্ড',
        headlineEn: '320-Run Chase Seals 2-0 Away Series Triumph',
        headlineBn: 'চেমসফোর্ডে ৩২০ রান তাড়া করে ২-০ সিরিজ জয়',
        detailEn:
          'Shanto’s 117 and Towhid Hridoy’s blistering 68 secured a thrilling final-over victory in English conditions.',
        detailBn:
          'শান্তর ১১৭ ও তৌহিদ হৃদয়ের ৬৮ রানে ইংল্যান্ডের মাটিতে রোমাঞ্চকর সিরিজ জয়।',
      },
    ],
  },
  // -------------------------------------------------------------------------
  // WOMEN'S TIGRESSES ICONIC RIVALRIES
  // -------------------------------------------------------------------------
  {
    id: 'tigresses-india',
    division: 'women',
    code: 'IND-W',
    opponentEn: 'India Women',
    opponentBn: 'ভারত নারী দল',
    rivalryTitleEn: '2018 Asia Cup Champions & Mirpur 2023',
    rivalryTitleBn: '২০১৮ এশিয়া কাপ ফাইনাল ও মিরপুর ২০২৩',
    intensityLabelEn: 'Tigresses Crown Jewel Rivalry',
    intensityLabelBn: 'টাইগ্রেসদের সোনালি অধ্যায়',
    accentHex: '#BE123C',
    secondaryHex: '#2563EB',
    firstMeetingYear: 2013,
    summaryEn:
      'Bangladesh Women carved their greatest chapter against six-time champions India—defeating them twice in Kuala Lumpur to lift the 2018 Women’s Asia Cup trophy, and recording their maiden W-ODI victory and a historic tied series decider in Mirpur in 2023.',
    summaryBn:
      'ছয়বারের চ্যাম্পিয়ন ভারতকে ২০১৮ সালে কুয়ালালামপুরে দুবার হারিয়ে এশিয়া কাপ ট্রফি জিতে ইতিহাস গড়ে বাংলাদেশ নারী দল; ২০২৩ সালে মিরপুরে আসে প্রথম ওয়ানডে জয় ও ঐতিহাসিক সিরিজ ড্র।',
    homeWins: 2,
    awayNeutralWins: 2,
    formats: {
      odi: { played: 8, won: 1, lost: 6, drawn: 1, nr: 0 },
      t20i: { played: 23, won: 3, lost: 20, drawn: 0, nr: 0 },
    },
    topPerformers: [
      {
        playerId: 'rumana-ahmed',
        roleEn: 'Leg-spin All-rounder',
        roleBn: 'লেগ-স্পিন অলরাউন্ডার',
        highlightEn: '2/22 & 23 in the 2018 Asia Cup Final Player of the Match display',
        highlightBn: '২০১৮ এশিয়া কাপ ফাইনালে ২/২২ ও ২৩ রানে ম্যাচসেরা',
      },
      {
        playerId: 'fargana-hoque',
        roleEn: 'Top-order Batter',
        roleBn: 'টপ-অর্ডার ব্যাটার',
        highlightEn: 'Maiden Bangladesh Women’s ODI century (107) vs India at Mirpur 2023',
        highlightBn: '২০২৩ মিরপুরে ভারতের বিপক্ষে বাংলাদেশের প্রথম নারী ওয়ানডে শতক (১০৭)',
      },
      {
        playerId: 'marufa-akter',
        roleEn: 'Right-arm Pace',
        roleBn: 'ডানহাতি পেসার',
        highlightEn: '4/29 to bowl Bangladesh to their first-ever W-ODI win over India',
        highlightBn: '৪/২৯ বোলিং ফিগারে ভারতের বিপক্ষে প্রথম নারী ওয়ানডে জয়ের নায়িকা',
      },
    ],
    famousWins: [
      {
        year: 2018,
        format: 'W-T20I',
        venueEn: 'Kinrara Oval, Kuala Lumpur',
        venueBn: 'কিনরারা ওভাল, কুয়ালালামপুর',
        headlineEn: '2018 Women’s Asia Cup Champions (Last-Ball Final Win)',
        headlineBn: 'শেষ বলের রোমাঞ্চে ২০১৮ নারী এশিয়া কাপ চ্যাম্পিয়ন',
        detailEn:
          'Jahanara Alam scrambled two off the final delivery as Salma Khatun’s Tigresses beat India by 3 wickets to win Bangladesh’s first senior continental title.',
        detailBn:
          'শেষ বলে জাহানারার দুই রানে ভারতকে ৩ উইকেটে হারিয়ে বাংলাদেশের প্রথম এশিয়া কাপ শিরোপা।',
        matchId: '2018-womens-asia-cup-final',
      },
      {
        year: 2023,
        format: 'W-ODI',
        venueEn: 'Mirpur, Dhaka',
        venueBn: 'মিরপুর, ঢাকা',
        headlineEn: 'First-Ever W-ODI Victory Over India (40 Runs DLS)',
        headlineBn: 'ভারতের বিপক্ষে বাংলাদেশের প্রথম নারী ওয়ানডে জয়',
        detailEn:
          'Teenage pacer Marufa Akter’s 4/29 and Rabeya Khan’s 3/30 dismantled India for 113 in Mirpur.',
        detailBn:
          'মারুফা আক্তারের ৪/২৯ ও রাবেয়া খানের ৩/৩০-এ ভারতকে ১১৩ রানে গুঁড়িয়ে ঐতিহাসিক জয়।',
      },
    ],
  },
  {
    id: 'tigresses-pakistan',
    division: 'women',
    code: 'PAK-W',
    opponentEn: 'Pakistan Women',
    opponentBn: 'পাকিস্তান নারী দল',
    rivalryTitleEn: 'Hamilton 2022 World Cup & Mirpur 2023',
    rivalryTitleBn: 'হ্যামিল্টন ২০২২ বিশ্বকাপ ও মিরপুর ২০২৩',
    intensityLabelEn: 'Tigresses Historic Rival',
    intensityLabelBn: 'টাইগ্রেসদের গৌরবময় দ্বৈরথ',
    accentHex: '#047857',
    secondaryHex: '#E11D48',
    firstMeetingYear: 2011,
    summaryEn:
      'Bangladesh Women’s maiden ODI World Cup victory came against Pakistan in Hamilton in 2022, followed by consecutive home ODI and T20I bilateral series triumphs in 2023 under Nigar Sultana Joty.',
    summaryBn:
      '২০২২ সালে হ্যামিল্টনে পাকিস্তানকে হারিয়েই আসে বাংলাদেশ নারী দলের প্রথম ওয়ানডে বিশ্বকাপ জয়; এরপর ২০২৩ সালে নিগার সুলতানা জ্যোতির নেতৃত্বে ওয়ানডে ও টি-টোয়েন্টি দুটি সিরিজই জেতে টাইগ্রেসরা।',
    homeWins: 9,
    awayNeutralWins: 3,
    formats: {
      odi: { played: 15, won: 7, lost: 7, drawn: 1, nr: 0 },
      t20i: { played: 20, won: 4, lost: 16, drawn: 0, nr: 0 },
    },
    topPerformers: [
      {
        playerId: 'nigar-sultana',
        roleEn: 'Captain & Wicketkeeper',
        roleBn: 'অধিনায়ক ও উইকেটরক্ষক',
        highlightEn: 'Led Tigresses to 2022 WC win & 2023 W-ODI + W-T20I series sweeps',
        highlightBn: '২০২২ বিশ্বকাপ জয় ও ২০২৩ দ্বিপাক্ষিক সিরিজ জয়ের সফল অধিনায়ক',
      },
      {
        playerId: 'nahida-akter',
        roleEn: 'Left-arm Orthodox',
        roleBn: 'বাঁহাতি স্পিনার',
        highlightEn: 'Match-winning spells across 2023 Mirpur ODI & Chattogram T20I series',
        highlightBn: '২০২৩ মিরপুর ওয়ানডে ও চট্টগ্রাম টি-টোয়েন্টি সিরিজে ম্যাচজয়ী স্পেল',
      },
      {
        playerId: 'fargana-hoque',
        roleEn: 'Top-order Batter',
        roleBn: 'টপ-অর্ডার ব্যাটার',
        highlightEn: 'Composed 71 in Hamilton to set up Bangladesh’s first W-ODI WC win',
        highlightBn: 'হ্যামিল্টনে ৭১ রানের ইনিংসে প্রথম বিশ্বকাপ জয়ের ভিত্তি',
      },
    ],
    famousWins: [
      {
        year: 2022,
        format: 'W-ODI',
        venueEn: 'Seddon Park, Hamilton',
        venueBn: 'সেডন পার্ক, হ্যামিল্টন',
        headlineEn: 'Maiden Women’s ODI World Cup Victory (9 Runs)',
        headlineBn: 'নারী ওয়ানডে বিশ্বকাপে বাংলাদেশের প্রথম জয় (৯ রানে)',
        detailEn:
          'Fargana Hoque’s 71 and Fahima Khatun’s 3/38 sealed an unforgettable breakthrough win in New Zealand.',
        detailBn:
          'ফারজানা হকের ৭১ ও ফাহিমা খাতুনের ৩/৩৮-এ বিশ্বকাপে টাইগ্রেসদের ঐতিহাসিক প্রথম জয়।',
        matchId: '2022-womens-wc-pakistan-hamilton',
      },
      {
        year: 2023,
        format: 'W-ODI',
        venueEn: 'Mirpur, Dhaka',
        venueBn: 'মিরপুর, ঢাকা',
        headlineEn: '2-1 Home W-ODI & 2-1 W-T20I Double Series Triumph',
        headlineBn: 'ঘরের মাঠে ২-১ ওয়ানডে ও ২-১ টি-টোয়েন্টি ডাবল সিরিজ জয়',
        detailEn:
          'Bangladesh won a dramatic Super Over thriller in Mirpur and followed up with a 7-wicket decider win.',
        detailBn:
          'সুপার ওভারের রোমাঞ্চ ও শেষ ম্যাচে ৭ উইকেটের জয়ে পাকিস্তানের বিপক্ষে ডাবল সিরিজ জয়।',
      },
    ],
  },
  {
    id: 'tigresses-sri-lanka',
    division: 'women',
    code: 'SL-W',
    opponentEn: 'Sri Lanka Women',
    opponentBn: 'শ্রীলঙ্কা নারী দল',
    rivalryTitleEn: 'Asian Games Bronze & T20 Battle',
    rivalryTitleBn: 'এশিয়ান গেমস ও এশীয় মঞ্চের লড়াই',
    intensityLabelEn: 'Tight Asian Contest',
    intensityLabelBn: 'হাড্ডাহাড্ডি এশীয় প্রতিদ্বন্দ্বিতা',
    accentHex: '#4338CA',
    secondaryHex: '#EAB308',
    firstMeetingYear: 2012,
    summaryEn:
      'Bangladesh Women and Sri Lanka Women regularly contest tight subcontinental T20I duels across Asia Cups, World Cup qualifiers, and bilateral tours, showcasing Salma Khatun, Nigar Sultana, and Nahida Akter’s tactical edge.',
    summaryBn:
      'এশিয়া কাপ, বিশ্বকাপ বাছাই ও দ্বিপাক্ষিক সিরিজে শ্রীলঙ্কা নারী দলের বিপক্ষে বাংলাদেশের লড়াই সবসময়ই হাড্ডাহাড্ডি—যেখানে সালমা, নিগার ও নাহিদার পারফরম্যান্স উজ্জ্বল।',
    homeWins: 2,
    awayNeutralWins: 1,
    formats: {
      odi: { played: 3, won: 0, lost: 2, drawn: 0, nr: 1 },
      t20i: { played: 12, won: 3, lost: 9, drawn: 0, nr: 0 },
    },
    topPerformers: [
      {
        playerId: 'nigar-sultana',
        roleEn: 'Captain & Wicketkeeper',
        roleBn: 'অধিনায়ক ও উইকেটরক্ষক',
        highlightEn: 'Match-winning 75* in Colombo 2023 T20I opener victory',
        highlightBn: '২০২৩ কলম্বোয় প্রথম টি-টোয়েন্টিতে ম্যাচজয়ী ৭৫* রান',
      },
      {
        playerId: 'salma-khatun',
        roleEn: 'All-rounder',
        roleBn: 'অলরাউন্ডার',
        highlightEn: 'Economical spells and leadership across early Asia Cup battles',
        highlightBn: 'এশিয়া কাপের শুরুর লড়াইগুলোতে মিতব্যয়ী বোলিং ও নেতৃত্ব',
      },
      {
        playerId: 'jahanara-alam',
        roleEn: 'Right-arm Medium',
        roleBn: 'ডানহাতি পেসার',
        highlightEn: 'Key death-overs breakthroughs in Sylhet & Colombo T20Is',
        highlightBn: 'সিলেট ও কলম্বোয় ডেথ ওভারে গুরুত্বপূর্ণ ব্রেকথ্রু',
      },
    ],
    famousWins: [
      {
        year: 2023,
        format: 'W-T20I',
        venueEn: 'SSC Ground, Colombo',
        venueBn: 'এসএসসি গ্রাউন্ড, কলম্বো',
        headlineEn: 'Captain Nigar Sultana’s 75* Seals Away Win',
        headlineBn: 'অধিনায়ক নিগার সুলতানার ৭৫* রানে কলম্বোয় জয়',
        detailEn:
          'Nigar Sultana chased down 146 with an authoritative 75* off 51 balls in Colombo to open the tour in style.',
        detailBn:
          '৫১ বলে ৭৫* রানের অসাধারণ ইনিংসে ১৪৬ রান তাড়া করে কলম্বোয় ৬ উইকেটের জয়।',
      },
      {
        year: 2012,
        format: 'W-T20I',
        venueEn: 'Guangzhou, China',
        venueBn: 'গুয়াংজু, চীন',
        headlineEn: '2012 Women’s Asia Cup Group Stage Win',
        headlineBn: '২০১২ নারী এশিয়া কাপে শ্রীলঙ্কাকে হারানো',
        detailEn:
          'An early statement of Bangladesh Women’s rising T20I competitiveness on the continental stage.',
        detailBn:
          'মহাদেশীয় মঞ্চে বাংলাদেশ নারী দলের উত্থানের অন্যতম প্রাথমিক স্মরণীয় জয়।',
      },
    ],
  },
];

export function computeOverallH2H(dossier: RivalryDossier): {
  played: number;
  won: number;
  lost: number;
  drawnNr: number;
  winPct: number;
} {
  const parts = [dossier.formats.test, dossier.formats.odi, dossier.formats.t20i].filter(
    (f): f is FormatH2HRecord => Boolean(f)
  );
  const played = parts.reduce((s, f) => s + f.played, 0);
  const won = parts.reduce((s, f) => s + f.won, 0);
  const lost = parts.reduce((s, f) => s + f.lost, 0);
  const drawnNr = parts.reduce((s, f) => s + f.drawn + f.nr, 0);
  const winPct = played > 0 ? Math.round((won / played) * 100) : 0;
  return { played, won, lost, drawnNr, winPct };
}
