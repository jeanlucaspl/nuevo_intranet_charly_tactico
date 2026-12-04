import { createClient } from '@supabase/supabase-js'

// Cliente server-side con service role key.
// NUNCA importar este archivo desde componentes cliente ('use client').
// Usar solo en: Server Components, API routes, middleware.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function createServerClient() {
  return createClient<any>(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_KEY!
  )
}
