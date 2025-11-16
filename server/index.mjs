import http from 'http'
import Stripe from 'stripe'

const port = process.env.PORT ? Number(process.env.PORT) : 4242
const stripeSecret = process.env.STRIPE_SECRET_KEY
const frontUrl = process.env.FRONTEND_URL || 'http://localhost:5173'
const rpcUrl = process.env.RPC_URL || 'https://rpc.sepolia.org'
if (!stripeSecret) {
  console.warn('Missing STRIPE_SECRET_KEY in environment. Server will not work without it.')
}
// Only instantiate Stripe client when secret key is provided to avoid runtime crash
let stripe = null
if (stripeSecret) {
  stripe = new Stripe(stripeSecret, { apiVersion: '2024-11-20.acacia' })
}

const server = http.createServer(async (req, res) => {
  // Simple CORS
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type')
  if (req.method === 'OPTIONS') { res.writeHead(200); res.end(); return }

  if (req.method === 'POST' && req.url === '/create-checkout-session') {
    try {
      let body = ''
      req.on('data', chunk => { body += chunk })
      req.on('end', async () => {
        let payload = {}
        try { payload = JSON.parse(body || '{}') } catch {}
        const amount = Math.max(1, Math.round(Number(payload.amount || 10) * 100))
        const name = String(payload.name || 'Trading Strategy')

        if (!stripeSecret || !stripe) {
          res.writeHead(500, { 'Content-Type': 'application/json' })
          res.end(JSON.stringify({ error: 'Server misconfigured: STRIPE_SECRET_KEY missing' }))
          return
        }

        const session = await stripe.checkout.sessions.create({
          mode: 'payment',
          payment_method_types: ['card'],
          line_items: [{
            quantity: 1,
            price_data: {
              currency: 'usd',
              unit_amount: amount,
              product_data: { name },
            },
          }],
          success_url: `${frontUrl}/?checkout=success`,
          cancel_url: `${frontUrl}/?checkout=cancel`,
          allow_promotion_codes: true,
        })
        res.writeHead(200, { 'Content-Type': 'application/json' })
        res.end(JSON.stringify({ url: session.url }))
      })
    } catch (e) {
      res.writeHead(500, { 'Content-Type': 'application/json' })
      res.end(JSON.stringify({ error: 'Failed to create checkout session' }))
    }
  } else if (req.method === 'POST' && req.url === '/verify-transaction') {
    try {
      let body = ''
      req.on('data', chunk => { body += chunk })
      req.on('end', async () => {
        let payload = {}
        try { payload = JSON.parse(body || '{}') } catch {}
        const txHash = String(payload.txHash || '')
        const expectTo = String(payload.receiver || '').toLowerCase()
        const minWei = BigInt(String(payload.minAmountWei || '0'))
        if (!txHash || !expectTo) {
          res.writeHead(400, { 'Content-Type': 'application/json' })
          res.end(JSON.stringify({ ok: false, error: 'Missing txHash or receiver' }))
          return
        }
        const rTx = await fetch(rpcUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'eth_getTransactionByHash', params: [txHash] })
        })
        const jTx = await rTx.json()
        const tx = jTx && jTx.result
        if (!tx) {
          res.writeHead(400, { 'Content-Type': 'application/json' })
          res.end(JSON.stringify({ ok: false, error: 'Transaction not found' }))
          return
        }
        const toAddr = String(tx.to || '').toLowerCase()
        const valWei = BigInt(tx.value || '0x0')
        const rRc = await fetch(rpcUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ jsonrpc: '2.0', id: 2, method: 'eth_getTransactionReceipt', params: [txHash] })
        })
        const jRc = await rRc.json()
        const rc = jRc && jRc.result
        const statusOk = rc && rc.status === '0x1'
        const toOk = toAddr === expectTo
        const amountOk = valWei >= minWei
        const ok = Boolean(statusOk && toOk && amountOk)
        res.writeHead(200, { 'Content-Type': 'application/json' })
        res.end(JSON.stringify({ ok, to: toAddr, valueWei: valWei.toString(), status: rc ? rc.status : null }))
      })
    } catch (e) {
      res.writeHead(500, { 'Content-Type': 'application/json' })
      res.end(JSON.stringify({ ok: false, error: 'Verification failed' }))
    }
  } else if (req.method === 'POST' && req.url === '/activate-purchase') {
    try {
      let body = ''
      req.on('data', chunk => { body += chunk })
      req.on('end', async () => {
        let payload = {}
        try { payload = JSON.parse(body || '{}') } catch {}
        const alphaId = String(payload.alphaId || '')
        const buyerWallet = String(payload.buyerWallet || '')
        const txHash = String(payload.txHash || '')
        if (!alphaId || !buyerWallet || !txHash) {
          res.writeHead(400, { 'Content-Type': 'application/json' })
          res.end(JSON.stringify({ ok: false, error: 'Missing fields' }))
          return
        }
        res.writeHead(200, { 'Content-Type': 'application/json' })
        res.end(JSON.stringify({ ok: true }))
      })
    } catch (e) {
      res.writeHead(500, { 'Content-Type': 'application/json' })
      res.end(JSON.stringify({ ok: false }))
    }
  } else {
    res.writeHead(404, { 'Content-Type': 'text/plain' })
    res.end('Not found')
  }
})

server.listen(port, () => {
  console.log(`Stripe checkout server listening on http://localhost:${port}`)
})