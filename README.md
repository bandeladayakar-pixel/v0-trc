# TransactExtract — Payment Screenshot Extractor

A web tool built to support Transcil fleet operations payment verification. It extracts structured transaction details from payment screenshots (for example UPI / bank payment confirmations) so fleet-operations payments can be checked and recorded without manually re-typing every field.

**Live demo:** https://v0-trc-xi.vercel.app

## What it does

- Upload or paste a payment screenshot
- Runs in-browser OCR (Tesseract.js) on the image
- Extracts fields such as amount, date/time, transaction / UTR / reference ID, payment status, and sender/receiver details where present
- Presents the extracted details in a clean, copyable format for verification and record-keeping

## Why it was built

Fleet operations involve frequent small operational payments, and verifying each screenshot manually is slow and error-prone. This project was built as a practical operations tool to speed up that verification workflow for Transcil fleet operations.

## Tech stack

- Next.js 16 (App Router) and React 19
- TypeScript
- Tailwind CSS
- Tesseract.js for OCR
- Deployed on Vercel

## Running locally

```bash
npm install
npm run dev
```

Then open http://localhost:3000 in your browser.

## Notes

- OCR runs in the browser; always verify extracted values against the original screenshot before using them for payments or accounts.
- Extraction quality depends on screenshot clarity and layout.

## Author

Dayakar Bandela — MBA, Business Analytics & Marketing, NIT Calicut. Based in Hyderabad.
