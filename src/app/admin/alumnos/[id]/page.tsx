import { createServerClient } from '@/lib/supabase-server'
import { notFound } from 'next/navigation'
import { EditarAlumnoForm } from './EditarAlumnoForm'

export default async function EditarAlumnoPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const sb = createServerClient()
  const { data, error } = await sb
    .from('alumnos')
    .select('*, apoderados(id, nombre, dni, telefono)')
    .eq('id', id)
    .single()

  if (error || !data) notFound()

  return (
    <div className="p-6 max-w-3xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-zinc-900">Editar alumno</h1>
        <p className="text-zinc-500 text-sm mt-1">{data.apellido}, {data.nombre}</p>
      </div>
      <EditarAlumnoForm alumno={data} />
    </div>
  )
}
