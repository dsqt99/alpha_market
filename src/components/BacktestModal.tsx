import { useEffect, useState } from 'react'
import { LineChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { Alpha } from '../lib/supabase'
import { fetchBacktest } from '../lib/api'
import { connectWallet, switchChain, payETH, payUSDC, waitReceipt } from '../lib/wallet'

type Props = {
  alpha: Alpha | null
  onClose: () => void
  onPurchase?: (alpha: Alpha) => void
}

export function BacktestModal({ alpha, onClose, onPurchase }: Props) {
  const [series, setSeries] = useState<{ time: string; equity: number }[]>([])
  const [loading, setLoading] = useState(false)
  const [wallet, setWallet] = useState<string | null>(null)
  const [method, setMethod] = useState<'ETH' | 'USDC'>('ETH')
  const [status, setStatus] = useState<string>('')

  // Lock body scroll while modal is open to avoid layout glitches
  useEffect(() => {
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = '' }
  }, [])

  useEffect(() => {
    async function load() {
      if (!alpha) return
      setLoading(true)
      const points = await fetchBacktest(alpha.id)
      setSeries(points)
      setLoading(false)
    }
    load()
  }, [alpha])

  if (!alpha) return null

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal__header">
          <div style={{display:'flex', alignItems:'center', gap:10}}>
            <h3>{alpha.coin || `Alpha_${alpha.id}`}</h3>
            <span className="badge">Backtest</span>
          </div>
          <button className="btn btn-icon" onClick={onClose}>✕</button>
        </div>
        <div className="modal__content">
          <div className="modal__layout">
            <div className="left">
              {loading ? (
                <div className="loading">Loading backtest…</div>
              ) : (
                <div className="chart-wrapper">
                  <ResponsiveContainer width="100%" height={280}>
                    <LineChart data={series} margin={{ top: 10, right: 20, bottom: 0, left: 0 }}>
                      <XAxis dataKey="time" hide />
                      <YAxis domain={["dataMin", "dataMax"]} hide />
                      <Tooltip formatter={(val: any) => [`${Number(val).toFixed(2)}`, 'Equity']} labelFormatter={(l) => `${l}`} />
                      <Line type="monotone" dataKey="equity" stroke="#4da3ff" strokeWidth={2} dot={false} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
            <div className="right">
              <div className="stat big"><span>Returns</span><b>{alpha.returns ?? '—'}</b></div>
              <div className="stat"><span>Sharpe</span><b>{alpha.sharpe ?? '—'}</b></div>
              <div className="stat"><span>Drawdown</span><b>{alpha.drawdown ?? '—'}</b></div>
              <div className="stat"><span># Trades</span><b>{alpha.number_of_trade ?? '—'}</b></div>
              <div className="stat"><span>Avg/Trade</span><b>{alpha.avg_return_per_trade ?? '—'}</b></div>
              <div className="stat" style={{gap:8}}>
                <span>Wallet</span>
                <b>{wallet ? `${wallet.slice(0,6)}…${wallet.slice(-4)}` : 'Not connected'}</b>
              </div>
              <div className="stat" style={{gap:8}}>
                <span>Payment</span>
                <div style={{display:'flex', gap:8}}>
                  <button className={`btn ${method==='ETH'?'btn-orange':''}`} onClick={()=>setMethod('ETH')}>ETH</button>
                  <button className={`btn ${method==='USDC'?'btn-orange':''}`} onClick={()=>setMethod('USDC')}>USDC</button>
                </div>
              </div>
              <div className="cta-bar">
                <div className="price-tag">${(4.85).toFixed(2)}</div>
                {!wallet ? (
                  <button className="btn" onClick={async()=>{
                    try {
                      const addr = await connectWallet();
                      setWallet(addr);
                    } catch(e:any){ alert(e.message || 'Connect wallet failed') }
                  }}>Connect Wallet</button>
                ) : (
                  <button className="btn btn-yellow" onClick={async()=>{
                    const chainId = (import.meta as any).env.VITE_CHAIN_ID_HEX || '0xaa36a7';
                    const treasury = (import.meta as any).env.VITE_TREASURY_ADDRESS;
                    const usdc = (import.meta as any).env.VITE_USDC_ADDRESS;
                    if (!treasury) { alert('Missing VITE_TREASURY_ADDRESS'); return; }
                    try {
                      setLoading(true); setStatus('Preparing transaction…');
                      await switchChain(chainId);
                      let txHash:string;
                      if (method==='ETH') {
                        // demo: 0.0001 ETH
                        txHash = await payETH(treasury, 0.0001);
                      } else {
                        if (!usdc) { alert('Missing VITE_USDC_ADDRESS'); setLoading(false); return; }
                        txHash = await payUSDC(usdc, treasury, 4.85, 6);
                      }
                      setStatus('Waiting for confirmation…');
                      await waitReceipt(txHash);
                      setStatus('Payment confirmed');
                      onPurchase && onPurchase(alpha);
                    } catch(e:any){
                      alert(e.message || 'Payment failed');
                    } finally {
                      setLoading(false);
                    }
                  }}>Purchase Strategy</button>
                )}
              </div>
              {status && <div className="note">{status}</div>}
              <div className="trust-badges">
                <span>✔ Backtested</span>
                <span>✔ Transparent metrics</span>
                <span>✔ Secure checkout</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default BacktestModal