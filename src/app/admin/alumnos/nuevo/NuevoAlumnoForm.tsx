'use client'

import { useRef, useState, useCallback, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { toast } from 'sonner'
import { Camera, Upload, RotateCcw, CheckCircle, AlertCircle, Loader2, UserPlus, X, FlipHorizontal } from 'lucide-react'
import { DniInput } from '@/components/DniInput'
import { DateInput } from '@/components/DateInput'

type FaceStatus = 'idle' | 'ok' | 'error'

type Apoderado = { nombre: string; dni: string; telefono: string }

export function NuevoAlumnoForm() {
  const router = useRouter()
  const videoRef   = useRef<HTMLVideoElement>(null)
  const canvasRef  = useRef<HTMLCanvasElement>(null)
  const fileRef    = useRef<HTMLInputElement>(null)
  const streamRef  = useRef<MediaStream | null>(null)

  const [apoderados, setApoderados] = useState<Apoderado[]>([])
  const [camaraActiva, setCamaraActiva] = useState(false)
  const [fotoBlob, setFotoBlob]         = useState<Blob | null>(null)
  const [fotoPreview, setFotoPreview]   = useState<string | null>(null)
  const [faceStatus, setFaceStatus]     = useState<FaceStatus>('idle')
  const [faceEmbedding, setFaceEmbedding] = useState<number[] | null>(null)
  const [saving, setSaving]             = useState(false)
  const [facingMode, setFacingMode]     = useState<'environment' | 'user'>('environment')

  // Liberar cámara al desmontar
  useEffect(() => {
    return () => { streamRef.current?.getTracks().forEach(t => t.stop()) }
  }, [])

  // Campos del formulario
  const [form, setForm] = useState({
    nombre: '', apellido: '', dni: '', email: '',
    telefono: '', telefono2: '', sexo: '',
    fecha_nacimiento: '', escuela: '',
    talla_uniforme: '', direccion: '',
    talla: '', peso: '',
  })

  function set(field: string, value: string) {
    setForm(f => ({ ...f, [field]: value }))
  }

  // ── Apoderados ────────────────────────────────────────────

  function agregarApoderado() {
    setApoderados(a => [...a, { nombre: '', dni: '', telefono: '' }])
  }

  function quitarApoderado(i: number) {
    setApoderados(a => a.filter((_, idx) => idx !== i))
  }

  function setApoderado(i: number, field: keyof Apoderado, value: string) {
    setApoderados(a => a.map((ap, idx) => idx === i ? { ...ap, [field]: value } : ap))
  }

  // ── Cámara ────────────────────────────────────────────────

  async function abrirCamara(facing?: 'environment' | 'user') {
    const mode = facing ?? facingMode
    try {
      streamRef.current?.getTracks().forEach(t => t.stop())
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: mode }, width: { ideal: 1280 }, height: { ideal: 720 } }
      })
      streamRef.current = stream
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        await videoRef.current.play()
      }
      setCamaraActiva(true)
      setFotoBlob(null)
      setFotoPreview(null)
      setFaceStatus('idle')
      setFaceEmbedding(null)
    } catch (err: unknown) {
      const msg = err instanceof Error && err.name === 'NotReadableError'
        ? 'La cámara está en uso por otra página. Recargá el navegador.'
        : 'No se pudo acceder a la cámara. Revisá los permisos.'
      toast.error(msg)
    }
  }

  async function girarCamara() {
    const nuevo = facingMode === 'environment' ? 'user' : 'environment'
    setFacingMode(nuevo)
    await abrirCamara(nuevo)
  }

  function cerrarCamara() {
    streamRef.current?.getTracks().forEach(t => t.stop())
    streamRef.current = null
    setCamaraActiva(false)
  }

  // Recorta cualquier ImageBitmap al ratio del carnet (166×165) y devuelve Blob
  async function cropCarnet(source: ImageBitmapSource): Promise<Blob> {
    const bitmap = await createImageBitmap(source)
    const targetRatio = 166 / 165          // ancho/alto del contenedor en el carnet (casi cuadrado)
    const srcRatio    = bitmap.width / bitmap.height
    let sx = 0, sy = 0, sw = bitmap.width, sh = bitmap.height
    if (srcRatio > targetRatio) {
      sw = Math.round(bitmap.height * targetRatio)
      sx = Math.round((bitmap.width - sw) / 2)
    } else {
      sh = Math.round(bitmap.width / targetRatio)
      sy = Math.round((bitmap.height - sh) / 3)   // centrado 1/3 desde arriba para favorecer la cara
    }
    const canvas = document.createElement('canvas')
    canvas.width  = sw
    canvas.height = sh
    canvas.getContext('2d')!.drawImage(bitmap, sx, sy, sw, sh, 0, 0, sw, sh)
    return new Promise(res => canvas.toBlob(b => res(b!), 'image/jpeg', 0.92))
  }

  function capturar() {
    const video  = videoRef.current
    const canvas = canvasRef.current
    if (!video || !canvas) return
    // Captura frame completo primero
    canvas.width  = video.videoWidth
    canvas.height = video.videoHeight
    canvas.getContext('2d')!.drawImage(video, 0, 0)
    canvas.toBlob(async raw => {
      if (!raw) return
      const blob = await cropCarnet(raw)
      setFotoBlob(blob)
      setFotoPreview(URL.createObjectURL(blob))
      cerrarCamara()
      verificarCara(blob)
    }, 'image/jpeg', 0.92)
  }

  // ── Subir archivo ─────────────────────────────────────────

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    const blob = await cropCarnet(file)
    setFotoBlob(blob)
    setFotoPreview(URL.createObjectURL(blob))
    setFaceStatus('idle')
    verificarCara(blob)
  }

  // ── Verificar cara contra el servidor Python ───────────────

  const verificarCara = useCallback(async (blob: Blob) => {
    setFaceStatus('idle')
    const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000'

    try {
      const fd = new FormData()
      fd.append('foto', blob, 'foto.jpg')
      const res = await fetch(`${apiUrl}/cara/registrar`, {
        method: 'POST',
        body: fd,
        signal: AbortSignal.timeout(15000),
      })
      if (res.ok) {
        const data = await res.json()
        if (data.embedding) setFaceEmbedding(data.embedding)
        setFaceStatus('ok')
      } else {
        const err = await res.json()
        toast.warning(err.detail ?? 'No se detectó un rostro claro')
        setFaceStatus('error')
      }
    } catch {
      // servidor Python no disponible — igual se puede guardar
      setFaceStatus('idle')
    }
  }, [])

  // ── Guardar ───────────────────────────────────────────────

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!form.nombre || !form.apellido) {
      toast.error('Nombre y apellido son obligatorios')
      return
    }

    setSaving(true)
    const fd = new FormData()
    Object.entries(form).forEach(([k, v]) => { if (v) fd.append(k, v) })
    if (faceEmbedding) fd.append('face_embedding', JSON.stringify(faceEmbedding))
    if (fotoBlob) fd.append('foto', fotoBlob, 'foto.jpg')
    const apoderadosValidos = apoderados.filter(a => a.nombre.trim())
    if (apoderadosValidos.length) fd.append('apoderados', JSON.stringify(apoderadosValidos))

    const res = await fetch('/api/alumnos', { method: 'POST', body: fd })
    const data = await res.json()

    if (!res.ok) {
      toast.error(data.error ?? 'Error al guardar')
      setSaving(false)
      return
    }

    toast.success(`${form.nombre} ${form.apellido} registrado correctamente`)
    router.push('/admin/alumnos')
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-8">

      {/* ── Foto y cara ───────────────────────────────────── */}
      <div className="bg-white rounded-xl border border-zinc-200 p-6">
        <h2 className="text-sm font-semibold text-zinc-700 mb-4">Foto y reconocimiento facial</h2>

        <div className="flex gap-6 items-start">
          {/* Vista previa / cámara */}
          <div className="relative w-40 h-40 rounded-xl bg-zinc-100 overflow-hidden border border-zinc-200 shrink-0 flex items-center justify-center">
            <video ref={videoRef} className={`absolute inset-0 w-full h-full object-cover ${camaraActiva ? '' : 'hidden'}`} muted playsInline />
            {fotoPreview && !camaraActiva && (
              <img src={fotoPreview} className="absolute inset-0 w-full h-full object-cover" alt="foto" />
            )}
            {!camaraActiva && !fotoPreview && (
              <Camera className="size-10 text-zinc-300" />
            )}
            {/* Badge estado cara */}
            {faceStatus === 'ok' && (
              <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex items-center gap-1 bg-green-500 text-white text-xs px-2 py-0.5 rounded-full">
                <CheckCircle className="size-3" /> Cara OK
              </div>
            )}
            {faceStatus === 'error' && (
              <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex items-center gap-1 bg-red-500 text-white text-xs px-2 py-0.5 rounded-full">
                <AlertCircle className="size-3" /> Sin cara
              </div>
            )}
          </div>
          <canvas ref={canvasRef} className="hidden" />

          {/* Acciones */}
          <div className="space-y-2.5">
            {!camaraActiva ? (
              <>
                <Button type="button" variant="outline" size="sm" onClick={() => abrirCamara()} className="gap-2 w-full">
                  <Camera className="size-4" /> Usar cámara
                </Button>
                <Button type="button" variant="outline" size="sm" onClick={() => fileRef.current?.click()} className="gap-2 w-full">
                  <Upload className="size-4" /> Subir foto
                </Button>
                {fotoPreview && (
                  <Button type="button" variant="ghost" size="sm" onClick={() => { setFotoBlob(null); setFotoPreview(null); setFaceStatus('idle') }} className="gap-2 w-full text-zinc-400">
                    <RotateCcw className="size-3.5" /> Cambiar foto
                  </Button>
                )}
              </>
            ) : (
              <>
                <Button type="button" size="sm" onClick={capturar} className="gap-2 w-full bg-amber-500 hover:bg-amber-400 text-white">
                  <Camera className="size-4" /> Capturar
                </Button>
                <Button type="button" variant="outline" size="sm" onClick={girarCamara} className="gap-2 w-full">
                  <FlipHorizontal className="size-4" /> Girar cámara
                </Button>
                <Button type="button" variant="ghost" size="sm" onClick={cerrarCamara} className="w-full text-zinc-400">
                  Cancelar
                </Button>
              </>
            )}
            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleFileChange} />
            <p className="text-xs text-zinc-400 leading-tight max-w-[160px]">
              La foto se usa para el reconocimiento facial en asistencia y para el carnet.
            </p>
          </div>
        </div>
      </div>

      {/* ── Datos básicos ─────────────────────────────────── */}
      <div className="bg-white rounded-xl border border-zinc-200 p-6 space-y-4">
        <h2 className="text-sm font-semibold text-zinc-700">Datos básicos</h2>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label>Apellido <span className="text-red-400">*</span></Label>
            <Input value={form.apellido} onChange={e => set('apellido', e.target.value)} placeholder="Ramírez" required />
          </div>
          <div className="space-y-1.5">
            <Label>Nombre <span className="text-red-400">*</span></Label>
            <Input value={form.nombre} onChange={e => set('nombre', e.target.value)} placeholder="Carlos" required />
          </div>
          <div className="space-y-1.5">
            <Label>DNI</Label>
            <DniInput
              value={form.dni}
              onChange={v => set('dni', v)}
              onFound={data => {
                set('nombre', data.nombres)
                set('apellido', `${data.apellido_paterno} ${data.apellido_materno}`.trim())
              }}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Sexo</Label>
            <Select value={form.sexo} onValueChange={v => set('sexo', v ?? '')}>
              <SelectTrigger><SelectValue placeholder="Seleccionar" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="M">Masculino</SelectItem>
                <SelectItem value="F">Femenino</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Fecha de nacimiento</Label>
            <DateInput value={form.fecha_nacimiento} onChange={v => set('fecha_nacimiento', v)} />
          </div>
        </div>
      </div>

      {/* ── Contacto ──────────────────────────────────────── */}
      <div className="bg-white rounded-xl border border-zinc-200 p-6 space-y-4">
        <h2 className="text-sm font-semibold text-zinc-700">Contacto</h2>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label>Teléfono</Label>
            <Input value={form.telefono} onChange={e => set('telefono', e.target.value)} placeholder="929 787 678" />
          </div>
          <div className="space-y-1.5">
            <Label>Teléfono 2</Label>
            <Input value={form.telefono2} onChange={e => set('telefono2', e.target.value)} placeholder="Opcional" />
          </div>
          <div className="col-span-2 space-y-1.5">
            <Label>Email</Label>
            <Input type="email" value={form.email} onChange={e => set('email', e.target.value)} placeholder="alumno@email.com" />
          </div>
          <div className="col-span-2 space-y-1.5">
            <Label>Dirección</Label>
            <Input value={form.direccion} onChange={e => set('direccion', e.target.value)} placeholder="Jr. Tarapoto 123, Morales" />
          </div>
        </div>
      </div>

      {/* ── Academia ──────────────────────────────────────── */}
      <div className="bg-white rounded-xl border border-zinc-200 p-6 space-y-4">
        <h2 className="text-sm font-semibold text-zinc-700">Academia</h2>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label>Escuela PNP a la que postula</Label>
            <Select value={form.escuela} onValueChange={v => set('escuela', v ?? '')}>
              <SelectTrigger><SelectValue placeholder="Seleccionar" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="oficiales">Oficiales</SelectItem>
                <SelectItem value="suboficiales">Suboficiales</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Talla uniforme</Label>
            <Select value={form.talla_uniforme} onValueChange={v => set('talla_uniforme', v ?? '')}>
              <SelectTrigger><SelectValue placeholder="Seleccionar" /></SelectTrigger>
              <SelectContent>
                {['XS','S','M','L','XL','XXL'].map(t => (
                  <SelectItem key={t} value={t}>{t}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Talla (cm)</Label>
            <Input type="number" value={form.talla} onChange={e => set('talla', e.target.value)} placeholder="170" min={100} max={220} />
          </div>
          <div className="space-y-1.5">
            <Label>Peso (kg)</Label>
            <Input type="number" value={form.peso} onChange={e => set('peso', e.target.value)} placeholder="65" min={30} max={200} />
          </div>
        </div>
      </div>

      {/* ── Apoderados ────────────────────────────────────── */}
      <div className="bg-white rounded-xl border border-zinc-200 p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-zinc-700">Apoderados</h2>
            <p className="text-xs text-zinc-400 mt-0.5">Podés agregar más de uno</p>
          </div>
          <button
            type="button"
            onClick={agregarApoderado}
            className="flex items-center gap-1.5 text-xs font-medium text-amber-600 hover:text-amber-500 transition-colors"
          >
            <UserPlus className="size-3.5" />
            Agregar apoderado
          </button>
        </div>

        {apoderados.length === 0 && (
          <p className="text-sm text-zinc-300 text-center py-4">
            Sin apoderados registrados
          </p>
        )}

        <div className="space-y-3">
          {apoderados.map((ap, i) => (
            <div key={i} className="relative bg-zinc-50 rounded-lg p-3 border border-zinc-100">
              <button
                type="button"
                onClick={() => quitarApoderado(i)}
                className="absolute top-2.5 right-2.5 p-1 rounded hover:bg-red-100 text-zinc-300 hover:text-red-500 transition-colors"
                title="Eliminar apoderado"
              >
                <X className="size-3.5" />
              </button>
              <div className="grid grid-cols-[1fr_auto_auto] gap-2 items-end pr-6">
                <div className="space-y-1">
                  <Label className="text-xs">Nombre y apellido</Label>
                  <Input
                    value={ap.nombre}
                    onChange={e => setApoderado(i, 'nombre', e.target.value)}
                    placeholder="Juan Pérez"
                    className="bg-white h-8 text-sm"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">DNI</Label>
                  <DniInput
                    value={ap.dni}
                    onChange={v => setApoderado(i, 'dni', v)}
                    onFound={data => setApoderado(i, 'nombre', `${data.nombres} ${data.apellido_paterno} ${data.apellido_materno}`.trim())}
                    className="bg-white h-8 text-sm w-36"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Teléfono</Label>
                  <Input
                    value={ap.telefono}
                    onChange={e => setApoderado(i, 'telefono', e.target.value)}
                    placeholder="929 787 678"
                    className="bg-white h-8 text-sm w-32"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ── Acciones ──────────────────────────────────────── */}
      <div className="flex gap-3">
        <Button type="submit" disabled={saving} className="bg-amber-500 hover:bg-amber-400 text-white font-semibold gap-2">
          {saving && <Loader2 className="size-4 animate-spin" />}
          {saving ? 'Guardando...' : 'Guardar alumno'}
        </Button>
        <Button type="button" variant="outline" onClick={() => router.push('/admin/alumnos')}>
          Cancelar
        </Button>
      </div>

    </form>
  )
}
