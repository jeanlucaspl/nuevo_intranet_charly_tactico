import { createServerClient } from '@/lib/supabase-server'
import { BancoPreguntasCliente } from './BancoPreguntasCliente'
import type { Materia } from '@/lib/types'

export default async function BancoPreguntasPage() {
  const sb = createServerClient()
  const { data: materias } = await sb
    .from('materias')
    .select('id, nombre, sector, activo, creado_en')
    .eq('sector', 'academico')
    .eq('activo', true)
    .order('nombre')

  return <BancoPreguntasCliente materias={(materias as Materia[]) ?? []} />
}
