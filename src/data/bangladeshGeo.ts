export type BangladeshDivisionId =
  | 'rangpur'
  | 'rajshahi'
  | 'mymensingh'
  | 'sylhet'
  | 'dhaka'
  | 'khulna'
  | 'barishal'
  | 'chattogram';

export interface DivisionGeo {
  id: BangladeshDivisionId;
  nameEn: string;
  nameBn: string;
  /** Latitude/longitude boundary polygon waypoints [lat, lng] */
  coords: Array<[number, number]>;
  labelLatLng: [number, number];
  /** Focus bounding box in SVG coordinates [x, y, w, h] computed at runtime */
}

export interface DistrictGeo {
  /** Canonical name used when selecting / routing in Cricketer.bd */
  id: string;
  nameEn: string;
  nameBn: string;
  division: BangladeshDivisionId;
  lat: number;
  lng: number;
  aliases?: string[];
  cricketNoteEn?: string;
  cricketNoteBn?: string;
}

export const MAP_VIEWBOX_WIDTH = 560;
export const MAP_VIEWBOX_HEIGHT = 740;

const MIN_LAT = 20.62;
const MAX_LAT = 26.72;
const MIN_LNG = 87.92;
const MAX_LNG = 92.76;
const PAD_X = 28;
const PAD_Y = 28;

export function projectLatLng(lat: number, lng: number): { x: number; y: number } {
  const usableW = MAP_VIEWBOX_WIDTH - PAD_X * 2;
  const usableH = MAP_VIEWBOX_HEIGHT - PAD_Y * 2;
  const xRatio = (lng - MIN_LNG) / (MAX_LNG - MIN_LNG);
  const yRatio = (MAX_LAT - lat) / (MAX_LAT - MIN_LAT);
  return {
    x: Math.round((PAD_X + xRatio * usableW) * 10) / 10,
    y: Math.round((PAD_Y + yRatio * usableH) * 10) / 10,
  };
}

export function coordsToSvgPath(coords: Array<[number, number]>): string {
  if (coords.length === 0) return '';
  return (
    coords
      .map(([lat, lng], idx) => {
        const { x, y } = projectLatLng(lat, lng);
        return `${idx === 0 ? 'M' : 'L'}${x},${y}`;
      })
      .join(' ') + ' Z'
  );
}

/**
 * Geographic division polygons tracing Bangladesh's 8 administrative divisions.
 * Shared border vertices align seamlessly across adjacent divisions.
 */
export const BANGLADESH_DIVISIONS: DivisionGeo[] = [
  {
    id: 'rangpur',
    nameEn: 'Rangpur Division',
    nameBn: 'রংপুর বিভাগ',
    labelLatLng: [25.78, 89.18],
    coords: [
      [26.63, 88.42],
      [26.45, 88.95],
      [26.32, 89.48],
      [26.05, 89.84],
      [25.68, 89.84],
      [25.25, 89.62],
      [25.12, 89.38],
      [25.24, 89.02],
      [25.56, 88.88],
      [25.76, 88.42],
      [26.08, 88.14],
      [26.44, 88.24],
    ],
  },
  {
    id: 'rajshahi',
    nameEn: 'Rajshahi Division',
    nameBn: 'রাজশাহী বিভাগ',
    labelLatLng: [24.64, 88.96],
    coords: [
      [25.24, 89.02],
      [25.12, 89.38],
      [25.25, 89.62],
      [24.85, 89.76],
      [24.22, 89.78],
      [23.86, 89.58],
      [23.92, 89.18],
      [24.16, 88.62],
      [24.52, 88.04],
      [24.94, 88.18],
      [25.22, 88.58],
      [25.56, 88.88],
    ],
  },
  {
    id: 'mymensingh',
    nameEn: 'Mymensingh Division',
    nameBn: 'ময়মনসিংহ বিভাগ',
    labelLatLng: [24.88, 90.38],
    coords: [
      [25.68, 89.84],
      [25.26, 90.02],
      [25.18, 90.62],
      [25.12, 91.12],
      [24.62, 91.18],
      [24.36, 90.76],
      [24.48, 90.26],
      [24.66, 89.82],
      [25.25, 89.62],
    ],
  },
  {
    id: 'sylhet',
    nameEn: 'Sylhet Division',
    nameBn: 'সিলেট বিভাগ',
    labelLatLng: [24.72, 91.84],
    coords: [
      [25.12, 91.12],
      [25.22, 91.78],
      [25.14, 92.34],
      [24.86, 92.52],
      [24.36, 92.22],
      [24.12, 91.78],
      [24.08, 91.32],
      [24.62, 91.18],
    ],
  },
  {
    id: 'dhaka',
    nameEn: 'Dhaka Division',
    nameBn: 'ঢাকা বিভাগ',
    labelLatLng: [23.88, 90.24],
    coords: [
      [24.85, 89.76],
      [24.66, 89.82],
      [24.48, 90.26],
      [24.36, 90.76],
      [24.62, 91.18],
      [24.08, 91.32],
      [23.82, 90.92],
      [23.46, 90.64],
      [23.16, 90.52],
      [22.92, 90.08],
      [23.06, 89.66],
      [23.48, 89.52],
      [23.86, 89.58],
      [24.22, 89.78],
    ],
  },
  {
    id: 'khulna',
    nameEn: 'Khulna Division',
    nameBn: 'খুলনা বিভাগ',
    labelLatLng: [22.94, 89.18],
    coords: [
      [24.16, 88.62],
      [23.92, 89.18],
      [23.86, 89.58],
      [23.48, 89.52],
      [23.06, 89.66],
      [22.92, 90.08],
      [22.54, 89.94],
      [22.02, 89.92],
      [21.68, 89.42],
      [21.66, 89.02],
      [22.22, 88.94],
      [22.95, 88.88],
      [23.56, 88.62],
      [23.84, 88.58],
    ],
  },
  {
    id: 'barishal',
    nameEn: 'Barishal Division',
    nameBn: 'বরিশাল বিভাগ',
    labelLatLng: [22.38, 90.34],
    coords: [
      [22.92, 90.08],
      [23.16, 90.52],
      [22.84, 90.82],
      [22.14, 90.88],
      [21.78, 90.54],
      [21.82, 90.06],
      [22.02, 89.92],
      [22.54, 89.94],
    ],
  },
  {
    id: 'chattogram',
    nameEn: 'Chattogram Division',
    nameBn: 'চট্টগ্রাম বিভাগ',
    labelLatLng: [22.86, 91.68],
    coords: [
      [24.08, 91.32],
      [24.12, 91.78],
      [23.42, 91.36],
      [23.18, 91.68],
      [23.76, 92.22],
      [23.18, 92.42],
      [22.36, 92.58],
      [21.48, 92.62],
      [20.74, 92.34],
      [21.18, 92.04],
      [21.92, 91.84],
      [22.46, 91.68],
      [22.74, 91.16],
      [22.78, 90.84],
      [23.16, 90.52],
      [23.46, 90.64],
      [23.82, 90.92],
    ],
  },
];

/**
 * All 64 administrative districts of Bangladesh with accurate coordinates,
 * division assignment, bilingual names, and Cricketer.bd canonical IDs.
 */
export const BANGLADESH_DISTRICTS: DistrictGeo[] = [
  // Dhaka Division (13)
  {
    id: 'Dhaka',
    nameEn: 'Dhaka',
    nameBn: 'ঢাকা',
    division: 'dhaka',
    lat: 23.81,
    lng: 90.41,
    cricketNoteEn: 'Home of Sher-e-Bangla National Cricket Stadium, Mirpur & BKSP',
    cricketNoteBn: 'মিরপুর শের-ই-বাংলা জাতীয় ক্রিকেট স্টেডিয়াম ও বিকেএসপি-র কেন্দ্র',
  },
  {
    id: 'Gazipur',
    nameEn: 'Gazipur',
    nameBn: 'গাজীপুর',
    division: 'dhaka',
    lat: 24.0,
    lng: 90.42,
  },
  {
    id: 'Narayanganj',
    nameEn: 'Narayanganj',
    nameBn: 'নারায়ণগঞ্জ',
    division: 'dhaka',
    lat: 23.62,
    lng: 90.5,
    cricketNoteEn: 'Home of Khan Shaheb Osman Ali Stadium, Fatullah',
    cricketNoteBn: 'ফতুল্লা খান সাহেব ওসমান আলী স্টেডিয়ামের জেলা',
  },
  {
    id: 'Narsingdi',
    nameEn: 'Narsingdi',
    nameBn: 'নরসিংদী',
    division: 'dhaka',
    lat: 23.92,
    lng: 90.72,
  },
  {
    id: 'Munshiganj',
    nameEn: 'Munshiganj',
    nameBn: 'মুন্সীগঞ্জ',
    division: 'dhaka',
    lat: 23.54,
    lng: 90.53,
  },
  {
    id: 'Manikganj',
    nameEn: 'Manikganj',
    nameBn: 'মানিকগঞ্জ',
    division: 'dhaka',
    lat: 23.86,
    lng: 90.0,
  },
  {
    id: 'Tangail',
    nameEn: 'Tangail',
    nameBn: 'টাঙ্গাইল',
    division: 'dhaka',
    lat: 24.25,
    lng: 89.92,
  },
  {
    id: 'Kishoreganj',
    nameEn: 'Kishoreganj',
    nameBn: 'কিশোরগঞ্জ',
    division: 'dhaka',
    lat: 24.44,
    lng: 90.78,
  },
  {
    id: 'Faridpur',
    nameEn: 'Faridpur',
    nameBn: 'ফরিদপুর',
    division: 'dhaka',
    lat: 23.6,
    lng: 89.84,
  },
  {
    id: 'Rajbari',
    nameEn: 'Rajbari',
    nameBn: 'রাজবাড়ী',
    division: 'dhaka',
    lat: 23.76,
    lng: 89.64,
  },
  {
    id: 'Gopalganj',
    nameEn: 'Gopalganj',
    nameBn: 'গোপালগঞ্জ',
    division: 'dhaka',
    lat: 23.0,
    lng: 89.83,
  },
  {
    id: 'Madaripur',
    nameEn: 'Madaripur',
    nameBn: 'মাদারীপুর',
    division: 'dhaka',
    lat: 23.17,
    lng: 90.2,
  },
  {
    id: 'Shariatpur',
    nameEn: 'Shariatpur',
    nameBn: 'শরীয়তপুর',
    division: 'dhaka',
    lat: 23.24,
    lng: 90.44,
  },

  // Chattogram Division (11)
  {
    id: 'Chittagong',
    nameEn: 'Chattogram',
    nameBn: 'চট্টগ্রাম',
    division: 'chattogram',
    lat: 22.36,
    lng: 91.83,
    aliases: ['Chattogram'],
    cricketNoteEn: 'Zahur Ahmed Chowdhury Stadium & historic cricket nursery',
    cricketNoteBn: 'জহুর আহমেদ চৌধুরী স্টেডিয়াম ও ক্রিকেটের অন্যতম সূতিকাগার',
  },
  {
    id: "Cox's Bazar",
    nameEn: "Cox's Bazar",
    nameBn: 'কক্সবাজার',
    division: 'chattogram',
    lat: 21.43,
    lng: 92.01,
    cricketNoteEn: 'Sheikh Kamal International Cricket Stadium coastal venue',
    cricketNoteBn: 'সাগরতীরের শেখ কামাল আন্তর্জাতিক ক্রিকেট স্টেডিয়াম',
  },
  {
    id: 'Comilla',
    nameEn: 'Cumilla',
    nameBn: 'কুমিল্লা',
    division: 'chattogram',
    lat: 23.46,
    lng: 91.18,
    aliases: ['Cumilla'],
  },
  {
    id: 'Brahmanbaria',
    nameEn: 'Brahmanbaria',
    nameBn: 'ব্রাহ্মণবাড়িয়া',
    division: 'chattogram',
    lat: 23.96,
    lng: 91.11,
  },
  {
    id: 'Chandpur',
    nameEn: 'Chandpur',
    nameBn: 'চাঁদপুর',
    division: 'chattogram',
    lat: 23.23,
    lng: 90.67,
  },
  {
    id: 'Feni',
    nameEn: 'Feni',
    nameBn: 'ফেনী',
    division: 'chattogram',
    lat: 23.02,
    lng: 91.4,
  },
  {
    id: 'Noakhali',
    nameEn: 'Noakhali',
    nameBn: 'নোয়াখালী',
    division: 'chattogram',
    lat: 22.87,
    lng: 91.1,
  },
  {
    id: 'Lakshmipur',
    nameEn: 'Lakshmipur',
    nameBn: 'লক্ষ্মীপুর',
    division: 'chattogram',
    lat: 22.94,
    lng: 90.84,
  },
  {
    id: 'Rangamati',
    nameEn: 'Rangamati',
    nameBn: 'রাঙামাটি',
    division: 'chattogram',
    lat: 22.65,
    lng: 92.17,
  },
  {
    id: 'Bandarban',
    nameEn: 'Bandarban',
    nameBn: 'বান্দরবান',
    division: 'chattogram',
    lat: 22.19,
    lng: 92.22,
  },
  {
    id: 'Khagrachhari',
    nameEn: 'Khagrachhari',
    nameBn: 'খাগড়াছড়ি',
    division: 'chattogram',
    lat: 23.12,
    lng: 91.98,
  },

  // Khulna Division (10)
  {
    id: 'Khulna',
    nameEn: 'Khulna',
    nameBn: 'খুলনা',
    division: 'khulna',
    lat: 22.84,
    lng: 89.54,
    cricketNoteEn: 'Sheikh Abu Naser Stadium Test venue & rich Tigers heritage',
    cricketNoteBn: 'শেখ আবু নাসের টেস্ট স্টেডিয়াম ও বহু তারকার জন্মভূমি',
  },
  {
    id: 'Jessore',
    nameEn: 'Jashore',
    nameBn: 'যশোর',
    division: 'khulna',
    lat: 23.17,
    lng: 89.21,
    aliases: ['Jashore'],
  },
  {
    id: 'Satkhira',
    nameEn: 'Satkhira',
    nameBn: 'সাতক্ষীরা',
    division: 'khulna',
    lat: 22.72,
    lng: 89.07,
    cricketNoteEn: 'Pace & seam hub producing Mustafizur Rahman and Soumya Sarkar',
    cricketNoteBn: 'মুস্তাফিজুর রহমান ও সৌম্য সরকারের জেলা',
  },
  {
    id: 'Bagerhat',
    nameEn: 'Bagerhat',
    nameBn: 'বাগেরহাট',
    division: 'khulna',
    lat: 22.66,
    lng: 89.79,
  },
  {
    id: 'Kushtia',
    nameEn: 'Kushtia',
    nameBn: 'কুষ্টিয়া',
    division: 'khulna',
    lat: 23.9,
    lng: 89.12,
  },
  {
    id: 'Magura',
    nameEn: 'Magura',
    nameBn: 'মাগুরা',
    division: 'khulna',
    lat: 23.49,
    lng: 89.42,
    cricketNoteEn: 'Birthplace of Shakib Al Hasan',
    cricketNoteBn: 'বিশ্বসেরা অলরাউন্ডার সাকিব আল হাসানের জন্মস্থান',
  },
  {
    id: 'Narail',
    nameEn: 'Narail',
    nameBn: 'নড়াইল',
    division: 'khulna',
    lat: 23.17,
    lng: 89.51,
    cricketNoteEn: 'Home of the Narail Express, Mashrafe Bin Mortaza',
    cricketNoteBn: 'নড়াইল এক্সপ্রেস মাশরাফি বিন মর্তুজার জেলা',
  },
  {
    id: 'Jhenaidah',
    nameEn: 'Jhenaidah',
    nameBn: 'ঝিনাইদহ',
    division: 'khulna',
    lat: 23.54,
    lng: 89.17,
  },
  {
    id: 'Chuadanga',
    nameEn: 'Chuadanga',
    nameBn: 'চুয়াডাঙ্গা',
    division: 'khulna',
    lat: 23.64,
    lng: 88.84,
  },
  {
    id: 'Meherpur',
    nameEn: 'Meherpur',
    nameBn: 'মেহেরপুর',
    division: 'khulna',
    lat: 23.76,
    lng: 88.63,
  },

  // Rajshahi Division (8)
  {
    id: 'Rajshahi',
    nameEn: 'Rajshahi',
    nameBn: 'রাজশাহী',
    division: 'rajshahi',
    lat: 24.37,
    lng: 88.6,
    cricketNoteEn: 'Cleaveland Academy & northern cricket powerhouse',
    cricketNoteBn: 'উত্তরাঞ্চলের ঐতিহ্যবাহী ক্রিকেট কেন্দ্র',
  },
  {
    id: 'Bogura',
    nameEn: 'Bogura',
    nameBn: 'বগুড়া',
    division: 'rajshahi',
    lat: 24.85,
    lng: 89.37,
    aliases: ['Bogra'],
    cricketNoteEn: 'Shaheed Chandu Stadium & hometown of Mushfiqur Rahim',
    cricketNoteBn: 'শহীদ চান্দু স্টেডিয়াম ও মুশফিকুর রহিমের জন্মভূমি',
  },
  {
    id: 'Natore',
    nameEn: 'Natore',
    nameBn: 'নাটোর',
    division: 'rajshahi',
    lat: 24.41,
    lng: 88.99,
  },
  {
    id: 'Naogaon',
    nameEn: 'Naogaon',
    nameBn: 'নওগাঁ',
    division: 'rajshahi',
    lat: 24.81,
    lng: 88.94,
  },
  {
    id: 'Chapai Nawabganj',
    nameEn: 'Chapainawabganj',
    nameBn: 'চাঁপাইনবাবগঞ্জ',
    division: 'rajshahi',
    lat: 24.6,
    lng: 88.27,
    aliases: ['Chapainawabganj'],
  },
  {
    id: 'Pabna',
    nameEn: 'Pabna',
    nameBn: 'পাবনা',
    division: 'rajshahi',
    lat: 24.01,
    lng: 89.24,
  },
  {
    id: 'Sirajganj',
    nameEn: 'Sirajganj',
    nameBn: 'সিরাজগঞ্জ',
    division: 'rajshahi',
    lat: 24.46,
    lng: 89.7,
  },
  {
    id: 'Joypurhat',
    nameEn: 'Joypurhat',
    nameBn: 'জয়পুরহাট',
    division: 'rajshahi',
    lat: 25.1,
    lng: 89.03,
  },

  // Sylhet Division (4)
  {
    id: 'Sylhet',
    nameEn: 'Sylhet',
    nameBn: 'সিলেট',
    division: 'sylhet',
    lat: 24.89,
    lng: 91.87,
    cricketNoteEn: 'Sylhet International Cricket Stadium surrounded by tea gardens',
    cricketNoteBn: 'সবুজ চা-বাগান ঘেরা সিলেট আন্তর্জাতিক ক্রিকেট স্টেডিয়াম',
  },
  {
    id: 'Moulvibazar',
    nameEn: 'Moulvibazar',
    nameBn: 'মৌলভীবাজার',
    division: 'sylhet',
    lat: 24.48,
    lng: 91.77,
  },
  {
    id: 'Habiganj',
    nameEn: 'Habiganj',
    nameBn: 'হবিগঞ্জ',
    division: 'sylhet',
    lat: 24.38,
    lng: 91.41,
  },
  {
    id: 'Sunamganj',
    nameEn: 'Sunamganj',
    nameBn: 'সুনামগঞ্জ',
    division: 'sylhet',
    lat: 25.07,
    lng: 91.4,
  },

  // Rangpur Division (8)
  {
    id: 'Rangpur',
    nameEn: 'Rangpur',
    nameBn: 'রংপুর',
    division: 'rangpur',
    lat: 25.74,
    lng: 89.27,
  },
  {
    id: 'Dinajpur',
    nameEn: 'Dinajpur',
    nameBn: 'দিনাজপুর',
    division: 'rangpur',
    lat: 25.63,
    lng: 88.64,
  },
  {
    id: 'Nilphamari',
    nameEn: 'Nilphamari',
    nameBn: 'নীলফামারী',
    division: 'rangpur',
    lat: 25.93,
    lng: 88.85,
  },
  {
    id: 'Gaibandha',
    nameEn: 'Gaibandha',
    nameBn: 'গাইবান্ধা',
    division: 'rangpur',
    lat: 25.33,
    lng: 89.54,
  },
  {
    id: 'Kurigram',
    nameEn: 'Kurigram',
    nameBn: 'কুড়িগ্রাম',
    division: 'rangpur',
    lat: 25.81,
    lng: 89.65,
  },
  {
    id: 'Lalmonirhat',
    nameEn: 'Lalmonirhat',
    nameBn: 'লালমনিরহাট',
    division: 'rangpur',
    lat: 25.92,
    lng: 89.45,
  },
  {
    id: 'Thakurgaon',
    nameEn: 'Thakurgaon',
    nameBn: 'ঠাকুরগাঁও',
    division: 'rangpur',
    lat: 26.03,
    lng: 88.46,
  },
  {
    id: 'Panchagarh',
    nameEn: 'Panchagarh',
    nameBn: 'পঞ্চগড়',
    division: 'rangpur',
    lat: 26.34,
    lng: 88.55,
  },

  // Barishal Division (6)
  {
    id: 'Barisal',
    nameEn: 'Barishal',
    nameBn: 'বরিশাল',
    division: 'barishal',
    lat: 22.7,
    lng: 90.35,
    aliases: ['Barishal'],
  },
  {
    id: 'Patuakhali',
    nameEn: 'Patuakhali',
    nameBn: 'পটুয়াখালী',
    division: 'barishal',
    lat: 22.36,
    lng: 90.33,
  },
  {
    id: 'Bhola',
    nameEn: 'Bhola',
    nameBn: 'ভোলা',
    division: 'barishal',
    lat: 22.69,
    lng: 90.65,
  },
  {
    id: 'Pirojpur',
    nameEn: 'Pirojpur',
    nameBn: 'পিরোজপুর',
    division: 'barishal',
    lat: 22.58,
    lng: 89.98,
  },
  {
    id: 'Jhalokati',
    nameEn: 'Jhalokati',
    nameBn: 'ঝালকাঠি',
    division: 'barishal',
    lat: 22.64,
    lng: 90.2,
  },
  {
    id: 'Barguna',
    nameEn: 'Barguna',
    nameBn: 'বরগুনা',
    division: 'barishal',
    lat: 22.15,
    lng: 90.12,
  },

  // Mymensingh Division (4)
  {
    id: 'Mymensingh',
    nameEn: 'Mymensingh',
    nameBn: 'ময়মনসিংহ',
    division: 'mymensingh',
    lat: 24.75,
    lng: 90.41,
  },
  {
    id: 'Jamalpur',
    nameEn: 'Jamalpur',
    nameBn: 'জামালপুর',
    division: 'mymensingh',
    lat: 24.93,
    lng: 89.94,
  },
  {
    id: 'Sherpur',
    nameEn: 'Sherpur',
    nameBn: 'শেরপুর',
    division: 'mymensingh',
    lat: 25.02,
    lng: 90.02,
  },
  {
    id: 'Netrokona',
    nameEn: 'Netrokona',
    nameBn: 'নেত্রকোনা',
    division: 'mymensingh',
    lat: 24.88,
    lng: 90.73,
  },
];

export function findDistrictGeo(rawDistrict?: string | null): DistrictGeo | undefined {
  if (!rawDistrict) return undefined;
  const q = rawDistrict.trim().toLowerCase();
  return BANGLADESH_DISTRICTS.find(
    (d) =>
      d.id.toLowerCase() === q ||
      d.nameEn.toLowerCase() === q ||
      d.nameBn === rawDistrict.trim() ||
      (d.aliases && d.aliases.some((alias) => alias.toLowerCase() === q))
  );
}

export function getDivisionBox(division: DivisionGeo): {
  x: number;
  y: number;
  w: number;
  h: number;
} {
  const pts = division.coords.map(([lat, lng]) => projectLatLng(lat, lng));
  const xs = pts.map((p) => p.x);
  const ys = pts.map((p) => p.y);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  const pad = 26;
  return {
    x: Math.max(0, minX - pad),
    y: Math.max(0, minY - pad),
    w: Math.min(MAP_VIEWBOX_WIDTH, maxX - minX + pad * 2),
    h: Math.min(MAP_VIEWBOX_HEIGHT, maxY - minY + pad * 2),
  };
}
