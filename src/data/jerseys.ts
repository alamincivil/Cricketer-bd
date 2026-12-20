export type JerseyCategory = 'world-cup' | 'test' | 'tigresses' | 'u19';
export type JerseyPollGroup = 'all-time' | 'modern';
export type JerseyCollarStyle = 'polo' | 'crew' | 'v-neck' | 'mandarin';
export type JerseyPattern =
  | 'classic-band'
  | 'diagonal-flash'
  | 'shoulder-arc'
  | 'tiger-stripe'
  | 'geometric-wave'
  | 'jamdani-panel'
  | 'crimson-blocks'
  | 'polo-white'
  | 'piped-white'
  | 'sunburst'
  | 'chevron'
  | 'diagonal-slash'
  | 'rays'
  | 'modern-stripes'
  | 'side-panels'
  | 'jamdani-shoulder';

export interface JerseyPalette {
  primary: string;
  secondary: string;
  accent: string;
  collar: string;
  trim: string;
  text: string;
  chestWordmark: string;
  swatches: Array<{ hex: string; labelEn: string; labelBn: string }>;
}

export interface JerseyEntry {
  id: string;
  year: number;
  yearBn: string;
  category: JerseyCategory;
  pollGroup: JerseyPollGroup;
  formatLabelEn: string;
  formatLabelBn: string;
  titleEn: string;
  titleBn: string;
  tournamentEn: string;
  tournamentBn: string;
  designerNoteEn: string;
  designerNoteBn: string;
  storyEn: string;
  storyBn: string;
  collarStyle: JerseyCollarStyle;
  pattern: JerseyPattern;
  palette: JerseyPalette;
  sampleNumber: string;
  sampleName: string;
  heroPlayerIds: string[];
  heroNamesEn: string[];
  heroNamesBn: string[];
  matchId?: string;
  matchLabelEn?: string;
  matchLabelBn?: string;
  signatureMomentEn: string;
  signatureMomentBn: string;
  featured?: boolean;
}

export const JERSEY_ENTRIES: JerseyEntry[] = [
  {
    id: '1997-icc-trophy-green',
    year: 1997,
    yearBn: '১৯৯৭',
    category: 'world-cup',
    pollGroup: 'all-time',
    formatLabelEn: 'ICC Trophy · List A',
    formatLabelBn: 'আইসিসি ট্রফি · লিস্ট এ',
    titleEn: '1997 ICC Trophy Champions Green',
    titleBn: '১৯৯৭ আইসিসি ট্রফি চ্যাম্পিয়ন সবুজ',
    tournamentEn: 'ICC Trophy · Kuala Lumpur',
    tournamentBn: 'আইসিসি ট্রফি · কুয়ালালামপুর',
    designerNoteEn:
      'Pure bottle green paired with a fearless horizontal crimson band across the chest and crisp white collar tipping.',
    designerNoteBn:
      'গাঢ় বোতল-সবুজের ওপর বুকে সাহসী লাল অনুভূমিক ব্যান্ড ও সাদা ডোরাকাটা কলার—বাংলাদেশের প্রথম বৈশ্বিক শিরোপার প্রতীক।',
    storyEn:
      'Worn on the rain-swept morning when Hasibul Hossain ran the winning leg-bye against Kenya, unlocking Bangladesh’s maiden World Cup berth and changing national cricket forever.',
    storyBn:
      'বৃষ্টিস্নাত কুয়ালালামপুরে কেনিয়ার বিপক্ষে হাসিবুল হোসেনের ঐতিহাসিক জয়সূচক রানের দিন গায়ে ছিল এই জার্সি—যেদিন বাংলাদেশ প্রথম বিশ্বকাপের টিকিট কাটে।',
    collarStyle: 'polo',
    pattern: 'classic-band',
    palette: {
      primary: '#0B5D3B',
      secondary: '#C81E2B',
      accent: '#FACC15',
      collar: '#FFFFFF',
      trim: '#C81E2B',
      text: '#FFFFFF',
      chestWordmark: 'BANGLADESH',
      swatches: [
        { hex: '#0B5D3B', labelEn: 'Bottle Green', labelBn: 'বোতল সবুজ' },
        { hex: '#C81E2B', labelEn: 'Flag Crimson', labelBn: 'পতাকা লাল' },
        { hex: '#FFFFFF', labelEn: 'Classic White', labelBn: 'সাদা' },
      ],
    },
    sampleNumber: '11',
    sampleName: 'AKRAM',
    heroPlayerIds: ['akram-khan', 'aminul-islam'],
    heroNamesEn: ['Akram Khan', 'Aminul Islam'],
    heroNamesBn: ['আকরাম খান', 'আমিনুল ইসলাম'],
    matchId: '1997-icc-trophy-final',
    matchLabelEn: '1997 ICC Trophy Final Scorecard',
    matchLabelBn: '১৯৯৭ আইসিসি ট্রফি ফাইনাল স্কোরকার্ড',
    signatureMomentEn: 'Champions of Kuala Lumpur — maiden World Cup ticket sealed.',
    signatureMomentBn: 'কুয়ালালামপুর জয় — প্রথম বিশ্বকাপ খেলার ঐতিহাসিক অর্জন।',
    featured: true,
  },
  {
    id: '1999-wc-northampton',
    year: 1999,
    yearBn: '১৯৯৯',
    category: 'world-cup',
    pollGroup: 'all-time',
    formatLabelEn: 'ODI World Cup',
    formatLabelBn: 'ওয়ানডে বিশ্বকাপ',
    titleEn: '1999 World Cup Debut Flash',
    titleBn: '১৯৯৯ বিশ্বকাপ অভিষেক জার্সি',
    tournamentEn: 'ICC Cricket World Cup · England',
    tournamentBn: 'আইসিসি ক্রিকেট বিশ্বকাপ · ইংল্যান্ড',
    designerNoteEn:
      'Iconic asymmetrical diagonal crimson and gold lightning sash cutting across rich emerald turf green.',
    designerNoteBn:
      'সবুজের বুকে তেরছা লাল ও সোনালি ফ্ল্যাশ—বাংলাদেশের প্রথম বিশ্বকাপের চিরচেনা নকশা।',
    storyEn:
      'Forever immortalized at Northampton on May 31, 1999, when Khaled Mahmud’s disciplined seam bowling and Akram Khan’s grit stunned eventual finalists Pakistan by 62 runs.',
    storyBn:
      '১৯৯৯ সালের ৩১ মে নর্দাম্পটনে পাকিস্তানের বিপক্ষে ৬২ রানের অবিস্মরণীয় জয়ে চিরস্মরণীয় হয়ে থাকা প্রথম বিশ্বকাপ জার্সি।',
    collarStyle: 'polo',
    pattern: 'diagonal-flash',
    palette: {
      primary: '#08643E',
      secondary: '#D92638',
      accent: '#F59E0B',
      collar: '#05442A',
      trim: '#F59E0B',
      text: '#FFFFFF',
      chestWordmark: 'BANGLADESH',
      swatches: [
        { hex: '#08643E', labelEn: 'Emerald Green', labelBn: 'পান্না সবুজ' },
        { hex: '#D92638', labelEn: 'Crimson Flash', labelBn: 'লাল ফ্ল্যাশ' },
        { hex: '#F59E0B', labelEn: 'Bengal Gold', labelBn: 'সোনালি' },
      ],
    },
    sampleNumber: '9',
    sampleName: 'AMINUL',
    heroPlayerIds: ['aminul-islam', 'akram-khan'],
    heroNamesEn: ['Aminul Islam', 'Akram Khan'],
    heroNamesBn: ['আমিনুল ইসলাম', 'আকরাম খান'],
    matchId: '1999-wc-pakistan',
    matchLabelEn: '1999 WC vs Pakistan Scorecard',
    matchLabelBn: '১৯৯৯ বিশ্বকাপ পাকিস্তান ম্যাচ স্কোরকার্ড',
    signatureMomentEn: 'Stunned Pakistan by 62 runs at Northampton.',
    signatureMomentBn: 'নর্দাম্পটনে পাকিস্তানকে ৬২ রানে হারিয়ে বিশ্বকে চমকে দেওয়া।',
    featured: true,
  },
  {
    id: '2000-inaugural-test-white',
    year: 2000,
    yearBn: '২০০০',
    category: 'test',
    pollGroup: 'all-time',
    formatLabelEn: 'Inaugural Test Whites',
    formatLabelBn: 'অভিষেক টেস্ট সাদা',
    titleEn: '2000 Inaugural Test Heritage Whites',
    titleBn: '২০০০ অভিষেক টেস্ট হেরিটেজ সাদা',
    tournamentEn: 'Inaugural Test vs India · Dhaka',
    tournamentBn: 'অভিষেক টেস্ট বনাম ভারত · ঢাকা',
    designerNoteEn:
      'Timeless warm-ivory flannel whites trimmed with a deep green & crimson ribbed polo collar and gold crest.',
    designerNoteBn:
      'চিরন্তন আইভরি-সাদা ফ্ল্যানেল, সবুজ-লাল রিবড পোলো কলার আর সোনালি ক্রেস্ট—টেস্ট পরিবারের প্রথম পোশাক।',
    storyEn:
      'Donned at Bangabandhu National Stadium as Naimur Rahman claimed 6/132 and Aminul Islam struck 145 on debut, announcing Bangladesh as the 10th Test-playing nation.',
    storyBn:
      'বঙ্গবন্ধু জাতীয় স্টেডিয়ামে নাঈমুর রহমানের ৬ উইকেট ও আমিনুল ইসলামের অভিষেক ১৪৫ রানের দিন গায়ে ছিল এই ঐতিহাসিক সাদা জার্সি।',
    collarStyle: 'polo',
    pattern: 'polo-white',
    palette: {
      primary: '#F8F7F2',
      secondary: '#0B5D3B',
      accent: '#C81E2B',
      collar: '#0B5D3B',
      trim: '#C81E2B',
      text: '#0B5D3B',
      chestWordmark: 'BANGLADESH',
      swatches: [
        { hex: '#F8F7F2', labelEn: 'Ivory Cream', labelBn: 'আইভরি সাদা' },
        { hex: '#0B5D3B', labelEn: 'Test Green', labelBn: 'টেস্ট সবুজ' },
        { hex: '#C81E2B', labelEn: 'Crimson Trim', labelBn: 'লাল বর্ডার' },
      ],
    },
    sampleNumber: '7',
    sampleName: 'NAIMUR',
    heroPlayerIds: ['naimur-rahman', 'aminul-islam'],
    heroNamesEn: ['Naimur Rahman', 'Aminul Islam'],
    heroNamesBn: ['নাঈমুর রহমান', 'আমিনুল ইসলাম'],
    signatureMomentEn: '10th Test nation born — Aminul 145 & Naimur 6/132.',
    signatureMomentBn: 'দশম টেস্ট জাতি হিসেবে আত্মপ্রকাশ — আমিনুল ১৪৫ ও নাঈমুর ৬/১৩২।',
    featured: true,
  },
  {
    id: '2005-cardiff-emerald',
    year: 2005,
    yearBn: '২০০৫',
    category: 'world-cup',
    pollGroup: 'all-time',
    formatLabelEn: 'ODI Classic · NatWest',
    formatLabelBn: 'ওয়ানডে ক্লাসিক · ন্যাটওয়েস্ট',
    titleEn: '2005 Cardiff Miracle Emerald',
    titleBn: '২০০৫ কার্ডিফ রূপকথার সবুজ',
    tournamentEn: 'NatWest Series · Cardiff',
    tournamentBn: 'ন্যাটওয়েস্ট সিরিজ · কার্ডিফ',
    designerNoteEn:
      'Sculpted crimson shoulder arcs framing a deep emerald torso with bold gold piping along the sleeves.',
    designerNoteBn:
      'কাঁধে লাল বাঁকানো আর্চ, গাঢ় পান্না সবুজ বুক ও হাতায় সোনালি পাইপিং।',
    storyEn:
      'When Mohammad Ashraful carved a sublime century against Glenn McGrath and Jason Gillespie to defeat world champions Australia, this green-and-red silhouette became folklore.',
    storyBn:
      'গ্লেন ম্যাকগ্রা ও জেসন গিলেস্পির বিপক্ষে মোহাম্মদ আশরাফুলের জাদুকরী সেঞ্চুরিতে বিশ্বচ্যাম্পিয়ন অস্ট্রেলিয়াকে হারানোর দিন এই জার্সি কিংবদন্তি হয়ে ওঠে।',
    collarStyle: 'mandarin',
    pattern: 'shoulder-arc',
    palette: {
      primary: '#06603B',
      secondary: '#DC2626',
      accent: '#FACC15',
      collar: '#044229',
      trim: '#FACC15',
      text: '#FFFFFF',
      chestWordmark: 'BANGLADESH',
      swatches: [
        { hex: '#06603B', labelEn: 'Cardiff Emerald', labelBn: 'কার্ডিফ পান্না' },
        { hex: '#DC2626', labelEn: 'Arc Crimson', labelBn: 'লাল আর্চ' },
        { hex: '#FACC15', labelEn: 'Gold Piping', labelBn: 'সোনালি পাইপিং' },
      ],
    },
    sampleNumber: '62',
    sampleName: 'ASHRAFUL',
    heroPlayerIds: ['mohammad-ashraful', 'habibul-bashar'],
    heroNamesEn: ['Mohammad Ashraful', 'Habibul Bashar'],
    heroNamesBn: ['মোহাম্মদ আশরাফুল', 'হাবিবুল বাশার'],
    matchId: '2005-cardiff-australia',
    matchLabelEn: '2005 Cardiff vs Australia Scorecard',
    matchLabelBn: '২০০৫ কার্ডিফ অস্ট্রেলিয়া ম্যাচ স্কোরকার্ড',
    signatureMomentEn: 'Ashraful 100 shocks reigning champions Australia.',
    signatureMomentBn: 'আশরাফুলের সেঞ্চুরিতে বিশ্বচ্যাম্পিয়ন অস্ট্রেলিয়া বধ।',
  },
  {
    id: '2007-wc-caribbean',
    year: 2007,
    yearBn: '২০০৭',
    category: 'world-cup',
    pollGroup: 'all-time',
    formatLabelEn: 'ODI World Cup',
    formatLabelBn: 'ওয়ানডে বিশ্বকাপ',
    titleEn: '2007 Caribbean Tiger-Stripe',
    titleBn: '২০০৭ ক্যারিবীয় টাইগার-স্ট্রাইপ',
    tournamentEn: 'ICC Cricket World Cup · West Indies',
    tournamentBn: 'আইসিসি ক্রিকেট বিশ্বকাপ · ওয়েস্ট ইন্ডিজ',
    designerNoteEn:
      'Dark pine green brought alive by fierce crimson tiger-stripe chevrons wrapping around the torso.',
    designerNoteBn:
      'গাঢ় পাইন সবুজের ওপর বাঘের ডোরার মতো লাল শেভরন নকশা—২০০৭-এর সাহসী প্রতীক।',
    storyEn:
      'A fearless young generation—Mashrafe, Tamim, Shakib, and Mushfiqur—wore this shirt to topple India in Port of Spain and reach the World Cup Super 8s for the first time.',
    storyBn:
      'মাশরাফি, তামিম, সাকিব ও মুশফিকের তরুণ দল পোর্ট অব স্পেনে ভারতকে হারিয়ে প্রথমবার সুপার এইটে উঠে এই জার্সিকে অমর করে রাখে।',
    collarStyle: 'crew',
    pattern: 'tiger-stripe',
    palette: {
      primary: '#054E34',
      secondary: '#B91C1C',
      accent: '#F59E0B',
      collar: '#B91C1C',
      trim: '#F59E0B',
      text: '#FFFFFF',
      chestWordmark: 'BANGLADESH',
      swatches: [
        { hex: '#054E34', labelEn: 'Pine Green', labelBn: 'পাইন সবুজ' },
        { hex: '#B91C1C', labelEn: 'Tiger Red', labelBn: 'টাইগার লাল' },
        { hex: '#F59E0B', labelEn: 'Amber Trim', labelBn: 'অ্যাম্বার' },
      ],
    },
    sampleNumber: '2',
    sampleName: 'MASHRAFE',
    heroPlayerIds: ['mashrafe-mortaza', 'tamim-iqbal', 'shakib-al-hasan'],
    heroNamesEn: ['Mashrafe Mortaza', 'Tamim Iqbal', 'Shakib Al Hasan'],
    heroNamesBn: ['মাশরাফি মুর্তজা', 'তামিম ইকবাল', 'সাকিব আল হাসান'],
    matchId: '2007-wc-india',
    matchLabelEn: '2007 WC vs India Scorecard',
    matchLabelBn: '২০০৭ বিশ্বকাপ ভারত ম্যাচ স্কোরকার্ড',
    signatureMomentEn: 'Port of Spain triumph sends Bangladesh into Super 8s.',
    signatureMomentBn: 'পোর্ট অব স্পেনে ভারতকে হারিয়ে প্রথমবার সুপার এইট।',
  },
  {
    id: '2015-wc-adelaide',
    year: 2015,
    yearBn: '২০১৫',
    category: 'world-cup',
    pollGroup: 'all-time',
    formatLabelEn: 'ODI World Cup',
    formatLabelBn: 'ওয়ানডে বিশ্বকাপ',
    titleEn: '2015 World Cup Quarter-Final Red-Green',
    titleBn: '২০১৫ বিশ্বকাপ কোয়ার্টার-ফাইনাল জার্সি',
    tournamentEn: 'ICC Cricket World Cup · Australia & NZ',
    tournamentBn: 'আইসিসি ক্রিকেট বিশ্বকাপ · অস্ট্রেলিয়া ও নিউজিল্যান্ড',
    designerNoteEn:
      'Vibrant bright emerald featuring bold geometric crimson chest panels and athletic shoulder stripes.',
    designerNoteBn:
      'উজ্জ্বল পান্না সবুজের ওপর জ্যামিতিক লাল চেস্ট প্যানেল ও আধুনিক কাঁধের স্ট্রাইপ।',
    storyEn:
      'Worn across Bangladesh’s golden coming-of-age campaign—highlighted by Mahmudullah’s maiden World Cup hundred and Rubel Hossain’s Adelaide roar against England.',
    storyBn:
      'মাহমুদউল্লাহর প্রথম বিশ্বকাপ সেঞ্চুরি ও অ্যাডিলেডে ইংল্যান্ডের বিপক্ষে রুবেলের গর্জনে বাংলাদেশের প্রথম কোয়ার্টার-ফাইনাল অভিযানের জার্সি।',
    collarStyle: 'v-neck',
    pattern: 'geometric-wave',
    palette: {
      primary: '#047857',
      secondary: '#E11D48',
      accent: '#FACC15',
      collar: '#064E3B',
      trim: '#FACC15',
      text: '#FFFFFF',
      chestWordmark: 'BANGLADESH',
      swatches: [
        { hex: '#047857', labelEn: 'Bright Emerald', labelBn: 'উজ্জ্বল পান্না' },
        { hex: '#E11D48', labelEn: 'Signal Crimson', labelBn: 'উজ্জ্বল লাল' },
        { hex: '#FACC15', labelEn: 'Gold Crest', labelBn: 'সোনালি ক্রেস্ট' },
      ],
    },
    sampleNumber: '30',
    sampleName: 'MAHMUDULLAH',
    heroPlayerIds: ['mahmudullah-riyad', 'mushfiqur-rahim'],
    heroNamesEn: ['Mahmudullah Riyad', 'Mushfiqur Rahim'],
    heroNamesBn: ['মাহমুদউল্লাহ রিয়াদ', 'মুশফিকুর রহিম'],
    matchId: '2015-wc-england-adelaide',
    matchLabelEn: '2015 Adelaide vs England Scorecard',
    matchLabelBn: '২০১৫ অ্যাডিলেড ইংল্যান্ড ম্যাচ স্কোরকার্ড',
    signatureMomentEn: 'First World Cup Quarter-Final sealed in Adelaide.',
    signatureMomentBn: 'অ্যাডিলেডে ইংল্যান্ডকে হারিয়ে প্রথম কোয়ার্টার-ফাইনাল।',
  },
  {
    id: '2016-england-test-white',
    year: 2016,
    yearBn: '২০১৬',
    category: 'test',
    pollGroup: 'modern',
    formatLabelEn: 'Test Heritage Whites',
    formatLabelBn: 'টেস্ট হেরিটেজ সাদা',
    titleEn: '2016 Mirpur Test Giant-Killer Whites',
    titleBn: '২০১৬ মিরপুর টেস্ট জয়ের সাদা জার্সি',
    tournamentEn: 'England Tour of Bangladesh · Mirpur',
    tournamentBn: 'ইংল্যান্ডের বাংলাদেশ সফর · মিরপুর',
    designerNoteEn:
      'Clean arctic white engineered with contoured bottle-green side panels and slim crimson collar piping.',
    designerNoteBn:
      'ঝকঝকে সাদার দুই পাশে সবুজ প্যানেল ও কলারে সূক্ষ্ম লাল পাইপিং।',
    storyEn:
      'Forever linked to the electric Sunday evening in Mirpur when Mehedi Hasan Miraz spun out 6 England batters in a single session to claim Bangladesh’s first Test win over England.',
    storyBn:
      'মিরপুরে এক সেশনে ইংল্যান্ডের ১০ উইকেট তুলে নিয়ে ঐতিহাসিক টেস্ট জয়ের দিন মেহেদী হাসান মিরাজ ও সাকিবের গায়ে ছিল এই সাদা জার্সি।',
    collarStyle: 'mandarin',
    pattern: 'side-panels',
    palette: {
      primary: '#F1F5F9',
      secondary: '#065F46',
      accent: '#DC2626',
      collar: '#065F46',
      trim: '#DC2626',
      text: '#065F46',
      chestWordmark: 'BANGLADESH',
      swatches: [
        { hex: '#F1F5F9', labelEn: 'Arctic White', labelBn: 'সাদা' },
        { hex: '#065F46', labelEn: 'Mirpur Green', labelBn: 'মিরপুর সবুজ' },
        { hex: '#DC2626', labelEn: 'Crimson Line', labelBn: 'লাল রেখা' },
      ],
    },
    sampleNumber: '75',
    sampleName: 'SHAKIB',
    heroPlayerIds: ['mehidy-hasan-miraz', 'shakib-al-hasan'],
    heroNamesEn: ['Mehidy Hasan Miraz', 'Shakib Al Hasan'],
    heroNamesBn: ['মেহেদী হাসান মিরাজ', 'সাকিব আল হাসান'],
    signatureMomentEn: '10 wickets in one session to beat England by 108 runs.',
    signatureMomentBn: 'এক সেশনে ১০ উইকেট নিয়ে ইংল্যান্ডকে ১০৮ রানে হারানো।',
  },
  {
    id: '2018-tigresses-asia-cup',
    year: 2018,
    yearBn: '২০১৮',
    category: 'tigresses',
    pollGroup: 'all-time',
    formatLabelEn: "Women's T20I · Asia Cup",
    formatLabelBn: 'নারী টি২০ · এশিয়া কাপ',
    titleEn: '2018 Tigresses Asia Cup Champions',
    titleBn: '২০১৮ বাঘিনী এশিয়া কাপ চ্যাম্পিয়ন',
    tournamentEn: "Women's Asia Cup · Kuala Lumpur",
    tournamentBn: 'নারী এশিয়া কাপ · কুয়ালালামপুর',
    designerNoteEn:
      'Regal emerald matched with a striking crimson chest chevron and golden champion collar accents.',
    designerNoteBn:
      'রাজকীয় পান্না সবুজের বুকে লাল শেভরন ও সোনালি কলার—বাংলাদেশের প্রথম এশিয়া কাপ শিরোপার গর্ব।',
    storyEn:
      'Bangladesh’s first senior international trophy: Salma Khatun’s Tigresses beat India twice in Kuala Lumpur, sealed by Jahanara Alam’s nerveless final-over defense.',
    storyBn:
      'বাংলাদেশের প্রথম সিনিয়র আন্তর্জাতিক ট্রফি—সালমা খাতুনের বাঘিনীরা কুয়ালালামপুরে ভারতকে দুবার হারিয়ে ইতিহাস গড়েছিল এই জার্সিতে।',
    collarStyle: 'v-neck',
    pattern: 'chevron',
    palette: {
      primary: '#046C4E',
      secondary: '#E11D48',
      accent: '#FBBF24',
      collar: '#044E38',
      trim: '#FBBF24',
      text: '#FFFFFF',
      chestWordmark: 'BANGLADESH',
      swatches: [
        { hex: '#046C4E', labelEn: 'Victory Green', labelBn: 'বিজয় সবুজ' },
        { hex: '#E11D48', labelEn: 'Tigress Rose-Red', labelBn: 'বাঘিনী লাল' },
        { hex: '#FBBF24', labelEn: 'Champion Gold', labelBn: 'চ্যাম্পিয়ন সোনালি' },
      ],
    },
    sampleNumber: '9',
    sampleName: 'SALMA',
    heroPlayerIds: ['salma-khatun', 'jahanara-alam', 'rumana-ahmed'],
    heroNamesEn: ['Salma Khatun', 'Jahanara Alam', 'Rumana Ahmed'],
    heroNamesBn: ['সালমা খাতুন', 'জাহানারা আলম', 'রুমানা আহমেদ'],
    matchId: '2018-womens-asia-cup-final',
    matchLabelEn: '2018 Asia Cup Final Scorecard',
    matchLabelBn: '২০১৮ এশিয়া কাপ ফাইনাল স্কোরকার্ড',
    signatureMomentEn: 'First senior Asia Cup title in Bangladesh cricket history.',
    signatureMomentBn: 'বাংলাদেশের ইতিহাসে প্রথম সিনিয়র এশিয়া কাপ শিরোপা।',
    featured: true,
  },
  {
    id: '2019-wc-england',
    year: 2019,
    yearBn: '২০১৯',
    category: 'world-cup',
    pollGroup: 'modern',
    formatLabelEn: 'ODI World Cup',
    formatLabelBn: 'ওয়ানডে বিশ্বকাপ',
    titleEn: '2019 World Cup Crimson-Shoulder',
    titleBn: '২০১৯ বিশ্বকাপ লাল-কাঁধ জার্সি',
    tournamentEn: 'ICC Cricket World Cup · England & Wales',
    tournamentBn: 'আইসিসি ক্রিকেট বিশ্বকাপ · ইংল্যান্ড ও ওয়েলস',
    designerNoteEn:
      'Sharp modern athletic cut with saturated crimson shoulder blocks contrasting a rich royal-green chest.',
    designerNoteBn:
      'আধুনিক অ্যাথলেটিক কাটে গাঢ় সবুজ বুকের ওপর উজ্জ্বল লাল কাঁধের ব্লক—ভক্তদের অন্যতম প্রিয় আধুনিক নকশা।',
    storyEn:
      'The shirt behind Shakib Al Hasan’s legendary all-round World Cup campaign: 606 runs and 11 wickets, including unforgettable wins over South Africa and West Indies.',
    storyBn:
      'সাকিব আল হাসানের অবিস্মরণীয় ৬০৬ রান ও ১১ উইকেটের বিশ্বকাপ কীর্তির সাক্ষী এই জার্সি।',
    collarStyle: 'crew',
    pattern: 'crimson-blocks',
    palette: {
      primary: '#056B3D',
      secondary: '#DC2626',
      accent: '#FACC15',
      collar: '#DC2626',
      trim: '#FFFFFF',
      text: '#FFFFFF',
      chestWordmark: 'BANGLADESH',
      swatches: [
        { hex: '#056B3D', labelEn: 'Royal Green', labelBn: 'রয়্যাল সবুজ' },
        { hex: '#DC2626', labelEn: 'Block Crimson', labelBn: 'গাঢ় লাল' },
        { hex: '#FACC15', labelEn: 'Gold Crest', labelBn: 'সোনালি' },
      ],
    },
    sampleNumber: '75',
    sampleName: 'SHAKIB',
    heroPlayerIds: ['shakib-al-hasan', 'mushfiqur-rahim', 'mustafizur-rahman'],
    heroNamesEn: ['Shakib Al Hasan', 'Mushfiqur Rahim', 'Mustafizur Rahman'],
    heroNamesBn: ['সাকিব আল হাসান', 'মুশফিকুর রহিম', 'মুস্তাফিজুর রহমান'],
    signatureMomentEn: 'Shakib posts 606 runs & 11 wickets in one World Cup.',
    signatureMomentBn: 'এক বিশ্বকাপে সাকিবের ৬০৬ রান ও ১১ উইকেটের বিশ্বরেকর্ড।',
    featured: true,
  },
  {
    id: '2020-u19-wc-champions',
    year: 2020,
    yearBn: '২০২০',
    category: 'u19',
    pollGroup: 'all-time',
    formatLabelEn: 'U19 World Cup Champions',
    formatLabelBn: 'অনূর্ধ্ব-১৯ বিশ্বচ্যাম্পিয়ন',
    titleEn: '2020 Young Tigers World Cup Gold',
    titleBn: '২০২০ যুব বিশ্বচ্যাম্পিয়ন জার্সি',
    tournamentEn: 'ICC U19 World Cup · Potchefstroom',
    tournamentBn: 'আইসিসি অনূর্ধ্ব-১৯ বিশ্বকাপ · পচেফস্ট্রুম',
    designerNoteEn:
      'Radiant emerald starburst rays converging toward the chest crest, electrified by gold collar piping.',
    designerNoteBn:
      'বুকের ক্রেস্টের দিকে ছড়ানো সবুজ-লাল রশ্মি ও সোনালি কলার—বাংলাদেশের প্রথম বিশ্বজয়ের স্মারক।',
    storyEn:
      'Akbar Ali’s unbeaten Young Tigers lifted Bangladesh’s first global ICC World Cup trophy in Potchefstroom, defeating four-time champions India in a gripping final.',
    storyBn:
      'আকবর আলীর অপরাজিত যুব দল পচেফস্ট্রুমে ভারতকে হারিয়ে বাংলাদেশের প্রথম আইসিসি বিশ্বকাপ ট্রফি জিতেছিল এই জার্সিতে।',
    collarStyle: 'crew',
    pattern: 'rays',
    palette: {
      primary: '#047857',
      secondary: '#DC2626',
      accent: '#FACC15',
      collar: '#FACC15',
      trim: '#FACC15',
      text: '#FFFFFF',
      chestWordmark: 'BANGLADESH',
      swatches: [
        { hex: '#047857', labelEn: 'Youth Emerald', labelBn: 'যুব পান্না' },
        { hex: '#DC2626', labelEn: 'Victory Red', labelBn: 'বিজয় লাল' },
        { hex: '#FACC15', labelEn: 'World Cup Gold', labelBn: 'বিশ্বকাপ সোনালি' },
      ],
    },
    sampleNumber: '1',
    sampleName: 'AKBAR',
    heroPlayerIds: ['akbar-ali', 'shoriful-islam', 'towhid-hridoy'],
    heroNamesEn: ['Akbar Ali', 'Shoriful Islam', 'Towhid Hridoy'],
    heroNamesBn: ['আকবর আলী', 'শরিফুল ইসলাম', 'তাওহীদ হৃদয়'],
    matchId: '2020-u19-wc-final',
    matchLabelEn: '2020 U19 WC Final Scorecard',
    matchLabelBn: '২০২০ অনূর্ধ্ব-১৯ ফাইনাল স্কোরকার্ড',
    signatureMomentEn: 'Bangladesh’s first global ICC World Cup trophy.',
    signatureMomentBn: 'বাংলাদেশের প্রথম বৈশ্বিক আইসিসি বিশ্বকাপ শিরোপা।',
    featured: true,
  },
  {
    id: '2022-mount-maunganui-white',
    year: 2022,
    yearBn: '২০২২',
    category: 'test',
    pollGroup: 'modern',
    formatLabelEn: 'Test Heritage Whites',
    formatLabelBn: 'টেস্ট হেরিটেজ সাদা',
    titleEn: '2022 Mount Maunganui Historic Whites',
    titleBn: '২০২২ মাউন্ট মঙ্গানুইয়ের ঐতিহাসিক সাদা',
    tournamentEn: '1st Test vs New Zealand · Bay Oval',
    tournamentBn: 'নিউজিল্যান্ডে প্রথম টেস্ট জয় · বে ওভাল',
    designerNoteEn:
      'Ultra-clean minimalist Test whites highlighted by razor-thin emerald & crimson placket trim.',
    designerNoteBn:
      'মিনিমাল সাদা টেস্ট জার্সির প্ল্যাকেটে সবুজ ও লালের সূক্ষ্ম নকশা—নিউজিল্যান্ডের মাটিতে ঐতিহাসিক জয়ের পোশাক।',
    storyEn:
      'Worn across five unforgettable days at Bay Oval as Bangladesh broke New Zealand’s 17-match home unbeaten streak by 8 wickets—their greatest overseas Test triumph.',
    storyBn:
      'বে ওভালে নিউজিল্যান্ডের টানা ১৭ ম্যাচের অপরাজিত ধারা ভেঙে ৮ উইকেটে জয়ের সাক্ষী এই আধুনিক টেস্ট জার্সি।',
    collarStyle: 'polo',
    pattern: 'piped-white',
    palette: {
      primary: '#FFFFFF',
      secondary: '#065F46',
      accent: '#E11D48',
      collar: '#FFFFFF',
      trim: '#065F46',
      text: '#064E3B',
      chestWordmark: 'BANGLADESH',
      swatches: [
        { hex: '#FFFFFF', labelEn: 'Bay Oval White', labelBn: 'বে ওভাল সাদা' },
        { hex: '#065F46', labelEn: 'Forest Piping', labelBn: 'গাঢ় সবুজ' },
        { hex: '#E11D48', labelEn: 'Crimson Accent', labelBn: 'লাল অ্যাকসেন্ট' },
      ],
    },
    sampleNumber: '99',
    sampleName: 'SHANTO',
    heroPlayerIds: ['najmul-hossain-shanto', 'litton-das'],
    heroNamesEn: ['Najmul Hossain Shanto', 'Litton Das'],
    heroNamesBn: ['নাজমুল হোসেন শান্ত', 'লিটন দাস'],
    matchId: '2022-mount-maunganui-test-nz',
    matchLabelEn: '2022 Bay Oval Test Scorecard',
    matchLabelBn: '২০২২ বে ওভাল টেস্ট স্কোরকার্ড',
    signatureMomentEn: '8-wicket win snaps NZ’s 17-match home unbeaten run.',
    signatureMomentBn: '৮ উইকেটের জয়ে নিউজিল্যান্ডে প্রথম টেস্ট ইতিহাস।',
  },
  {
    id: '2022-tigresses-odi-wc',
    year: 2022,
    yearBn: '২০২২',
    category: 'tigresses',
    pollGroup: 'modern',
    formatLabelEn: "Women's ODI World Cup",
    formatLabelBn: 'নারী ওয়ানডে বিশ্বকাপ',
    titleEn: '2022 Tigresses Maiden WC Sunburst',
    titleBn: '২০২২ বাঘিনী প্রথম ওয়ানডে বিশ্বকাপ',
    tournamentEn: "ICC Women's World Cup · New Zealand",
    tournamentBn: 'নারী ওয়ানডে বিশ্বকাপ · নিউজিল্যান্ড',
    designerNoteEn:
      'Radiating crimson sunburst motif blossoming from the lower hem across deep royal pine green.',
    designerNoteBn:
      'গাঢ় পাইন সবুজের নিচ থেকে উদীয়মান লাল সূর্যরশ্মি—নারী দলের প্রথম ওয়ানডে বিশ্বকাপের প্রতীক।',
    storyEn:
      'Debuting on women’s cricket’s grandest stage, Nigar Sultana’s side claimed Bangladesh’s first Women’s World Cup win by holding off Pakistan in Hamilton.',
    storyBn:
      'হ্যামিল্টনে পাকিস্তানকে ৯ রানে হারিয়ে নারী ওয়ানডে বিশ্বকাপে বাংলাদেশের প্রথম জয় এসেছিল এই জার্সিতে।',
    collarStyle: 'crew',
    pattern: 'sunburst',
    palette: {
      primary: '#055A3B',
      secondary: '#DC2626',
      accent: '#FACC15',
      collar: '#04422C',
      trim: '#FACC15',
      text: '#FFFFFF',
      chestWordmark: 'BANGLADESH',
      swatches: [
        { hex: '#055A3B', labelEn: 'Hamilton Green', labelBn: 'হ্যামিল্টন সবুজ' },
        { hex: '#DC2626', labelEn: 'Sunburst Red', labelBn: 'সূর্য লাল' },
        { hex: '#FACC15', labelEn: 'Crest Gold', labelBn: 'সোনালি ক্রেস্ট' },
      ],
    },
    sampleNumber: '1',
    sampleName: 'NIGAR',
    heroPlayerIds: ['nigar-sultana', 'fargana-hoque', 'rumana-ahmed'],
    heroNamesEn: ['Nigar Sultana', 'Fargana Hoque', 'Rumana Ahmed'],
    heroNamesBn: ['নিগার সুলতানা', 'ফারজানা হক', 'রুমানা আহমেদ'],
    matchId: '2022-womens-wc-pakistan-hamilton',
    matchLabelEn: '2022 Hamilton vs Pakistan Scorecard',
    matchLabelBn: '২০২২ হ্যামিল্টন পাকিস্তান ম্যাচ স্কোরকার্ড',
    signatureMomentEn: 'Historic maiden Women’s ODI World Cup victory.',
    signatureMomentBn: 'নারী ওয়ানডে বিশ্বকাপে প্রথম ঐতিহাসিক জয়।',
  },
  {
    id: '2023-wc-india',
    year: 2023,
    yearBn: '২০২৩',
    category: 'world-cup',
    pollGroup: 'modern',
    formatLabelEn: 'ODI World Cup',
    formatLabelBn: 'ওয়ানডে বিশ্বকাপ',
    titleEn: '2023 World Cup Jamdani Heritage',
    titleBn: '২০২৩ বিশ্বকাপ জামদানি হেরিটেজ',
    tournamentEn: 'ICC Cricket World Cup · India',
    tournamentBn: 'আইসিসি ক্রিকেট বিশ্বকাপ · ভারত',
    designerNoteEn:
      'Deep forest green infused with traditional woven Jamdani diamond lattice bands and fiery red sleeves.',
    designerNoteBn:
      'গাঢ় বনসবুজে বাংলার ঐতিহ্যবাহী জামদানি ডায়মন্ড বুনন ও উজ্জ্বল লাল হাতা—সংস্কৃতি ও ক্রিকেটের অনন্য মেলবন্ধন।',
    storyEn:
      'Celebrated nationwide for blending centuries-old Bangladeshi textile craft directly into modern performance fabric, featuring subtle woven heritage geometry beneath bold red shoulder panels.',
    storyBn:
      'বাংলার শতবর্ষী জামদানি তাঁতশিল্পকে আধুনিক জার্সির নকশায় তুলে ধরায় ক্রিকেটপ্রেমীদের কাছে দারুণ প্রশংসিত এই সংস্করণ।',
    collarStyle: 'v-neck',
    pattern: 'jamdani-panel',
    palette: {
      primary: '#064E3B',
      secondary: '#B91C1C',
      accent: '#F59E0B',
      collar: '#B91C1C',
      trim: '#F59E0B',
      text: '#FFFFFF',
      chestWordmark: 'BANGLADESH',
      swatches: [
        { hex: '#064E3B', labelEn: 'Forest Jamdani', labelBn: 'গাঢ় বনসবুজ' },
        { hex: '#B91C1C', labelEn: 'Woven Crimson', labelBn: 'বুনন লাল' },
        { hex: '#F59E0B', labelEn: 'Zari Gold', labelBn: 'জরি সোনালি' },
      ],
    },
    sampleNumber: '16',
    sampleName: 'LITTON',
    heroPlayerIds: ['litton-das', 'mehidy-hasan-miraz', 'mahmudullah-riyad'],
    heroNamesEn: ['Litton Das', 'Mehidy Hasan Miraz', 'Mahmudullah Riyad'],
    heroNamesBn: ['লিটন দাস', 'মেহেদী হাসান মিরাজ', 'মাহমুদউল্লাহ রিয়াদ'],
    signatureMomentEn: 'Jamdani textile heritage immortalized on World Cup stage.',
    signatureMomentBn: 'বিশ্বকাপের মঞ্চে বাংলার ঐতিহ্যবাহী জামদানি নকশার গৌরব।',
  },
  {
    id: '2024-t20-wc-usa',
    year: 2024,
    yearBn: '২০২৪',
    category: 'world-cup',
    pollGroup: 'modern',
    formatLabelEn: 'T20 World Cup',
    formatLabelBn: 'টি২০ বিশ্বকাপ',
    titleEn: '2024 T20 WC Midnight Emerald',
    titleBn: '২০২৪ টি২০ বিশ্বকাপ মিডনাইট এমারেল্ড',
    tournamentEn: 'ICC T20 World Cup · USA & West Indies',
    tournamentBn: 'আইসিসি টি২০ বিশ্বকাপ · যুক্তরাষ্ট্র ও ওয়েস্ট ইন্ডিজ',
    designerNoteEn:
      'Ultra-dark midnight green paired with glowing red shoulder streaks and sharp gold number typography.',
    designerNoteBn:
      'রাতের গভীর সবুজের সাথে কাঁধে লাল স্ট্রিক ও ঝকঝকে সোনালি নম্বর—আধুনিক টি২০-এর সবচেয়ে স্লিক জার্সি।',
    storyEn:
      'Worn during Bangladesh’s most successful T20 World Cup run (3 wins to reach the Super 8s), anchored by Taskin Ahmed, Mustafizur Rahman, and Rishad’s breakthroughs.',
    storyBn:
      'টি২০ বিশ্বকাপে বাংলাদেশের সেরা সুপার এইট অভিযানে তাসকিন, মুস্তাফিজদের দুর্দান্ত বোলিংয়ের সঙ্গী ছিল এই জার্সি।',
    collarStyle: 'crew',
    pattern: 'modern-stripes',
    palette: {
      primary: '#053B2C',
      secondary: '#DC2626',
      accent: '#FACC15',
      collar: '#042A20',
      trim: '#DC2626',
      text: '#FFFFFF',
      chestWordmark: 'BANGLADESH',
      swatches: [
        { hex: '#053B2C', labelEn: 'Midnight Green', labelBn: 'মিডনাইট সবুজ' },
        { hex: '#DC2626', labelEn: 'Electric Red', labelBn: 'উজ্জ্বল লাল' },
        { hex: '#FACC15', labelEn: 'T20 Gold', labelBn: 'টি২০ সোনালি' },
      ],
    },
    sampleNumber: '3',
    sampleName: 'TASKIN',
    heroPlayerIds: ['taskin-ahmed', 'mustafizur-rahman', 'tanzid-hasan'],
    heroNamesEn: ['Taskin Ahmed', 'Mustafizur Rahman', 'Tanzid Hasan'],
    heroNamesBn: ['তাসকিন আহমেদ', 'মুস্তাফিজুর রহমান', 'তানজিদ হাসান'],
    signatureMomentEn: 'Record 3 wins propel Bangladesh into Super 8s.',
    signatureMomentBn: 'রেকর্ড ৩ জয়ে টি২০ বিশ্বকাপের সুপার এইটে বাংলাদেশ।',
  },
  {
    id: '2024-tigresses-t20-wc',
    year: 2024,
    yearBn: '২০২৪',
    category: 'tigresses',
    pollGroup: 'modern',
    formatLabelEn: "Women's T20 World Cup",
    formatLabelBn: 'নারী টি২০ বিশ্বকাপ',
    titleEn: '2024 Tigresses Jamdani Wave',
    titleBn: '২০২৪ বাঘিনী জামদানি ওয়েভ',
    tournamentEn: "ICC Women's T20 World Cup · UAE",
    tournamentBn: 'নারী টি২০ বিশ্বকাপ · আমিরাত',
    designerNoteEn:
      'Deep pine green crowned with sweeping Jamdani-textured crimson shoulder waves and amber piping.',
    designerNoteBn:
      'গভীর সবুজে কাঁধ জুড়ে জামদানি ছোঁয়ার লাল ঢেউ ও সোনালি পাইপিং।',
    storyEn:
      'Bangladesh ended a 10-year Women’s T20 World Cup win drought in Sharjah as Nigar Sultana’s Tigresses defeated Scotland to open their campaign.',
    storyBn:
      'শারজাহয় স্কটল্যান্ডকে হারিয়ে নারী টি২০ বিশ্বকাপে ১০ বছরের জয়ের খরা কাটিয়েছিল বাঘিনীরা এই জার্সি পরেই।',
    collarStyle: 'v-neck',
    pattern: 'jamdani-shoulder',
    palette: {
      primary: '#054E38',
      secondary: '#BE123C',
      accent: '#F59E0B',
      collar: '#BE123C',
      trim: '#F59E0B',
      text: '#FFFFFF',
      chestWordmark: 'BANGLADESH',
      swatches: [
        { hex: '#054E38', labelEn: 'Deep Pine', labelBn: 'গভীর পাইন' },
        { hex: '#BE123C', labelEn: 'Ruby Wave', labelBn: 'রুবি লাল' },
        { hex: '#F59E0B', labelEn: 'Amber Trim', labelBn: 'অ্যাম্বার' },
      ],
    },
    sampleNumber: '17',
    sampleName: 'MARUFA',
    heroPlayerIds: ['marufa-akter', 'nigar-sultana'],
    heroNamesEn: ['Marufa Akter', 'Nigar Sultana'],
    heroNamesBn: ['মারুফা আক্তার', 'নিগার সুলতানা'],
    signatureMomentEn: 'Snapped 10-year Women’s T20 WC win drought in Sharjah.',
    signatureMomentBn: 'শারজাহয় ১০ বছর পর নারী টি২০ বিশ্বকাপে জয়ের স্বাদ।',
  },
  {
    id: '2024-u19-asia-cup-defend',
    year: 2024,
    yearBn: '২০২৪',
    category: 'u19',
    pollGroup: 'modern',
    formatLabelEn: 'U19 Asia Cup Champions',
    formatLabelBn: 'অনূর্ধ্ব-১৯ এশিয়া কাপ চ্যাম্পিয়ন',
    titleEn: '2024 Back-to-Back U19 Asia Cup',
    titleBn: '২০২৪ টানা দ্বিতীয় যুব এশিয়া কাপ',
    tournamentEn: 'ACC U19 Asia Cup · Dubai',
    tournamentBn: 'এসিসি অনূর্ধ্ব-১৯ এশিয়া কাপ · দুবাই',
    designerNoteEn:
      'Sharp racing-green body sliced cleanly by a bold crimson diagonal slash and championship gold neck tape.',
    designerNoteBn:
      'তীক্ষ্ণ রেসিং-সবুজের ওপর লাল ডায়াগোনাল স্ল্যাশ আর সোনালি কলার টেপ—টানা দুই যুব এশিয়া কাপ জয়ের গর্ব।',
    storyEn:
      'The new generation of Young Tigers proved Bangladesh’s youth dynasty is here to stay, defending their U19 Asia Cup crown in Dubai against India.',
    storyBn:
      'দুবাইয়ে ভারতকে হারিয়ে টানা দ্বিতীয়বার অনূর্ধ্ব-১৯ এশিয়া কাপ জিতে নতুন প্রজন্মের শক্তির জানান দেয় এই জার্সি।',
    collarStyle: 'mandarin',
    pattern: 'diagonal-slash',
    palette: {
      primary: '#066642',
      secondary: '#E11D48',
      accent: '#FACC15',
      collar: '#04472D',
      trim: '#FACC15',
      text: '#FFFFFF',
      chestWordmark: 'BANGLADESH',
      swatches: [
        { hex: '#066642', labelEn: 'Racing Green', labelBn: 'রেসিং সবুজ' },
        { hex: '#E11D48', labelEn: 'Slash Crimson', labelBn: 'লাল স্ল্যাশ' },
        { hex: '#FACC15', labelEn: 'Title Gold', labelBn: 'শিরোপা সোনালি' },
      ],
    },
    sampleNumber: '19',
    sampleName: 'TIGERS U19',
    heroPlayerIds: ['akbar-ali', 'shoriful-islam'],
    heroNamesEn: ['Akbar Ali (2020 inspiration)', 'Shoriful Islam (2020 inspiration)'],
    heroNamesBn: ['আকবর আলী (যুব অনুপ্রেরণা)', 'শরিফুল ইসলাম (যুব অনুপ্রেরণা)'],
    signatureMomentEn: 'Back-to-back ACC U19 Asia Cup crowns (2023 & 2024).',
    signatureMomentBn: 'টানা দুবার (২০২৩ ও ২০২৪) যুব এশিয়া কাপ শিরোপা জয়।',
  },
];

export const JERSEY_BY_ID = new Map(JERSEY_ENTRIES.map((j) => [j.id, j]));

export const ALL_TIME_JERSEY_NOMINEES = JERSEY_ENTRIES.filter((j) => j.pollGroup === 'all-time');
export const MODERN_JERSEY_NOMINEES = JERSEY_ENTRIES.filter((j) => j.pollGroup === 'modern');
