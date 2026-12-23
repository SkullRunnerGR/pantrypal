# PantryPal (Android, iOS & Web)

**PantryPal** is a bilingual (**English / Ελληνικά**) smart pantry, grocery receipt OCR, AI food-photo calorie tracker, and zero-waste kitchen companion built with **Expo (React Native + Web)**, **on-device ML**, and **Cloudflare Edge (Workers, D1, KV, Workers AI)**.

- **Web App:** https://pantrypal-gr.web.app
- **Privacy Policy:** https://pantrypal-gr.web.app/privacy
- **Android Package:** `pantrypal.app` (v2.1.0 / `versionCode 7`)

## What's Inside (`v2.1.0`)

- **Cloudflare Edge Powered (Zero API Keys Required)**
  - **Private Household Cloud Sync (Cloudflare D1):** Encrypted household vault with QR code pairing and tombstone CRDT merge across Android, iOS, and Web.
  - **Cloudflare Workers AI Vision:** Fast receipt OCR (`POST /api/ai/receipt`) and food photo calorie & macro estimation (`POST /api/ai/food`) with automatic fallback to on-device ML.
  - **Global Barcode Cache + AI Nutrition Fallback (Cloudflare KV):** Instant barcode lookups backed by KV edge cache, Open Food Facts, and Workers AI fallback.
  - **Zero-Waste AI Chef (`POST /api/ai/recipes`):** Generates Greek & international recipes prioritizing pantry items expiring soon.
  - **CORS-Safe Greek QR Receipt Proxy (`POST /api/qr-receipt`):** Parses Epsilon Digital, AADE myDATA, SoftOne, and Impact digital receipts on both mobile and web.
- **On-Device AI & Greek Kitchen Intelligence**
  - **121-Dish Greek & International Food Database** paired with on-device **SigLIP 2**, **Google Food V1**, and **MobileNet** classifiers.
  - **Receipt OCR & Greek Supermarket Dictionary:** 379 Greek receipt abbreviations, native ML Kit / Apple Vision / Tesseract.js OCR, barcode extraction, VAT stripping, and fuzzy catalog matching.
  - **Live Nutrition Search & Label OCR:** USDA FoodData Central + Open Food Facts search and nutrition label scanning.
- **Smart Pantry, Tracking & Liquid Glass UI**
  - **Predictive Depletion & Spoilage Forecaster:** Empirical Bayes + EWMA with 7-day seasonality and P10/P50/P90 depletion bands.
  - **Closed-Loop Meal Logging, Water Tracker & 1-Tap Favorites:** Automatic FIFO (earliest-expiry-first) pantry deduction.
  - **Smart Shopping Scheduler & Monthly Grocery Budget:** Consolidates upcoming stockouts into optimal trips and tracks monthly spend and price changes.
  - **Liquid Glass UI:** Responsive desktop sidebar and mobile tab bar.

## Development & Tests

```bash
npm install
npm run typecheck  # Strict TypeScript check
npm test           # Vitest unit tests (OCR, forecaster, nutrition, scheduler)
npm start          # Launch Expo dev server (Android / iOS / Web)
```
