import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabase-server'

// GET /api/banco-preguntas/[id]
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const sb = createServerClient()

  const { data, error } = await sb
    .from('banco_preguntas')
    .select(`
      id, materia_id, subtema, tipo, enunciado_texto, enunciado_imagen_url,
      enunciado_post, activo, creado_en,
      materia:materias(id, nombre, sector),
      alternativas:banco_alternativas(id, orden, texto, imagen_url),
      soluciones:banco_soluciones(id, alternativa_correcta, desarrollo_texto)
    `)
    .eq('id', id)
    .single()

  if (error || !data) {
    return NextResponse.json({ error: 'Pregunta no encontrada' }, { status: 404 })
  }
  return NextResponse.json(data)
}

// DELETE /api/banco-preguntas/[id]
export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const sb = createServerClient()

  const { error } = await sb.from('banco_preguntas').delete().eq('id', id)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ ok: true })
}
