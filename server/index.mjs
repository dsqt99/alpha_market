import http from 'http'
import Stripe from 'stripe'

const port = process.env.PORT ? Number(process.env.PORT) : 4242
const stripeSecret = process.env.STRIPE_SECRET_KEY
if (!stripeSecret) {
  console.warn('Missing STRIPE_SECRET_KEY in environment. Server will not work without it.')
}
const stripe = new Stripe(stripeSecret || '', { apiVersion: '2024-11-20.acacia' })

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

        if (!stripeSecret) {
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
          success_url: 'http://localhost:5173/?checkout=success',
          cancel_url: 'http://localhost:5173/?checkout=cancel',
          allow_promotion_codes: true,
        })
        res.writeHead(200, { 'Content-Type': 'application/json' })
        res.end(JSON.stringify({ url: session.url }))
      })
    } catch (e) {
      res.writeHead(500, { 'Content-Type': 'application/json' })
      res.end(JSON.stringify({ error: 'Failed to create checkout session' }))
    }
  } else {
    res.writeHead(404, { 'Content-Type': 'text/plain' })
    res.end('Not found')
  }
})

server.listen(port, () => {
  console.log(`Stripe checkout server listening on http://localhost:${port}`)
})