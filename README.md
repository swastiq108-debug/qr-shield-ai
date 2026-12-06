# QR Shield AI

**Check the QR before you pay.**  
An AI-assisted fake QR code inspection web app built for the **AI Innovation** hackathon.

## Features

- **100% On-Device QR Scanning (`jsQR`)**: Scan via mobile/desktop camera (`getUserMedia`), upload or drag-and-drop an image, or test 3 built-in sample QR payloads (No obvious risk, Suspicious, Unverified).
- **QR Analyzer**: Detects UPI payment links (`upi://pay?...`), UPI collect links, web URLs, and plain text. Extracts Payee ID (`pa`), Payee Name (`pn`), Amount (`am`), Currency (`cu`), Note (`tn`), and URL Host.
- **Rules-First Risk Assessment Engine**: Flags URL shorteners, redirect parameters, lookalike/punycode domains, non-HTTPS links, IP-address URLs, unusual TLDs, "receive money / enter PIN" scam phrasing, unusually high pre-filled amounts, personal-vs-business VPA mismatches, and missing/malformed fields.
- **Merchant Reference Verification**: Compares decoded payees against a demo/reference merchant dataset and user-saved merchants stored in `localStorage`.
- **AI Explanation Layer (English & हिंदी)**: Generates 1–3 sentence plain-language explanations offline via templates, with an optional OpenAI-compatible API hook and automatic offline fallback.
- **Fraud Awareness & Scan History**: 6 bilingual scam-awareness cards, plus on-device `localStorage` history with Scanned/Bookmarked tabs, search, delete, and Clear All (never storing payment credentials or PINs).

## How to Run

No build step or backend server is required.

1. **Recommended (enables Camera scanning & clean asset loading):** Serve the folder over `localhost` or HTTPS:
   ```bash
   # Using Python
   python -m http.server 8080

   # Or using Node.js
   npx serve .
   ```
   Then open `http://localhost:8080` in your browser.
   *(Note: Browsers require `https://` or `localhost` to grant camera access via `getUserMedia`.)*

2. **Quick preview:** You can also open `index.html` directly in a modern browser; image upload, sample QRs, risk analysis, and history work locally (internet access is used to load `jsQR` and `qrcode-generator` from CDN).

## What Is Mocked

- **Trusted Reference Merchants (`js/merchants.js`)**: A small static JSON list of 5 demo merchants (`FreshMart Grocery`, `Cafe Aroma`, `Metro MedPlus Pharmacy`, `City Book Depot`, `GreenLeaf Organics`) is used to demonstrate Match, Mismatch, and Not Found checks. Users can also save merchants locally in `localStorage`.
- **Production Note**: A production system would query official, cryptographically verified bank or payment-network merchant registries rather than a static JSON list.

## Known Limitations & Honesty Commitment

- **Flags risk — never certifies genuineness**: No automated tool can prove a payment QR code is genuine just by inspecting its contents. A fraudster can generate a technically valid UPI QR code pointing to an active account they control.
- **Three honest verdicts only**: QR Shield AI never displays "Safe", "Genuine", "Verified safe", or "100% secure", and never outputs a numeric safety percentage. It uses only:
  - **No obvious risk detected** (*Proceed only after verifying the payment details.*)
  - **Unverified merchant** (*Not found in trusted reference data. Proceed only after verifying the payment details.*)
  - **Suspicious** (*Stop and verify before paying.*)
- **URL shorteners & redirects**: The client-side engine flags shortened links (such as `bit.ly`) as suspicious without silently following remote redirects.
- **Always confirm with the merchant**: Always verify the payee name and amount directly with the merchant before completing any payment.
