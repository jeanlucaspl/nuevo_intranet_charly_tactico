import { NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabase-server'

// GET /api/materias — devuelve todas las materias activas ordenadas por nombre
export async function GET() {
  const sb = createServerClient()

  const { data, error } = await sb
    .from('materias')
    .select('id, nombre, sector, activo, creado_en')
    .eq('activo', true)
    .order('nombre', { ascending: true })

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}
