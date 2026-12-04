// Este archivo queda como re-export para no romper imports futuros.
// Todo acceso a Supabase va por el servidor (supabase-server.ts).
// No hay cliente browser — las llamadas pasan por API routes o Server Components.
export { createServerClient } from './supabase-server'
