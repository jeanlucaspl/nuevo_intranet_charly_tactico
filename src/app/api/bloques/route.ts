import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabase-server'

// GET /api/bloques — bloques de hoy no cerrados con info de materia y conteo de asistencias
export async function GET() {
  const sb = createServerClient()
  const hoy = new Date().toISOString().slice(0, 10)

  const { data, error } = await sb
    .from('bloques_asistencia')
    .select(`
      id, materia_id, aula_id, fecha, hora_apertura, hora_cierre, cerrado, creado_en,
      materia:materias(id, nombre, sector, activo, creado_en),
      asistencias(id)
    `)
    .eq('fecha', hoy)
    .order('hora_apertura', { ascending: false })

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  // Mapear para incluir conteo en lugar del array
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const result = (data ?? []).map((b: any) => ({
    id: b.id,
    materia_id: b.materia_id,
    aula_id: b.aula_id,
    fecha: b.fecha,
    hora_apertura: b.hora_apertura,
    hora_cierre: b.hora_cierre,
    cerrado: b.cerrado,
    creado_en: b.creado_en,
    // Supabase returns single-row joins as array when using generic client
    materia: Array.isArray(b.materia) ? (b.materia[0] ?? null) : b.materia,
    total_presentes: Array.isArray(b.asistencias) ? b.asistencias.length : 0,
  }))

  return NextResponse.json(result)
}

// POST /api/bloques — crea un nuevo bloque abierto
// Body JSON: { materia_id: string }
export async function POST(req: NextRequest) {
  const body = await req.json() as { materia_id?: string }

  if (!body.materia_id) {
    return NextResponse.json({ error: 'Se requiere materia_id' }, { status: 400 })
  }

  const sb = createServerClient()
  const now = new Date()
  const hoy = now.toISOString().slice(0, 10)
  // hora_apertura es tipo TIME en Postgres — solo HH:MM:SS
  const horaStr = now.toTimeString().slice(0, 8)

  const { data, error } = await sb
    .from('bloques_asistencia')
    .insert({
      materia_id: body.materia_id,
      fecha: hoy,
      hora_apertura: horaStr,
      cerrado: false,
    })
    .select(`
      id, materia_id, aula_id, fecha, hora_apertura, hora_cierre, cerrado, creado_en,
      materia:materias(id, nombre, sector, activo, creado_en)
    `)
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data, { status: 201 })
}
