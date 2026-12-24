export const MANDI_FALLBACK = [
  { id: 'm1', commodity: 'खीरा मध्यम', commodityEn: 'Cucumber (Medium)', market: 'सीकर', state: 'राजस्थान', date: '23 दिसंबर', price: 1450, change: 0.0, unit: 'Q', min: 1200, max: 1650 },
  { id: 'm2', commodity: 'टमाटर देसी', commodityEn: 'Tomato (Desi)', market: 'सीकर', state: 'राजस्थान', date: '23 दिसंबर', price: 800, change: 0.0, unit: 'Q', min: 650, max: 950 },
  { id: 'm3', commodity: 'गेहूँ मध्यम', commodityEn: 'Wheat (Medium)', market: 'सीकर', state: 'राजस्थान', date: '22 दिसंबर', price: 2680, change: 0.76, unit: 'Q', min: 2560, max: 2740 },
  { id: 'm4', commodity: 'सरसों (पीली)', commodityEn: 'Mustard Seed', market: 'जयपुर', state: 'राजस्थान', date: '23 दिसंबर', price: 5620, change: 1.42, unit: 'Q', min: 5380, max: 5790 },
  { id: 'm5', commodity: 'प्याज़ लाल', commodityEn: 'Onion (Red)', market: 'सीकर', state: 'राजस्थान', date: '23 दिसंबर', price: 1850, change: -1.15, unit: 'Q', min: 1550, max: 2100 },
  { id: 'm6', commodity: 'बाजरा देसी', commodityEn: 'Pearl Millet (Bajra)', market: 'जयपुर', state: 'राजस्थान', date: '23 दिसंबर', price: 2420, change: 0.45, unit: 'Q', min: 2290, max: 2540 },
  { id: 'm7', commodity: 'चना देसी', commodityEn: 'Gram (Chana)', market: 'चोमू', state: 'राजस्थान', date: '22 दिसंबर', price: 6150, change: 0.92, unit: 'Q', min: 5900, max: 6320 },
  { id: 'm8', commodity: 'लहसुन', commodityEn: 'Garlic', market: 'कोटा', state: 'राजस्थान', date: '23 दिसंबर', price: 11200, change: 2.1, unit: 'Q', min: 9800, max: 12400 },
  { id: 'm9', commodity: 'आलू नया', commodityEn: 'Potato (New)', market: 'आगरा', state: 'उत्तर प्रदेश', date: '23 दिसंबर', price: 1120, change: -0.5, unit: 'Q', min: 980, max: 1260 },
  { id: 'm10', commodity: 'कपास', commodityEn: 'Cotton', market: 'हनुमानगढ़', state: 'राजस्थान', date: '22 दिसंबर', price: 7340, change: 0.65, unit: 'Q', min: 7020, max: 7550 },
];

export const MARKETPLACE_PRODUCTS = [
  {
    id: 'p1', category: 'insecticide', categoryHi: 'कीटनाशक',
    name: 'Clorentis (Chlorantraniliprole 18.5% SC)', brand: 'KRISHIGIRI',
    mrp: 460, price: 271, discount: 41, sizes: 11,
    color: '#EDE9FE', accent: '#6D28D9', tag: 'सुंडी व तना छेदक नियंत्रण',
    dose: '6 ml प्रति 15L टंकी',
  },
  {
    id: 'p2', category: 'insecticide', categoryHi: 'कीटनाशक',
    name: 'Dinopym Insecticide (Dinotefuran 15% + Pymetrozine)', brand: 'KRISHIGIRI',
    mrp: 1420, price: 535, discount: 62, sizes: 8,
    color: '#CCFBF1', accent: '#0F766E', tag: 'माहू व सफेद मक्खी रोकथाम',
    dose: '8 ग्राम प्रति 15L टंकी',
  },
  {
    id: 'p3', category: 'organic', categoryHi: 'जैविक',
    name: 'NCS Alpha Botanical Extract (Thrips & Mites)', brand: 'Noble Crop Science',
    mrp: 680, price: 429, discount: 37, sizes: 5,
    color: '#DCFCE7', accent: '#15803D', tag: '100% जैविक अर्क',
    dose: '30 ml प्रति 15L टंकी',
  },
  {
    id: 'p4', category: 'fertilizer', categoryHi: 'उर्वरक/खाद',
    name: 'IFFCO Nano Urea Liquid (500 ml)', brand: 'IFFCO',
    mrp: 240, price: 225, discount: 6, sizes: 3,
    color: '#E0F2FE', accent: '#0369A1', tag: '1 बोरी दानेदार यूरिया बराबर',
    dose: '50 ml प्रति 15L टंकी',
  },
  {
    id: 'p5', category: 'fertilizer', categoryHi: 'उर्वरक/खाद',
    name: 'NPK 19:19:19 पानी में घुलनशील खाद (1 kg)', brand: 'Yara / Coromandel',
    mrp: 260, price: 195, discount: 25, sizes: 4,
    color: '#FEF3C7', accent: '#B45309', tag: 'बढ़वार व फूल के लिए',
    dose: '75 ग्राम प्रति 15L टंकी',
  },
  {
    id: 'p6', category: 'seeds', categoryHi: 'बीज',
    name: 'उन्नत गेहूँ बीज HD-2967 (40 kg बोरी)', brand: 'NSC प्रमाणित',
    mrp: 1650, price: 1420, discount: 14, sizes: 2,
    color: '#FEF9C3', accent: '#854D0E', tag: 'अधिक पैदावार · रतुआ रोधी',
    dose: '40 kg प्रति एकड़',
  },
  {
    id: 'p7', category: 'seeds', categoryHi: 'बीज',
    name: 'पीली सरसों बीज RH-749 (1 kg पैक)', brand: 'HAU प्रमाणित',
    mrp: 420, price: 325, discount: 23, sizes: 4,
    color: '#FFF7ED', accent: '#C2410C', tag: 'अधिक तेल मात्रा · पाला सहनशील',
    dose: '1.5 kg प्रति एकड़',
  },
  {
    id: 'p8', category: 'organic', categoryHi: 'जैविक',
    name: 'नीम तेल 10000 PPM + ट्राइकोडर्मा कॉम्बो', brand: 'Ram Agro जैविक',
    mrp: 550, price: 360, discount: 35, sizes: 6,
    color: '#ECFDF5', accent: '#047857', tag: 'फ़सल सुरक्षा · जैविक खेती',
    dose: '45 ml प्रति 15L टंकी',
  },
];

export const DEALERS_LIST = [
  { id: 'd1', name: 'किसान सेवा केंद्र (PACS) सीकर', type: 'सरकारी PACS', distance: '2.4 किमी', phone: '98290-00101', address: 'कृषि मंडी रोड, सीकर', lat: 27.6094, lng: 75.1399, stock: ['यूरिया', 'DAP', 'बीज'] },
  { id: 'd2', name: 'राम एग्रो बीज व खाद भंडार', type: 'अधिकृत विक्रेता', distance: '3.1 किमी', phone: '98290-00204', address: 'सांगानेर मुख्य बाज़ार, जयपुर', lat: 26.8226, lng: 75.7924, stock: ['NPK', 'कीटनाशक', 'जैविक'] },
  { id: 'd3', name: 'IFFCO किसान बाज़ार केंद्र', type: 'सहकारी केंद्र', distance: '4.8 किमी', phone: '98290-00309', address: 'चोमू अनाज मंडी के पास', lat: 27.1672, lng: 75.7241, stock: ['नैनो यूरिया', 'DAP', 'जिंक'] },
  { id: 'd4', name: 'शेखावाटी कृषि डिस्ट्रीब्यूटर', type: 'थोक वितरक', distance: '6.2 किमी', phone: '98290-00412', address: 'सिंघासन मोड़, सीकर', lat: 27.5812, lng: 75.1112, stock: ['सरसों बीज', 'गेहूँ बीज', 'दवाएँ'] },
];

export const GOVT_SCHEMES = [
  { id: 's1', name: 'PM-KISAN सम्मान निधि', benefit: '₹6,000 / वर्ष (3 किस्तें)', desc: 'छोटे व सीमांत किसानों के खाते में सीधे आर्थिक सहायता।', status: 'आवेदन खुला', url: 'https://pmkisan.gov.in' },
  { id: 's2', name: 'प्रधानमंत्री फसल बीमा योजना (PMFBY)', benefit: 'कम प्रीमियम पर पूरा फसल कवर', desc: 'ओलावृष्टि, सूखा, बाढ़ व रोग से फसल नुकसान की भरपाई।', status: 'रबी पंजीयन', url: 'https://pmfby.gov.in' },
  { id: 's3', name: 'किसान क्रेडिट कार्ड (KCC)', benefit: '4% ब्याज पर खेती ऋण', desc: 'बीज, खाद व कृषि उपकरण के लिए सस्ता सरकारी ऋण।', status: 'बैंक / CSC', url: 'https://myscheme.gov.in' },
  { id: 's4', name: 'मृदा स्वास्थ्य कार्ड (Soil Health Card)', benefit: 'मुफ़्त मिट्टी जाँच रिपोर्ट', desc: 'खेत में N-P-K और सूक्ष्म पोषक तत्वों की सही मात्रा जानें।', status: '100% मुफ़्त', url: 'https://soilhealth.dac.gov.in' },
  { id: 's5', name: 'राज किसान साथी (राजस्थान)', benefit: 'ड्रिप, तारबंदी व ट्रैक्टर सब्सिडी', desc: 'राजस्थान किसानों के लिए ऑनलाइन अनुदान व सहायता पोर्टल।', status: 'राजस्थान विशेष', url: 'https://rajkisan.rajasthan.gov.in' },
];

export const ARTICLES_NEWS = [
  { id: 'a1', tag: 'ताज़ा सलाह', title: 'गेहूँ में पीला रतुआ से बचाव का सही समय और दवा', readTime: '3 मिनट', summary: 'सुबह की ओस और 10–18°C तापमान में पीला रतुआ तेज़ी से फैलता है। शुरुआती लक्षण दिखते ही प्रोपिकोनाज़ोल का हल्का छिड़काव करें।' },
  { id: 'a2', tag: 'मौसम समाचार', title: 'रबी फसलों के लिए सुबह 7–10 बजे छिड़काव सबसे असरदार', readTime: '2 मिनट', summary: 'कम हवा (10 km/h से कम) और तेज़ धूप न होने पर दवा पत्तियों पर अच्छी तरह चिपकती है और उड़ती नहीं।' },
  { id: 'a3', tag: 'जैविक खेती', title: 'घर पर नीम तेल और जीवामृत कैसे बनाएँ (कम खर्च)', readTime: '4 मिनट', summary: 'रासायनिक दवा का खर्च 40% तक घटाने के लिए हर 15 दिन में नीम अर्क का छिड़काव करें।' },
  { id: 'a4', tag: 'मंडी अपडेट', title: 'सीकर और जयपुर मंडी में सरसों व चने के भाव में हल्की तेजी', readTime: '2 मिनट', summary: 'माँग बढ़ने से पीली सरसों ₹5,620 और चना ₹6,150 प्रति क्विंटल के ऊपर कारोबार कर रहे हैं।' },
];

export const INITIAL_COMMUNITY_POSTS = [
  {
    id: 'c1', author: 'महेश चौधरी', village: 'सीकर, राजस्थान', crop: 'गेहूँ',
    title: 'मेरी गेहूँ की पत्तियाँ नीचे से पीली पड़ रही हैं, क्या यूरिया डालूँ?',
    body: 'बुवाई को 32 दिन हुए हैं और पहली सिंचाई के बाद पीलापन दिख रहा है।',
    likes: 14, createdAt: new Date(Date.now() - 3600 * 1000 * 5).toISOString(),
    replies: [
      { id: 'r1', author: 'कृषि मित्र सुरेश', text: 'ज़्यादा नमी या जिंक की कमी हो सकती है। एक बार नैनो यूरिया + जिंक का हल्का स्प्रे करें।', createdAt: new Date(Date.now() - 3600 * 1000 * 3).toISOString() },
    ],
  },
  {
    id: 'c2', author: 'राजेन्द्र मीणा', village: 'चोमू, जयपुर', crop: 'सरसों',
    title: 'सरसों में माहू (Aphids) के लिए सबसे अच्छा जैविक तरीका क्या है?',
    body: 'फूल आने की अवस्था है इसलिए तेज़ केमिकल स्प्रे से बचना चाहता हूँ।',
    likes: 21, createdAt: new Date(Date.now() - 3600 * 1000 * 18).toISOString(),
    replies: [
      { id: 'r2', author: 'राम एग्रो विशेषज्ञ', text: 'शाम 5 बजे के बाद नीम तेल (50 ml / 15L टंकी) का छिड़काव करें, मधुमक्खियों को नुकसान नहीं होगा।', createdAt: new Date(Date.now() - 3600 * 1000 * 12).toISOString() },
    ],
  },
];

export const INITIAL_REPORTS = [
  {
    id: 'rep1', crop: 'गेहूँ', category: 'disease',
    diseaseName: 'पीला रतुआ (Yellow Rust)', diseaseNameEn: 'Yellow Rust',
    subtitle: 'नमूना संदर्भ रिपोर्ट (पुष्टि ज़रूरी)', severity: 'moderate',
    chemical: { name: 'प्रोपिकोनाज़ोल 25% EC', type: 'कवकनाशी', amount: '15 ml', perUnit: '15L टंकी', timing: '6–9 सुबह', repeat: '12 दिन' },
    organic: { name: 'नीम तेल + खट्टी छाछ अर्क', type: 'जैविक उपाय', amount: '50 ml', perUnit: '15L टंकी', timing: 'शाम 5 बजे', repeat: '7 दिन' },
    tips: ['प्रभावित क्षेत्र पर पहले छिड़काव करें', 'अत्यधिक यूरिया न डालें', 'आस-पास के खेतों को भी चेक करें'],
    location: 'सांगानेर, जयपुर', source: 'sample', createdAt: new Date(Date.now() - 3600 * 1000 * 4).toISOString(),
  },
  {
    id: 'rep2', crop: 'टमाटर', category: 'disease',
    diseaseName: 'अगेती झुलसा (Early Blight)', diseaseNameEn: 'Early Blight',
    subtitle: 'नमूना संदर्भ रिपोर्ट (पुष्टि ज़रूरी)', severity: 'treated',
    chemical: { name: 'मैनकोज़ेब 75% WP', type: 'कवकनाशी', amount: '40 ग्राम', perUnit: '15L टंकी', timing: '6–9 सुबह', repeat: '10 दिन' },
    organic: { name: 'ट्राइकोडर्मा + नीम तेल', type: 'जैविक उपाय', amount: '50 ml', perUnit: '15L टंकी', timing: 'शाम 5 बजे', repeat: '7 दिन' },
    tips: ['धब्बे वाली निचली पत्तियाँ हटाएँ', 'शाम को पत्तियों पर पानी न डालें', 'पौधों के बीच हवा की जगह रखें'],
    location: 'सीकर, राजस्थान', source: 'sample', createdAt: new Date(Date.now() - 3600 * 1000 * 72).toISOString(),
  },
];

export const SCAN_FALLBACKS = {
  disease: {
    crop: 'टमाटर / आलू', category: 'disease',
    diseaseName: 'अगेती झुलसा (Early Blight)', diseaseNameEn: 'Early Blight',
    subtitle: 'ऑफ़लाइन ICAR लक्षण संदर्भ — पुष्टि ज़रूरी', severity: 'moderate',
    chemical: { name: 'मैनकोज़ेब 75% WP', type: 'कवकनाशी (Fungicide)', amount: '40 ग्राम', perUnit: '15L टंकी', timing: '6–9 सुबह', repeat: '10 दिन' },
    organic: { name: 'नीम तेल + ट्राइकोडर्मा', type: 'प्राकृतिक / जैविक', amount: '50 ml', perUnit: '15L टंकी', timing: 'शाम 5 बजे', repeat: '7 दिन' },
    tips: ['अधिक धब्बे वाली निचली पत्तियाँ तुरंत हटा दें।', 'शाम के समय पत्तियों पर ऊपर से पानी न डालें।', 'पौधों के बीच हवा आने-जाने की उचित जगह रखें।'],
  },
  pest: {
    crop: 'सरसों / कपास', category: 'pest',
    diseaseName: 'माहू कीट (Aphids)', diseaseNameEn: 'Aphids Infestation',
    subtitle: 'ऑफ़लाइन ICAR लक्षण संदर्भ — पुष्टि ज़रूरी', severity: 'moderate',
    chemical: { name: 'इमिडाक्लोप्रिड 17.8% SL', type: 'कीटनाशक (Insecticide)', amount: '5 ml', perUnit: '15L टंकी', timing: 'शाम 4–6 बजे', repeat: '12 दिन' },
    organic: { name: 'नीम अर्क 10000 PPM', type: 'जैविक कीट नियंत्रण', amount: '45 ml', perUnit: '15L टंकी', timing: 'शाम 5 बजे', repeat: '7 दिन' },
    tips: ['पीले चिपचिपे ट्रैप (Yellow Sticky Traps) लगाएँ।', 'फूल आने पर दोपहर में स्प्रे न करें ताकि मधुमक्खी बचें।', 'नाइट्रोजन खाद की अधिकता से बचें।'],
  },
  nutrient: {
    crop: 'गेहूँ / धान', category: 'nutrient',
    diseaseName: 'नाइट्रोजन व जिंक कमी', diseaseNameEn: 'Nitrogen / Zinc Deficiency',
    subtitle: 'ऑफ़लाइन लक्षण संदर्भ — मिट्टी जाँच कराएँ', severity: 'low',
    chemical: { name: 'नैनो यूरिया + चिलेटेड जिंक', type: 'पर्णीय खाद', amount: '50 ml + 15 g', perUnit: '15L टंकी', timing: '7–10 सुबह', repeat: '14 दिन' },
    organic: { name: 'जीवामृत + वर्मीवॉश', type: 'जैविक पोषण', amount: '500 ml', perUnit: '15L टंकी', timing: 'सुबह/शाम', repeat: '10 दिन' },
    tips: ['हल्की नमी रहते ही छिड़काव करें।', 'मुफ़्त मिट्टी जाँच (Soil Health Card) ज़रूर कराएँ।', 'संतुलित NPK मात्रा का पालन करें।'],
  },
  weed: {
    crop: 'गेहूँ', category: 'weed',
    diseaseName: 'मंडूसी / जंगली घास', diseaseNameEn: 'Phalaris minor / Weed',
    subtitle: 'ऑफ़लाइन खरपतवार संदर्भ — पुष्टि ज़रूरी', severity: 'low',
    chemical: { name: 'क्लॉडिनाफॉप 15% WP', type: 'खरपतवारनाशी', amount: '16 ग्राम', perUnit: '15L टंकी', timing: 'पहली सिंचाई बाद', repeat: 'एक बार' },
    organic: { name: 'हाथ से निराई-गुड़ाई / मल्चिंग', type: 'प्राकृतिक विधि', amount: 'खेत अनुसार', perUnit: '1 बीघा', timing: 'सुबह', repeat: '20 दिन' },
    tips: ['फ्लैट फैन नोज़ल का ही उपयोग करें।', 'गीली ज़मीन पर शाम के समय स्प्रे न करें।', 'अगले सीज़न फसल चक्र बदलकर बुवाई करें।'],
  },
};
