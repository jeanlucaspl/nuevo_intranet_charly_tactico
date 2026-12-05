import { createServerClient } from '@/lib/supabase-server'
import { PruebasBasicasCliente } from './PruebasBasicasCliente'
import type { Materia } from '@/lib/types'

export default async function PruebasBasicasPage() {
  const sb = createServerClient()

  const { data: materias } = await sb
    .from('materias')
    .select('id, nombre, sector, activo, creado_en')
    .eq('activo', true)
    .eq('sector', 'academico')
    .order('nombre')

  return <PruebasBasicasCliente materias={(materias ?? []) as Materia[]} />
}
