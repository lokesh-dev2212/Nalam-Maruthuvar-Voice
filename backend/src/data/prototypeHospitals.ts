import type { SupportedLanguage } from '../types/common.js';

export interface DoctorProfile {
  id: string;
  name: string;
  specialty: string;
  availableSlots: string[];
}

export interface HospitalRecord {
  id: string;
  name: string;
  area: string;
  city: string;
  available: boolean;
  isPrototypeSample: true;
  doctors: DoctorProfile[];
}

export const SUPPORTED_CITIES = [
  'Chennai',
  'Coimbatore',
  'Madurai',
  'Trichy',
  'Salem',
  'Tirunelveli',
  'Bengaluru',
  'Hyderabad',
  'Kochi',
  'Mumbai',
  'Delhi',
  'Pune',
] as const;

export const SUPPORTED_DEPARTMENTS = [
  'General Medicine',
  'Cardiology',
  'Orthopedics',
  'Dermatology',
  'Pediatrics',
  'ENT',
  'Neurology',
  'Ophthalmology',
  'Dental',
] as const;

export const PROTOTYPE_HOSPITALS: HospitalRecord[] = [
  // Chennai
  {
    id: 'cgh-chennai',
    name: 'Chennai General Hospital',
    area: 'Park Town, Chennai',
    city: 'Chennai',
    available: true,
    isPrototypeSample: true,
    doctors: [
      {
        id: 'dr-suresh',
        name: 'Dr. R. Suresh',
        specialty: 'General Medicine',
        availableSlots: ['09:00 AM', '10:30 AM', '02:00 PM'],
      },
      {
        id: 'dr-kavitha-ent',
        name: 'Dr. S. Kavitha',
        specialty: 'ENT',
        availableSlots: ['10:00 AM', '12:00 PM', '04:30 PM'],
      },
      {
        id: 'dr-meena-ped',
        name: 'Dr. M. Meenakshi',
        specialty: 'Pediatrics',
        availableSlots: ['09:30 AM', '11:30 AM', '03:30 PM'],
      },
    ],
  },
  {
    id: 'apollo-greams',
    name: 'Apollo Hospitals, Greams Rd',
    area: 'Greams Road, Chennai',
    city: 'Chennai',
    available: true,
    isPrototypeSample: true,
    doctors: [
      {
        id: 'dr-anitha',
        name: 'Dr. Anitha Kumar',
        specialty: 'Cardiology',
        availableSlots: ['10:00 AM', '11:30 AM', '04:00 PM'],
      },
      {
        id: 'dr-prakash-neuro',
        name: 'Dr. R. Prakash',
        specialty: 'Neurology',
        availableSlots: ['09:30 AM', '01:00 PM', '05:00 PM'],
      },
      {
        id: 'dr-divya-derm',
        name: 'Dr. K. Divya',
        specialty: 'Dermatology',
        availableSlots: ['10:30 AM', '02:30 PM', '04:30 PM'],
      },
    ],
  },
  {
    id: 'miot-manapakkam',
    name: 'MIOT Hospitals',
    area: 'Manapakkam, Chennai',
    city: 'Chennai',
    available: true,
    isPrototypeSample: true,
    doctors: [
      {
        id: 'dr-vivek',
        name: 'Dr. Vivek Raj',
        specialty: 'Orthopedics',
        availableSlots: ['09:30 AM', '01:00 PM', '03:30 PM'],
      },
      {
        id: 'dr-aravind-eye',
        name: 'Dr. V. Aravind',
        specialty: 'Ophthalmology',
        availableSlots: ['10:00 AM', '12:30 PM', '04:00 PM'],
      },
      {
        id: 'dr-nisha-dental',
        name: 'Dr. Nisha Balaji',
        specialty: 'Dental',
        availableSlots: ['11:00 AM', '02:00 PM', '05:00 PM'],
      },
    ],
  },

  // Coimbatore
  {
    id: 'kmch-coimbatore',
    name: 'KMCH Medical Center',
    area: 'Avinashi Road, Coimbatore',
    city: 'Coimbatore',
    available: true,
    isPrototypeSample: true,
    doctors: [
      {
        id: 'dr-karthik-cbe',
        name: 'Dr. S. Karthikeyan',
        specialty: 'Cardiology',
        availableSlots: ['09:30 AM', '11:00 AM', '03:00 PM'],
      },
      {
        id: 'dr-revathi-cbe',
        name: 'Dr. P. Revathi',
        specialty: 'General Medicine',
        availableSlots: ['09:00 AM', '10:30 AM', '02:00 PM'],
      },
      {
        id: 'dr-senthil-cbe',
        name: 'Dr. M. Senthil',
        specialty: 'Orthopedics',
        availableSlots: ['10:00 AM', '01:30 PM', '04:30 PM'],
      },
    ],
  },
  {
    id: 'psg-coimbatore',
    name: 'PSG Hospitals',
    area: 'Peelamedu, Coimbatore',
    city: 'Coimbatore',
    available: true,
    isPrototypeSample: true,
    doctors: [
      {
        id: 'dr-deepa-cbe',
        name: 'Dr. R. Deepa',
        specialty: 'Pediatrics',
        availableSlots: ['09:30 AM', '11:30 AM', '04:00 PM'],
      },
      {
        id: 'dr-arun-cbe',
        name: 'Dr. K. Arun',
        specialty: 'Dermatology',
        availableSlots: ['10:30 AM', '01:00 PM', '03:30 PM'],
      },
      {
        id: 'dr-geetha-cbe',
        name: 'Dr. V. Geetha',
        specialty: 'Ophthalmology',
        availableSlots: ['09:00 AM', '12:00 PM', '04:30 PM'],
      },
    ],
  },

  // Madurai
  {
    id: 'meenakshi-madurai',
    name: 'Meenakshi Mission Hospital',
    area: 'Lake Area, Madurai',
    city: 'Madurai',
    available: true,
    isPrototypeSample: true,
    doctors: [
      {
        id: 'dr-muthu-mdu',
        name: 'Dr. A. Muthukumar',
        specialty: 'General Medicine',
        availableSlots: ['09:00 AM', '10:30 AM', '03:00 PM'],
      },
      {
        id: 'dr-lakshmi-mdu',
        name: 'Dr. S. Lakshmi',
        specialty: 'Cardiology',
        availableSlots: ['10:00 AM', '12:00 PM', '04:30 PM'],
      },
      {
        id: 'dr-bala-mdu',
        name: 'Dr. R. Balakrishnan',
        specialty: 'Neurology',
        availableSlots: ['09:30 AM', '01:30 PM', '05:00 PM'],
      },
    ],
  },
  {
    id: 'apollo-madurai',
    name: 'Apollo Speciality, Madurai',
    area: 'KK Nagar, Madurai',
    city: 'Madurai',
    available: true,
    isPrototypeSample: true,
    doctors: [
      {
        id: 'dr-selvam-mdu',
        name: 'Dr. P. Selvam',
        specialty: 'Orthopedics',
        availableSlots: ['09:30 AM', '11:30 AM', '03:30 PM'],
      },
      {
        id: 'dr-priya-mdu',
        name: 'Dr. N. Priya',
        specialty: 'ENT',
        availableSlots: ['10:30 AM', '02:00 PM', '04:30 PM'],
      },
      {
        id: 'dr-vino-mdu',
        name: 'Dr. K. Vinoth',
        specialty: 'Dental',
        availableSlots: ['10:00 AM', '01:00 PM', '05:00 PM'],
      },
    ],
  },

  // Trichy
  {
    id: 'kauvery-trichy',
    name: 'Kauvery Hospital, Trichy',
    area: 'Tennur, Trichy',
    city: 'Trichy',
    available: true,
    isPrototypeSample: true,
    doctors: [
      {
        id: 'dr-rajan-try',
        name: 'Dr. T. Rajan',
        specialty: 'General Medicine',
        availableSlots: ['09:00 AM', '11:00 AM', '03:30 PM'],
      },
      {
        id: 'dr-shanthi-try',
        name: 'Dr. M. Shanthi',
        specialty: 'Cardiology',
        availableSlots: ['10:00 AM', '12:30 PM', '04:00 PM'],
      },
      {
        id: 'dr-kumar-try',
        name: 'Dr. S. Kumaravel',
        specialty: 'Orthopedics',
        availableSlots: ['09:30 AM', '02:00 PM', '04:30 PM'],
      },
    ],
  },
  {
    id: 'apollo-trichy',
    name: 'Apollo Speciality, Trichy',
    area: 'Ariyamangalam, Trichy',
    city: 'Trichy',
    available: true,
    isPrototypeSample: true,
    doctors: [
      {
        id: 'dr-uma-try',
        name: 'Dr. R. Uma',
        specialty: 'Pediatrics',
        availableSlots: ['09:30 AM', '11:30 AM', '04:00 PM'],
      },
      {
        id: 'dr-harish-try',
        name: 'Dr. V. Harish',
        specialty: 'ENT',
        availableSlots: ['10:30 AM', '01:30 PM', '05:00 PM'],
      },
    ],
  },

  // Salem
  {
    id: 'manipal-salem',
    name: 'Manipal Hospital, Salem',
    area: 'Dalmia Board, Salem',
    city: 'Salem',
    available: true,
    isPrototypeSample: true,
    doctors: [
      {
        id: 'dr-manoj-slm',
        name: 'Dr. K. Manoj',
        specialty: 'General Medicine',
        availableSlots: ['09:00 AM', '10:30 AM', '03:00 PM'],
      },
      {
        id: 'dr-sindhu-slm',
        name: 'Dr. R. Sindhu',
        specialty: 'Dermatology',
        availableSlots: ['10:00 AM', '01:00 PM', '04:30 PM'],
      },
      {
        id: 'dr-ganesh-slm',
        name: 'Dr. P. Ganesh',
        specialty: 'Cardiology',
        availableSlots: ['11:00 AM', '02:30 PM', '05:00 PM'],
      },
    ],
  },
  {
    id: 'kauvery-salem',
    name: 'Kauvery Hospital, Salem',
    area: 'Meyyanur, Salem',
    city: 'Salem',
    available: true,
    isPrototypeSample: true,
    doctors: [
      {
        id: 'dr-naveen-slm',
        name: 'Dr. S. Naveen',
        specialty: 'Orthopedics',
        availableSlots: ['09:30 AM', '12:00 PM', '04:00 PM'],
      },
      {
        id: 'dr-kala-slm',
        name: 'Dr. M. Kalaivani',
        specialty: 'Ophthalmology',
        availableSlots: ['10:30 AM', '02:00 PM', '04:30 PM'],
      },
    ],
  },

  // Tirunelveli
  {
    id: 'galaxy-tirunelveli',
    name: 'Galaxy Hospital, Tirunelveli',
    area: 'Vannarpettai, Tirunelveli',
    city: 'Tirunelveli',
    available: true,
    isPrototypeSample: true,
    doctors: [
      {
        id: 'dr-pandian-tnv',
        name: 'Dr. M. Pandian',
        specialty: 'General Medicine',
        availableSlots: ['09:00 AM', '10:30 AM', '03:30 PM'],
      },
      {
        id: 'dr-subha-tnv',
        name: 'Dr. R. Subhashini',
        specialty: 'Pediatrics',
        availableSlots: ['10:00 AM', '12:30 PM', '04:30 PM'],
      },
      {
        id: 'dr-arjun-tnv',
        name: 'Dr. V. Arjun',
        specialty: 'Dental',
        availableSlots: ['11:00 AM', '02:00 PM', '05:00 PM'],
      },
    ],
  },
  {
    id: 'kaveri-tirunelveli',
    name: 'Shifa Care Hospital, Tirunelveli',
    area: 'Palayamkottai, Tirunelveli',
    city: 'Tirunelveli',
    available: true,
    isPrototypeSample: true,
    doctors: [
      {
        id: 'dr-imran-tnv',
        name: 'Dr. A. Imran',
        specialty: 'Cardiology',
        availableSlots: ['09:30 AM', '11:30 AM', '04:00 PM'],
      },
      {
        id: 'dr-ramya-tnv',
        name: 'Dr. K. Ramya',
        specialty: 'ENT',
        availableSlots: ['10:30 AM', '01:30 PM', '04:30 PM'],
      },
    ],
  },

  // Bengaluru
  {
    id: 'manipal-blr',
    name: 'Manipal Hospital, Old Airport Rd',
    area: 'HAL Old Airport Rd, Bengaluru',
    city: 'Bengaluru',
    available: true,
    isPrototypeSample: true,
    doctors: [
      {
        id: 'dr-rao-blr',
        name: 'Dr. N. Venkatesh Rao',
        specialty: 'Cardiology',
        availableSlots: ['09:30 AM', '11:30 AM', '03:30 PM'],
      },
      {
        id: 'dr-sneha-blr',
        name: 'Dr. Sneha Kulkarni',
        specialty: 'Neurology',
        availableSlots: ['10:00 AM', '01:00 PM', '04:30 PM'],
      },
      {
        id: 'dr-kiran-blr',
        name: 'Dr. Kiran Hegde',
        specialty: 'General Medicine',
        availableSlots: ['09:00 AM', '10:30 AM', '02:30 PM'],
      },
    ],
  },
  {
    id: 'fortis-blr',
    name: 'Fortis Hospital, Bannerghatta',
    area: 'Bannerghatta Rd, Bengaluru',
    city: 'Bengaluru',
    available: true,
    isPrototypeSample: true,
    doctors: [
      {
        id: 'dr-pooja-blr',
        name: 'Dr. Pooja Nair',
        specialty: 'Dermatology',
        availableSlots: ['10:00 AM', '12:00 PM', '04:00 PM'],
      },
      {
        id: 'dr-chetan-blr',
        name: 'Dr. Chetan Gowda',
        specialty: 'Orthopedics',
        availableSlots: ['09:30 AM', '01:30 PM', '05:00 PM'],
      },
      {
        id: 'dr-ananya-blr',
        name: 'Dr. Ananya Sharma',
        specialty: 'Pediatrics',
        availableSlots: ['10:30 AM', '02:00 PM', '04:30 PM'],
      },
    ],
  },

  // Hyderabad
  {
    id: 'apollo-hyd',
    name: 'Apollo Health City, Jubilee Hills',
    area: 'Jubilee Hills, Hyderabad',
    city: 'Hyderabad',
    available: true,
    isPrototypeSample: true,
    doctors: [
      {
        id: 'dr-reddy-hyd',
        name: 'Dr. S. Srinivas Reddy',
        specialty: 'Cardiology',
        availableSlots: ['09:30 AM', '11:00 AM', '03:30 PM'],
      },
      {
        id: 'dr-swathi-hyd',
        name: 'Dr. Swathi Rao',
        specialty: 'General Medicine',
        availableSlots: ['09:00 AM', '10:30 AM', '02:00 PM'],
      },
      {
        id: 'dr-farhan-hyd',
        name: 'Dr. Farhan Ali',
        specialty: 'ENT',
        availableSlots: ['10:00 AM', '01:00 PM', '04:30 PM'],
      },
    ],
  },
  {
    id: 'kims-hyd',
    name: 'KIMS Hospitals, Secunderabad',
    area: 'Minister Road, Hyderabad',
    city: 'Hyderabad',
    available: true,
    isPrototypeSample: true,
    doctors: [
      {
        id: 'dr-padma-hyd',
        name: 'Dr. Padma Prasad',
        specialty: 'Ophthalmology',
        availableSlots: ['09:30 AM', '12:00 PM', '04:00 PM'],
      },
      {
        id: 'dr-vikram-hyd',
        name: 'Dr. Vikram Varma',
        specialty: 'Orthopedics',
        availableSlots: ['10:30 AM', '02:00 PM', '05:00 PM'],
      },
    ],
  },

  // Kochi
  {
    id: 'aster-kochi',
    name: 'Aster Medcity, Kochi',
    area: 'Cheranallur, Kochi',
    city: 'Kochi',
    available: true,
    isPrototypeSample: true,
    doctors: [
      {
        id: 'dr-menon-cok',
        name: 'Dr. R. Rajesh Menon',
        specialty: 'General Medicine',
        availableSlots: ['09:00 AM', '10:30 AM', '03:00 PM'],
      },
      {
        id: 'dr-mary-cok',
        name: 'Dr. Mary Thomas',
        specialty: 'Cardiology',
        availableSlots: ['10:00 AM', '12:00 PM', '04:30 PM'],
      },
      {
        id: 'dr-mathew-cok',
        name: 'Dr. George Mathew',
        specialty: 'Neurology',
        availableSlots: ['09:30 AM', '01:30 PM', '04:00 PM'],
      },
    ],
  },
  {
    id: 'amrita-kochi',
    name: 'Amrita Hospital, Kochi',
    area: 'Edappally, Kochi',
    city: 'Kochi',
    available: true,
    isPrototypeSample: true,
    doctors: [
      {
        id: 'dr-asha-cok',
        name: 'Dr. Asha Pillai',
        specialty: 'Pediatrics',
        availableSlots: ['09:30 AM', '11:30 AM', '03:30 PM'],
      },
      {
        id: 'dr-nikhil-cok',
        name: 'Dr. Nikhil Varghese',
        specialty: 'Dental',
        availableSlots: ['10:30 AM', '02:00 PM', '05:00 PM'],
      },
    ],
  },

  // Mumbai
  {
    id: 'lilavati-mumbai',
    name: 'Lilavati Hospital, Bandra',
    area: 'Bandra West, Mumbai',
    city: 'Mumbai',
    available: true,
    isPrototypeSample: true,
    doctors: [
      {
        id: 'dr-desai-bom',
        name: 'Dr. A. Rajesh Desai',
        specialty: 'Cardiology',
        availableSlots: ['09:30 AM', '11:30 AM', '04:00 PM'],
      },
      {
        id: 'dr-mehta-bom',
        name: 'Dr. Neha Mehta',
        specialty: 'Dermatology',
        availableSlots: ['10:00 AM', '01:00 PM', '04:30 PM'],
      },
      {
        id: 'dr-joshi-bom',
        name: 'Dr. Sanjay Joshi',
        specialty: 'General Medicine',
        availableSlots: ['09:00 AM', '10:30 AM', '02:30 PM'],
      },
    ],
  },
  {
    id: 'kokilaben-mumbai',
    name: 'Kokilaben Dhirubhai Ambani Hospital',
    area: 'Andheri West, Mumbai',
    city: 'Mumbai',
    available: true,
    isPrototypeSample: true,
    doctors: [
      {
        id: 'dr-patel-bom',
        name: 'Dr. Rohan Patel',
        specialty: 'Orthopedics',
        availableSlots: ['09:30 AM', '12:30 PM', '03:30 PM'],
      },
      {
        id: 'dr-kapoor-bom',
        name: 'Dr. Ritu Kapoor',
        specialty: 'Ophthalmology',
        availableSlots: ['10:30 AM', '02:00 PM', '05:00 PM'],
      },
    ],
  },

  // Delhi
  {
    id: 'max-delhi',
    name: 'Max Super Speciality, Saket',
    area: 'Saket, New Delhi',
    city: 'Delhi',
    available: true,
    isPrototypeSample: true,
    doctors: [
      {
        id: 'dr-verma-del',
        name: 'Dr. Vivek Verma',
        specialty: 'General Medicine',
        availableSlots: ['09:00 AM', '10:30 AM', '03:00 PM'],
      },
      {
        id: 'dr-malhotra-del',
        name: 'Dr. Priya Malhotra',
        specialty: 'Cardiology',
        availableSlots: ['10:00 AM', '12:00 PM', '04:30 PM'],
      },
      {
        id: 'dr-khanna-del',
        name: 'Dr. Amit Khanna',
        specialty: 'ENT',
        availableSlots: ['09:30 AM', '01:30 PM', '04:00 PM'],
      },
    ],
  },
  {
    id: 'apollo-delhi',
    name: 'Indraprastha Apollo, Delhi',
    area: 'Sarita Vihar, New Delhi',
    city: 'Delhi',
    available: true,
    isPrototypeSample: true,
    doctors: [
      {
        id: 'dr-bhatia-del',
        name: 'Dr. Sunita Bhatia',
        specialty: 'Pediatrics',
        availableSlots: ['09:30 AM', '11:30 AM', '03:30 PM'],
      },
      {
        id: 'dr-gupta-del',
        name: 'Dr. Rahul Gupta',
        specialty: 'Neurology',
        availableSlots: ['10:30 AM', '02:00 PM', '05:00 PM'],
      },
    ],
  },

  // Pune
  {
    id: 'ruby-pune',
    name: 'Ruby Hall Clinic, Pune',
    area: 'Sassoon Road, Pune',
    city: 'Pune',
    available: true,
    isPrototypeSample: true,
    doctors: [
      {
        id: 'dr-kulkarni-pnq',
        name: 'Dr. Arvind Kulkarni',
        specialty: 'General Medicine',
        availableSlots: ['09:00 AM', '10:30 AM', '03:00 PM'],
      },
      {
        id: 'dr-patwardhan-pnq',
        name: 'Dr. Meera Patwardhan',
        specialty: 'Cardiology',
        availableSlots: ['10:00 AM', '12:00 PM', '04:30 PM'],
      },
      {
        id: 'dr-bhosale-pnq',
        name: 'Dr. Nikhil Bhosale',
        specialty: 'Orthopedics',
        availableSlots: ['09:30 AM', '01:30 PM', '04:00 PM'],
      },
    ],
  },
  {
    id: 'sahyadri-pune',
    name: 'Sahyadri Hospital, Deccan',
    area: 'Deccan Gymkhana, Pune',
    city: 'Pune',
    available: true,
    isPrototypeSample: true,
    doctors: [
      {
        id: 'dr-shinde-pnq',
        name: 'Dr. Pallavi Shinde',
        specialty: 'Dental',
        availableSlots: ['10:00 AM', '12:30 PM', '04:00 PM'],
      },
      {
        id: 'dr-deshmukh-pnq',
        name: 'Dr. Rohit Deshmukh',
        specialty: 'Dermatology',
        availableSlots: ['11:00 AM', '02:30 PM', '05:00 PM'],
      },
    ],
  },
];

export const SEARCH_MESSAGES: Record<SupportedLanguage, { found: string; empty: string }> = {
  en: {
    found: 'Available appointment slots found in prototype hospitals.',
    empty: 'No matching prototype hospitals found. Please choose a supported city and department.',
  },
  ta: {
    found: 'மாதிரி மருத்துவமனைகளில் appointment slots கிடைக்கின்றன.',
    empty: 'பொருத்தமான மருத்துவமனை இல்லை. ஆதரிக்கப்படும் நகரம் மற்றும் பிரிவைத் தேர்ந்தெடுக்கவும்.',
  },
  hi: {
    found: 'प्रोटोटाइप अस्पतालों में अपॉइंटमेंट स्लॉट उपलब्ध हैं।',
    empty: 'कोई मेल खाने वाला अस्पताल नहीं मिला। कृपया समर्थित शहर और विभाग चुनें।',
  },
};
