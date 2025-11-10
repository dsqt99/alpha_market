import { useEffect, useState } from 'react'
import { ResponsiveContainer, LineChart, Line, Tooltip } from 'recharts'
import { fetchBacktest } from '../lib/api'

type Props = { alphaId: string }

export default function PNLSpark({ alphaId }: Props) {
  const [data, setData] = useState<{ time: string; equity: number }[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let mounted = true
    async function load() {
      setLoading(true)
      setError(null)
      try {
        const series = await fetchBacktest(alphaId)
        // series đã có { time, equity } tích lũy
        if (mounted) setData(series)
      } catch (e: any) {
        if (mounted) setError(e?.message || 'Failed to load chart')
      } finally {
        if (mounted) setLoading(false)
      }
    }
    load()
    return () => { mounted = false }
  }, [alphaId])

  // Render a subtle placeholder if loading or errored
  if (error) {
    return <div className="alpha-card__chart error">{error}</div>
  }

  return (
    <div className="alpha-card__chart">
      <ResponsiveContainer width="100%" height={80}>
        <LineChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
          <Tooltip
            contentStyle={{ background: '#0b1e33', border: '1px solid #1e3a5f', color: '#e6f0ff' }}
            labelFormatter={(label) => label}
            formatter={(value: any) => [Number(value).toFixed(2), 'Equity']}
          />
          <Line type="monotone" dataKey="equity" stroke="#3f8cff" strokeWidth={2} dot={false} isAnimationActive={!loading} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}