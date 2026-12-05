import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabase-server'

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000'

// POST /api/bloques/[id]/registrar
// Body: multipart — foto (File) + bloque_id (string, redundant but accepted)
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: bloque_id } = await params

  const form = await req.formData()
  const foto = form.get('foto') as File | null

  if (!foto || foto.size === 0) {
    return NextResponse.json({ error: 'Se requiere una foto' }, { status: 400 })
  }

  const sb = createServerClient()

  // 1. Verificar que el bloque existe y está abierto
  const { data: bloque, error: bloqueError } = await sb
    .from('bloques_asistencia')
    .select('id, cerrado')
    .eq('id', bloque_id)
    .single()

  if (bloqueError || !bloque) {
    return NextResponse.json({ error: 'Bloque no encontrado' }, { status: 404 })
  }
  if (bloque.cerrado) {
    return NextResponse.json({ error: 'El bloque ya está cerrado' }, { status: 409 })
  }

  // 2. Traer embeddings de alumnos activos
  const { data: alumnos, error: dbError } = await sb
    .from('alumnos')
    .select('id, nombre, apellido, foto_url, face_embedding')
    .eq('activo', true)
    .not('face_embedding', 'is', null)

  if (dbError) return NextResponse.json({ error: dbError.message }, { status: 500 })
  if (!alumnos || alumnos.length === 0) {
    return NextResponse.json({ error: 'No hay alumnos con cara registrada' }, { status: 404 })
  }

  // face_embedding puede llegar como string desde Supabase
  const embeddings = alumnos.map((a: {
    id: string
    face_embedding: number[] | string | null
  }) => ({
    alumno_id: a.id,
    embedding: typeof a.face_embedding === 'string'
      ? JSON.parse(a.face_embedding)
      : a.face_embedding,
  }))

  // 3. Llamar al servidor Python de reconocimiento
  const pyForm = new FormData()
  pyForm.append('foto', foto)
  pyForm.append('embeddings', JSON.stringify(embeddings))

  let pyResult: { identificado: boolean; alumno_id?: string; similitud?: number; motivo?: string }

  try {
    const pyRes = await fetch(`${API_URL}/cara/verificar`, {
      method: 'POST',
      body: pyForm,
      signal: AbortSignal.timeout(15000),
    })
    pyResult = await pyRes.json()
  } catch (e) {
    return NextResponse.json(
      { error: 'El servidor de reconocimiento no está disponible', detalle: String(e) },
      { status: 503 }
    )
  }

  if (!pyResult.identificado) {
    return NextResponse.json({ identificado: false, motivo: pyResult.motivo }, { status: 200 })
  }

  // 4. Verificar si ya está registrado en este bloque
  const alumno = alumnos.find((a: { id: string }) => a.id === pyResult.alumno_id)!

  const { data: yaExiste } = await sb
    .from('asistencias')
    .select('id')
    .eq('alumno_id', pyResult.alumno_id!)
    .eq('bloque_id', bloque_id)
    .maybeSingle()

  if (yaExiste) {
    return NextResponse.json({
      identificado: true,
      ya_registrado: true,
      alumno: {
        id: alumno.id,
        nombre: alumno.nombre,
        apellido: alumno.apellido,
        foto_url: alumno.foto_url,
      },
      similitud: pyResult.similitud,
    })
  }

  // 5. Insertar en asistencias
  const { error: insertError } = await sb.from('asistencias').insert({
    alumno_id: pyResult.alumno_id,
    bloque_id,
    hora: new Date().toISOString(),
    verificado_facial: true,
  })

  if (insertError) return NextResponse.json({ error: insertError.message }, { status: 500 })

  return NextResponse.json({
    identificado: true,
    ya_registrado: false,
    alumno: {
      id: alumno.id,
      nombre: alumno.nombre,
      apellido: alumno.apellido,
      foto_url: alumno.foto_url,
    },
    similitud: pyResult.similitud,
  })
}
