# Memo Invoice Tracker

A merchant invoicing service for **Stellar Testnet** that creates XLM payment invoices with unique text memos, stores them persistently on disk, and verifies settlement by inspecting matching transaction operations on Horizon.

## Features
- Validates recipient Stellar Ed25519 public keys and positive invoice amounts
- Enforces Stellar's 28 UTF-8 byte limit for `MEMO_TEXT` and prevents duplicate memos per recipient
- Verifies exact on-chain payment operations (`type === "payment"`, `asset_type === "native"`, recipient match, and `amount >= inv.amountXLM`)
- Persists all invoices in `invoices.json`
- Web UI with an invoice list and one-click **Verify** button

## Project Structure
- `server.js` — Express API server and Horizon verification logic
- `public/index.html` — Web dashboard to create, view, and verify invoices
- `package.json` — Project dependencies and scripts

## Setup & Run
```bash
npm install
npm start
```
Open `http://localhost:3102` in your browser.

## API Endpoints
- `POST /api/invoices` — Body: `{ "recipient": "G...", "amountXLM": 10, "memo": "OPTIONAL" }`
- `GET /api/invoices` — List all saved invoices
- `POST /api/invoices/:id/verify` — Check Horizon Testnet for a matching payment transaction

## Network
- **Horizon:** `https://horizon-testnet.stellar.org`
