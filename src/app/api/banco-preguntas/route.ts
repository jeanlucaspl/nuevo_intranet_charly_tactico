import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabase-server'

// GET /api/banco-preguntas?materia_id=&q=
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const materiaId = searchParams.get('materia_id') ?? ''
  const q = searchParams.get('q') ?? ''

  const sb = createServerClient()
  let query = sb
    .from('banco_preguntas')
    .select(`
      id, materia_id, subtema, tipo, enunciado_texto, enunciado_imagen_url,
      enunciado_post, activo, creado_en,
      materia:materias(id, nombre, sector),
      alternativas:banco_alternativas(id, orden, texto),
      soluciones:banco_soluciones(id, alternativa_correcta)
    `)
    .eq('activo', true)
    .order('creado_en', { ascending: false })

  if (materiaId) query = query.eq('materia_id', materiaId)
  if (q) query = query.ilike('enunciado_texto', `%${q}%`)

  const { data, error } = await query
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}

// POST /api/banco-preguntas
export async function POST(request: NextRequest) {
  const body = await request.json()
  const { materia_id, subtema, enunciado_texto, alternativas, alternativa_correcta } = body

  if (!enunciado_texto || !Array.isArray(alternativas) || alternativas.length !== 5) {
    return NextResponse.json(
      { error: 'enunciado_texto y 5 alternativas son obligatorios' },
      { status: 400 }
    )
  }
  if (typeof alternativa_correcta !== 'number' || alternativa_correcta < 0 || alternativa_correcta > 4) {
    return NextResponse.json({ error: 'alternativa_correcta debe ser 0-4' }, { status: 400 })
  }

  const sb = createServerClient()

  // 1. Insert pregunta
  const { data: pregunta, error: preguntaError } = await sb
    .from('banco_preguntas')
    .insert({
      materia_id: materia_id || null,
      subtema: subtema || '',
      tipo: 'simple',
      enunciado_texto,
      enunciado_imagen_url: null,
      enunciado_post: '',
      activo: true,
    })
    .select()
    .single()

  if (preguntaError || !pregunta) {
    return NextResponse.json({ error: preguntaError?.message ?? 'Error al crear pregunta' }, { status: 500 })
  }

  // 2. Insert 5 alternativas
  const { error: altError } = await sb.from('banco_alternativas').insert(
    alternativas.map((alt: { texto: string; orden: number }) => ({
      pregunta_id: pregunta.id,
      subitem_id: null,
      orden: alt.orden,
      texto: alt.texto,
      imagen_url: null,
    }))
  )

  if (altError) {
    return NextResponse.json({ error: altError.message }, { status: 500 })
  }

  // 3. Insert solucion
  const { error: solError } = await sb.from('banco_soluciones').insert({
    pregunta_id: pregunta.id,
    subitem_id: null,
    alternativa_correcta,
    desarrollo_texto: '',
    desarrollo_imagen_url: null,
  })

  if (solError) {
    return NextResponse.json({ error: solError.message }, { status: 500 })
  }

  // Return created question with joins
  const { data: full, error: fullError } = await sb
    .from('banco_preguntas')
    .select(`
      id, materia_id, subtema, tipo, enunciado_texto, activo, creado_en,
      materia:materias(id, nombre, sector),
      alternativas:banco_alternativas(id, orden, texto),
      soluciones:banco_soluciones(id, alternativa_correcta)
    `)
    .eq('id', pregunta.id)
    .single()

  if (fullError) return NextResponse.json({ error: fullError.message }, { status: 500 })
  return NextResponse.json(full, { status: 201 })
}
