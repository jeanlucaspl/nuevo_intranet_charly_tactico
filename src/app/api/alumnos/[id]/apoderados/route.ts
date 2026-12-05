import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabase-server'

// PUT /api/alumnos/[id]/apoderados — reemplaza todos los apoderados del alumno
export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const apoderados = await req.json() as { id?: string; nombre: string; dni?: string; telefono?: string }[]
  const sb = createServerClient()

  // Borrar los existentes y reinsertar
  await sb.from('apoderados').delete().eq('alumno_id', id)

  if (apoderados.length > 0) {
    const { error } = await sb.from('apoderados').insert(
      apoderados.map(a => ({
        alumno_id: id,
        nombre:    a.nombre,
        dni:       a.dni || null,
        telefono:  a.telefono || null,
      }))
    )
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ ok: true })
}
