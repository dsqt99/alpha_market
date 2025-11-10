import { useEffect, useMemo, useState } from 'react'
import './App.css'
import { fetchAlphas } from './lib/api'
import type { Alpha } from './lib/supabase'
import AlphaCard from './components/AlphaCard'
import BacktestModal from './components/BacktestModal'
import PaymentModal from './components/PaymentModal'

function FilterSlider({ label, unit = '', min, max, step, value, onChange }: {
  label: string; unit?: string; min: number; max: number; step: number; value: number; onChange: (v: number) => void
}) {
  const [inputVal, setInputVal] = useState(value)
  useEffect(() => setInputVal(value), [value])
  const commit = (v: number) => {
    const clamped = Math.max(min, Math.min(max, v))
    setInputVal(clamped)
    onChange(clamped)
  }
  return (
    <div className="filter-slider">
      <label className="filter-label">
        {label}: <span className="filter-val">{value}{unit}</span>
      </label>
      <div className="filter-controls">
        <input
          className="filter-input"
          type="number"
          min={min}
          max={max}
          step={step}
          value={inputVal}
          onChange={(e) => setInputVal(parseFloat(e.target.value) || 0)}
          onBlur={(e) => commit(parseFloat(e.target.value) || 0)}
          onKeyDown={(e) => e.key === 'Enter' && commit(parseFloat((e.target as HTMLInputElement).value) || 0)}
        />
        <input
          className="filter-range"
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => commit(parseFloat(e.target.value))}
        />
      </div>
    </div>
  )
}

function App() {
  const [alphas, setAlphas] = useState<Alpha[]>([])
  const [q, setQ] = useState('')
  const [minRoi, setMinRoi] = useState(0)
  const [minSharpe, setMinSharpe] = useState(0)
  const [maxDD, setMaxDD] = useState(100)
  const [minTrades, setMinTrades] = useState(0)
  const [minAvgTrade, setMinAvgTrade] = useState(0)
  const [selected, setSelected] = useState<Alpha | null>(null)
  const [purchaseAlpha, setPurchaseAlpha] = useState<Alpha | null>(null)

  useEffect(() => {
    async function load() {
      const list = await fetchAlphas()
      setAlphas(list)
    }
    load()
  }, [])

  const filtered = useMemo(() => {
    return alphas.filter((a) => {
      const nameMatch = (a.coin || '').toLowerCase().includes(q.toLowerCase())
      const roiPass = typeof a.returns === 'number' ? a.returns >= minRoi : true
      const sharpePass = typeof a.sharpe === 'number' ? a.sharpe >= minSharpe : true
      const ddPass = typeof a.drawdown === 'number' ? a.drawdown <= maxDD : true
      const tradesPass = typeof a.number_of_trade === 'number' ? a.number_of_trade >= minTrades : true
      const avgTradePass = typeof a.avg_return_per_trade === 'number' ? a.avg_return_per_trade >= minAvgTrade : true
      return nameMatch && roiPass && sharpePass && ddPass && tradesPass && avgTradePass
    })
  }, [alphas, q, minRoi, minSharpe, maxDD, minTrades, minAvgTrade])

  const pageSize = 6
  const [page, setPage] = useState(1)
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  useEffect(() => { setPage(1) }, [q, minRoi, minSharpe, maxDD, minTrades, minAvgTrade])
  const paged = filtered.slice((page - 1) * pageSize, page * pageSize)

  return (
    <div className="page">
      <header className="topbar">
        <div className="topbar__row">
          <div className="brand">
            <span className="logo">🤖</span>
            <div>
              <div className="title">TFin Trading Strategy Market</div>
              <div className="subtitle">AI-Driven Quant Strategy Marketplace</div>
            </div>
          </div>
          <div className="topbar__actions">
            <input
              placeholder="Search alpha name..."
              value={q}
              onChange={(e) => setQ(e.target.value)}
              className="input"
            />
          </div>
        </div>
        <div className="topbar__filters">
          <FilterSlider label="Min ROI" unit="%" min={0} max={500} step={1} value={minRoi} onChange={setMinRoi} />
          <FilterSlider label="Min Sharpe" min={0} max={5} step={0.1} value={minSharpe} onChange={setMinSharpe} />
          <FilterSlider label="Max Drawdown" unit="%" min={0} max={100} step={1} value={maxDD} onChange={setMaxDD} />
          <FilterSlider label="Min #Trades" min={0} max={1000} step={10} value={minTrades} onChange={setMinTrades} />
          <FilterSlider label="Min Avg/Trade" min={0} max={10} step={0.01} value={minAvgTrade} onChange={setMinAvgTrade} />
        </div>
      </header>

      <main className="grid">
        {paged.map((alpha) => (
          <AlphaCard
            key={alpha.id}
            alpha={alpha}
            onViewBacktest={(a) => setSelected(a)}
            onPurchase={(a) => setPurchaseAlpha(a)}
          />
        ))}
        {filtered.length === 0 && (
          <div className="empty">No alphas match your filters.</div>
        )}
      </main>

      <footer className="pagination">
        <button className="btn" disabled={page === 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>Prev</button>
        {Array.from({ length: totalPages }).slice(0, 5).map((_, i) => {
          const n = i + 1
          return (
            <button key={n} className={`btn ${page === n ? 'btn-yellow' : ''}`} onClick={() => setPage(n)}>{n}</button>
          )
        })}
        <button className="btn" disabled={page === totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))}>Next</button>
      </footer>

      {selected && (
        <BacktestModal
          alpha={selected}
          onClose={() => setSelected(null)}
          onPurchase={(a) => {
            setSelected(null)
            setPurchaseAlpha(a)
          }}
        />
      )}
      {purchaseAlpha && <PaymentModal alpha={purchaseAlpha} onClose={() => setPurchaseAlpha(null)} />}
    </div>
  )
}

export default App
