# Ram Agro AI — 100% मुफ़्त स्मार्ट खेती ऐप (Web + Android APK)

Ram Agro AI भारतीय किसानों के लिए बनाया गया 100% मुफ़्त, हिंदी-प्रथम (हिं / EN) स्मार्ट कृषि सुपर-ऐप है।

## शामिल सभी फ़ीचर्स
- **4-स्लाइड ऑनबोर्डिंग:** रोग पहचान, समुदाय, सूचनाएँ और लोकेशन अनुमति
- **होम डैशबोर्ड:** व्यक्तिगत अभिवादन, लाइव मौसम हीरो कार्ड, प्लांट स्कैनर व फोटो अपलोड, 4 रंगीन क्विक टाइल्स (`रोग`, `कीट`, `पोषण`, `खरपतवार`), लाइव मैप प्रीव्यू, 4×2 मुख्य सेवाएं ग्रिड, मार्केट व्यू (मंडी भाव), और फ़्लोटिंग **AgriGPT** चैट बटन
- **मौसम व AI सारांश:** `Open-Meteo` (100% मुफ़्त, बिना API Key) से लाइव तापमान, नमी, हवा, बारिश %, मिट्टी की नमी, 6-दिन पूर्वानुमान, छिड़काव का सर्वोत्तम समय, और हिंदी ऑडियो (`सुनें`)
- **लाइव प्लांट स्कैनर व रिपोर्ट:** कैमरा या गैलरी फोटो अपलोड, **NVIDIA NIM Vision** (`meta/llama-3.2-90b-vision-instruct`), गंभीरता बैज, रासायनिक दवा बनाम जैविक / देसी उपाय, 15L टंकी डोज़, हिंदी ऑडियो, WhatsApp शेयर, और ऑफ़लाइन/MongoDB सेव
- **लाइव खेत मैप:** `OpenStreetMap + Leaflet` (100% मुफ़्त) + `RainViewer` लाइव बारिश रडार + रोग अलर्ट रिपल पिन + मंडी/डीलर पिन + टैप/GPS से खेत नाप (`बीघा`, `एकड़`, `हेक्टेयर`)
- **उर्वरक कैलकुलेटर (NPK):** फ़सल अनुसार यूरिया, DAP और MOP की सही मात्रा व बोरी संख्या
- **खाद QR टोकन बुकिंग:** 4-स्टेप फ़्लो + असली स्कैन करने योग्य QR कोड टोकन
- **बाज़ार, लाइव मंडी भाव, किसान समुदाय, सरकारी योजनाएं, नज़दीकी डीलर, लेख व समाचार, प्रोफ़ाइल**

## 100% मुफ़्त टूल्स और API सेटअप
| सेवा | खर्च | सेटअप |
| --- | --- | --- |
| Open-Meteo Weather & Soil | 100% मुफ़्त (बिना Key) | पहले से चालू |
| OpenStreetMap + Leaflet | 100% मुफ़्त (बिना Key) | पहले से चालू |
| RainViewer Rain Radar | 100% मुफ़्त (बिना Key) | पहले से चालू |
| Nominatim Reverse Geocoding | 100% मुफ़्त (बिना Key) | पहले से चालू |
| Web Speech Hindi TTS/STT | 100% मुफ़्त (ब्राउज़र इनबिल्ट) | पहले से चालू |
| MongoDB Atlas (M0 512MB) | Free Forever | `server/.env` में `MONGODB_URI` जोड़ें |
| NVIDIA NIM (`build.nvidia.com`) | Free Tier Credits | `server/.env` में `NVIDIA_API_KEY` जोड़ें |
| data.gov.in Agmarknet Mandi | 100% मुफ़्त | `server/.env` में `DATA_GOV_API_KEY` जोड़ें |

## चलाना (Local / Server)
```bash
# 1. Backend (MongoDB + NVIDIA NIM)
cp server/.env.example server/.env
# server/.env में अपनी keys भरें
npm run server

# 2. Frontend (Vite Dev Server)
npm run dev
```

## APK दोबारा बिल्ड करना
```bash
npm run build
npx cap sync android
# android/ फोल्डर में:
./gradlew assembleDebug
```
आउटपुट APK: `android/app/build/outputs/apk/debug/app-debug.apk`
