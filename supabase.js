import { createClient } from '@supabase/supabase-js'

// A URL e a chave publishable são próprias para uso no navegador.
// Variáveis do Cloudflare podem sobrescrever estes valores sem alterar o código.
const url = import.meta.env.VITE_SUPABASE_URL || 'https://zefkspyjhpdcsqtyobck.supabase.co'
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_dcCHrPRnjKNHjkN4HdGcag_g1OWSVjq'

export const isSupabaseConfigured = Boolean(url && key && !url.includes('SEU_PROJECT'))
export const supabase = isSupabaseConfigured ? createClient(url, key) : null
