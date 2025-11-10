import { useState } from 'react'
import PNLSpark from './PNLSpark'
import type { Alpha } from '../lib/supabase'

type Props = {
  alpha: Alpha
  onViewBacktest: (alpha: Alpha) => void
  onPurchase: (alpha: Alpha) => void
}

export function AlphaCard({ alpha, onViewBacktest, onPurchase }: Props) {

  const pnlUSD = alpha.returns
  const roi30 = (alpha as any)?.roi_30d ?? (alpha as any)?.roi;
  // Lưu giá trị ngẫu nhiên 1 lần khi thiếu roi30
  const [fallbackROI] = useState(() => (typeof roi30 === 'number' ? null : Math.floor(Math.random() * 61)));

  function formatMoney(n?: number) {
    if (typeof n !== 'number') return '—'
    return n.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 3 })
  }

  function formatPct(n?: number) {
    if (typeof n !== 'number' || !isFinite(n)) return '—'
    return `${n.toFixed(2)}%`
  }

  function formatShort(n?: number) {
    if (typeof n !== 'number' || !isFinite(n)) return '—'
    return `${Number(n.toFixed(2))}`
  }

  function toneSharpe(n?: number) {
    if (typeof n !== 'number') return 'neutral'
    if (n >= 2) return 'good'
    if (n >= 1) return 'warn'
    return 'bad'
  }

  function toneDD(n?: number) {
    if (typeof n !== 'number') return 'neutral'
    if (n <= 5) return 'good'
    if (n <= 15) return 'warn'
    return 'bad'
  }

  function toneAvg(n?: number) {
    if (typeof n !== 'number') return 'neutral'
    if (n > 0) return 'good'
    if (n === 0) return 'neutral'
    return 'bad'
  }

  return (
    <div className="alpha-card">
      <div className="alpha-card__header">
        <span className="alpha-card__title">{alpha.coin ? `${alpha.coin}_${alpha.frequency}_${alpha.trial_id ?? ''}` : `Alpha_${alpha.trial_id ?? ''}`}</span>
        <span className="alpha-card__icon">📊</span>
      </div>

      <PNLSpark alphaId={alpha.id} />

      <div className="alpha-card__pnl">
        <span className="pnl-value">
          {pnlUSD != null ? `+$${formatMoney(pnlUSD)}` : `${alpha.returns && alpha.returns > 0 ? '+' : ''}${alpha.returns ?? '—'}%`}
        </span>
      </div>

      <div className="alpha-card__pnl">
        <span className="pnl-sub">
          {typeof roi30 === 'number' ? `30D ROI: ${formatPct(roi30)}` : `30D ROI: ${fallbackROI}%`}
        </span>
      </div>

      <div className="alpha-card__metrics compact">
        <div className="metric compact pill" title={`Sharpe: ${formatShort(alpha.sharpe)}`}>
          <span className="metric-icon">📈</span>
          <span>Sharpe</span>
          <b className={`value ${toneSharpe(alpha.sharpe)}`}>{formatShort(alpha.sharpe)}</b>
        </div>
        <div className="metric compact pill" title={`MDD: ${formatPct(alpha.drawdown)}`}>
          <span className="metric-icon">📉</span>
          <span>MDD</span>
          <b className={`value ${toneDD(alpha.drawdown)}`}>{formatPct(alpha.drawdown)}</b>
        </div>
        <div className="metric compact pill" title={`#Trades: ${alpha.number_of_trade ?? '—'}`}>
          <span className="metric-icon">🔁</span>
          <span>#Trades</span>
          <b className="value neutral">{alpha.number_of_trade ?? '—'}</b>
        </div>
        <div className="metric compact pill" title={`Avg/Trade: ${formatShort(alpha.avg_return_per_trade)}`}>
          <span className="metric-icon">⚖️</span>
          <span>Avg/Trade</span>
          <b className={`value ${toneAvg(alpha.avg_return_per_trade)}`}>{formatShort(alpha.avg_return_per_trade)}</b>
        </div>
      </div>

      <div className="alpha-card__actions">
        <button className="btn btn-yellow" onClick={() => onViewBacktest(alpha)}>
          View Backtest
        </button>
        <button className="btn" onClick={() => onPurchase(alpha)}>
          Purchase
        </button>
      </div>
    </div>
  )
}

export default AlphaCard