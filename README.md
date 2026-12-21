# 02. Memo Invoice Tracker

> **Status:** Incomplete / Starter Project (Intentional TODOs for developers to complete)  
> **Network:** Stellar Testnet (`https://horizon-testnet.stellar.org`)  
> **Faucet:** `https://friendbot.stellar.org?addr=<PUBLIC_KEY>`

## Overview
Merchant invoicing backend that generates Stellar payment instructions with memos and verifies settlement on Horizon Testnet.

## Project Structure
- `server.js`
- `public/index.html`
- `package.json`

## Setup & Run
```bash
npm install
npm start
```

## Incomplete Parts / Known Issues (Developer Tasks)
Please inspect the codebase and resolve the following items to complete this project:

1. **Validate memo length & asset** — `server.js`
   - Ensure `MEMO_TEXT` is <= 28 UTF-8 bytes and handle duplicate memo collisions.
2. **Verify exact payment amount & asset type** — `server.js`
   - In `/api/invoices/:id/verify`, fetch the matched transaction’s operations and verify `to === inv.recipient`, `asset_type === "native"`, and `amount >= inv.amountXLM`.
3. **Add JSON persistence** — `server.js`
   - Store `invoices` on disk instead of an in-memory array.
4. **Add invoice list & Verify button to UI** — `public/index.html`
   - Render all invoices with a button calling `POST /api/invoices/:id/verify`.

## Optional Stretch Goals
- Add expiration window for unpaid invoices
- Support USDC/custom asset invoices
