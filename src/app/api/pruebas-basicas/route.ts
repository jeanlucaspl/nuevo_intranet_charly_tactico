import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabase-server'

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

// GET /api/pruebas-basicas?materia_id=&cantidad=
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const materiaId = searchParams.get('materia_id') ?? ''
  const cantidad  = Math.min(Math.max(parseInt(searchParams.get('cantidad') ?? '20', 10), 1), 100)

  if (!materiaId) return NextResponse.json({ error: 'materia_id requerido' }, { status: 400 })

  const sb = createServerClient()

  const { data, error } = await sb
    .from('banco_preguntas')
    .select(`
      id, enunciado_texto, subtema,
      alternativas:banco_alternativas(id, orden, texto),
      soluciones:banco_soluciones(id, alternativa_correcta)
    `)
    .eq('materia_id', materiaId)
    .eq('activo', true)
    .eq('tipo', 'simple')

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  const total_disponibles = (data ?? []).length
  const shuffled = shuffle(data ?? []).slice(0, cantidad)

  const preguntas = shuffled.map((p, i) => ({
    ...p,
    numero: i + 1,
    alternativas: [...(p.alternativas ?? [])].sort((a, b) => a.orden - b.orden),
  }))

  return NextResponse.json({ preguntas, total_disponibles })
}
