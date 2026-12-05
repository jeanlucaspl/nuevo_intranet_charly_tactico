import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabase-server'
import { LETRAS } from '@/lib/types'

// GET /api/practicas/[id]/resultados
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const sb = createServerClient()

  const { data, error } = await sb
    .from('resultados_examen')
    .select(`
      id, practica_id, alumno_id, respuestas, puntaje, fecha, via_omr,
      alumno:alumnos(id, nombre, apellido, dni, foto_url)
    `)
    .eq('practica_id', id)
    .order('puntaje', { ascending: false })

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}

// POST /api/practicas/[id]/resultados
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: practicaId } = await params
  const body = await request.json()
  const { alumno_id, respuestas } = body

  if (!alumno_id || !respuestas || typeof respuestas !== 'object') {
    return NextResponse.json({ error: 'alumno_id y respuestas son obligatorios' }, { status: 400 })
  }

  const sb = createServerClient()

  // 1. Fetch all practica_preguntas with soluciones
  const { data: preguntas, error: ppError } = await sb
    .from('practica_preguntas')
    .select(`
      id, orden, pregunta_id,
      pregunta:banco_preguntas(
        id,
        soluciones:banco_soluciones(id, alternativa_correcta)
      )
    `)
    .eq('practica_id', practicaId)
    .order('orden', { ascending: true })

  if (ppError || !preguntas) {
    return NextResponse.json({ error: ppError?.message ?? 'Error al obtener preguntas' }, { status: 500 })
  }

  const total = preguntas.length
  if (total === 0) {
    return NextResponse.json({ error: 'El examen no tiene preguntas' }, { status: 400 })
  }

  // 2. Count correct answers
  let correct = 0
  for (const pp of preguntas) {
    const ordenKey = pp.orden.toString()
    const respuestaAlumno = (respuestas as Record<string, string>)[ordenKey]

    // Get correct letter from solucion
    const pregunta = pp.pregunta as { soluciones?: { alternativa_correcta: number | null }[] } | null
    const soluciones = pregunta?.soluciones ?? []
    const solucion = soluciones[0]

    if (solucion && typeof solucion.alternativa_correcta === 'number') {
      const correctLetter = LETRAS[solucion.alternativa_correcta]
      if (respuestaAlumno === correctLetter) {
        correct++
      }
    }
  }

  // 3. Calculate puntaje (Peruvian vigesimal scale 0-20)
  const puntaje = Math.round((correct / total) * 20 * 100) / 100

  // 4. Upsert resultado
  const today = new Date().toISOString().slice(0, 10)

  const { data: resultado, error: upsertError } = await sb
    .from('resultados_examen')
    .upsert(
      {
        practica_id: practicaId,
        alumno_id,
        respuestas,
        puntaje,
        fecha: today,
        via_omr: false,
      },
      { onConflict: 'practica_id,alumno_id' }
    )
    .select()
    .single()

  if (upsertError) {
    return NextResponse.json({ error: upsertError.message }, { status: 500 })
  }

  return NextResponse.json({ ...resultado, correct, total }, { status: 201 })
}
