const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const StellarSdk = require('@stellar/stellar-sdk');

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

const horizon = new StellarSdk.Horizon.Server('https://horizon-testnet.stellar.org');
const DB_FILE = path.join(__dirname, 'invoices.json');

function loadInvoices() {
  if (!fs.existsSync(DB_FILE)) return [];
  try { return JSON.parse(fs.readFileSync(DB_FILE, 'utf8')); } catch { return []; }
}
function saveInvoices(list) {
  fs.writeFileSync(DB_FILE, JSON.stringify(list, null, 2));
}

app.post('/api/invoices', (req, res) => {
  const { recipient, amountXLM, memo } = req.body || {};
  if (!recipient || !StellarSdk.StrKey.isValidEd25519PublicKey(String(recipient).trim())) {
    return res.status(400).json({ error: 'Valid recipient G... public key is required' });
  }
  const amt = Number(amountXLM);
  if (!Number.isFinite(amt) || amt <= 0) {
    return res.status(400).json({ error: 'amountXLM must be a positive number' });
  }

  const invoices = loadInvoices();
  const finalMemo = memo ? String(memo).trim() : 'INV-' + Date.now().toString(36).toUpperCase();
  if (Buffer.byteLength(finalMemo, 'utf8') > 28) {
    return res.status(400).json({ error: 'MEMO_TEXT must be 28 UTF-8 bytes or fewer' });
  }
  if (invoices.some(i => i.memo === finalMemo && i.recipient === recipient.trim())) {
    return res.status(409).json({ error: 'An invoice with this memo already exists for this recipient' });
  }

  const inv = {
    id: 'INV-' + Date.now(),
    recipient: recipient.trim(),
    amountXLM: amt.toFixed(7),
    memo: finalMemo,
    status: 'PENDING',
    txHash: null,
    paidAmount: null,
    createdAt: new Date().toISOString()
  };
  invoices.unshift(inv);
  saveInvoices(invoices);
  res.json(inv);
});

app.get('/api/invoices', (req, res) => res.json(loadInvoices()));

app.post('/api/invoices/:id/verify', async (req, res) => {
  const invoices = loadInvoices();
  const inv = invoices.find(x => x.id === req.params.id);
  if (!inv) return res.status(404).json({ error: 'Invoice not found' });

  try {
    const txs = await horizon.transactions().forAccount(inv.recipient).limit(30).order('desc').call();
    const candidates = txs.records.filter(t => t.memo_type === 'text' && t.memo === inv.memo && t.successful);

    for (const tx of candidates) {
      const ops = await tx.operations();
      const matchingPayment = ops.records.find(op =>
        op.type === 'payment' &&
        op.asset_type === 'native' &&
        op.to === inv.recipient &&
        parseFloat(op.amount) >= parseFloat(inv.amountXLM)
      );
      if (matchingPayment) {
        inv.status = 'PAID';
        inv.txHash = tx.hash;
        inv.paidAmount = matchingPayment.amount;
        inv.paidAt = tx.created_at;
        saveInvoices(invoices);
        return res.json(inv);
      }
    }

    res.json({ ...inv, checkedTransactions: txs.records.length });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(3102, () => console.log('Invoice Tracker running on http://localhost:3102'));
