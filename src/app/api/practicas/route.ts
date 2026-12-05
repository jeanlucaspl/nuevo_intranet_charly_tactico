import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabase-server'

// GET /api/practicas?materia_id=
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const materiaId = searchParams.get('materia_id') ?? ''

  const sb = createServerClient()
  let query = sb
    .from('practicas')
    .select(`
      id, titulo, materia_id, fecha, creado_en,
      materia:materias(id, nombre, sector),
      preguntas:practica_preguntas(id)
    `)
    .order('fecha', { ascending: false })

  if (materiaId) query = query.eq('materia_id', materiaId)

  const { data, error } = await query
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  // Map preguntas array to count
  const result = (data ?? []).map((p) => ({
    ...p,
    total_preguntas: Array.isArray(p.preguntas) ? p.preguntas.length : 0,
    preguntas: undefined,
  }))

  return NextResponse.json(result)
}

// POST /api/practicas
export async function POST(request: NextRequest) {
  const body = await request.json()
  const { titulo, materia_id, fecha, pregunta_ids } = body

  if (!titulo || !fecha || !Array.isArray(pregunta_ids) || pregunta_ids.length === 0) {
    return NextResponse.json(
      { error: 'titulo, fecha y al menos una pregunta son obligatorios' },
      { status: 400 }
    )
  }

  const sb = createServerClient()

  // 1. Insert practica
  const { data: practica, error: practicaError } = await sb
    .from('practicas')
    .insert({
      titulo,
      materia_id: materia_id || null,
      fecha,
    })
    .select()
    .single()

  if (practicaError || !practica) {
    return NextResponse.json({ error: practicaError?.message ?? 'Error al crear práctica' }, { status: 500 })
  }

  // 2. Insert practica_preguntas with orden 1-based
  const rows = (pregunta_ids as string[]).map((pregunta_id, index) => ({
    practica_id: practica.id,
    pregunta_id,
    subitem_id: null,
    orden: index + 1,
  }))

  const { error: ppError } = await sb.from('practica_preguntas').insert(rows)
  if (ppError) {
    return NextResponse.json({ error: ppError.message }, { status: 500 })
  }

  return NextResponse.json(practica, { status: 201 })
}
