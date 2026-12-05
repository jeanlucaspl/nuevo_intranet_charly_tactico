import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabase-server'

// GET /api/alumnos?q=&turno=&activo=
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const q      = searchParams.get('q') ?? ''
  const turno  = searchParams.get('turno') ?? ''
  const activo = searchParams.get('activo') ?? 'true'

  const sb = createServerClient()
  let query = sb
    .from('alumnos')
    .select('id, nombre, apellido, dni, telefono, escuela, talla_uniforme, talla, peso, fecha_nacimiento, sexo, foto_url, activo, creado_en, face_embedding, apoderados(id, nombre, dni, telefono)')
    .order('apellido')

  if (activo !== 'todos') query = query.eq('activo', activo === 'true')
  if (turno)  query = query.eq('turno', turno)
  if (q) {
    query = query.or(
      `nombre.ilike.%${q}%,apellido.ilike.%${q}%,dni.ilike.%${q}%`
    )
  }

  const { data, error } = await query
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}

// POST /api/alumnos  — multipart/form-data
export async function POST(request: NextRequest) {
  const form = await request.formData()

  const nombre          = form.get('nombre') as string
  const apellido        = form.get('apellido') as string
  const dni             = form.get('dni') as string | null
  const email           = form.get('email') as string | null
  const telefono        = form.get('telefono') as string | null
  const telefono2       = form.get('telefono2') as string | null
  const sexo            = form.get('sexo') as 'M' | 'F' | null
  const fecha_nacimiento = form.get('fecha_nacimiento') as string | null
  const turno           = form.get('turno') as string | null
  const escuela         = form.get('escuela') as string | null
  const talla_uniforme  = form.get('talla_uniforme') as string | null
  const talla           = form.get('talla') ? parseFloat(form.get('talla') as string) : null
  const peso            = form.get('peso')  ? parseFloat(form.get('peso')  as string) : null
  const direccion       = form.get('direccion') as string | null
  const foto                = form.get('foto') as File | null
  const faceEmbeddingRaw    = form.get('face_embedding') as string | null
  const faceEmbeddingClient = faceEmbeddingRaw ? JSON.parse(faceEmbeddingRaw) as number[] : null

  if (!nombre || !apellido) {
    return NextResponse.json({ error: 'Nombre y apellido son obligatorios' }, { status: 400 })
  }

  const sb = createServerClient()
  let foto_url: string | null = null
  let face_embedding: number[] | null = faceEmbeddingClient

  // 1. Subir foto a Storage y registrar cara en FastAPI
  if (foto && foto.size > 0) {
    const filename = `${Date.now()}_${(dni || 'sin-dni').replace(/\s/g, '')}.jpg`

    const { error: storageError } = await sb.storage
      .from('fotos-alumnos')
      .upload(filename, foto, { contentType: 'image/jpeg', upsert: false })

    if (!storageError) {
      const { data: urlData } = sb.storage.from('fotos-alumnos').getPublicUrl(filename)
      foto_url = urlData.publicUrl

      // Llamar al servidor Python solo si el browser no mandó embedding
      if (face_embedding) { /* ya viene del browser */ } else try {
        const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000'
        const faceForm = new FormData()
        faceForm.append('foto', foto)

        const faceRes = await fetch(`${apiUrl}/cara/registrar`, {
          method: 'POST',
          body: faceForm,
          signal: AbortSignal.timeout(15000),
        })

        if (faceRes.ok) {
          const faceData = await faceRes.json()
          face_embedding = faceData.embedding
        }
        // Si el servidor Python no está disponible, igual se guarda el alumno sin embedding
      } catch {
        // servidor Python no disponible — se puede registrar la cara después
      }
    }
  }

  // 2. Insertar alumno en Supabase
  const apoderadosRaw = form.get('apoderados') as string | null
  const apoderados = apoderadosRaw ? JSON.parse(apoderadosRaw) : []

  const { data, error } = await sb.from('alumnos').insert({
    nombre,
    apellido,
    dni:             dni || null,
    email:           email || null,
    telefono:        telefono || null,
    telefono2:       telefono2 || null,
    sexo:            sexo || null,
    fecha_nacimiento: fecha_nacimiento || null,
    turno:           turno || null,
    escuela:         escuela || null,
    talla_uniforme:  talla_uniforme || null,
    talla:           talla,
    peso:            peso,
    direccion:       direccion || null,
    foto_url,
    face_embedding,
    activo: true,
  }).select().single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  // 3. Insertar apoderados si los hay
  if (apoderados.length > 0 && data?.id) {
    await sb.from('apoderados').insert(
      apoderados.map((a: { nombre: string; dni: string; telefono: string }) => ({
        alumno_id: data.id,
        nombre:   a.nombre,
        dni:      a.dni || null,
        telefono: a.telefono || null,
      }))
    )
  }

  return NextResponse.json(data, { status: 201 })
}
