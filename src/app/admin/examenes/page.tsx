import { createServerClient } from '@/lib/supabase-server'
import { ExamenesCliente } from './ExamenesCliente'
import type { Materia } from '@/lib/types'

export default async function ExamenesPage() {
  const sb = createServerClient()

  const { data: materias } = await sb
    .from('materias')
    .select('id, nombre, sector, activo, creado_en')
    .eq('sector', 'academico')
    .eq('activo', true)
    .order('nombre')

  return <ExamenesCliente materias={(materias as Materia[]) ?? []} />
}
