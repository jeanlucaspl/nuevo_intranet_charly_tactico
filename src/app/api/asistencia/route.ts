import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabase-server'

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000'

// ── GET /api/asistencia?fecha=yyyy-mm-dd ──────────────────────────────────────
// Devuelve los ingresos del día con datos del alumno
export async function GET(req: NextRequest) {
  const fecha = req.nextUrl.searchParams.get('fecha') ?? new Date().toISOString().slice(0, 10)
  const sb = createServerClient()

  const { data, error } = await sb
    .from('ingresos')
    .select('id, tipo, hora, similitud, alumno:alumno_id(id, nombre, apellido, foto_url)')
    .gte('hora', `${fecha}T00:00:00-05:00`)   // Lima = UTC-5
    .lte('hora', `${fecha}T23:59:59-05:00`)
    .order('hora', { ascending: false })
    .limit(50)

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}

// ── POST /api/asistencia ───────────────────────────────────────────────────────
// Body: multipart — foto (File) + tipo ('entrada'|'salida')
// 1. Trae embeddings de todos los alumnos activos con cara registrada
// 2. Envía foto + embeddings al servidor Python
// 3. Si hay match, guarda ingreso en Supabase
export async function POST(req: NextRequest) {
  const form = await req.formData()
  const foto = form.get('foto') as File | null
  const tipo = (form.get('tipo') as string | null) ?? 'entrada'

  if (!foto || foto.size === 0) {
    return NextResponse.json({ error: 'Se requiere una foto' }, { status: 400 })
  }
  if (!['entrada', 'salida'].includes(tipo)) {
    return NextResponse.json({ error: 'tipo debe ser "entrada" o "salida"' }, { status: 400 })
  }

  const sb = createServerClient()

  // 1. Traer embeddings de alumnos activos
  const { data: alumnos, error: dbError } = await sb
    .from('alumnos')
    .select('id, nombre, apellido, foto_url, face_embedding')
    .eq('activo', true)
    .not('face_embedding', 'is', null)

  if (dbError) return NextResponse.json({ error: dbError.message }, { status: 500 })
  if (!alumnos || alumnos.length === 0) {
    return NextResponse.json({ error: 'No hay alumnos con cara registrada' }, { status: 404 })
  }

  // face_embedding llega como string "[0.1, 0.2, ...]" desde Supabase
  const embeddings = alumnos.map(a => ({
    alumno_id: a.id,
    embedding: typeof a.face_embedding === 'string'
      ? JSON.parse(a.face_embedding)
      : a.face_embedding,
  }))

  // 2. Llamar al servidor Python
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

  // 3. Guardar ingreso en Supabase
  const alumno = alumnos.find(a => a.id === pyResult.alumno_id)!

  const { error: insertError } = await sb.from('ingresos').insert({
    alumno_id: pyResult.alumno_id,
    tipo,
    similitud: pyResult.similitud,
  })

  if (insertError) {
    // Código 23505 = unique_violation → ya registró entrada/salida hoy
    if (insertError.code === '23505') {
      return NextResponse.json({
        identificado: true,
        ya_registrado: true,
        alumno: { id: alumno.id, nombre: alumno.nombre, apellido: alumno.apellido, foto_url: alumno.foto_url },
        similitud: pyResult.similitud,
      })
    }
    return NextResponse.json({ error: insertError.message }, { status: 500 })
  }

  return NextResponse.json({
    identificado: true,
    ya_registrado: false,
    alumno: { id: alumno.id, nombre: alumno.nombre, apellido: alumno.apellido, foto_url: alumno.foto_url },
    similitud: pyResult.similitud,
    tipo,
  })
}
