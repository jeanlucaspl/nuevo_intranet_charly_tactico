import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabase-server'

// GET /api/bloques/[id] — bloque con materia + todas las asistencias con datos del alumno
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const sb = createServerClient()

  const { data, error } = await sb
    .from('bloques_asistencia')
    .select(`
      id, materia_id, aula_id, fecha, hora_apertura, hora_cierre, cerrado, creado_en,
      materia:materias(id, nombre, sector, activo, creado_en),
      asistencias(
        id, alumno_id, bloque_id, hora, verificado_facial,
        alumno:alumnos(id, nombre, apellido, foto_url)
      )
    `)
    .eq('id', id)
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  if (!data) return NextResponse.json({ error: 'Bloque no encontrado' }, { status: 404 })

  return NextResponse.json(data)
}

// PATCH /api/bloques/[id] — cierra el bloque
export async function PATCH(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const sb = createServerClient()

  const now = new Date()
  const horaStr = now.toTimeString().slice(0, 8)

  const { data, error } = await sb
    .from('bloques_asistencia')
    .update({
      cerrado: true,
      hora_cierre: horaStr,
    })
    .eq('id', id)
    .select(`
      id, materia_id, aula_id, fecha, hora_apertura, hora_cierre, cerrado, creado_en,
      materia:materias(id, nombre, sector, activo, creado_en),
      asistencias(
        id, alumno_id, bloque_id, hora, verificado_facial,
        alumno:alumnos(id, nombre, apellido, foto_url)
      )
    `)
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}
