# Ram Agro AI (Native Android)

Offline-first smart farming assistant built with **Kotlin**, **Jetpack Compose**, **Material 3**, **Room**, and **DataStore** for Indian farmers (bilingual Hindi / English).

## Core Features
- **Bilingual Onboarding & Home**: 6-step Hindi/English setup, live weather card with spray window status, quick access grid, mandi preview, and farming guides.
- **Weather & Satellite Data**: Zero-cost MET Norway primary forecast with Open-Meteo fallback, RainViewer radar overlay, Nominatim place search, NASA POWER rainfall history, and SoilGrids soil estimates.
- **Crop Scanner & Reports**: CameraX live preview with flash, lens toggle, and Android Photo Picker (`PickVisualMedia`), offline ICAR symptom guide, chemical/organic treatment cards, TTS playback, and Room-backed report history.
- **My Farms, Diary & Live Map**: Local farm plot & activity diary management, interactive OpenStreetMap tile Canvas with GPS boundary measurement (Pucca/Kachha Bigha), outbreak/dealer markers, and ZXing Plot QR codes.
- **Calculators & Local QR Token**: NPK Fertilizer (Urea/DAP/MOP) calculator, Seed & Water Budget calculator, Rajasthan Bigha converter, and 4-step offline QR slip generator with WhatsApp sharing.
- **Natural Farming Hub**: All 18 organic formulations with live acreage dosage scaling, ingredients, preparation steps, and NFSM/video links.
- **Mandi, Bazaar & Dealers**: Offline mandi rates with price comparison chart, e-NAM portal link, agri product catalog with WhatsApp inquiry list, and local dealer/PACS directory.
- **Community & AgriGPT Offline Guide**: Local Q&A posts with photo attachments and replies, plus certified offline ICAR/KCC FAQ chat with Android SpeechRecognizer voice input and TextToSpeech output.
- **Schemes, Guides & Profile**: Government scheme bookmarks with official links, articles with audio reading, Light/Dark/System theme toggle, and optional Admin settings for a custom backend URL or API key.

## Tech Stack
- Kotlin + Jetpack Compose (Material 3)
- Bundled fonts: `Inter` & `Noto Sans Devanagari`
- Room Database (11 offline tables) + DataStore Preferences
- OkHttp + Kotlinx Serialization + Coil 3 + ZXing + CameraX
