import type { Alpha } from '../lib/supabase'
import { connectWallet, sendEthPayment } from '../lib/metamask'
import { useEffect, useMemo, useState } from 'react'

type Props = {
  alpha: Alpha | null
  onClose: () => void
}

export function PaymentModal({ alpha, onClose }: Props) {
  if (!alpha) return null

  const price = alpha.price ?? 99
  const [account, setAccount] = useState<string | null>(null)
  const [usd, setUsd] = useState<number>(price)
  const [eth, setEth] = useState<string>('0.01')
  const receiver =
    (import.meta as any).env?.VITE_PAYMENT_RECEIVER ||
    (import.meta as any).env?.NEXT_PUBLIC_PAYMENT_RECEIVER ||
    ''

  useEffect(() => {
    setUsd(price)
  }, [price])

  const canPay = useMemo(() => !!account && !!receiver && parseFloat(eth) > 0, [account, receiver, eth])

  async function handleConnect() {
    const acc = await connectWallet()
    setAccount(acc)
  }

  async function handlePay() {
    if (!receiver) return alert('Missing receiver address. Set VITE_PAYMENT_RECEIVER in .env')
    const hash = await sendEthPayment(receiver, eth)
    if (hash) {
      alert('Transaction sent: ' + hash)
      onClose()
    } else {
      alert('Payment failed or cancelled.')
    }
  }

  async function handleCheckout() {
    try {
      const resp = await fetch('http://localhost:4242/create-checkout-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount: usd || price || 10, name: alpha?.coin || `Alpha_${alpha?.id}` }),
      })
      if (!resp.ok) throw new Error('Checkout server error')
      const json = await resp.json()
      if (json?.url) {
        window.location.href = json.url
      } else {
        alert('Could not start checkout session. Please verify server is running.')
      }
    } catch (e) {
      alert('Checkout server not available. Run: npm run server (set STRIPE_SECRET_KEY)')
    }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal__header">
          <h3>Choose payment method</h3>
          <button className="btn btn-icon" onClick={onClose}>✕</button>
        </div>
        <div className="modal__content">
          <div className="purchase-box">
            <div>
              <div className="label">Purchasing</div>
              <div className="value">{alpha.coin || `Alpha_${alpha.id}`}</div>
            </div>
            <div className="price">${price.toFixed(2)}</div>
          </div>

          <div className="payment-grid">
            <div style={{ display: 'grid', gap: 10, gridTemplateColumns: '1fr 1fr' }}>
              <div>
                <div className="label">USD price (Apple/Google Pay)</div>
                <input className="input" type="number" value={usd} onChange={(e) => setUsd(parseFloat(e.target.value))} />
              </div>
              <div>
                <div className="label">ETH amount (MetaMask)</div>
                <input className="input" type="text" value={eth} onChange={(e) => setEth(e.target.value)} />
              </div>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button className="btn btn-light" onClick={handleCheckout}>GPay</button>
              <button className="btn btn-light" onClick={handleCheckout}>Apple Pay</button>
              {!account ? (
                <button className="btn btn-orange" onClick={handleConnect}>Connect MetaMask</button>
              ) : (
                <button className="btn btn-yellow" disabled={!canPay} onClick={handlePay}>Pay with MetaMask</button>
              )}
            </div>
          </div>
          <p className="note">
            MetaMask: gửi ETH đến ví người bán. Thiết lập `VITE_PAYMENT_RECEIVER` trong `.env`. Apple/Google Pay: cần tích hợp SDK và merchant server.
          </p>
        </div>
      </div>
    </div>
  )
}

export default PaymentModal