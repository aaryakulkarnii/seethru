import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || ''
const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_KEY || ''

let supabase = null

if (SUPABASE_URL && SUPABASE_KEY) {
  supabase = createClient(SUPABASE_URL, SUPABASE_KEY)
}

/**
 * Save a detection result to Supabase (if configured).
 * Table schema:
 *   id, created_at, input_type, label, confidence, probability, elapsed_s, filename
 */
export async function saveResult(result, filename) {
  if (!supabase) return null
  try {
    const { data, error } = await supabase
      .from('detection_results')
      .insert([{
        input_type:  result.input_type,
        label:       result.label,
        confidence:  result.confidence,
        probability: result.probability,
        elapsed_s:   result.elapsed_s,
        filename:    filename,
      }])
      .select()
    if (error) throw error
    return data[0]
  } catch (e) {
    console.warn('Supabase save failed (non-fatal):', e.message)
    return null
  }
}

export async function fetchHistory(limit = 20) {
  if (!supabase) return []
  try {
    const { data, error } = await supabase
      .from('detection_results')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(limit)
    if (error) throw error
    return data
  } catch (e) {
    console.warn('Supabase fetch failed:', e.message)
    return []
  }
}

export const supabaseEnabled = !!supabase
