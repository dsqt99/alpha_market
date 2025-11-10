import { supabase } from './supabase'
import type { Alpha, BacktestPoint } from './supabase'

export async function fetchAlphas(): Promise<Alpha[]> {
  const { data, error } = await supabase
    .from('alphas')
    .select('id, coin, frequency, indicator_freqs, side, entry_logic, exit_logic, best_parameter, sharpe, returns, drawdown, number_of_trade, avg_return_per_trade, idea, trial_id')
    .order('returns', { ascending: false })
  if (error) {
    console.error('fetchAlphas error', error)
    return []
  }
  const list = (data || []).map((a: any) => ({
    ...a,
    sharpe: a.sharpe != null ? Number(a.sharpe) : undefined,
    returns: a.returns != null ? Number(a.returns) : undefined,
    drawdown: a.drawdown != null ? Number(a.drawdown) : undefined,
    number_of_trade: a.number_of_trade != null ? Number(a.number_of_trade) : undefined,
    avg_return_per_trade: a.avg_return_per_trade != null ? Number(a.avg_return_per_trade) : undefined,
  })) as Alpha[]
  return list
}

export async function fetchBacktest(alphaId: string): Promise<BacktestPoint[]> {
  const { data, error } = await supabase
    .from('backtests')
    .select('exit_time, entry_price, exit_price, gross_return, side')
    .eq('alpha_id', alphaId)
    .order('exit_time', { ascending: true })
  if (error) {
    console.error('fetchBacktest error', error)
    return []
  }
  const rows = (data || []) as any[]
  let equity = 100
  const series: BacktestPoint[] = rows.map((r) => {
    let pct = Number(r.gross_return)
    if (!isFinite(pct)) {
      const entry = Number(r.entry_price)
      const exit = Number(r.exit_price)
      const side = String(r.side || '').toUpperCase()
      if (isFinite(entry) && isFinite(exit) && entry !== 0) {
        pct = side === 'SHORT' ? (entry - exit) / entry : (exit - entry) / entry
      } else {
        pct = 0
      }
    }
    equity = equity * (1 + pct)
    return { time: r.exit_time, equity }
  })
  return series
}