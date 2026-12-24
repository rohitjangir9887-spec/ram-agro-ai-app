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

export const OUTBREAK_ALERTS = [
  { id: 'o1', name: 'पीला रतुआ · गेहूँ', village: 'सांगानेर', dist: '8 किमी', severity: 'Watch', lat: 26.835, lng: 75.798 },
  { id: 'o2', name: 'माहू कीट · सरसों', village: 'चोमू', dist: '14 किमी', severity: 'Alert', lat: 27.167, lng: 75.724 },
  { id: 'o3', name: 'अगेती झुलसा · टमाटर', village: 'बगरू', dist: '18 किमी', severity: 'Low', lat: 26.814, lng: 75.552 },
];

// Fallback local copies so APK works 100% offline before backend URL is configured
export const OFFLINE_MANDI = [
  { id: 'm1', commodity: 'खीरा मध्यम', market: 'सीकर', date: '23 दिसंबर', price: 1450, change: 0.0, unit: 'Q' },
  { id: 'm2', commodity: 'टमाटर देसी', market: 'सीकर', date: '23 दिसंबर', price: 800, change: 0.0, unit: 'Q' },
  { id: 'm3', commodity: 'गेहूँ मध्यम', market: 'सीकर', date: '22 दिसंबर', price: 2680, change: 0.76, unit: 'Q' },
  { id: 'm4', commodity: 'सरसों (पीली)', market: 'जयपुर', date: '23 दिसंबर', price: 5620, change: 1.42, unit: 'Q' },
  { id: 'm5', commodity: 'प्याज़ लाल', market: 'सीकर', date: '23 दिसंबर', price: 1850, change: -1.15, unit: 'Q' },
  { id: 'm6', commodity: 'बाजरा देसी', market: 'जयपुर', date: '23 दिसंबर', price: 2420, change: 0.45, unit: 'Q' },
  { id: 'm7', commodity: 'चना देसी', market: 'चोमू', date: '22 दिसंबर', price: 6150, change: 0.92, unit: 'Q' },
  { id: 'm8', commodity: 'लहसुन', market: 'कोटा', date: '23 दिसंबर', price: 11200, change: 2.1, unit: 'Q' },
];

export const OFFLINE_PRODUCTS = [
  { id: 'p1', category: 'insecticide', categoryHi: 'कीटनाशक', name: 'Clorentis (Chlorantraniliprole 18.5% SC)', brand: 'KRISHIGIRI', mrp: 460, price: 271, discount: 41, sizes: 11, color: '#EDE9FE', accent: '#6D28D9', dose: '6 ml / 15L' },
  { id: 'p2', category: 'insecticide', categoryHi: 'कीटनाशक', name: 'Dinopym Insecticide (Dinotefuran 15%)', brand: 'KRISHIGIRI', mrp: 1420, price: 535, discount: 62, sizes: 8, color: '#CCFBF1', accent: '#0F766E', dose: '8 g / 15L' },
  { id: 'p3', category: 'organic', categoryHi: 'जैविक', name: 'NCS Alpha Botanical Extract', brand: 'Noble Crop Science', mrp: 680, price: 429, discount: 37, sizes: 5, color: '#DCFCE7', accent: '#15803D', dose: '30 ml / 15L' },
  { id: 'p4', category: 'fertilizer', categoryHi: 'उर्वरक/खाद', name: 'IFFCO Nano Urea Liquid (500 ml)', brand: 'IFFCO', mrp: 240, price: 225, discount: 6, sizes: 3, color: '#E0F2FE', accent: '#0369A1', dose: '50 ml / 15L' },
  { id: 'p5', category: 'fertilizer', categoryHi: 'उर्वरक/खाद', name: 'NPK 19:19:19 पानी में घुलनशील (1 kg)', brand: 'Coromandel', mrp: 260, price: 195, discount: 25, sizes: 4, color: '#FEF3C7', accent: '#B45309', dose: '75 g / 15L' },
  { id: 'p6', category: 'seeds', categoryHi: 'बीज', name: 'उन्नत गेहूँ बीज HD-2967 (40 kg)', brand: 'NSC प्रमाणित', mrp: 1650, price: 1420, discount: 14, sizes: 2, color: '#FEF9C3', accent: '#854D0E', dose: '40 kg / एकड़' },
  { id: 'p7', category: 'organic', categoryHi: 'जैविक', name: 'नीम तेल 10000 PPM + ट्राइकोडर्मा', brand: 'Ram Agro जैविक', mrp: 550, price: 360, discount: 35, sizes: 6, color: '#ECFDF5', accent: '#047857', dose: '45 ml / 15L' },
];

export const OFFLINE_DEALERS = [
  { id: 'd1', name: 'किसान सेवा केंद्र (PACS) सीकर', type: 'सरकारी PACS', distance: '2.4 किमी', phone: '98290-00101', address: 'कृषि मंडी रोड, सीकर', lat: 27.6094, lng: 75.1399, stock: ['यूरिया', 'DAP', 'बीज'] },
  { id: 'd2', name: 'राम एग्रो बीज व खाद भंडार', type: 'अधिकृत विक्रेता', distance: '3.1 किमी', phone: '98290-00204', address: 'सांगानेर मुख्य बाज़ार, जयपुर', lat: 26.8226, lng: 75.7924, stock: ['NPK', 'कीटनाशक', 'जैविक'] },
  { id: 'd3', name: 'IFFCO किसान बाज़ार केंद्र', type: 'सहकारी केंद्र', distance: '4.8 किमी', phone: '98290-00309', address: 'चोमू अनाज मंडी के पास', lat: 27.1672, lng: 75.7241, stock: ['नैनो यूरिया', 'DAP', 'जिंक'] },
];

export const OFFLINE_SCHEMES = [
  { id: 's1', name: 'PM-KISAN सम्मान निधि', benefit: '₹6,000 / वर्ष', desc: 'छोटे व सीमांत किसानों को सीधे खाते में 3 किस्तें।', status: 'आवेदन खुला', url: 'https://pmkisan.gov.in' },
  { id: 's2', name: 'प्रधानमंत्री फसल बीमा योजना (PMFBY)', benefit: 'फसल नुकसान कवर', desc: 'ओलावृष्टि, सूखा, बाढ़ व रोग से सुरक्षा।', status: 'रबी पंजीयन', url: 'https://pmfby.gov.in' },
  { id: 's3', name: 'किसान क्रेडिट कार्ड (KCC)', benefit: '4% ब्याज ऋण', desc: 'बीज, खाद व कृषि कार्य के लिए सस्ता ऋण।', status: 'बैंक / CSC', url: 'https://myscheme.gov.in' },
  { id: 's4', name: 'मृदा स्वास्थ्य कार्ड', benefit: 'मुफ़्त मिट्टी जाँच', desc: 'खेत की मिट्टी में N-P-K की सही मात्रा जानें।', status: '100% मुफ़्त', url: 'https://soilhealth.dac.gov.in' },
  { id: 's5', name: 'राज किसान साथी (राजस्थान)', benefit: 'ड्रिप / तारबंदी सब्सिडी', desc: 'ऑनलाइन कृषि अनुदान पोर्टल।', status: 'राजस्थान विशेष', url: 'https://rajkisan.rajasthan.gov.in' },
];

export const OFFLINE_ARTICLES = [
  { id: 'a1', tag: 'ताज़ा सलाह', title: 'गेहूँ में पीला रतुआ से बचाव का सही समय', readTime: '3 मिनट', summary: 'ओस और 10–18°C तापमान में पीला रतुआ फैलता है; लक्षण दिखते ही प्रोपिकोनाज़ोल का हल्का छिड़काव करें।' },
  { id: 'a2', tag: 'मौसम समाचार', title: 'सुबह 7–10 बजे छिड़काव सबसे असरदार', readTime: '2 मिनट', summary: 'कम हवा (<10 km/h) में दवा पत्तियों पर अच्छे से लगती है और उड़ती नहीं।' },
  { id: 'a3', tag: 'जैविक खेती', title: 'घर पर नीम तेल व जीवामृत बनाएँ', readTime: '4 मिनट', summary: 'दवा खर्च 40% तक कम करने के लिए हर 15 दिन में जैविक अर्क छिड़कें।' },
];

export const OFFLINE_SCAN_TEMPLATES = {
  disease: {
    crop: 'टमाटर / आलू', category: 'disease',
    diseaseName: 'अगेती झुलसा (Early Blight)', subtitle: 'ऑफ़लाइन ICAR लक्षण संदर्भ — पुष्टि ज़रूरी',
    severity: 'moderate',
    chemical: { name: 'मैनकोज़ेब 75% WP', type: 'कवकनाशी (Fungicide)', amount: '40 ग्राम', perUnit: '15L टंकी', timing: '6–9 सुबह', repeat: '10 दिन' },
    organic: { name: 'नीम तेल + ट्राइकोडर्मा', type: 'जैविक उपाय', amount: '50 ml', perUnit: '15L टंकी', timing: 'शाम 5 बजे', repeat: '7 दिन' },
    tips: ['धब्बे वाली निचली पत्तियाँ तुरंत हटा दें।', 'शाम को पत्तियों पर ऊपर से पानी न डालें।', 'पौधों के बीच हवा आने-जाने की जगह रखें।'],
  },
  pest: {
    crop: 'सरसों / कपास', category: 'pest',
    diseaseName: 'माहू कीट (Aphids)', subtitle: 'ऑफ़लाइन ICAR लक्षण संदर्भ — पुष्टि ज़रूरी',
    severity: 'moderate',
    chemical: { name: 'इमिडाक्लोप्रिड 17.8% SL', type: 'कीटनाशक', amount: '5 ml', perUnit: '15L टंकी', timing: 'शाम 4–6 बजे', repeat: '12 दिन' },
    organic: { name: 'नीम अर्क 10000 PPM', type: 'जैविक नियंत्रण', amount: '45 ml', perUnit: '15L टंकी', timing: 'शाम 5 बजे', repeat: '7 दिन' },
    tips: ['पीले चिपचिपे ट्रैप लगाएँ।', 'फूल अवस्था में दोपहर में स्प्रे न करें।', 'अत्यधिक यूरिया से बचें।'],
  },
  nutrient: {
    crop: 'गेहूँ / धान', category: 'nutrient',
    diseaseName: 'नाइट्रोजन व जिंक कमी', subtitle: 'ऑफ़लाइन लक्षण संदर्भ — मिट्टी जाँच कराएँ',
    severity: 'low',
    chemical: { name: 'नैनो यूरिया + जिंक', type: 'पर्णीय खाद', amount: '50 ml + 15g', perUnit: '15L टंकी', timing: '7–10 सुबह', repeat: '14 दिन' },
    organic: { name: 'जीवामृत + वर्मीवॉश', type: 'जैविक पोषण', amount: '500 ml', perUnit: '15L टंकी', timing: 'सुबह/शाम', repeat: '10 दिन' },
    tips: ['हल्की नमी में छिड़काव करें।', 'मुफ़्त मिट्टी जाँच (Soil Health Card) कराएँ।', 'संतुलित NPK मात्रा रखें।'],
  },
  weed: {
    crop: 'गेहूँ', category: 'weed',
    diseaseName: 'मंडूसी / जंगली घास', subtitle: 'ऑफ़लाइन खरपतवार संदर्भ — पुष्टि ज़रूरी',
    severity: 'low',
    chemical: { name: 'क्लॉडिनाफॉप 15% WP', type: 'खरपतवारनाशी', amount: '16 ग्राम', perUnit: '15L टंकी', timing: 'पहली सिंचाई बाद', repeat: 'एक बार' },
    organic: { name: 'निराई-गुड़ाई / मल्चिंग', type: 'प्राकृतिक विधि', amount: 'खेत अनुसार', perUnit: '1 बीघा', timing: 'सुबह', repeat: '20 दिन' },
    tips: ['फ्लैट फैन नोज़ल प्रयोग करें।', 'गीली ज़मीन पर शाम को स्प्रे न करें।', 'फसल चक्र बदलकर बुवाई करें।'],
  },
};

// Crop-specific disease guides so e.g. Wheat never shows Tomato Early Blight!
export const CROP_DISEASE_GUIDES = {
  गेहूँ: {
    diseaseName: 'पीला रतुआ / भूरा रतुआ (Yellow Rust)',
    chemical: { name: 'प्रोपिकोनाज़ोल 25% EC', type: 'कवकनाशी', amount: '15 ml', perUnit: '15L टंकी', timing: '6–9 सुबह', repeat: '12 दिन' },
    organic: { name: 'नीम तेल + खट्टी छाछ', type: 'जैविक सहायक', amount: '50 ml', perUnit: '15L टंकी', timing: 'शाम 5 बजे', repeat: '7 दिन' },
    tips: ['पत्ती पर पीला पाउडर लगे तो रतुआ संभावित है — विशेषज्ञ पुष्टि करें।', 'अत्यधिक यूरिया न डालें।', '12 दिन बाद खेत पुनः जाँचें।'],
  },
  सरसों: {
    diseaseName: 'सफ़ेद रतुआ / पत्ती धब्बा (White Rust)',
    chemical: { name: 'मैनकोज़ेब 75% WP', type: 'कवकनाशी', amount: '40 ग्राम', perUnit: '15L टंकी', timing: '6–9 सुबह', repeat: '10 दिन' },
    organic: { name: 'नीम अर्क + ट्राइकोडर्मा', type: 'जैविक सहायक', amount: '45 ml', perUnit: '15L टंकी', timing: 'शाम 5 बजे', repeat: '7 दिन' },
    tips: ['संक्रमित निचली पत्तियाँ हटा दें।', 'खेत में जलभराव न होने दें।', 'फूल अवस्था में दोपहर का स्प्रे टालें।'],
  },
  प्याज़: {
    diseaseName: 'बैंगनी धब्बा (Purple Blotch)',
    chemical: { name: 'मैनकोज़ेब 75% WP + स्टीकर', type: 'कवकनाशी', amount: '40 ग्राम', perUnit: '15L टंकी', timing: '6–9 सुबह', repeat: '10 दिन' },
    organic: { name: 'नीम तेल 10000 PPM', type: 'जैविक सहायक', amount: '45 ml', perUnit: '15L टंकी', timing: 'शाम 5 बजे', repeat: '7 दिन' },
    tips: ['पत्ती पर सफेद किनारे वाले बैंगनी धब्बे देखें।', 'शाम को ऊपर से पानी न डालें।', 'हवा आने-जाने के लिए उचित दूरी रखें।'],
  },
  धान: {
    diseaseName: 'झोंका / ब्लास्ट रोग (Blast)',
    chemical: { name: 'ट्राइसाइक्लाज़ोल 75% WP', type: 'कवकनाशी', amount: '10 ग्राम', perUnit: '15L टंकी', timing: '6–9 सुबह', repeat: '12 दिन' },
    organic: { name: 'स्यूडोमोनास / नीम अर्क', type: 'जैविक सहायक', amount: '50 ml', perUnit: '15L टंकी', timing: 'शाम 5 बजे', repeat: '7 दिन' },
    tips: ['नाव आकार के धब्बों की जाँच करें।', 'नाइट्रोजन खाद एक साथ अधिक न डालें।', 'खेत की मेड़ साफ रखें।'],
  },
  बाजरा: {
    diseaseName: 'जोगिया / डाउनी मिल्ड्यू',
    chemical: { name: 'मेटालैक्सिल + मैनकोज़ेब', type: 'कवकनाशी', amount: '35 ग्राम', perUnit: '15L टंकी', timing: '6–9 सुबह', repeat: '10 दिन' },
    organic: { name: 'नीम तेल + रोगग्रस्त पौधे हटाना', type: 'जैविक विधि', amount: '45 ml', perUnit: '15L टंकी', timing: 'शाम', repeat: '7 दिन' },
    tips: ['प्रभावित पौधों को उखाड़कर खेत से दूर नष्ट करें।', 'अगले सीज़न बीजोपचार अवश्य करें।', 'उचित जल निकासी रखें।'],
  },
  चना: {
    diseaseName: 'उकठा रोग (Wilt)',
    chemical: { name: 'कार्बेन्डाजिम (जड़ ड्रेन्चिंग हेतु)', type: 'कवकनाशी', amount: '20 ग्राम', perUnit: '15L टंकी', timing: 'सुबह', repeat: 'आवश्यकतानुसार' },
    organic: { name: 'ट्राइकोडर्मा विरिडी (मिट्टी/बीज)', type: 'जैविक उपाय', amount: '1 kg / एकड़', perUnit: 'खाद में मिलाकर', timing: 'बुवाई/सिंचाई', repeat: '1 बार' },
    tips: ['सूखते पौधे की जड़ चीरकर कालापन देखें।', 'फ़सल चक्र बदलकर बुवाई करें।', 'खेत में ज़्यादा पानी जमा न रखें।'],
  },
  कपास: {
    diseaseName: 'पत्ती मरोड़ / झुलसा',
    chemical: { name: 'कॉपर ऑक्सीक्लोराइड 50% WP', type: 'कवकनाशी', amount: '40 ग्राम', perUnit: '15L टंकी', timing: '6–9 सुबह', repeat: '12 दिन' },
    organic: { name: 'नीम तेल + पीला स्टिकी ट्रैप', type: 'जैविक सहायक', amount: '50 ml', perUnit: '15L टंकी', timing: 'शाम 5 बजे', repeat: '7 दिन' },
    tips: ['सफेद मक्खी पर नियंत्रण रखें।', 'प्रभावित पत्तियाँ हटाएँ।', 'KVK विशेषज्ञ से पुष्टि करें।'],
  },
  टमाटर: {
    diseaseName: 'अगेती झुलसा (Early Blight)',
    chemical: { name: 'मैनकोज़ेब 75% WP', type: 'कवकनाशी (Fungicide)', amount: '40 ग्राम', perUnit: '15L टंकी', timing: '6–9 सुबह', repeat: '10 दिन' },
    organic: { name: 'नीम तेल + ट्राइकोडर्मा', type: 'जैविक उपाय', amount: '50 ml', perUnit: '15L टंकी', timing: 'शाम 5 बजे', repeat: '7 दिन' },
    tips: ['धब्बे वाली निचली पत्तियाँ तुरंत हटा दें।', 'शाम को पत्तियों पर ऊपर से पानी न डालें।', 'पौधों के बीच हवा की जगह रखें।'],
  },
};

export const OFFLINE_INITIAL_REPORTS = [
  { id: 'rep_1', ...OFFLINE_SCAN_TEMPLATES.disease, crop: 'टमाटर', severity: 'treated', location: 'सीकर, राजस्थान', createdAt: new Date(Date.now() - 86400000 * 3).toISOString() },
  { id: 'rep_2', crop: 'गेहूँ', category: 'disease', diseaseName: 'पीला रतुआ (Yellow Rust)', subtitle: 'नमूना संदर्भ रिपोर्ट (पुष्टि ज़रूरी)', severity: 'moderate', chemical: { name: 'प्रोपिकोनाज़ोल 25% EC', type: 'कवकनाशी', amount: '15 ml', perUnit: '15L टंकी', timing: '6–9 सुबह', repeat: '12 दिन' }, organic: { name: 'नीम तेल + खट्टी छाछ', type: 'जैविक उपाय', amount: '50 ml', perUnit: '15L टंकी', timing: 'शाम 5 बजे', repeat: '7 दिन' }, tips: ['प्रभावित हिस्से पर तुरंत छिड़काव करें', 'अधिक यूरिया न डालें', 'आस-पास का खेत भी जाँचें'], location: 'सांगानेर, जयपुर', createdAt: new Date(Date.now() - 14400000).toISOString() },
];

export const OFFLINE_INITIAL_POSTS = [
  {
    id: 'c1', author: 'महेश चौधरी', village: 'सीकर, राजस्थान', crop: 'गेहूँ',
    title: 'मेरी गेहूँ की पत्तियाँ नीचे से पीली पड़ रही हैं, क्या यूरिया डालूँ?',
    body: 'बुवाई को 32 दिन हुए हैं, पहली सिंचाई के बाद पीलापन दिख रहा है।',
    likes: 14, createdAt: new Date(Date.now() - 18000000).toISOString(),
    replies: [{ id: 'r1', author: 'कृषि मित्र सुरेश', text: 'ज़्यादा नमी या जिंक की कमी हो सकती है। नैनो यूरिया + जिंक का हल्का स्प्रे करें।' }],
  },
  {
    id: 'c2', author: 'राजेन्द्र मीणा', village: 'चोमू, जयपुर', crop: 'सरसों',
    title: 'सरसों में माहू (Aphids) के लिए सबसे बढ़िया जैविक तरीका?',
    body: 'फूल अवस्था है इसलिए तेज़ केमिकल से बचना चाहता हूँ।',
    likes: 21, createdAt: new Date(Date.now() - 64800000).toISOString(),
    replies: [{ id: 'r2', author: 'राम एग्रो विशेषज्ञ', text: 'शाम 5 बजे के बाद नीम तेल (50 ml / 15L) का छिड़काव करें।' }],
  },
];
