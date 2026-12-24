# Ram Agro AI v4 — premium mobile update

## Navigation and data
- Home, GPS, Scan, Bazaar, Profile. Reports available from app header.
- Community UI and community API routes retired. Existing stored community records have not been deleted.
- Removed bundled sample price/product/dealer/post/report/weather/outbreak records and the synthetic scan path. Actual user reports and boundaries are device-local. No live data is invented when a source fails.
- Mandi: live AGMARKNET rows require DATA_GOV_API_KEY. Store and dealer lists remain empty until a verified catalog is connected.
- Government schemes: use official portal links, do not infer eligibility or application status.
- Natural farming: MANAGE government video directory and six matching direct training video URLs discovered in the official directory; direct playback availability was not verified. Existing formulation content requires individual source verification before use.

## Backend
Both Express and Cloudflare Worker support /api/scan, /api/chat, /api/health and /api/admin/status.
Configure NVIDIA_API_KEY, NVIDIA_MODEL, NVIDIA_VISION_MODEL and DATA_GOV_API_KEY on the server/Worker using secrets. Model access, cost and production-use terms depend on provider/account. Never embed keys in browser code.
Set ADMIN_TOKEN to a long random server secret to enable the read-only admin status dashboard. Existing private Express data routes require the token. No user management or public account authentication is implemented. Do not expose model endpoints to unrestricted public use without rate limiting and abuse controls.
For APK or a separate web frontend, set the HTTPS backend URL in Profile > Advanced. Deploy the Worker with the shared/ai.js import bundled. D1 is optional; run cloudflare/schema.sql if enabling D1.

## Camera / GPS / AI
Camera requests 1920x1080 and uses full delivered frame resolution. Device-native focus, zoom and flashlight only if supported. Poor image quality and unavailable AI report uncertainty/errors. GPS uses high-accuracy location and rejects poor GPS corners; map taps are approximate, not legal surveys. OpenStreetMap is the default map; no licensed satellite tiles bundled.
Text, handwriting (Kalam font), Markdown table, diagram and line-sketch styles use local rendering, without a separate image-generation API. Diagram/sketch quality depends on model output; no arbitrary SVG or HTML is executed. Browser print-to-PDF is used, so device support varies.

## Build
npm ci; npm run build
Android: npm run cap:sync then build using the Android SDK / Gradle. The tracked legacy APK is unchanged; rebuild before distribution.

## Follow-up integration
- Based on current main at cb05b39. Retained the latest compatible upstream changes; intentionally replaced older home/scanner/chat screens and unsafe client-key configuration.
- Scanner has Auto and Manual modes; manual offers plant or disease selection. GPS locate no longer falls back to Jaipur. Reports show uncertainty, not a default moderate severity.
- Natural farming legacy recipes remain marked unverified; numerical field calculator uses a source-verified rate entered by the farmer. Official manual linked. Individual recipe/dose, video and photo verification remains pending.
- The prior APK is not rebuilt. No live-device or physical camera/GPS testing.
