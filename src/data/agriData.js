// 100% Free Crop NPK database & reference data (available offline inside APK!)

export const CROPS_NPK = [
  { id: 'wheat', name: 'गेहूँ', nameEn: 'Wheat', n: 120, p: 60, k: 40, icon: '🌾' },
  { id: 'paddy', name: 'धान', nameEn: 'Paddy (Rice)', n: 75, p: 25, k: 34.5, icon: '🌾' },
  { id: 'mustard', name: 'सरसों', nameEn: 'Mustard', n: 80, p: 40, k: 20, icon: '🌼' },
  { id: 'tomato', name: 'टमाटर', nameEn: 'Tomato', n: 100, p: 60, k: 60, icon: '🍅' },
  { id: 'onion', name: 'प्याज़', nameEn: 'Onion', n: 100, p: 50, k: 50, icon: '🧅' },
  { id: 'bajra', name: 'बाजरा', nameEn: 'Bajra', n: 60, p: 30, k: 20, icon: '🌽' },
  { id: 'cotton', name: 'कपास', nameEn: 'Cotton', n: 90, p: 45, k: 45, icon: '☁️' },
  { id: 'chana', name: 'चना', nameEn: 'Gram (Chana)', n: 20, p: 40, k: 20, icon: '🫘' },
];

export const UNIT_TO_ACRE = {
  acre: { label: 'एकड़', factor: 1 },
  hectare: { label: 'हेक्टेयर', factor: 2.471 },
  bigha: { label: 'बीघा (राज.)', factor: 0.625 },
  guntha: { label: 'गुंटा', factor: 0.025 },
};

export const OUTBREAK_ALERTS = [];

// Fallback local copies so APK works 100% offline before backend URL is configured
export const OFFLINE_MANDI = [];

export const OFFLINE_PRODUCTS = [];

export const OFFLINE_DEALERS = [];

export const OFFLINE_SCHEMES = [
 {id:'pmkisan',name:'PM-KISAN सम्मान निधि',benefit:'आय सहायता',desc:'पात्रता, पंजीकरण और लाभार्थी स्थिति सरकारी पोर्टल पर जाँचें।',status:'केंद्र',url:'https://pmkisan.gov.in/'},
 {id:'pmfby',name:'प्रधानमंत्री फसल बीमा योजना',benefit:'फसल बीमा',desc:'फसल, जिला, प्रीमियम और आवेदन की समय सीमा पोर्टल पर जाँचें।',status:'केंद्र',url:'https://pmfby.gov.in/'},
 {id:'pmksy',name:'प्रधानमंत्री कृषि सिंचाई योजना',benefit:'सिंचाई',desc:'सिंचाई संबंधी दिशा-निर्देश और योजना विवरण।',status:'केंद्र',url:'https://pmksy.gov.in/'},
 {id:'rajkisan',name:'राज किसान साथी',benefit:'राजस्थान कृषि सेवाएँ',desc:'राजस्थान की कृषि योजनाओं की पात्रता व आवेदन की स्थिति पोर्टल पर देखें।',status:'राजस्थान',url:'https://rajkisan.rajasthan.gov.in/'}
];

export const OFFLINE_ARTICLES = [];



// Crop-specific disease guides so e.g. Wheat never shows Tomato Early Blight!


export const OFFLINE_INITIAL_REPORTS = [];

export const OFFLINE_INITIAL_POSTS = [];
