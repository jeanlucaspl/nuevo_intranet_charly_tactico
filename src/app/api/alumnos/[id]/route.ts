import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabase-server'

// GET /api/alumnos/[id]
export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const sb = createServerClient()
  const { data, error } = await sb
    .from('alumnos')
    .select('*, apoderados(id, nombre, dni, telefono)')
    .eq('id', id)
    .single()
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}

// PUT /api/alumnos/[id]
export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const body = await request.json()
  const sb = createServerClient()

  const { data, error } = await sb
    .from('alumnos')
    .update(body)
    .eq('id', id)
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}

// DELETE /api/alumnos/[id]?hard=true  — borrado real
// DELETE /api/alumnos/[id]            — desactivar (activo = false)
export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const hard = new URL(req.url).searchParams.get('hard') === 'true'
  const sb = createServerClient()

  const { error } = hard
    ? await sb.from('alumnos').delete().eq('id', id)
    : await sb.from('alumnos').update({ activo: false }).eq('id', id)

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ ok: true })
}
