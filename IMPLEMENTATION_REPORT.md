# Ram Agro AI — old UI functional upgrade (draft)
Date: 24 December 2026

## Scope and baseline
The original application tree 2478235d739e51e54fef216093c50e7c250b9455 was restored to main at 46d07f23d1b393d4baf61a64de3759d8c3fcc628. This branch builds on that restored UI, not the previous replacement design. Home, weather, scanner, profile and existing page layouts remain the foundation. Do not merge this draft until the remaining gates below are met.

## Implemented
- Existing design system refined with green #176B45, light/dark surface tokens, compact icons and reduced-motion support. Existing React/Lucide/Leaflet/Turf/Dexie stack retained; added OFL Kalam handwriting font only. Existing Inter and Noto Sans Devanagari kept.
- Home weather uses real location; no hardcoded location/weather fallback. Home shortcuts include reports, AI and notifications. Community frontend route removed; bottom navigation Home, GPS, Scan, Bazaar, Profile.
- Scanner Auto and Manual (Plant/Disease), gallery, high-resolution frame request and JPEG capture, supported zoom/focus/torch controls and blur heuristic. Real NIM response or explicit failure; no fabricated diagnosis/confidence.
- GPS boundary drawing, edit/reopen and local records, genuine OSM base map, area calculation, accuracy. Existing farm storage preserved; no fake satellite layer.
- Natural farming catalogue retains 18 entries. Verified Beejamrit batch ingredient and seed-treatment information; official MANAGE manual, video directory and resource library. Unreviewed legacy recipes/doses not displayed. User-entered verified per-acre rate arithmetic; no default dosage.
- Existing AI chat with six modes, safe diagram and line sketch rendering, table rendering, handwriting font, local history, photo input, stop, copy/share, re-ask. Server-only keys and configured model fallback. Small reviewed lexical source index, not full-document RAG.
- Settings/profile shortcuts, report entry, local export; protected admin status endpoint with configured ADMIN_TOKEN. No invented user/scan counts. Removed demo source entries and unsafe unverified offline FAQ serving.
- Mandi/pricing and other data services unavailable/empty when no genuine API data. Scheme official links retained. Existing IndexedDB stores are not cleared; old user records remain.

## Configuration
Use server/.env.example for Node server (install its own dependencies), and Cloudflare Worker secrets for NVIDIA_API_KEY, ADMIN_TOKEN, DATA_GOV_API_KEY. Optional NVIDIA_MODEL, NVIDIA_VISION_MODEL, NVIDIA_FALLBACK_MODELS and NVIDIA_VISION_FALLBACK_MODELS. Do not store provider secrets in source or frontend. Configure actual backend origin in the app. NVIDIA hosted trial/free access is not a guarantee of free production service; confirm applicable model and API terms/quotas before deployment. OSM attribution and tile usage policy apply. The project adds no paid dependency.

## Sources
- https://www.manage.gov.in/nf/studymaterials/KrishiSakhis/Inputs%20used%20in%20NF/Inputs%20used%20in%20NF-%20Hindi.pdf (page 3, Beejamrit)
- https://www.manage.gov.in/nf/NMNF-Guidelines.pdf (page 2)
- https://www.manage.gov.in/NaturalFarming/VideoLinks.aspx
- https://www.manage.gov.in/nf/pop/pop.asp

## Checks performed
- npm run build: PASS (Vite production build)
- npm test: PASS, 7 tests covering provider unavailable behavior, authorization, required image, diagnosis parsing, unknown endpoints, reviewed retrieval, and configured model fallback.
- Existing app is JavaScript; no dedicated TypeScript checker is configured. No Android hardware or end-to-end browser test was completed. Live external services, permissions, offline restart and locale/viewport visual verification still needed.

## Remaining release gates
- Verify all 18 formulations individually against official crop-specific guidance, each exact preparation time, rate, spray-volume conversion, applicability, timing, storage, precautions, official direct video and licensed photo. Do not fill missing values with assumptions.
- Full government PDF ingestion, indexing and verified citation rendering, richer sketches, regeneration, and provider load/rate limits still need work.
- Admin server-side token status is a foundation, not a full admin system: user accounts/RBAC, real analytics, logs, content CRUD, feedback and notification publishing remain. Add production authentication/rate limiting and persistent data policy.
- Farm-specific irrigation reminders, complete crop calendar and harvest workflows; expand government schemes official eligibility/documents and real data freshness.
- Full per-page visual/accessibility review, all buttons/routes, genuine service integration, real Android camera resolution/zoom/focus and GPS tests; translations and offline coverage. The camera is subject to device/browser support and blur detection is heuristic.
- No APK, Worker deploy, production deployment or main merge is part of this draft. Main remains the restored old application.

## Follow-up release candidate
- Corrected catalogue to the exact requested 18 product names and added source-specific preparation summaries for seven entries. MANAGE directory links to eight individual training videos; video playback itself could not be verified. No unsourced recipe is claimed complete.
- Higher camera resolution request, native ImageCapture still image where supported, and upload-size handling.
- Vercel same-origin API adapter, HTTPS defaults on Android, and GitHub Actions Android APK workflow. Backend remains dependent on configured server secrets.
- Android debug builds are test APKs, not a production signing key. Installing over an existing build signed by another key may fail. Do not uninstall user data to work around it.
