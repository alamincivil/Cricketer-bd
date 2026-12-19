export type DebateCategory =
  | 'era-battles'
  | 'player-duels'
  | 'greatest-wins'
  | 'tigresses';

export interface DebateSide {
  nameEn: string;
  nameBn: string;
  taglineEn: string;
  taglineBn: string;
  keyMetricLabelEn: string;
  keyMetricLabelBn: string;
  keyMetricValueEn: string;
  keyMetricValueBn: string;
  casePointsEn: string[];
  casePointsBn: string[];
  /** Verified players.json IDs representing this side (first portrait used on PNG Verdict Card) */
  playerIds: string[];
  division: 'men' | 'women';
}

export interface CricketDebate {
  id: string;
  category: DebateCategory;
  titleEn: string;
  titleBn: string;
  questionEn: string;
  questionBn: string;
  featured?: boolean;
  sideA: DebateSide;
  sideB: DebateSide;
  /** Optional deep link to Compare or Historic Matches for deeper proof */
  exploreLink?: {
    to: string;
    labelEn: string;
    labelBn: string;
  };
}

export const DEBATE_CATEGORY_META: Record<
  DebateCategory,
  { labelEn: string; labelBn: string }
> = {
  'era-battles': { labelEn: 'Era Battles', labelBn: 'যুগের লড়াই' },
  'player-duels': { labelEn: 'Player Duels', labelBn: 'তারকা বনাম তারকা' },
  'greatest-wins': { labelEn: 'Greatest Wins', labelBn: 'সেরা ঐতিহাসিক জয়' },
  tigresses: { labelEn: 'Tigresses Debates', labelBn: 'নারী টাইগ্রেস বিতর্ক' },
};

export const CRICKET_DEBATES: CricketDebate[] = [
  {
    id: 'era-2007-vs-2015-wc',
    category: 'era-battles',
    featured: true,
    titleEn: '2007 World Cup Giant-Killers vs 2015 Quarter-Finalists',
    titleBn: '২০০৭ বিশ্বকাপ জায়ান্ট-কিলার্স বনাম ২০১৫ কোয়ার্টার-ফাইনালিস্ট',
    questionEn: 'Which Bangladesh ODI World Cup squad delivered the bigger cultural breakthrough?',
    questionBn: 'বাংলাদেশের কোন বিশ্বকাপ দল দেশের ক্রিকেটে সবচেয়ে বড় মাইলফলক গড়েছিল?',
    sideA: {
      nameEn: '2007 Caribbean Giant-Killers',
      nameBn: '২০০৭ ক্যারিবিয়ান জায়ান্ট-কিলার্স',
      taglineEn: 'Led by Habibul Bashar · Beat India & South Africa',
      taglineBn: 'অধিনায়ক হাবিবুল বাশার · ভারত ও দক্ষিণ আফ্রিকাকে হারানো দল',
      keyMetricLabelEn: 'Landmark Scalps',
      keyMetricLabelBn: 'ঐতিহাসিক জয়',
      keyMetricValueEn: 'IND & SA',
      keyMetricValueBn: 'ভারত ও দ.আফ্রিকা',
      casePointsEn: [
        'Knocked India out in Port of Spain and toppled #1-ranked South Africa in the Super 8s.',
        'Launched the golden trio of Tamim Iqbal, Shakib Al Hasan, and Mushfiqur Rahim on the world stage.',
        'Proved Bangladesh could defeat full-strength world heavyweights in ICC knockout-pressure fixtures.',
      ],
      casePointsBn: [
        'পোর্ট অব স্পেনে ভারতকে বিদায় এবং সুপার এইটে শীর্ষ দল দক্ষিণ আফ্রিকাকে হারানো।',
        'বিশ্বমঞ্চে তামিম ইকবাল, সাকিব আল হাসান ও মুশফিকুর রহিমের সোনালি যুগের সূচনা।',
        'আইসিসি আসরে বিশ্বসেরা দলগুলোকে হারানোর আত্মবিশ্বাস এনে দিয়েছিল।',
      ],
      playerIds: ['habibul-bashar', 'mashrafe-mortaza', 'shakib-al-hasan'],
      division: 'men',
    },
    sideB: {
      nameEn: '2015 Adelaide Quarter-Finalists',
      nameBn: '২০১৫ অ্যাডিলেড কোয়ার্টার-ফাইনালিস্ট',
      taglineEn: 'Led by Mashrafe Mortaza · Eliminated England',
      taglineBn: 'অধিনায়ক মাশরাফি মর্তুজা · ইংল্যান্ডকে বিদায় করা দল',
      keyMetricLabelEn: 'World Cup Finish',
      keyMetricLabelBn: 'বিশ্বকাপ অর্জন',
      keyMetricValueEn: 'Quarter-Final',
      keyMetricValueBn: 'কোয়ার্টার-ফাইনাল',
      casePointsEn: [
        'Reached Bangladesh’s first-ever ICC Cricket World Cup knockout quarter-final on Australian soil.',
        'Mahmudullah Riyad struck back-to-back World Cup centuries against England and New Zealand.',
        'Ignited Bangladesh’s legendary 2015–16 home ODI streak defeating Pakistan, India, and South Africa.',
      ],
      casePointsBn: [
        'অস্ট্রেলিয়ার মাটিতে প্রথমবারের মতো ওয়ানডে বিশ্বকাপের কোয়ার্টার-ফাইনালে ওঠা।',
        'ইংল্যান্ড ও নিউজিল্যান্ডের বিপক্ষে মাহমুদউল্লাহ রিয়াদের টানা দুই বিশ্বকাপ সেঞ্চুরি।',
        'এরপরই ঘরের মাঠে পাকিস্তান, ভারত ও দক্ষিণ আফ্রিকাকে সিরিজ হারানোর সোনালি ধারা শুরু।',
      ],
      playerIds: ['mahmudullah-riyad', 'rubel-hossain', 'mashrafe-mortaza'],
      division: 'men',
    },
    exploreLink: {
      to: '/tournaments',
      labelEn: 'Explore World Cup Campaigns',
      labelBn: 'বিশ্বকাপ ইতিহাস দেখুন',
    },
  },
  {
    id: 'duel-tamim-vs-mushfiq-batter',
    category: 'player-duels',
    featured: true,
    titleEn: 'Greatest Bangladesh Batter: Tamim Iqbal vs Mushfiqur Rahim',
    titleBn: 'বাংলাদেশের সেরা ব্যাটসম্যান: তামিম ইকবাল বনাম মুশফিকুর রহিম',
    questionEn: 'Who holds the crown as Bangladesh’s greatest all-format batter of all time?',
    questionBn: 'তিন ফরম্যাট মিলিয়ে বাংলাদেশের ইতিহাসের সেরা ব্যাটসম্যান কে?',
    sideA: {
      nameEn: 'Tamim Iqbal',
      nameBn: 'তামিম ইকবাল',
      taglineEn: 'All-time ODI runs leader & fearless opener',
      taglineBn: 'ওয়ানডেতে সর্বোচ্চ রানসংগ্রাহক ও নির্ভীক ওপেনার',
      keyMetricLabelEn: 'International Runs',
      keyMetricLabelBn: 'আন্তর্জাতিক রান',
      keyMetricValueEn: '15,192 Runs',
      keyMetricValueBn: '১৫,১৯২ রান',
      casePointsEn: [
        '25 international centuries—more than any other Bangladesh batter—including twin tons at Lord’s & Old Trafford.',
        'Faced the hardest new ball across all three formats for 16 years as Bangladesh’s tone-setting opener.',
        'Only Bangladesh batter with centuries in Test, ODI, and T20I cricket, plus 8,357 ODI runs.',
      ],
      casePointsBn: [
        'বাংলাদেশের সর্বোচ্চ ২৫টি আন্তর্জাতিক সেঞ্চুরি—লর্ডস ও ওল্ড ট্র্যাফোর্ডে অবিস্মরণীয় শতকসহ।',
        'টানা ১৬ বছর তিন ফরম্যাটে নতুন বল সামলে দলের ইনিংস গড়ে দিয়েছেন।',
        'বাংলাদেশের প্রথম ব্যাটসম্যান হিসেবে টেস্ট, ওয়ানডে ও টি-টোয়েন্টি তিন ফরম্যাটেই সেঞ্চুরি।',
      ],
      playerIds: ['tamim-iqbal'],
      division: 'men',
    },
    sideB: {
      nameEn: 'Mushfiqur Rahim',
      nameBn: 'মুশফিকুর রহিম',
      taglineEn: 'Mr. Dependable · 3 Test double centuries',
      taglineBn: 'মিস্টার ডিপেন্ডেবল · ৩টি টেস্ট ডাবল সেঞ্চুরি',
      keyMetricLabelEn: 'Test Double Tons',
      keyMetricLabelBn: 'টেস্ট ডাবল শতক',
      keyMetricValueEn: '3 × 200s',
      keyMetricValueBn: '৩টি ডাবল সেঞ্চুরি',
      casePointsEn: [
        'Only wicketkeeper-batter in Test history with three Test double centuries (200, 219*, 203*).',
        'Bangladesh’s all-time Test runs leader and anchor of historic wins in Mirpur, Colombo, and Rawalpindi.',
        'Unmatched longevity, fitness, and match-winning temperament in pressure chases across two decades.',
      ],
      casePointsBn: [
        'টেস্ট ইতিহাসের একমাত্র উইকেটরক্ষক-ব্যাটার হিসেবে তিনটি ডাবল সেঞ্চুরি (২০০, ২১৯*, ২০৩*)।',
        'টেস্টে বাংলাদেশের সর্বোচ্চ রানসংগ্রাহক—মিরপুর, কলম্বো ও রাওয়ালপিন্ডির ঐতিহাসিক জয়ের নায়ক।',
        'দুই দশক ধরে অবিশ্বাস্য ধারাবাহিকতা, ফিটনেস ও চাপের মুহূর্তে ম্যাচ জেতানো ইনিংস।',
      ],
      playerIds: ['mushfiqur-rahim'],
      division: 'men',
    },
    exploreLink: {
      to: '/compare?a=tamim-iqbal&b=mushfiqur-rahim',
      labelEn: 'Compare Full Stats Side-by-Side',
      labelBn: 'পূর্ণ পরিসংখ্যান তুলনা করুন',
    },
  },
  {
    id: 'win-2005-cardiff-vs-2024-rawalpindi',
    category: 'greatest-wins',
    featured: true,
    titleEn: 'Greatest Triumph: 2005 Cardiff Miracle vs 2024 Rawalpindi Sweep',
    titleBn: 'সেরা ঐতিহাসিক জয়: ২০০৫ কার্ডিফ রূপকথা বনাম ২০২৪ রাওয়ালপিন্ডি হোয়াইটওয়াশ',
    questionEn: 'Which single Bangladesh victory stands tallest in cricket history?',
    questionBn: 'বাংলাদেশ ক্রিকেটের ইতিহাসে কোন জয়টি সবার ওপরে থাকবে?',
    sideA: {
      nameEn: '2005 Cardiff vs Australia',
      nameBn: '২০০৫ কার্ডিফে অস্ট্রেলিয়া বধ',
      taglineEn: 'Ashraful’s 100 · Beat the invincible world champions',
      taglineBn: 'আশরাফুলের সেঞ্চুরি · অপরাজেয় বিশ্বচ্যাম্পিয়নদের হারানো',
      keyMetricLabelEn: 'Result Margin',
      keyMetricLabelBn: 'ম্যাচের ফল',
      keyMetricValueEn: 'Won by 5 Wkts',
      keyMetricValueBn: '৫ উইকেটে জয়',
      casePointsEn: [
        'Defeated Ricky Ponting’s all-time great Australia ODI juggernaut on English soil.',
        'Mohammad Ashraful’s 100 and Aftab Ahmed’s final-over six remain etched in every fan’s memory.',
        'Called one of the greatest shocks in international cricket history worldwide.',
      ],
      casePointsBn: [
        'ইংল্যান্ডের মাটিতে রিকি পন্টিংয়ের অপরাজেয় বিশ্বচ্যাম্পিয়ন অস্ট্রেলিয়াকে হারানো।',
        'মোহাম্মদ আশরাফুলের শতক ও শেষ ওভারে আফতাব আহমেদের ছক্কা আজও অমলিন।',
        'আন্তর্জাতিক ক্রিকেটের ইতিহাসে অন্যতম সেরা অঘটন হিসেবে বিশ্বজুড়ে স্বীকৃত।',
      ],
      playerIds: ['habibul-bashar', 'mashrafe-mortaza'],
      division: 'men',
    },
    sideB: {
      nameEn: '2024 Rawalpindi 2–0 Test Sweep',
      nameBn: '২০২৪ রাওয়ালপিন্ডি ২–০ টেস্ট জয়',
      taglineEn: 'First-ever Test series whitewash in Pakistan',
      taglineBn: 'পাকিস্তানের মাটিতে প্রথম টেস্ট সিরিজ হোয়াইটওয়াশ',
      keyMetricLabelEn: 'Series Verdict',
      keyMetricLabelBn: 'সিরিজের ফল',
      keyMetricValueEn: '2–0 Whitewash',
      keyMetricValueBn: '২–০ হোয়াইটওয়াশ',
      casePointsEn: [
        'Outplayed Pakistan across ten complete days of five-day Test cricket in their own backyard.',
        'Recovered from 26/6 in the 2nd Test via Litton Das & Mehidy Miraz before pacers took all 10 wickets.',
        'Proved modern Bangladesh can dominate away Test cricket on pace, grit, and all-round depth.',
      ],
      casePointsBn: [
        'পাকিস্তানের মাটিতে টানা ১০ দিন দাপট দেখিয়ে ঐতিহাসিক টেস্ট সিরিজ জয়।',
        'দ্বিতীয় টেস্টে ২৬/৬ থেকে লিটন ও মিরাজের পাল্টা লড়াই এবং পেসারদের ১০ উইকেট শিকার।',
        'বিদেশের মাটিতে আধুনিক বাংলাদেশের টেস্ট সামর্থ্যের সবচেয়ে বড় প্রমাণ।',
      ],
      playerIds: ['najmul-hossain-shanto', 'mehidy-hasan-miraz', 'nahid-rana'],
      division: 'men',
    },
    exploreLink: {
      to: '/matches',
      labelEn: 'Open Historic Scorecards Vault',
      labelBn: 'ঐতিহাসিক স্কোরকার্ড দেখুন',
    },
  },
  {
    id: 'tigresses-2018-asia-cup-vs-2022-wc-pak',
    category: 'tigresses',
    featured: true,
    titleEn: 'Greatest Tigresses Moment: 2018 Asia Cup Trophy vs 2022 World Cup Win',
    titleBn: 'নারী টাইগ্রেসদের সেরা মুহূর্ত: ২০১৮ এশিয়া কাপ জয় বনাম ২০২২ বিশ্বকাপে প্রথম জয়',
    questionEn: 'Which milestone defined the rise of Bangladesh Women’s cricket?',
    questionBn: 'বাংলাদেশ নারী ক্রিকেটের উত্থানে কোন অর্জনটি সবচেয়ে তাৎপর্যপূর্ণ?',
    sideA: {
      nameEn: '2018 Women’s Asia Cup Champions',
      nameBn: '২০১৮ নারী এশিয়া কাপ চ্যাম্পিয়ন',
      taglineEn: 'Beat 6-time champions India twice in Kuala Lumpur',
      taglineBn: 'কুয়ালালামপুরে ৬ বারের চ্যাম্পিয়ন ভারতকে দুবার হারিয়ে শিরোপা',
      keyMetricLabelEn: 'Historic First',
      keyMetricLabelBn: 'ঐতিহাসিক অর্জন',
      keyMetricValueEn: '1st Major Trophy',
      keyMetricValueBn: 'প্রথম বড় শিরোপা',
      casePointsEn: [
        'Delivered Bangladesh senior cricket’s first-ever major multi-nation continental championship trophy.',
        'Defeated heavyweights India twice—including a nerve-shredding final-ball thriller at Kinrara Oval.',
        'Rumana Ahmed’s all-round brilliance and Jahanara Alam’s last-ball winning run inspired a generation.',
      ],
      casePointsBn: [
        'বাংলাদেশের সিনিয়র ক্রিকেটে প্রথম বড় বহুজাতিক মহাদেশীয় শিরোপা অর্জন।',
        'কিনরারা ওভালে শেষ বলের রোমাঞ্চে ভারতকে হারিয়ে চ্যাম্পিয়ন—আসরে ভারতকে দুবার পরাজিত।',
        'রুমানা আহমেদের অলরাউন্ড নৈপুণ্য ও জাহানারা আলমের জয়সূচক রান নতুন প্রজন্মকে অনুপ্রাণিত করে।',
      ],
      playerIds: ['salma-khatun', 'rumana-ahmed', 'jahanara-alam'],
      division: 'women',
    },
    sideB: {
      nameEn: '2022 ODI World Cup Maiden Win',
      nameBn: '২০২২ ওয়ানডে বিশ্বকাপে ঐতিহাসিক প্রথম জয়',
      taglineEn: 'Defeated Pakistan by 9 runs in Hamilton',
      taglineBn: 'হ্যামিল্টনে পাকিস্তানকে ৯ রানে হারিয়ে বিশ্বকাপ জয়',
      keyMetricLabelEn: 'World Stage',
      keyMetricLabelBn: 'বিশ্বমঞ্চের ফল',
      keyMetricValueEn: 'Won by 9 Runs',
      keyMetricValueBn: '৯ রানে জয়',
      casePointsEn: [
        'Bangladesh Women’s first-ever ICC 50-over World Cup victory in their debut tournament.',
        'Fargana Hoque’s composed 71 and Fahima Khatun’s match-turning 3/38 stunned Pakistan.',
        'Put the Tigresses firmly on the global 50-over map in challenging New Zealand conditions.',
      ],
      casePointsBn: [
        'অভিষেক ওয়ানডে বিশ্বকাপেই বাংলাদেশের প্রথম আইসিসি ৫০ ওভারের বিশ্বকাপ জয়।',
        'ফারজানা হকের ধৈর্যশীল ৭১ রান ও ফাহিমা খাতুনের ৩/৩৮ বোলিংয়ে পাকিস্তান বধ।',
        'নিউজিল্যান্ডের কঠিন কন্ডিশনে বিশ্বমঞ্চে টাইগ্রেসদের সক্ষমতা প্রমাণ।',
      ],
      playerIds: ['nigar-sultana', 'fargana-hoque', 'fahima-khatun'],
      division: 'women',
    },
    exploreLink: {
      to: '/matches',
      labelEn: 'Relive Tigresses Scorecards',
      labelBn: 'নারী দলের স্কোরকার্ড দেখুন',
    },
  },
  {
    id: 'duel-mashrafe-vs-shakib-captain',
    category: 'player-duels',
    titleEn: 'Greatest Bangladesh Captain: Mashrafe Bin Mortaza vs Shakib Al Hasan',
    titleBn: 'সেরা অধিনায়ক: মাশরাফি বিন মর্তুজা বনাম সাকিব আল হাসান',
    questionEn: 'Who was the most transformative captain in Bangladesh national team history?',
    questionBn: 'বাংলাদেশ জাতীয় দলের ইতিহাসে সবচেয়ে প্রভাবশালী অধিনায়ক কে?',
    sideA: {
      nameEn: 'Mashrafe Bin Mortaza',
      nameBn: 'মাশরাফি বিন মর্তুজা',
      taglineEn: 'The Narail Express · 50 ODI wins as skipper',
      taglineBn: 'নড়াইল এক্সপ্রেস · অধিনায়ক হিসেবে ৫০ ওয়ানডে জয়',
      keyMetricLabelEn: 'ODI Win Rate',
      keyMetricLabelBn: 'ওয়ানডে জয়ের হার',
      keyMetricValueEn: '56.8% (50 Wins)',
      keyMetricValueBn: '৫৬.৮% (৫০ জয়)',
      casePointsEn: [
        'Highest ODI win count (50) and win percentage among all long-serving Bangladesh captains.',
        'Transformed dressing-room belief—guiding Bangladesh to the 2015 WC QF, 2017 CT SF, and 2018 Asia Cup Final.',
        'Played through multiple knee surgeries to lead from the front with unmatched emotional leadership.',
      ],
      casePointsBn: [
        'বাংলাদেশের ইতিহাসে অধিনায়ক হিসেবে সর্বোচ্চ ৫০টি ওয়ানডে জয় ও সেরা জয়ের হার।',
        'ড্রেসিংরুমের মানসিকতা বদলে ২০১৫ বিশ্বকাপ কোয়ার্টার-ফাইনাল ও ২০১৭ চ্যাম্পিয়ন্স ট্রফি সেমিফাইনালে নেতৃত্ব।',
        'অসংখ্য চোট জয় করে সামনে থেকে দলকে অনুপ্রাণিত করা অনন্য নেতৃত্ব।',
      ],
      playerIds: ['mashrafe-mortaza'],
      division: 'men',
    },
    sideB: {
      nameEn: 'Shakib Al Hasan',
      nameBn: 'সাকিব আল হাসান',
      taglineEn: 'Tactical genius across Test, ODI & T20I',
      taglineBn: 'তিন ফরম্যাটেই কৌশলী ও সাহসী নেতৃত্ব',
      keyMetricLabelEn: 'All-Format Caps Led',
      keyMetricLabelBn: 'অধিনায়কত্ব ম্যাচ',
      keyMetricValueEn: '120 Intl Matches',
      keyMetricValueBn: '১২০ আন্তর্জাতিক ম্যাচ',
      casePointsEn: [
        'Led Bangladesh across all three formats—including the 2009 West Indies Test sweep and 2010 NZ 4–0 BanglaWash.',
        'Sharpest tactical reader of match-ups, bowling changes, and game states in Bangladesh history.',
        'Balanced the burden of captaincy while simultaneously reigning as the ICC #1 all-rounder in the world.',
      ],
      casePointsBn: [
        'তিন ফরম্যাটেই নেতৃত্ব—২০০৯ ওয়েস্ট ইন্ডিজ টেস্ট জয় ও ২০১০ নিউজিল্যান্ডকে ৪–০ বাংলাওয়াশ।',
        'মাঠে ফিল্ডিং সাজানো, বোলিং পরিবর্তন ও কৌশলগত সিদ্ধান্তে বাংলাদেশের সেরা মস্তিষ্ক।',
        'বিশ্বসেরা অলরাউন্ডারের পারফরম্যান্স ধরে রেখেই দলের নেতৃত্ব সামলেছেন।',
      ],
      playerIds: ['shakib-al-hasan'],
      division: 'men',
    },
    exploreLink: {
      to: '/captains',
      labelEn: 'Inspect All Captains Ledger',
      labelBn: 'সব অধিনায়কের রেকর্ড দেখুন',
    },
  },
  {
    id: 'duel-mustafizur-vs-taskin-pacer',
    category: 'player-duels',
    titleEn: 'Most Lethal Modern Pacer: Mustafizur Rahman vs Taskin Ahmed',
    titleBn: 'আধুনিক যুগের সেরা পেসার: মুস্তাফিজুর রহমান বনাম তাসকিন আহমেদ',
    questionEn: 'If you need one fast bowler at the peak of his powers for Bangladesh, who gets the ball?',
    questionBn: 'সেরা ছন্দে থাকা একজন পেসারকে বেছে নিতে হলে কাকে বল তুলে দেবেন?',
    sideA: {
      nameEn: 'Mustafizur Rahman',
      nameBn: 'মুস্তাফিজুর রহমান',
      taglineEn: 'The Fizz · Master of cutters & death overs',
      taglineBn: 'দ্য ফিজ · কাটার মাস্টার ও ডেথ ওভার বিশেষজ্ঞ',
      keyMetricLabelEn: 'White-Ball Wickets',
      keyMetricLabelBn: 'সাদা বলের উইকেট',
      keyMetricValueEn: '300+ Wickets',
      keyMetricValueBn: '৩০০+ উইকেট',
      casePointsEn: [
        'Announced himself with 13 wickets in his debut 3-match ODI series against India—a world record.',
        'Bangladesh’s highest T20I wicket-taker among pacers and lethal IPL/global franchise death bowler.',
        'Deceptive slower-ball cutters routinely choke opposition chases on Mirpur and Asian decks.',
      ],
      casePointsBn: [
        'ভারতের বিপক্ষে অভিষেক ৩ ম্যাচের ওয়ানডে সিরিজে বিশ্বরেকর্ড ১৩ উইকেট নিয়ে ঝড়।',
        'টি-টোয়েন্টিতে বাংলাদেশের অন্যতম সেরা পেসার ও বিশ্বজুড়ে ফ্র্যাঞ্চাইজি ক্রিকেটে সমাদৃত।',
        'ডেথ ওভারে কাটার ও স্লোয়ারে প্রতিপক্ষের রান আটকে ম্যাচ জেতানোর জাদুকর।',
      ],
      playerIds: ['mustafizur-rahman'],
      division: 'men',
    },
    sideB: {
      nameEn: 'Taskin Ahmed',
      nameBn: 'তাসকিন আহমেদ',
      taglineEn: 'Express pace leader across Test, ODI & T20I',
      taglineBn: 'তিন ফরম্যাটেই গতি ও আক্রমণের নেতা',
      keyMetricLabelEn: 'All-Format Role',
      keyMetricLabelBn: 'তিন ফরম্যাটে অবদান',
      keyMetricValueEn: '145+ km/h Spearhead',
      keyMetricValueBn: '১৪৫+ কিমি/ঘণ্টা পেস',
      casePointsEn: [
        'Transformed into a true all-format spearhead after his inspirational fitness comeback post-2020.',
        'Delivered match-winning spells in South Africa (2022 historic ODI series win) and Test cricket.',
        'Brings genuine hard-length bounce and relentless stamina across all five days and powerplays.',
      ],
      casePointsBn: [
        '২০২০ পরবর্তী অবিশ্বাস্য ফিটনেস প্রত্যাবর্তনের পর তিন ফরম্যাটেই পেস আক্রমণের নেতা।',
        '২০২২ সালে দক্ষিণ আফ্রিকার মাটিতে ঐতিহাসিক ওয়ানডে সিরিজ জয়ের অন্যতম নায়ক।',
        'নতুন বলে গতি, বাউন্স ও লম্বা স্পেলে প্রতিপক্ষের টপ-অর্ডার ভাঙার সামর্থ্য।',
      ],
      playerIds: ['taskin-ahmed'],
      division: 'men',
    },
    exploreLink: {
      to: '/compare?a=mustafizur-rahman&b=taskin-ahmed',
      labelEn: 'Compare Fizz vs Taskin',
      labelBn: 'মুস্তাফিজ বনাম তাসকিন তুলনা',
    },
  },
  {
    id: 'era-2015-odi-surge-vs-2024-test-pack',
    category: 'era-battles',
    titleEn: '2015–16 Home ODI Fortress vs 2024 Away Pace-Test Pack',
    titleBn: '২০১৫–১৬ হোম ওয়ানডে দুর্গ বনাম ২০২৪ অ্যাওয়ে পেস-টেস্ট স্কোয়াড',
    questionEn: 'Which version of Bangladesh cricket felt more unstoppable?',
    questionBn: 'বাংলাদেশ ক্রিকেটের কোন দলটিকে বেশি অপ্রতিরোধ্য মনে হয়েছিল?',
    sideA: {
      nameEn: '2015–16 Home ODI Juggernaut',
      nameBn: '২০১৫–১৬ হোম ওয়ানডে দুর্গ',
      taglineEn: 'Beat Pakistan, India & South Africa back-to-back',
      taglineBn: 'টানা পাকিস্তান, ভারত ও দক্ষিণ আফ্রিকাকে সিরিজ হারানো',
      keyMetricLabelEn: 'Home Streak',
      keyMetricLabelBn: 'হোম সিরিজ জয়',
      keyMetricValueEn: '6 Straight Series',
      keyMetricValueBn: 'টানা ৬ সিরিজ জয়',
      casePointsEn: [
        'Swept Pakistan 3–0, then beat MS Dhoni’s India 2–1 and AB de Villiers’ South Africa 2–1 in 3 months.',
        'Turned Sher-e-Bangla Mirpur into the loudest, most feared ODI fortress in world cricket.',
        'Combined peak Pancha Pandab experience with Mustafizur Rahman and Soumya Sarkar’s fearless youth.',
      ],
      casePointsBn: [
        'পাকিস্তানকে ৩–০ হোয়াইটওয়াশের পর ভারতকে ২–১ ও দক্ষিণ আফ্রিকাকে ২–১ ব্যবধানে সিরিজ জয়।',
        'মিরপুর শেরেবাংলা স্টেডিয়ামকে বিশ্ব ক্রিকেটের সবচেয়ে দুর্ভেদ্য ওয়ানডে দুর্গে পরিণত করেছিল।',
        'পঞ্চপাণ্ডবের অভিজ্ঞতার সাথে মুস্তাফিজ-সৌম্যদের তারুণ্যের দারুণ সমন্বয়।',
      ],
      playerIds: ['tamim-iqbal', 'shakib-al-hasan', 'mustafizur-rahman'],
      division: 'men',
    },
    sideB: {
      nameEn: '2024 Pace-Powered Test Squad',
      nameBn: '২০২৪ পেস-সমৃদ্ধ টেস্ট স্কোয়াড',
      taglineEn: 'Rawalpindi 2–0 sweep & 150 km/h bowling unit',
      taglineBn: 'রাওয়ালপিন্ডি ২–০ জয় ও ১৫০ কিমি/ঘণ্টা পেস ইউনিট',
      keyMetricLabelEn: 'Away Test Breakthrough',
      keyMetricLabelBn: 'বিদেশে টেস্ট সাফল্য',
      keyMetricValueEn: '2–0 in Pakistan',
      keyMetricValueBn: 'পাকিস্তানে ২–০ জয়',
      casePointsEn: [
        'First Bangladesh Test era built around genuine express pace (Taskin, Hasan Mahmud, Nahid Rana).',
        'Won Tests away in New Zealand, Pakistan (twice), and the West Indies with lower-order resilience.',
        'Showed Bangladesh no longer relies solely on home turning tracks to take 20 Test wickets.',
      ],
      casePointsBn: [
        'তাসকিন, হাসান মাহমুদ ও নাহিদ রানাদের নিয়ে প্রথমবার সত্যিকারের গতিময় টেস্ট পেস আক্রমণ।',
        'নিউজিল্যান্ড, পাকিস্তান ও ওয়েস্ট ইন্ডিজের মাটিতে ২০ উইকেট নিয়ে টেস্ট জয়।',
        'শুধু ঘরের মাঠের স্পিন নয়, বিদেশের পেসবান্ধব উইকেটেও জয়ের সক্ষমতা প্রমাণ।',
      ],
      playerIds: ['najmul-hossain-shanto', 'mehidy-hasan-miraz', 'nahid-rana'],
      division: 'men',
    },
  },
  {
    id: 'era-1997-icc-trophy-vs-2020-u19-wc',
    category: 'era-battles',
    titleEn: '1997 ICC Trophy Pioneers vs 2020 U19 World Champions',
    titleBn: '১৯৯৭ আইসিসি ট্রফি বীর বনাম ২০২০ অনূর্ধ্ব-১৯ বিশ্বচ্যাম্পিয়ন',
    questionEn: 'Which championship trophy carried greater historic weight for Bangladesh?',
    questionBn: 'বাংলাদেশের ক্রিকেটের জন্য কোন চ্যাম্পিয়ন ট্রফিটির ঐতিহাসিক গুরুত্ব বেশি?',
    sideA: {
      nameEn: '1997 ICC Trophy Champions',
      nameBn: '১৯৯৭ আইসিসি ট্রফি চ্যাম্পিয়ন',
      taglineEn: 'Kuala Lumpur miracle · Unlocked World Cup & Test status',
      taglineBn: 'কুয়ালালামপুর রূপকথা · বিশ্বকাপ ও টেস্ট মর্যাদার দুয়ার খোলা',
      keyMetricLabelEn: 'Legacy Unlocked',
      keyMetricLabelBn: 'ঐতিহাসিক ফল',
      keyMetricValueEn: '1999 WC & Test Era',
      keyMetricValueBn: 'বিশ্বকাপ ও টেস্ট যুগ',
      casePointsEn: [
        'Hasibul Hossain’s final-ball leg-bye against Kenya triggered nationwide celebrations across Bangladesh.',
        'Directly secured Bangladesh’s first ODI World Cup berth (1999) and accelerated Test status (2000).',
        'Turned cricket from a niche urban pastime into Bangladesh’s #1 national passion overnight.',
      ],
      casePointsBn: [
        'কেনিয়ার বিপক্ষে শেষ বলে হাসিবুল হোসেনের রানে পুরো বাংলাদেশ আনন্দে ভেসে গিয়েছিল।',
        '১৯৯৯ বিশ্বকাপে খেলার যোগ্যতা ও ২০০০ সালে টেস্ট মর্যাদা অর্জনের পথ খুলে দেয়।',
        'রাতারাতি ক্রিকেটকে বাংলাদেশের সবচেয়ে জনপ্রিয় জাতীয় আবেগে পরিণত করে।',
      ],
      playerIds: ['akram-khan', 'minhajul-abedin', 'aminul-islam'],
      division: 'men',
    },
    sideB: {
      nameEn: '2020 U19 World Cup Champions',
      nameBn: '২০২০ অনূর্ধ্ব-১৯ বিশ্বচ্যাম্পিয়ন',
      taglineEn: 'Potchefstroom glory · Beat India in an ICC World Final',
      taglineBn: 'পচেফস্ট্রুমে ভারতকে হারিয়ে প্রথম আইসিসি বিশ্বকাপ ট্রফি',
      keyMetricLabelEn: 'ICC Global Title',
      keyMetricLabelBn: 'বিশ্বশিরোপা',
      keyMetricValueEn: 'World Champions',
      keyMetricValueBn: 'বিশ্বচ্যাম্পিয়ন',
      casePointsEn: [
        'Bangladesh’s first-ever ICC World Cup trophy at any level—defeating defending champions India in the final.',
        'Captain Akbar Ali’s ice-cool 43* under pressure became an instant classic of Bangladeshi grit.',
        'Directly graduated Towhid Hridoy, Tanzid Hasan, Shoriful Islam, and Tanzim Sakib to the senior Tigers.',
      ],
      casePointsBn: [
        'যেকোনো পর্যায়ে বাংলাদেশের প্রথম আইসিসি বিশ্বকাপ শিরোপা—ফাইনালে বর্তমান চ্যাম্পিয়ন ভারত বধ।',
        'চাপের মুখে অধিনায়ক আকবর আলীর অপরাজিত ৪৩ রান আজও সাহসের প্রতীক।',
        'এই দল থেকেই তাওহীদ হৃদয়, তানজিদ তামিম, শরিফুল ও তানজিম সাকিবরা জাতীয় দলে উঠে এসেছে।',
      ],
      playerIds: ['akbar-ali', 'towhid-hridoy', 'tanzid-hasan'],
      division: 'men',
    },
  },
  {
    id: 'win-2016-mirpur-eng-vs-2022-mount-maunganui',
    category: 'greatest-wins',
    titleEn: 'Greatest Test Upset: 2016 Mirpur vs England vs 2022 Mount Maunganui',
    titleBn: 'সেরা টেস্ট অঘটন: ২০১৬ মিরপুরে ইংল্যান্ড বধ বনাম ২০২২ মাউন্ট মঙ্গানুই জয়',
    questionEn: 'Which Test match shock gave Bangladesh fans the bigger goosebumps?',
    questionBn: 'কোন ঐতিহাসিক টেস্ট জয়টি বাংলাদেশি দর্শকদের সবচেয়ে বেশি শিহরিত করেছিল?',
    sideA: {
      nameEn: '2016 Mirpur Test vs England',
      nameBn: '২০১৬ মিরপুর টেস্টে ইংল্যান্ড বধ',
      taglineEn: '19-year-old Mehidy Miraz took 12/159 in 3 days',
      taglineBn: '১৯ বছরের মিরাজের ১২/১৫৯ এবং ৩ দিনেই ঐতিহাসিক জয়',
      keyMetricLabelEn: 'Result Margin',
      keyMetricLabelBn: 'ম্যাচের ফল',
      keyMetricValueEn: 'Won by 108 Runs',
      keyMetricValueBn: '১০৮ রানে জয়',
      casePointsEn: [
        'Bangladesh’s first-ever Test victory over England—dismissing all 10 wickets in a single afternoon session.',
        'Teenage sensation Mehidy Hasan Miraz claimed 12 wickets in the match and 19 in his debut series.',
        'Shakib Al Hasan’s iconic salute to Ben Stokes became one of cricket’s most shared images.',
      ],
      casePointsBn: [
        'ইংল্যান্ডের বিপক্ষে বাংলাদেশের প্রথম টেস্ট জয়—এক সেশনেই ১০ উইকেট তুলে নিয়ে রূপকথা।',
        'অভিষেক সিরিজেই ১৯ বছরের মেহেদী হাসান মিরাজের ম্যাচে ১২ ও সিরিজে ১৯ উইকেট।',
        'বেন স্টোকসকে আউট করে সাকিব আল হাসানের সেই স্যালুট আজও অমর।',
      ],
      playerIds: ['mehidy-hasan-miraz', 'shakib-al-hasan'],
      division: 'men',
    },
    sideB: {
      nameEn: '2022 Mount Maunganui vs New Zealand',
      nameBn: '২০২২ মাউন্ট মঙ্গানুইয়ে নিউজিল্যান্ড বধ',
      taglineEn: 'Beat World Test Champions away by 8 wickets',
      taglineBn: 'বিশ্ব টেস্ট চ্যাম্পিয়নদের মাটিতে ৮ উইকেটে অবিস্মরণীয় জয়',
      keyMetricLabelEn: 'Historic First',
      keyMetricLabelBn: 'ঐতিহাসিক প্রথম',
      keyMetricValueEn: 'Won by 8 Wkts',
      keyMetricValueBn: '৮ উইকেটে জয়',
      casePointsEn: [
        'Defeated the reigning ICC World Test Champions in New Zealand—snapping NZ’s 17-match unbeaten home Test run.',
        'Ebadot Hossain’s fiery 6/46 and Mahmudul Hasan Joy + Litton Das’s patient batting silenced the doubters.',
        'Widely hailed as Bangladesh’s finest single away Test performance outside Asia.',
      ],
      casePointsBn: [
        'তৎকালীন বিশ্ব টেস্ট চ্যাম্পিয়ন নিউজিল্যান্ডের ঘরের মাঠে টানা ১৭ টেস্ট অপরাজিত থাকার ধারা ভাঙা।',
        'ইবাদত হোসেনের ৬/৪৬ এবং মাহমুদুল হাসান জয় ও লিটন দাসের ধৈর্যশীল ব্যাটিং।',
        'এশিয়ার বাইরে বাংলাদেশের ইতিহাসে অন্যতম সেরা একক টেস্ট পারফরম্যান্স।',
      ],
      playerIds: ['mominul-haque', 'litton-das', 'taskin-ahmed'],
      division: 'men',
    },
  },
  {
    id: 'tigresses-salma-vs-nigar-icon',
    category: 'tigresses',
    titleEn: 'Most Iconic Tigresses Leader: Salma Khatun vs Nigar Sultana Joty',
    titleBn: 'নারী টাইগ্রেসদের সেরা অধিনায়ক: সালমা খাতুন বনাম নিগার সুলতানা জ্যোতি',
    questionEn: 'Who leaves the bigger leadership imprint on Bangladesh Women’s cricket?',
    questionBn: 'বাংলাদেশ নারী ক্রিকেটে নেতৃত্বের সবচেয়ে বড় ছাপ কার?',
    sideA: {
      nameEn: 'Salma Khatun',
      nameBn: 'সালমা খাতুন',
      taglineEn: 'Pioneer captain · 2018 Asia Cup champion skipper',
      taglineBn: 'পথিকৃৎ অধিনায়ক · ২০১৮ এশিয়া কাপজয়ী অধিনায়ক',
      keyMetricLabelEn: 'Signature Crown',
      keyMetricLabelBn: 'সেরা সাফল্য',
      keyMetricValueEn: '2018 Asia Cup',
      keyMetricValueBn: '২০১৮ এশিয়া কাপ',
      casePointsEn: [
        'Bangladesh’s inaugural Women’s ODI and T20I captain who built the foundation from 2011 onward.',
        'Captained the Tigresses to the unforgettable 2018 Women’s Asia Cup championship in Malaysia.',
        'World-class economical off-spinner who led by calm example for more than a decade.',
      ],
      casePointsBn: [
        '২০১১ সাল থেকে নারী ওয়ানডে ও টি-টোয়েন্টির অভিষেক অধিনায়ক হিসেবে ভিত্তি গড়েছেন।',
        '২০১৮ সালে মালয়েশিয়ায় বাংলাদেশকে ঐতিহাসিক এশিয়া কাপ শিরোপা এনে দিয়েছেন।',
        'এক দশকেরও বেশি সময় ধরে মিতব্যয়ী অফ-স্পিন ও শান্ত নেতৃত্বে দলকে পথ দেখিয়েছেন।',
      ],
      playerIds: ['salma-khatun'],
      division: 'women',
    },
    sideB: {
      nameEn: 'Nigar Sultana Joty',
      nameBn: 'নিগার সুলতানা জ্যোতি',
      taglineEn: 'Modern batting spearhead & multi-World Cup skipper',
      taglineBn: 'আধুনিক ব্যাটিং স্তম্ভ ও একাধিক বিশ্বকাপের অধিনায়ক',
      keyMetricLabelEn: 'WT20I Runs Leader',
      keyMetricLabelBn: 'টি-টোয়েন্টি রান',
      keyMetricValueEn: 'All-Time #1',
      keyMetricValueBn: 'সর্বোচ্চ রানসংগ্রাহক',
      casePointsEn: [
        'Bangladesh Women’s all-time T20I runs leader and highest-impact middle-order batter.',
        'Led the Tigresses to their first ODI World Cup win (2022) and bilateral wins over India, Pakistan & SA.',
        'Combines sharp wicketkeeping, fearless batting, and assertive modern leadership across formats.',
      ],
      casePointsBn: [
        'নারী টি-টোয়েন্টিতে বাংলাদেশের সর্বকালের সর্বোচ্চ রানসংগ্রাহক ও দলের ব্যাটিং স্তম্ভ।',
        '২০২২ বিশ্বকাপে প্রথম জয় এবং ভারত, পাকিস্তান ও দক্ষিণ আফ্রিকার বিপক্ষে ঐতিহাসিক জয়ে নেতৃত্ব।',
        'দক্ষ উইকেটকিপিং, সাহসী ব্যাটিং ও আধুনিক আক্রমণাত্মক নেতৃত্বের অনন্য সমন্বয়।',
      ],
      playerIds: ['nigar-sultana'],
      division: 'women',
    },
    exploreLink: {
      to: '/compare?a=salma-khatun&b=nigar-sultana',
      labelEn: 'Compare Salma vs Nigar',
      labelBn: 'সালমা বনাম নিগার তুলনা',
    },
  },
];
