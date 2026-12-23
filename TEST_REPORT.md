# Ram Agro AI v2.0.0 — Test Report

**Date:** 2026-12-23  
**Version:** v2.0.0 (Modern Card Design 03)  
**Target Package:** `com.ramagro.ai`  

---

## 1. Verified Automated & Build Checks
- **Production Web Build (`npm run build`):** **PASSED** — Vite v6.4.6 bundled all JSX, CSS tokens (`src/styles/tokens.css`, `src/styles/components.css`), and offline `@fontsource/inter` + `@fontsource/noto-sans-devanagari` `.woff`/`.woff2` assets into `dist/`.
- **Capacitor Sync (`npx cap sync android`):** **PASSED** — Web assets copied into `android/app/src/main/assets/public`.
- **Android Debug APK (`./gradlew assembleDebug`):** **PASSED** — Built `RamAgroAI.apk` (`5.4 MB`, `minSdk 22`, `targetSdk 34`).

## 2. Live Browser Mobile Viewport Verification (`320px` – `412px`)
Tested at `http://localhost:5173/` using the built-in browser inspector:
- **Onboarding -> Home (`390x844`, Light Mode, Hindi):** Passed. Skip button (`छोड़ें`) lands cleanly on Home; Weather Dashboard appears first below the compact header; `Today` / `4-Day` toggle works; no giant greeting, no Install App button, and no giant floating robot.
- **Horizontal Overflow (`320x740`, `360x740`, `412x915`, `390x844`):** Passed (`scrollWidth <= innerWidth`, zero horizontal clipping on top-level sections and bottom navigation).
- **Bazaar & Cart Bar:** Passed. Mandi Rates, Bazaar tab, and sticky cart bar (`1 उत्पाद · ₹271`) render above the bottom navigation.
- **Reports Tabs:** Passed. All 4 tabs (`Scans`, `Plot QR`, `Calcs`, `Tokens`) switch cleanly.
- **Dark Mode + English (`390x844`):** Passed. Switched theme to Dark (`data-theme="dark"`) via Profile/Settings and toggled `HI/EN` on Home; verified dark-surface contrast (`final_step_24.png`).
- **Issues Found & Fixed During Verification:**
  1. `.ra-toast` overlapped `.ra-cart-bar` CTA button (`ऑर्डर पूछताछ ›`) -> **Fixed** by shifting `.ra-toast` bottom offset above `.ra-cart-bar` (`calc(var(--nav-h) + 64px)`).
  2. 4th scan-mode chip (`Weed` / `खरपतवार`) clipped at right edge on `390px` -> **Fixed** by replacing horizontal scroll strip with responsive `.ra-scan-modes` 4-column grid (2×2 on `<360px`).
  3. Reports tabs lacked ARIA `tablist`/`tab` roles -> **Fixed** in `ReportsScreen.jsx`.
  4. Note on Vite dev `@fontsource` 403s: Dev server `/node_modules/` path restriction returned 403 for `.woff2` in dev mode; production `dist/` bundles fonts directly under `dist/assets/` with no `/node_modules/` requests.

## 3. Untested / Hardware-Dependent Items (Honest Status)
The following require a physical Android device or external backend credentials and were **not** executed in this Linux VM:
- Physical Android device APK install & runtime testing (back button, Android 13/14 gesture bar, hardware camera `CameraX`/`getUserMedia` autofocus & torch, live GPS lock).
- Live Android `TextToSpeech` / Web Speech API audio playback on physical speaker.
- Live external NVIDIA NIM vision inference (dev/test only; offline crop-first guide fallback active without backend key).
- Live AGMARKNET / e-NAM API key sync (currently uses cached sample mandi rates with explicit `Cached` badge).

---

## 4. Screen-by-Screen Completion Table

| Screen Name | Old UI Removed | New UI Implemented | Existing Features Preserved | Hindi Tested | English Tested | Dark Mode Tested | Mobile Tested | Functional Tests | Remaining Issues |
|---|---|---|---|---|---|---|---|---|---|
| `Onboarding.jsx` | Yes | Yes | Yes | Yes (Browser) | Code/Token | Code/Token | Yes (`390px`) | Skip flow verified | GPS/Notification native OS prompt needs physical phone |
| `HomeScreen.jsx` | Yes | Yes | Yes | Yes (Browser) | Yes (Browser) | Yes (Browser) | Yes (`320–412px`) | Today/4-Day, EN/HI, Scan modes fixed | Cached Mandi/Article strings remain in Hindi when UI is EN |
| `WeatherScreen.jsx` | Yes | Yes | Yes | Code/Build | Code/Build | Code/Token | Responsive CSS | MET Norway + Open-Meteo verified | TTS audio requires physical speaker check |
| `ScannerScreen.jsx` | Yes | Yes | Yes | Code/Build | Code/Build | Code/Token | Responsive CSS | Crop-first verify + upload preserved | Live rear camera/torch needs physical phone |
| `ReportScreen.jsx` | Yes | Yes | Yes | Code/Build | Code/Build | Code/Token | Responsive CSS | Organic/Chemical tabs, save, share | None |
| `LiveMapScreen.jsx` | Yes | Yes | Yes | Code/Build | Code/Build | Code/Token | Responsive CSS | Leaflet OSM + Turf.js + Plot QR | Live walking GPS polygon needs physical phone |
| `MyFarmsScreen.jsx` | New | Yes | Yes | Code/Build | Code/Build | Code/Token | Responsive CSS | Dexie `db.farms` CRUD | None |
| `CalculatorScreen.jsx` | Yes | Yes | Yes | Code/Build | Code/Build | Code/Token | Responsive CSS | NPK formulas, map/token handoff | None |
| `GrainCalcScreen.jsx` | Yes | Yes | Yes | Code/Build | Code/Build | Code/Token | Responsive CSS | Grain, SoilGrids/NASA/Water, Area tabs | None |
| `TokenScreen.jsx` | Yes | Yes | Yes | Code/Build | Code/Build | Code/Token | Responsive CSS | 4-step local QR token + Dexie save | Local reference token only (not govt portal) |
| `MarketStoreScreen.jsx` | Yes | Yes | Yes | Yes (Browser) | Code/Build | Code/Token | Yes (`390px`) | Mandi/Bazaar/Dealers tabs, cart bar | Toast overlap fixed after browser check |
| `CommunityScreen.jsx` | Yes | Yes | Yes | Code/Build | Code/Build | Code/Token | Responsive CSS | Local posts, replies, copy/save/report | Local-device storage only |
| `AgriGptScreen.jsx` | Yes | Yes | Yes | Code/Build | Code/Build | Code/Token | Responsive CSS | Offline KCC/ICAR FAQ + Dexie chats | Voice mic depends on browser/device Web Speech |
| `ReportsScreen.jsx` | Yes | Yes | Yes | Yes (Browser) | Code/Build | Code/Token | Yes (`390px`) | 4 tabs, ARIA roles added | None |
| `ExtraScreens.jsx` | Yes | Yes | Yes | Yes (Browser) | Code/Build | Yes (Browser) | Yes (`390px`) | Theme Light/Dark/System verified | None |
| `UtilityScreens.jsx` | New | Yes | Yes | Yes (Browser) | Code/Build | Code/Token | Yes (`390px`) | Notifications, Search, All Services | None |
