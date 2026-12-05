import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabase-server'

// GET /api/practicas/[id]
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const sb = createServerClient()

  const { data, error } = await sb
    .from('practicas')
    .select(`
      id, titulo, materia_id, fecha, creado_en,
      materia:materias(id, nombre, sector),
      preguntas:practica_preguntas(
        id, orden, pregunta_id, subitem_id,
        pregunta:banco_preguntas(
          id, enunciado_texto, subtema,
          alternativas:banco_alternativas(id, orden, texto),
          soluciones:banco_soluciones(id, alternativa_correcta)
        )
      )
    `)
    .eq('id', id)
    .single()

  if (error || !data) {
    return NextResponse.json({ error: 'Examen no encontrado' }, { status: 404 })
  }

  // Sort preguntas by orden
  if (Array.isArray(data.preguntas)) {
    data.preguntas.sort((a: { orden: number }, b: { orden: number }) => a.orden - b.orden)
  }

  // Fetch result count
  const { count } = await sb
    .from('resultados_examen')
    .select('id', { count: 'exact', head: true })
    .eq('practica_id', id)

  return NextResponse.json({ ...data, total_resultados: count ?? 0 })
}
