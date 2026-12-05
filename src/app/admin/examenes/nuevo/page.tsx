import { createServerClient } from '@/lib/supabase-server'
import { NuevoExamenForm } from './NuevoExamenForm'
import type { Materia } from '@/lib/types'

export default async function NuevoExamenPage() {
  const sb = createServerClient()
  const { data: materias } = await sb
    .from('materias')
    .select('id, nombre, sector, activo, creado_en')
    .eq('sector', 'academico')
    .eq('activo', true)
    .order('nombre')

  return <NuevoExamenForm materias={(materias as Materia[]) ?? []} />
}
