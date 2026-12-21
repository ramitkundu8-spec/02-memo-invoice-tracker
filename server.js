const express = require('express');
const cors = require('cors');
const StellarSdk = require('@stellar/stellar-sdk');

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

const horizon = new StellarSdk.Horizon.Server('https://horizon-testnet.stellar.org');
const invoices = [];

app.post('/api/invoices', (req, res) => {
  const { recipient, amountXLM, memo } = req.body || {};
  if (!recipient || !amountXLM) return res.status(400).json({ error: 'recipient and amountXLM required' });

  // TODO(1): Validate Stellar memo max length (28 bytes for MEMO_TEXT) and generate unique memo if missing
  const inv = {
    id: 'INV-' + Date.now(),
    recipient,
    amountXLM: String(amountXLM),
    memo: memo || 'INV-' + Math.floor(Math.random() * 10000),
    status: 'PENDING',
    txHash: null,
    createdAt: new Date().toISOString()
  };
  invoices.push(inv);
  res.json(inv);
});

app.get('/api/invoices', (req, res) => res.json(invoices));

app.post('/api/invoices/:id/verify', async (req, res) => {
  const inv = invoices.find(x => x.id === req.params.id);
  if (!inv) return res.status(404).json({ error: 'Invoice not found' });

  try {
    const txs = await horizon.transactions().forAccount(inv.recipient).limit(20).order('desc').call();
    // TODO(2): Match transaction memo === inv.memo AND verify the actual payment operation amount >= inv.amountXLM
    const matched = txs.records.find(t => t.memo === inv.memo);
    if (matched) {
      inv.status = 'PAID_UNVERIFIED_AMOUNT'; // Fix to PAID after checking operations
      inv.txHash = matched.hash;
    }
    res.json(inv);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// TODO(3): Persist invoices to a JSON file so server restarts do not lose state
app.listen(3102, () => console.log('Invoice Tracker running on http://localhost:3102'));
