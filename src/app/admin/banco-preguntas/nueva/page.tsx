import { createServerClient } from '@/lib/supabase-server'
import { NuevaPreguntaForm } from './NuevaPreguntaForm'
import type { Materia } from '@/lib/types'

export default async function NuevaPreguntaPage() {
  const sb = createServerClient()
  const { data: materias } = await sb
    .from('materias')
    .select('id, nombre, sector, activo, creado_en')
    .eq('sector', 'academico')
    .eq('activo', true)
    .order('nombre')

  return <NuevaPreguntaForm materias={(materias as Materia[]) ?? []} />
}
