# Security Summary

## Overview
Hardened **Al Masar Travel & Hajj Services (`المسار للسفريات وخدمات الحج والعمرة`)** across routing, serverless APIs, Firestore schema/rules, frontend URL/image sanitization, and production data hygiene without breaking existing bookings, admin access, or domain configuration (`masar-travel.vercel.app` / `sar-travel.vercel.app`).

## Key Controls Implemented
1. **Vercel SPA & Serverless Routing (`/vercel.json`, `/api/security/[action].ts`, `/lib/securityCore.ts`)**:
   - Eliminated `404 NOT_FOUND` on direct/refresh route navigation via a negative-lookahead SPA rewrite to `/index.html` that excludes `/api/*`, `/assets/*`, `/src/assets/*`, and static file extensions.
   - Deployed native Vercel Serverless Functions for `/api/security/challenge`, `/api/security/verify-submission`, and `/api/security/status` backed by shared security logic in `lib/securityCore.ts`.
   - Set security response headers (`Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy`, `Permissions-Policy`, `Cross-Origin-Opener-Policy: same-origin-allow-popups`).
2. **Cryptographic Admin JWT Verification (`/lib/securityCore.ts`)**:
   - Upgraded `/api/security/status` to decode and verify Firebase RS256 ID tokens against Google's x509 public signing keys (`securetoken@system.gserviceaccount.com`), validating `aud`, `iss`, `exp`, `iat`, `sub`, `email_verified`, and either super-admin identity or Firestore `/admins/${uid}` RBAC lookup.
3. **CSRF, Rate-Limiting, Anti-Spam & XSS Guards**:
   - Enforced `X-AlMasar-Request: 1` header check + `Origin` host allowlist validation on `POST` mutations.
   - Added HMAC-SHA256 challenge signing with single-use nonce replay blocking, sliding-window IP rate limiting, honeypot rejection, and XSS markup filtering (`<script`, `javascript:`, `<iframe`, `data:text/html`, inline `on*` handlers).
4. **Protocol Sanitization & Hardened Firestore Rules (`/src/utils/urlSafety.ts`, `/firestore.rules`, `/firebase-blueprint.json`)**:
   - Added `sanitizeHttpUrl` (`http:`/`https:` only) and `sanitizeImageSrc` (`/assets/`, `/src/assets/`, `media://`, `data:image/(jpeg|png|webp);base64,`, `http(s):`) across `SmartImage`, `Footer`, and `ContactPage`.
   - Synced `firestore.rules` with `contacted` and `confirmed` booking statuses, added `isSafeMediaUrl` and `isSafeWebUrl` rule validators, passed ESLint security-rules validation, and deployed rules to Firestore.
5. **Production Data Hygiene & Honest Booking Workflow**:
   - Cleared all seeded fake/demo offers, programs, and destinations (`DEFAULT_OFFERS = []`, `DEFAULT_HAJJ_UMRAH_PROGRAMS = []`, `DEFAULT_DESTINATIONS = []`), updated confirmation copy to reflect manual advisor review, and added a one-click Admin Demo Catalog cleanup action (`adminCleanupDemoCatalog`).

---

## PoC Verification

### 1. Build, TypeScript & Firestore Rules Lint
- `npx eslint DRAFT_firestore.rules firestore.rules`: exited with code `0` (`ESLINT_RULES_OK`).
- `bun audit`: reported 2 transitive advisories in client SDK dependency `@grpc/grpc-js@1.9.16` (`firebase > @firebase/firestore-compat > @firebase/firestore > @grpc/grpc-js`); `@grpc/grpc-js` is not invoked directly for server gRPC auth.
- `compile_applet` (`npm run build`) & `lint_applet` (`tsc --noEmit`): both exited with code `0` and zero TypeScript errors.

### 2. End-to-End Route, Clock, Security & Asset Verification
Executed automated verification against `dist/` and `NODE_ENV=production PORT=3099 npx tsx server.ts`:

```text
VERCEL_REWRITE_CHECK_OK
DIST_ASSETS_CHECK_OK
ARABIC_CLOCK_24H_TO_12H_CHECK_OK
SPA_ROUTES_AND_STATIC_ASSETS_200_OK
SECURITY_ENDPOINTS_VERIFICATION_OK
```

Verified behaviors:
- `vercel.json` SPA rewrite matches `/`, `/offers`, `/services/hajj-umrah-visas-programs`, `/booking`, `/track-order`, `/admin` and excludes `/api/security/challenge`, `/assets/logo_almasar_dark.png`, `/favicon.svg`, `/robots.txt`.
- Production server returned `HTTP 200` (`text/html`) for all SPA routes and `HTTP 200` for `/favicon.svg`, `/favicon-32x32.png`, `/apple-touch-icon.png`, `/robots.txt`, and `/assets/logo_almasar_dark.png`.
- `formatClockParts` across all 24 hours (`0..23`) in `'ar'` 12-hour mode strictly output `'صباحاً'` or `'مساءً'` with zero `'AM'`, `'PM'`, `'ص'`, or `'م'`.
- `GET /api/security/challenge` -> `200`; valid solved challenge `POST /api/security/verify-submission` -> `200`; nonce replay reuse -> `400 (CHALLENGE_REUSED)`; XSS payload `<script>alert(1)</script>` -> `400 (UNSAFE_INPUT)`; honeypot -> `403`; missing `X-AlMasar-Request: 1` header -> `403`; untrusted `Origin: https://evil.example` -> `403`; unauthenticated and forged-JWT `GET /api/security/status` -> `401`.
