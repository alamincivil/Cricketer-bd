export type QuizCategory = 'world-cups' | 'womens-tigers' | 'test-history' | 'captains';

export const QUIZ_CATEGORIES: QuizCategory[] = [
  'world-cups',
  'womens-tigers',
  'test-history',
  'captains',
];

export interface QuizQuestionItem {
  id: string;
  question: string;
  questionBn?: string;
  options: string[];
  optionsBn?: string[];
  answer: string;
  category?: QuizCategory;
  explanationEn?: string;
  explanationBn?: string;
}

export const DEFAULT_QUIZ_QUESTIONS: QuizQuestionItem[] = [
  {
    id: 'quiz-1',
    category: 'world-cups',
    question: 'In which year did Bangladesh win the ICC Trophy to qualify for their first World Cup?',
    options: ['1995', '1997', '1999', '2001'],
    answer: '1997',
    explanationEn:
      'Led by Akram Khan in Kuala Lumpur, Bangladesh edged Kenya by 2 wickets under D/L in the April 1997 final to punch their ticket to the 1999 Cricket World Cup.',
    explanationBn:
      '১৯৯৭ সালের এপ্রিলে কুয়ালালামপুরে আকরাম খানের নেতৃত্বে বাংলাদেশ কেনিয়াকে ২ উইকেটে (ডি/এল) হারিয়ে ১৯৯৯ বিশ্বকাপের টিকিট নিশ্চিত করে।',
  },
  {
    id: 'quiz-2',
    category: 'test-history',
    question: "Who scored a century in Bangladesh's inaugural Test match against India?",
    options: ['Habibul Bashar', 'Aminul Islam', 'Akram Khan', 'Khaled Mashud'],
    answer: 'Aminul Islam',
    explanationEn:
      'Aminul Islam Bulbul crafted a memorable 145 off 380 balls at Bangabandhu National Stadium in November 2000, becoming just the third player to score a hundred in his nation’s maiden Test.',
    explanationBn:
      '২০০০ সালের নভেম্বরে বঙ্গবন্ধু জাতীয় স্টেডিয়ামে ভারতের বিপক্ষে ৩৮০ বলে ১৪৫ রানের ইনিংস খেলেন আমিনুল ইসলাম বুলবুল—অভিষেক টেস্টে দেশের পক্ষে প্রথম সেঞ্চুরি।',
  },
  {
    id: 'quiz-3',
    category: 'world-cups',
    question: 'Bangladesh defeated which country in their first-ever World Cup match win?',
    options: ['India', 'Kenya', 'Scotland', 'Pakistan'],
    answer: 'Pakistan',
    explanationEn:
      'On May 31, 1999 at Northampton, Bangladesh defended 223/9 to beat eventual finalists Pakistan by 62 runs—a shock result that fast-tracked Bangladesh toward Test status.',
    explanationBn:
      '১৯৯৯ সালের ৩১ মে নর্দাম্পটনে ২২৩/৯ রান রক্ষা করে শক্তিশালী পাকিস্তানকে ৬২ রানে হারায় বাংলাদেশ, যা টেস্ট মর্যাদা অর্জনের পথ প্রশস্ত করে।',
  },
  {
    id: 'quiz-4',
    category: 'world-cups',
    question: "Which player's century led Bangladesh to a stunning win over Australia at Cardiff in 2005?",
    options: ['Shakib Al Hasan', 'Tamim Iqbal', 'Mohammad Ashraful', 'Habibul Bashar'],
    answer: 'Mohammad Ashraful',
    explanationEn:
      'Mohammad Ashraful hit 100 off 101 balls at Sophia Gardens on June 18, 2005, guiding Bangladesh to chase 250 with 5 wickets in hand against the reigning world champions.',
    explanationBn:
      '২০০৫ সালের ১৮ জুন কার্ডিফে ১০১ বলে ১০০ রানের অনবদ্য ইনিংসে বিশ্বচ্যাম্পিয়ন অস্ট্রেলিয়ার বিপক্ষে ২৫০ রান তাড়া করে ৫ উইকেটের ঐতিহাসিক জয় এনে দেন আশরাফুল।',
  },
  {
    id: 'quiz-5',
    category: 'world-cups',
    question: 'Bangladesh knocked out which team from the 2007 World Cup in Port of Spain?',
    options: ['Pakistan', 'Sri Lanka', 'India', 'Australia'],
    answer: 'India',
    explanationEn:
      'On March 17, 2007 in Trinidad, Mashrafe Mortaza took 4/38 before teenagers Tamim Iqbal, Mushfiqur Rahim, and Shakib Al Hasan struck fifties to chase 192 and stun India by 5 wickets.',
    explanationBn:
      '২০০৭ সালের ১৭ মার্চ পোর্ট অব স্পেনে মাশরাফির ৪/৩৮ ও তরুণ তামিম-মুশফিক-সাকিবের ফিফটিতে ভারতকে ৫ উইকেটে হারিয়ে সুপার এইটে ওঠে বাংলাদেশ।',
  },
  {
    id: 'quiz-6',
    category: 'world-cups',
    question: 'Shakib Al Hasan became No.1 ODI all-rounder in which year?',
    options: ['2007', '2008', '2009', '2010'],
    answer: '2009',
    explanationEn:
      'In January 2009, Shakib Al Hasan first ascended to No.1 in the ICC ODI All-Rounder rankings, starting a historic stretch at the summit across all three international formats.',
    explanationBn:
      '২০০৯ সালের জানুয়ারিতে সাকিব আল হাসান প্রথমবার আইসিসি ওয়ানডে অলরাউন্ডার র‍্যাংকিংয়ে শীর্ষস্থান দখল করেন এবং দীর্ঘদিন বিশ্বসেরার আসনে থাকেন।',
  },
  {
    id: 'quiz-7',
    category: 'test-history',
    question: 'Who was the first Bangladeshi to score a double century in Test cricket?',
    options: ['Tamim Iqbal', 'Shakib Al Hasan', 'Mominul Haque', 'Mushfiqur Rahim'],
    answer: 'Mushfiqur Rahim',
    explanationEn:
      'In March 2013 at Galle against Sri Lanka, captain Mushfiqur Rahim batted for over 7 hours to score exactly 200, becoming Bangladesh’s first Test double-centurion.',
    explanationBn:
      '২০১৩ সালের মার্চে গল টেস্টে শ্রীলঙ্কার বিপক্ষে ঠিক ২০০ রানের মহাকাব্যিক ইনিংস খেলে প্রথম বাংলাদেশি হিসেবে টেস্টে ডাবল সেঞ্চুরির রেকর্ড গড়েন মুশফিকুর রহিম।',
  },
  {
    id: 'quiz-8',
    category: 'test-history',
    question: 'Bangladesh defeated England for the first time in a Test match in which city?',
    options: ['Chittagong', 'Dhaka', 'Sylhet', 'Khulna'],
    answer: 'Dhaka',
    explanationEn:
      'At Sher-e-Bangla National Cricket Stadium in Mirpur, Dhaka (October 2016), Bangladesh bowled England out for 164 in the final session to seal a 108-run triumph.',
    explanationBn:
      '২০১৬ সালের অক্টোবরে ঢাকার মিরপুর শেরে বাংলা জাতীয় স্টেডিয়ামে ইংল্যান্ডকে ১৬৪ রানে অলআউট করে ১০৮ রানের প্রথম টেস্ট জয় পায় বাংলাদেশ।',
  },
  {
    id: 'quiz-9',
    category: 'test-history',
    question: "Which bowler took 12 wickets in Bangladesh's first Test win vs England in 2016?",
    options: ['Shakib Al Hasan', 'Mustafizur Rahman', 'Mehidy Hasan Miraz', 'Taskin Ahmed'],
    answer: 'Mehidy Hasan Miraz',
    explanationEn:
      'Playing only his second Test match at age 19, off-spinner Mehidy Hasan Miraz captured 6/82 and 6/77 (12/159) in Dhaka to earn both Player of the Match and Series.',
    explanationBn:
      'মাত্র ১৯ বছর বয়সে নিজের দ্বিতীয় টেস্টেই ৬/৮২ ও ৬/৭৭ (মোট ১২/১৫৯) উইকেট নিয়ে ম্যাচ ও সিরিজ সেরা হন মেহেদী হাসান মিরাজ।',
  },
  {
    id: 'quiz-10',
    category: 'world-cups',
    question: 'Bangladesh won the U19 World Cup in 2020 by defeating which country in the final?',
    options: ['Pakistan', 'India', 'England', 'Afghanistan'],
    answer: 'India',
    explanationEn:
      'On February 9, 2020 in Potchefstroom, captain Akbar Ali held his nerve with 43* to steer Bangladesh past defending champions India by 3 wickets for the country’s first ICC title.',
    explanationBn:
      '২০২০ সালের ৯ ফেব্রুয়ারি পচেফস্ট্রুমে অধিনায়ক আকবর আলীর অপরাজিত ৪৩* রানে ভারতকে ৩ উইকেটে হারিয়ে বাংলাদেশের প্রথম আইসিসি বিশ্বকাপ শিরোপা জেতে যুবারা।',
  },
  {
    id: 'quiz-11',
    category: 'test-history',
    question: 'In which country did Bangladesh win their first-ever Test series away from home in 2009?',
    options: ['Zimbabwe', 'West Indies', 'Ireland', 'Kenya'],
    answer: 'West Indies',
    explanationEn:
      'In July 2009, Bangladesh won both Tests in Kingstown and St George’s to sweep the West Indies 2–0, recording their first away Test win and first overseas Test series victory.',
    explanationBn:
      '২০০৯ সালের জুলাইয়ে ক্যারিবীয় সফরে ওয়েস্ট ইন্ডিজকে ২-০ ব্যবধানে হোয়াইটওয়াশ করে বিদেশের মাটিতে প্রথম টেস্ট ও টেস্ট সিরিজ জয়ের ইতিহাস গড়ে বাংলাদেশ।',
  },
  {
    id: 'quiz-12',
    category: 'captains',
    question: "Bangladesh swept England 3-0 in T20Is in 2023. Who was Bangladesh's captain?",
    options: ['Shakib Al Hasan', 'Tamim Iqbal', 'Litton Das', 'Najmul Hossain Shanto'],
    answer: 'Najmul Hossain Shanto',
    explanationEn:
      'Bangladesh stunned defending T20 world champions England 3–0 across Chattogram and Dhaka in March 2023, with Najmul Hossain Shanto starring as Player of the Series alongside captain Shakib Al Hasan.',
    explanationBn:
      '২০২৩ সালের মার্চে চট্টগ্রাম ও মিরপুরে বিশ্বচ্যাম্পিয়ন ইংল্যান্ডকে ৩-০ ব্যবধানে টি২০ সিরিজে হোয়াইটওয়াশ করে বাংলাদেশ; সিরিজে উজ্জ্বল ছিলেন শান্ত ও নেতৃত্ব দেন সাকিব।',
  },
  {
    id: 'quiz-13',
    category: 'test-history',
    question: 'In 2024, Bangladesh won a historic Test series in which country for the first time?',
    options: ['India', 'Australia', 'Pakistan', 'New Zealand'],
    answer: 'Pakistan',
    explanationEn:
      'In August–September 2024 at Rawalpindi, Bangladesh won the opening Test by 10 wickets and the second by 6 wickets to complete an unforgettable 2–0 Test series sweep in Pakistan.',
    explanationBn:
      '২০২৪ সালের আগস্ট-সেপ্টেম্বরে রাওয়ালপিন্ডিতে প্রথম টেস্ট ১০ উইকেটে ও দ্বিতীয় টেস্ট ৬ উইকেটে জিতে পাকিস্তানের মাটিতে প্রথমবার ২-০ টেস্ট সিরিজ জয় করে বাংলাদেশ।',
  },
  {
    id: 'quiz-14',
    category: 'test-history',
    question: "Which bowler dismissed the last wicket to seal Bangladesh's first Test win vs Australia in 2017?",
    options: ['Mustafizur Rahman', 'Taskin Ahmed', 'Shakib Al Hasan', 'Mehidy Hasan Miraz'],
    answer: 'Shakib Al Hasan',
    explanationEn:
      'In Mirpur (August 2017), Shakib Al Hasan scored 84 and claimed 10/153 in the match, trapping Josh Hazlewood LBW to seal a thrilling 20-run victory over Australia.',
    explanationBn:
      '২০১৭ সালের আগস্টে মিরপুরে ৮৪ রান করার পাশাপাশি ম্যাচে ১০/১৫৩ উইকেট নিয়ে অস্ট্রেলিয়ার বিপক্ষে ২০ রানের ঐতিহাসিক টেস্ট জয় নিশ্চিত করেন সাকিব আল হাসান।',
  },
  {
    id: 'quiz-15',
    category: 'world-cups',
    question: 'How many runs did Bangladesh win by in their first ODI win on home soil vs India in 2004?',
    options: ['5 runs', '10 runs', '15 runs', '20 runs'],
    answer: '15 runs',
    explanationEn:
      'On December 26, 2004 at Bangabandhu National Stadium—Bangladesh’s 100th ODI—Mashrafe Mortaza shone with bat and ball as the Tigers defended 229 to defeat India by 15 runs.',
    explanationBn:
      '২০০৪ সালের ২৬ ডিসেম্বর নিজেদের শততম ওয়ানডেতে মাশরাফি বিন মর্তুজার অলরাউন্ড নৈপুণ্যে ভারতের বিপক্ষে ২২৯ রান রক্ষা করে ১৫ রানের প্রথম জয় পায় বাংলাদেশ।',
  },
  {
    id: 'quiz-16',
    category: 'womens-tigers',
    question: "Who captained Bangladesh Women to their historic 2018 Women's Asia Cup title?",
    options: ['Salma Khatun', 'Jahanara Alam', 'Rumana Ahmed', 'Nigar Sultana Joty'],
    answer: 'Salma Khatun',
    explanationEn:
      'In Kuala Lumpur on June 10, 2018, Salma Khatun’s Tigresses beat six-time champions India by 3 wickets off the final ball to win Bangladesh’s first senior continental cricket trophy.',
    explanationBn:
      '২০১৮ সালের ১০ জুন কুয়ালালামপুরে সালমা খাতুনের নেতৃত্বে শেষ বলের রোমাঞ্চে ভারতকে ৩ উইকেটে হারিয়ে প্রথম সিনিয়র এশিয়া কাপ শিরোপা জেতে বাংলাদেশ নারী দল।',
  },
  {
    id: 'quiz-17',
    category: 'womens-tigers',
    question: 'Who became the first Bangladeshi woman cricketer to score an international ODI century?',
    options: ['Nigar Sultana Joty', 'Salma Khatun', 'Fargana Hoque Pinky', 'Murshida Khatun'],
    answer: 'Fargana Hoque Pinky',
    explanationEn:
      'Opening the batting at Mirpur on July 22, 2023, Fargana Hoque Pinky crafted a patient 107 off 160 balls against India to become the first Bangladeshi woman to score an ODI hundred.',
    explanationBn:
      '২০২৩ সালের ২২ জুলাই মিরপুরে ভারতের বিপক্ষে ১৬০ বলে ১০৭ রানের ইনিংস খেলে প্রথম বাংলাদেশি নারী ক্রিকেটার হিসেবে ওয়ানডে সেঞ্চুরির ইতিহাস গড়েন ফারজানা হক পিংকি।',
  },
  {
    id: 'quiz-18',
    category: 'womens-tigers',
    question: "Who took Bangladesh Women's first-ever ODI hat-trick against Ireland in 2016?",
    options: ['Jahanara Alam', 'Rumana Ahmed', 'Nahida Akter', 'Fahima Khatun'],
    answer: 'Rumana Ahmed',
    explanationEn:
      'Leg-spinner Rumana Ahmed dismissed three Irish batters in consecutive deliveries in Belfast in September 2016, finishing with 3/20 in a 10-run victory.',
    explanationBn:
      '২০১৬ সালের সেপ্টেম্বরে বেলফাস্টে আয়ারল্যান্ডের বিপক্ষে টানা তিন বলে ৩ উইকেট (৩/২০) নিয়ে বাংলাদেশ নারী দলের প্রথম ওয়ানডে হ্যাটট্রিক করেন রুমানা আহমেদ।',
  },
  {
    id: 'quiz-19',
    category: 'womens-tigers',
    question: "Which team did Bangladesh Women defeat for their maiden ICC Women's Cricket World Cup win in 2022?",
    options: ['India', 'Sri Lanka', 'Pakistan', 'South Africa'],
    answer: 'Pakistan',
    explanationEn:
      'On March 14, 2022 in Hamilton, New Zealand, Fargana Hoque’s 71 and Fahima Khatun’s 3/38 powered Bangladesh Women to a 9-run win over Pakistan—their maiden 50-over World Cup triumph.',
    explanationBn:
      '২০২২ সালের ১৪ মার্চ হ্যামিল্টনে ফারজানা হকের ৭১ রান ও ফাহিমা খাতুনের ৩/৩৮-এ পাকিস্তানকে ৯ রানে হারিয়ে নারী ওয়ানডে বিশ্বকাপে প্রথম জয় পায় বাংলাদেশ।',
  },
  {
    id: 'quiz-20',
    category: 'test-history',
    question: 'Who became the first Bangladeshi cricketer to play 100 Test matches in 2025?',
    options: ['Shakib Al Hasan', 'Tamim Iqbal', 'Mominul Haque', 'Mushfiqur Rahim'],
    answer: 'Mushfiqur Rahim',
    explanationEn:
      'Making his Test debut at Lord’s in 2005 at just 18, Mushfiqur Rahim reached the landmark 100th Test cap against Ireland at Mirpur in November 2025.',
    explanationBn:
      '২০০৫ সালে মাত্র ১৮ বছর বয়সে লর্ডসে টেস্ট অভিষেকের পর ২০২৫ সালের নভেম্বরে মিরপুরে আয়ারল্যান্ডের বিপক্ষে প্রথম বাংলাদেশি হিসেবে শততম টেস্ট খেলার কীর্তি গড়েন মুশফিকুর রহিম।',
  },
  {
    id: 'quiz-21',
    category: 'captains',
    question: 'Who captained Bangladesh in their inaugural Test match against India in November 2000?',
    options: ['Akram Khan', 'Aminul Islam', 'Naimur Rahman Durjoy', 'Khaled Mashud'],
    answer: 'Naimur Rahman Durjoy',
    explanationEn:
      'All-rounder Naimur Rahman Durjoy led Bangladesh in their debut Test in Dhaka and backed up his captaincy by taking 6/132 in India’s first innings.',
    explanationBn:
      '২০০০ সালের নভেম্বরে ঢাকায় অভিষেক টেস্টে বাংলাদেশকে নেতৃত্ব দেন অলরাউন্ডার নাঈমুর রহমান দুর্জয় এবং ভারতের প্রথম ইনিংসে ৬/১৩২ উইকেট শিকার করেন।',
  },
  {
    id: 'quiz-22',
    category: 'captains',
    question: 'Under which captain did Bangladesh record their first-ever Test match victory in 2005?',
    options: ['Khaled Mahmud', 'Habibul Bashar', 'Mohammad Ashraful', 'Shakib Al Hasan'],
    answer: 'Habibul Bashar',
    explanationEn:
      'Habibul Bashar captained Bangladesh to a 226-run win against Zimbabwe at Chattogram in January 2005—the Tigers’ maiden Test victory in their 35th match.',
    explanationBn:
      '২০০৫ সালের জানুয়ারিতে চট্টগ্রামে জিম্বাবুয়ের বিপক্ষে হাবিবুল বাশারের নেতৃত্বে ২২৬ রানের জয়ে ৩৫তম ম্যাচে নিজেদের প্রথম টেস্ট জয় পায় বাংলাদেশ।',
  },
  {
    id: 'quiz-23',
    category: 'captains',
    question: 'Which captain has led Bangladesh to the most ODI victories?',
    options: ['Habibul Bashar', 'Shakib Al Hasan', 'Mashrafe Mortaza', 'Tamim Iqbal'],
    answer: 'Mashrafe Mortaza',
    explanationEn:
      'Mashrafe Mortaza captained Bangladesh in 88 ODIs and won 50 matches (56.81%), guiding the Tigers to the 2015 World Cup quarter-finals and 2017 Champions Trophy semi-finals.',
    explanationBn:
      'মাশরাফি বিন মর্তুজা ৮৮টি ওয়ানডেতে নেতৃত্ব দিয়ে রেকর্ড ৫০টি জয় এনে দেন, যার মধ্যে রয়েছে ২০১৫ বিশ্বকাপ কোয়ার্টার ফাইনাল ও ২০১৭ চ্যাম্পিয়ন্স ট্রফি সেমিফাইনাল।',
  },
  {
    id: 'quiz-24',
    category: 'captains',
    question: 'Who captained Bangladesh to their historic first Test victory in New Zealand in 2022?',
    options: ['Mushfiqur Rahim', 'Mominul Haque', 'Mahmudullah', 'Shakib Al Hasan'],
    answer: 'Mominul Haque',
    explanationEn:
      'In January 2022 at Mount Maunganui, Mominul Haque scored 88 and led Bangladesh to an 8-wicket win as Ebadot Hossain took 6/46 to snap New Zealand’s 17-match home unbeaten streak.',
    explanationBn:
      '২০২২ সালের জানুয়ারিতে মাউন্ট মাউঙ্গানুইয়ে মুমিনুল হকের নেতৃত্বে ও এবাদতের ৬/৪৬ বোলিংয়ে নিউজিল্যান্ডের মাটিতে ৮ উইকেটের প্রথম ঐতিহাসিক টেস্ট জয় পায় বাংলাদেশ।',
  },
];

const DEFAULT_QUIZ_BY_ID = new Map(DEFAULT_QUIZ_QUESTIONS.map((q) => [q.id, q]));

export function getDefaultQuizMeta(id: string): {
  category?: QuizCategory;
  explanationEn?: string;
  explanationBn?: string;
} | undefined {
  const found = DEFAULT_QUIZ_BY_ID.get(id);
  if (!found) return undefined;
  return {
    category: found.category,
    explanationEn: found.explanationEn,
    explanationBn: found.explanationBn,
  };
}
