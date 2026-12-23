# Ram Agro AI — Complete UI/UX Repository Audit (`UI_AUDIT.md`)

**Date:** December 23, 2026  
**Repository:** `https://github.com/rohitjangir9887-spec/ram-agro-ai-app` (`com.ramagro.ai`)  
**Scope:** Full audit of `src/`, `index.html`, `capacitor.config.json`, `android/`, `cloudflare/`, and `server/`.

---

## 1. Existing Screens & Routes Audited
| Screen File | Route Key | Current State | Issues Found |
| --- | --- | --- | --- |
| `src/screens/Onboarding.jsx` | `!onboarded` | 4-slide flow | Emoji illustrations (`🌿`, `👨‍🌾`, `🔔`, `📍`), missing language picker step, missing profile setup, missing back button |
| `src/screens/HomeScreen.jsx` | `home` | Flat white v1.1 | Missing `मेरा खेत` + `मेरी फसलें` dual cards, missing split-layout scanner card with photo, missing `आज की सलाह` + `आज के काम`, missing live map preview, missing compact inline AgriGPT composer, missing community/articles previews |
| `src/screens/WeatherScreen.jsx` | `weather` | Flat v1.1 | Emojis (`✨`, `🌧️`, `🌬️`, `🌱`, `⚠️`), hardcoded colors, missing hourly chart, missing location search, missing explicit Observed/Forecast/Estimated/Cached badges, missing pause control |
| `src/screens/ScannerScreen.jsx` | `scanner` | Fullscreen camera | Missing flashlight toggle, missing front/rear camera switch, missing photo confirmation preview + affected plant part selector, missing explicit retry/permission-denied fallback |
| `src/screens/ReportScreen.jsx` | `report` | Functional | Emojis (`📤`, `🧪`, `🌿`, `💧`, `🤖`, `💾`), inline styles, missing scientific/source clarity, missing symptoms/causes separation, missing Scan Again action |
| `src/screens/LiveMapScreen.jsx` | `map` | Leaflet + Turf.js | Emojis on pins/buttons, missing Undo Last Point, missing Edit/Clear controls polish, missing zoom buttons, missing place search bar, missing link to My Farms management |
| `src/screens/CalculatorScreen.jsx` | `calculator` | NPK calc | Emojis, inline styles, missing save calculation history to Dexie, missing share button |
| `src/screens/GrainCalcScreen.jsx` | `grain` | Seed + Soil + Water | Emojis, missing area conversion tab, missing saved calculation log list, missing inline validation messages |
| `src/screens/TokenScreen.jsx` | `token` | 4-step QR flow | Inline dark green gradient intro, missing saved token history view, missing edit-previous-step clarity, needs stronger "स्थानीय टोकन — सरकारी बुकिंग नहीं" label |
| `src/screens/MarketStoreScreen.jsx` | `bazaar`/`mandi` | Combined M3 | Missing state/district/mandi filters, sort by price, favorites, price unit clarity, honest cached-data badge, proper product detail sheet |
| `src/screens/BazaarScreen.jsx` | *(unused)* | Duplicate legacy | Superseded by `MarketStoreScreen.jsx` |
| `src/screens/MandiScreen.jsx` | *(unused)* | Duplicate legacy | Superseded by `MarketStoreScreen.jsx` |
| `src/screens/CommunityScreen.jsx` | `community` | Functional | Emojis (`👍`, `💬`), missing search, crop filter chips, image attachment, copy/save/report actions, honest local-storage indicator |
| `src/screens/AgriGptScreen.jsx` | `agrigpt` | Offline KCC FAQ | Emojis, missing New Chat, Chat History, Copy/Share response, Retry, Image attach note, proper dark mode & Hinglish support |
| `src/screens/ReportsScreen.jsx` | `reports` | Basic list | Missing saved Calculations & QR Tokens sections, missing Delete with confirmation dialog, missing Severity/Date filters |
| `src/screens/ExtraScreens.jsx` | `dealers`/`schemes`/`articles`/`profile` | Bundled in 1 file | Inline styles, emojis, missing Article Detail Reader, missing Scheme save/search, missing dedicated **Settings**, **Notifications**, **Global Search**, **All Services Directory**, and **My Farms** screens |

---

## 2. Hardcoded Colors, Emojis & Duplicate Code
- **Emojis:** Found in `Onboarding.jsx`, `WeatherScreen.jsx`, `ReportScreen.jsx`, `LiveMapScreen.jsx`, `CalculatorScreen.jsx`, `GrainCalcScreen.jsx`, `TokenScreen.jsx`, `CommunityScreen.jsx`, `AgriGptScreen.jsx`, `ReportsScreen.jsx`, `ExtraScreens.jsx`, `agriData.js`. **Action:** Replace 100% of UI emojis with **`lucide-react`** + custom 2D agriculture SVG icons (`AgriIcons.jsx`).
- **Hardcoded colors:** Inline hex values (`#0F172A`, `#64748B`, `#16A34A`, `#FFFBEB`, `#ECFDF3`, `#DCFCE7`, `#E0F2FE`) spread across almost every screen. **Action:** Replace with centralized CSS variables supporting **Light (Modern Card Design 03 warm cream)**, **Dark (`#101411`)**, and **System Default**.
- **Duplicate UI:** `BazaarScreen.jsx` & `MandiScreen.jsx` duplicate `MarketStoreScreen.jsx`.
- **Missing Dark Mode:** Zero dark theme support currently.
- **Missing Offline Fonts:** Currently loaded from Google Fonts CDN only — APK needs locally bundled `@fontsource/noto-sans-devanagari` + `@fontsource/inter`.

---

## 3. Preserved Core Systems (Zero Breaking Changes)
- **Package ID:** `com.ramagro.ai` (`Ram Agro AI`)
- **Android permissions:** `INTERNET`, `CAMERA`, `ACCESS_FINE_LOCATION`, `ACCESS_COARSE_LOCATION`, `RECORD_AUDIO`, `POST_NOTIFICATIONS`
- **Offline Storage:** Dexie.js (`RamAgroOfflineDB`) — extend non-destructively to version 2 (`farms`, `calculations`, `notifications`, `chats`, `favorites`, `savedSchemes`, `savedArticles`) keeping all version 1 stores intact!
- **₹0-First Free APIs:** MET Norway (`api.met.no`) primary + Open-Meteo fallback, NASA POWER rainfall history, SoilGrids regional estimate, RainViewer radar, OpenStreetMap + Leaflet, Nominatim reverse geocoding, Turf.js geodesic area, `qrcode`, Web Speech Hindi TTS/STT.
- **Backends:** `cloudflare/worker.js` + `cloudflare/schema.sql` (₹0 D1 proxy) and `server/` (optional dev/test Express + Mongoose).
- **Honesty Safeguards:** Zero fake confidence %, zero fake live bookings, zero fake likes/active users, Crop-first verification preventing Wheat-vs-Tomato mismatches.
