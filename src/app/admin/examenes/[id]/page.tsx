import { createServerClient } from '@/lib/supabase-server'
import { ExamenDetalle } from './ExamenDetalle'
import { notFound } from 'next/navigation'

export default async function ExamenDetallePage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const sb = createServerClient()

  const { data: practica, error } = await sb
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

  if (error || !practica) notFound()

  // Sort preguntas by orden
  if (Array.isArray(practica.preguntas)) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    practica.preguntas.sort((a: any, b: any) => a.orden - b.orden)
  }

  // Fetch result count
  const { count: totalResultados } = await sb
    .from('resultados_examen')
    .select('id', { count: 'exact', head: true })
    .eq('practica_id', id)

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return <ExamenDetalle practica={{ ...practica, total_resultados: totalResultados ?? 0 } as any} />
}
