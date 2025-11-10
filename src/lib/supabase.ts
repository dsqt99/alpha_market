import { createClient } from '@supabase/supabase-js'

// Prefer env variables if provided, otherwise fall back to given defaults
const url =
  (import.meta as any).env?.VITE_SUPABASE_URL ||
  (import.meta as any).env?.NEXT_PUBLIC_SUPABASE_URL ||
  'https://lpjrkbjgvxjprhjvrzjt.supabase.co'

const anonKey =
  (import.meta as any).env?.VITE_SUPABASE_ANON_KEY ||
  (import.meta as any).env?.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxwanJrYmpndnhqcHJoanZyemp0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjI0MTI0OTcsImV4cCI6MjA3Nzk4ODQ5N30.ap5cbAMTR00JQdoQVYj8pwxxYXC9BbUjCNp_G6N8vyc'

export const supabase = createClient(url, anonKey)

export type Alpha = {
  id: string
  coin: string
  frequency: string
  indicator_freqs?: string | null
  side: string
  entry_logic: string
  exit_logic: string
  best_parameter?: any
  sharpe?: number
  returns?: number
  drawdown?: number
  number_of_trade?: number
  avg_return_per_trade?: number
  idea?: string
  trial_id?: number
  price?: number
}

export type BacktestPoint = {
  time: string
  equity: number
}