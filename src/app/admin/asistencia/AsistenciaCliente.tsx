'use client'

import { useRef, useState, useEffect, useCallback } from 'react'
import {
  CheckCircle,
  AlertCircle,
  FlipHorizontal,
  BookOpen,
  Clock,
  Users,
  X,
  Download,
  Plus,
} from 'lucide-react'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import type { Materia, BloqueAsistencia } from '@/lib/types'

// ── Tipos locales ─────────────────────────────────────────────────────────────

type AlumnoMini = {
  id: string
  nombre: string
  apellido: string
  foto_url: string | null
}

type AsistenciaItem = {
  id: string
  hora: string
  verificado_facial: boolean
  alumno: AlumnoMini | null
}

type BloqueConConteo = BloqueAsistencia & {
  total_presentes: number
  asistencias?: AsistenciaItem[]
}

type ScanOverlay =
  | { estado: 'ok'; alumno: AlumnoMini; ya_registrado: boolean; similitud: number }
  | { estado: 'no_encontrado' }

// ── Constantes ────────────────────────────────────────────────────────────────

const SCAN_INTERVAL = 2500
const PAUSA_OK = 4000
const PAUSA_NO_ENCONTRADO = 1500

// ── Helpers ───────────────────────────────────────────────────────────────────

function formatHora(iso: string) {
  return new Date(iso).toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' })
}

function formatFecha(iso: string) {
  return new Date(iso).toLocaleDateString('es-PE', {
    day: '2-digit', month: '2-digit', year: 'numeric',
  })
}

function tiempoDesde(iso: string): string {
  const diff = Math.floor((Date.now() - new Date(iso).getTime()) / 1000)
  if (diff < 60) return `${diff}s`
  const m = Math.floor(diff / 60)
  if (m < 60) return `${m}min`
  const h = Math.floor(m / 60)
  return `${h}h ${m % 60}min`
}

// ── Componente principal ──────────────────────────────────────────────────────

export function AsistenciaCliente() {
  // Estado global de la UI
  type Estado = 'sin_bloque' | 'escaneando' | 'reporte'
  const [estado, setEstado] = useState<Estado>('sin_bloque')

  // ── Estado A: Sin bloque ──────────────────────────────────────────────────
  const [materias, setMaterias]           = useState<Materia[]>([])
  const [bloquesHoy, setBloquesHoy]       = useState<BloqueConConteo[]>([])
  const [materiaSeleccionada, setMateriaSeleccionada] = useState<string>('')
  const [errorAbriendo, setErrorAbriendo] = useState<string | null>(null)
  const [abriendo, setAbriendo]           = useState(false)
  const [mostrarSelector, setMostrarSelector] = useState(false)

  // ── Estado B: Escaneando ──────────────────────────────────────────────────
  const [bloqueActivo, setBloqueActivo]   = useState<BloqueConConteo | null>(null)
  const [asistentes, setAsistentes]       = useState<AsistenciaItem[]>([])
  const [scanOverlay, setScanOverlay]     = useState<ScanOverlay | null>(null)
  const [procesando, setProcesando]       = useState(false)
  const [escaneando, setEscaneando]       = useState(false)
  const [facingMode, setFacingMode]       = useState<'environment' | 'user'>('environment')
  const [camError, setCamError]           = useState<string | null>(null)
  const [cerrando, setCerrando]           = useState(false)
  const [elapsed, setElapsed]             = useState('')

  // ── Estado C: Reporte ─────────────────────────────────────────────────────
  const [bloqueReporte, setBloqueReporte] = useState<BloqueConConteo | null>(null)

  // ── Refs cámara ───────────────────────────────────────────────────────────
  const videoRef     = useRef<HTMLVideoElement>(null)
  const canvasRef    = useRef<HTMLCanvasElement>(null)
  const streamRef    = useRef<MediaStream | null>(null)
  const scanTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const reporteRef   = useRef<HTMLDivElement>(null)

  // ── Cargar datos Estado A ─────────────────────────────────────────────────

  const cargarDatosIniciales = useCallback(async () => {
    const [resMaterias, resBloques] = await Promise.all([
      fetch('/api/materias'),
      fetch('/api/bloques'),
    ])
    if (resMaterias.ok) setMaterias(await resMaterias.json())
    if (resBloques.ok) setBloquesHoy(await resBloques.json())
  }, [])

  useEffect(() => {
    if (estado === 'sin_bloque') {
      cargarDatosIniciales()
    }
  }, [estado, cargarDatosIniciales])

  // ── Elapsed timer ─────────────────────────────────────────────────────────

  useEffect(() => {
    if (estado !== 'escaneando' || !bloqueActivo) return
    const tick = () => setElapsed(tiempoDesde(bloqueActivo.hora_apertura))
    tick()
    const interval = setInterval(tick, 10000)
    return () => clearInterval(interval)
  }, [estado, bloqueActivo])

  // ── Cámara ────────────────────────────────────────────────────────────────

  const iniciarCamara = useCallback(async (facing?: 'environment' | 'user') => {
    setCamError(null)
    streamRef.current?.getTracks().forEach(t => t.stop())
    const mode = facing ?? facingMode
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: mode }, width: { ideal: 1280 }, height: { ideal: 720 } },
      })
      streamRef.current = stream
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        await videoRef.current.play()
      }
    } catch (e: unknown) {
      const name = e instanceof Error ? e.name : ''
      setCamError(
        name === 'NotReadableError'
          ? 'La cámara está en uso. Intentá de nuevo en un momento.'
          : 'No se pudo acceder a la cámara. Revisá los permisos del navegador.'
      )
    }
  }, [facingMode])

  const detenerCamara = useCallback(() => {
    streamRef.current?.getTracks().forEach(t => t.stop())
    streamRef.current = null
    if (scanTimerRef.current) clearTimeout(scanTimerRef.current)
  }, [])

  async function girarCamara() {
    const nuevo = facingMode === 'environment' ? 'user' : 'environment'
    setFacingMode(nuevo)
    streamRef.current?.getTracks().forEach(t => t.stop())
    streamRef.current = null
    await new Promise(r => setTimeout(r, 600))
    await iniciarCamara(nuevo)
  }

  // Iniciar cámara cuando entramos a Estado B
  useEffect(() => {
    if (estado !== 'escaneando') return
    iniciarCamara()
    window.addEventListener('beforeunload', detenerCamara)
    return () => {
      detenerCamara()
      window.removeEventListener('beforeunload', detenerCamara)
    }
  }, [estado, iniciarCamara, detenerCamara])

  // ── Scan loop ─────────────────────────────────────────────────────────────

  const capturarYEnviar = useCallback(async () => {
    const video  = videoRef.current
    const canvas = canvasRef.current
    if (!video || !canvas || video.readyState < 2 || !bloqueActivo) return

    canvas.width  = video.videoWidth
    canvas.height = video.videoHeight
    canvas.getContext('2d')!.drawImage(video, 0, 0)

    return new Promise<void>(resolve => {
      canvas.toBlob(async blob => {
        if (!blob) { resolve(); return }

        setProcesando(true)
        const fd = new FormData()
        fd.append('foto', blob, 'scan.jpg')

        try {
          const res  = await fetch(`/api/bloques/${bloqueActivo.id}/registrar`, { method: 'POST', body: fd })
          const data = await res.json()

          if (data.identificado) {
            if (!data.ya_registrado) {
              // Nuevo → agregar a la lista
              const nuevaAsistencia: AsistenciaItem = {
                id: `tmp-${Date.now()}`,
                hora: new Date().toISOString(),
                verificado_facial: true,
                alumno: data.alumno,
              }
              setAsistentes(prev => [nuevaAsistencia, ...prev])
            }
            setScanOverlay({
              estado: 'ok',
              alumno: data.alumno,
              ya_registrado: data.ya_registrado ?? false,
              similitud: data.similitud ?? 0,
            })
          }
        } catch { /* sin conexión, reintentar */ }

        setProcesando(false)
        resolve()
      }, 'image/jpeg', 0.85)
    })
  }, [bloqueActivo])

  const programarSiguienteScan = useCallback((pausa: number) => {
    if (scanTimerRef.current) clearTimeout(scanTimerRef.current)
    scanTimerRef.current = setTimeout(async () => {
      await capturarYEnviar()
      programarSiguienteScan(SCAN_INTERVAL)
    }, pausa)
  }, [capturarYEnviar])

  // Limpiar overlay después de mostrarlo
  useEffect(() => {
    if (!scanOverlay) return
    const pausa = scanOverlay.estado === 'ok' ? PAUSA_OK : PAUSA_NO_ENCONTRADO
    const t = setTimeout(() => setScanOverlay(null), pausa)
    return () => clearTimeout(t)
  }, [scanOverlay])

  // Control del scan loop
  useEffect(() => {
    if (estado !== 'escaneando' || camError) return
    if (scanOverlay) {
      if (scanTimerRef.current) clearTimeout(scanTimerRef.current)
      setEscaneando(false)
    } else {
      setEscaneando(true)
      programarSiguienteScan(SCAN_INTERVAL)
    }
    return () => {
      if (scanTimerRef.current) clearTimeout(scanTimerRef.current)
    }
  }, [scanOverlay, camError, estado, programarSiguienteScan])

  // ── Acciones ──────────────────────────────────────────────────────────────

  async function abrirBloque() {
    if (!materiaSeleccionada) return
    setAbriendo(true)
    setErrorAbriendo(null)
    try {
      const res = await fetch('/api/bloques', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ materia_id: materiaSeleccionada }),
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        setErrorAbriendo(err.error ?? `Error ${res.status}`)
        return
      }
      const bloque: BloqueConConteo = await res.json()
      setBloqueActivo({ ...bloque, total_presentes: 0 })
      setAsistentes([])
      setEstado('escaneando')
      setMostrarSelector(false)
    } finally {
      setAbriendo(false)
    }
  }

  async function cerrarBloque() {
    if (!bloqueActivo) return
    setCerrando(true)
    try {
      const res = await fetch(`/api/bloques/${bloqueActivo.id}`, { method: 'PATCH' })
      if (!res.ok) return
      const bloqueCompleto: BloqueConConteo = await res.json()
      // Usar asistentes locales acumulados (más confiables que el join devuelto)
      const conAsistentes: BloqueConConteo = {
        ...bloqueCompleto,
        asistencias: asistentes,
        total_presentes: asistentes.length,
      }
      detenerCamara()
      setBloqueReporte(conAsistentes)
      setEstado('reporte')
    } finally {
      setCerrando(false)
    }
  }

  async function descargarImagen() {
    if (!reporteRef.current) return
    try {
      const { toPng } = await import('html-to-image')
      const dataUrl = await toPng(reporteRef.current, { pixelRatio: 3 })
      const link = document.createElement('a')
      const matName = bloqueReporte?.materia?.nombre?.toLowerCase().replace(/\s+/g, '-') ?? 'curso'
      link.download = `asistencia-${matName}-${new Date().toISOString().slice(0, 10)}.png`
      link.href = dataUrl
      link.click()
    } catch (e) {
      console.error('Error generando imagen:', e)
    }
  }

  function volverAlInicio() {
    setBloqueActivo(null)
    setBloqueReporte(null)
    setAsistentes([])
    setScanOverlay(null)
    setCamError(null)
    setMateriaSeleccionada('')
    setErrorAbriendo(null)
    setMostrarSelector(false)
    setEstado('sin_bloque')
  }

  // ── Estado A: Sin bloque ──────────────────────────────────────────────────

  const hoyStr = new Date().toLocaleDateString('es-PE', {
    weekday: 'long', day: 'numeric', month: 'long',
  })

  if (estado === 'sin_bloque') {
    const bloquesCerrados = bloquesHoy.filter(b => b.cerrado)
    const bloqueAbierto   = bloquesHoy.find(b => !b.cerrado)

    return (
      <div className="min-h-screen bg-zinc-950 text-white flex flex-col">
        {/* Header */}
        <div className="px-4 pt-6 pb-4">
          <h1 className="text-2xl font-bold tracking-tight">Asistencia por curso</h1>
          <p className="text-sm text-zinc-400 capitalize mt-0.5">{hoyStr}</p>
        </div>

        {/* Bloque abierto pendiente (si hay uno) */}
        {bloqueAbierto && (
          <div className="mx-4 mb-4 rounded-xl bg-amber-500/10 border border-amber-500/30 p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-amber-400 font-semibold uppercase tracking-wider mb-1">
                  Sesión en curso
                </p>
                <p className="font-bold text-white">{bloqueAbierto.materia?.nombre ?? 'Sin materia'}</p>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Desde {formatHora(bloqueAbierto.hora_apertura)} · {bloqueAbierto.total_presentes} presentes
                </p>
              </div>
              <button
                onClick={() => {
                  setBloqueActivo(bloqueAbierto)
                  setEstado('escaneando')
                }}
                className="px-3 py-2 rounded-lg bg-amber-500 text-zinc-950 font-semibold text-sm"
              >
                Retomar
              </button>
            </div>
          </div>
        )}

        {/* Sesiones cerradas de hoy */}
        {bloquesCerrados.length > 0 && (
          <div className="mx-4 mb-4 rounded-xl bg-zinc-900 overflow-hidden">
            <div className="flex items-center gap-2 px-4 py-2.5 border-b border-zinc-800">
              <Clock className="size-3.5 text-zinc-500" />
              <span className="text-xs font-medium text-zinc-400 uppercase tracking-wider">
                Sesiones de hoy
              </span>
            </div>
            <div className="divide-y divide-zinc-800">
              {bloquesCerrados.map(b => (
                <div key={b.id} className="flex items-center gap-3 px-4 py-3">
                  <div className="w-9 h-9 rounded-lg bg-zinc-800 flex items-center justify-center shrink-0">
                    <BookOpen className="size-4 text-zinc-400" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm truncate">
                      {b.materia?.nombre ?? 'Sin materia'}
                    </p>
                    <p className="text-xs text-zinc-500">
                      {formatHora(b.hora_apertura)}
                      {b.hora_cierre ? ` – ${formatHora(b.hora_cierre)}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <Users className="size-3.5 text-zinc-500" />
                    <span className="text-sm font-semibold text-zinc-300">{b.total_presentes}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Acción: abrir nueva sesión */}
        <div className="px-4 mt-auto pb-8">
          {!mostrarSelector ? (
            <button
              onClick={() => setMostrarSelector(true)}
              className="w-full flex items-center justify-center gap-2 py-4 rounded-2xl bg-amber-500 text-zinc-950 font-bold text-lg active:scale-95 transition-transform"
            >
              <Plus className="size-5" />
              Abrir asistencia
            </button>
          ) : (
            <div className="bg-zinc-900 rounded-2xl p-4 flex flex-col gap-3">
              <div className="flex items-center justify-between mb-1">
                <p className="font-semibold text-sm text-white">Selecciona la materia</p>
                <button
                  onClick={() => { setMostrarSelector(false); setMateriaSeleccionada(''); setErrorAbriendo(null) }}
                  className="text-zinc-500 hover:text-white"
                >
                  <X className="size-4" />
                </button>
              </div>

              <Select value={materiaSeleccionada} onValueChange={(v) => { if (v) { setMateriaSeleccionada(v); setErrorAbriendo(null) } }}>
                <SelectTrigger className="w-full h-10 bg-zinc-800 border-zinc-700 text-white">
                  <span className={materiaSeleccionada ? 'text-white' : 'text-zinc-500'}>
                    {materiaSeleccionada
                      ? (materias.find(m => m.id === materiaSeleccionada)?.nombre ?? 'Elegir materia...')
                      : 'Elegir materia...'}
                  </span>
                </SelectTrigger>
                <SelectContent>
                  {materias.map(m => (
                    <SelectItem key={m.id} value={m.id}>
                      {m.nombre}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {errorAbriendo && (
                <p className="text-xs text-red-400 flex items-center gap-1">
                  <AlertCircle className="size-3" /> {errorAbriendo}
                </p>
              )}

              <button
                onClick={abrirBloque}
                disabled={!materiaSeleccionada || abriendo}
                className="w-full py-3 rounded-xl bg-amber-500 text-zinc-950 font-bold disabled:opacity-40 active:scale-95 transition-transform"
              >
                {abriendo ? 'Iniciando...' : 'Iniciar sesión'}
              </button>
            </div>
          )}
        </div>
      </div>
    )
  }

  // ── Estado B: Escaneando ──────────────────────────────────────────────────

  if (estado === 'escaneando') {
    const matNombre = bloqueActivo?.materia?.nombre ?? 'Sin materia'

    return (
      <div className="min-h-screen bg-zinc-950 text-white flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-4 pt-4 pb-2 shrink-0">
          <div>
            <h1 className="text-lg font-bold tracking-tight">{matNombre}</h1>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="inline-flex items-center gap-1 text-xs font-medium text-green-400">
                <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
                En curso
              </span>
              {elapsed && (
                <span className="text-xs text-zinc-500">{elapsed}</span>
              )}
            </div>
          </div>
          <div className="text-right">
            <p className="text-xs text-zinc-500">Presentes</p>
            <p className="text-2xl font-bold text-amber-400">{asistentes.length}</p>
          </div>
        </div>

        {/* Cámara */}
        <div className={`relative mx-4 rounded-2xl overflow-hidden bg-zinc-900 flex-1 min-h-[320px] transition-all ${
          escaneando && !scanOverlay ? 'ring-2 ring-amber-500/40' : ''
        }`}>
          {camError ? (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center">
              <AlertCircle className="size-10 text-zinc-500" />
              <p className="text-sm text-zinc-400">{camError}</p>
              <button onClick={() => iniciarCamara()} className="text-sm text-amber-400 underline">
                Reintentar
              </button>
            </div>
          ) : (
            <video ref={videoRef} className="w-full h-full object-cover" muted playsInline autoPlay />
          )}
          <canvas ref={canvasRef} className="hidden" />

          {/* Botón girar cámara */}
          {!camError && (
            <button
              onClick={girarCamara}
              className="absolute top-3 right-3 z-10 p-2 rounded-full bg-black/40 text-white hover:bg-black/60 transition-colors"
              title="Girar cámara"
            >
              <FlipHorizontal className="size-5" />
            </button>
          )}

          {/* Indicador escaneando */}
          {escaneando && !scanOverlay && !procesando && (
            <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-2 bg-black/50 text-white/70 text-xs px-3 py-1.5 rounded-full">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
              Escaneando...
            </div>
          )}

          {/* Indicador procesando */}
          {procesando && (
            <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-2 bg-black/50 text-white/70 text-xs px-3 py-1.5 rounded-full">
              <div className="w-3 h-3 rounded-full border-2 border-amber-500 border-t-transparent animate-spin" />
              Identificando...
            </div>
          )}

          {/* Overlay de resultado */}
          {scanOverlay && (
            <div className={`absolute inset-0 flex flex-col items-center justify-center gap-3 p-6
              ${scanOverlay.estado === 'ok' && !scanOverlay.ya_registrado
                ? 'bg-green-900/85'
                : scanOverlay.estado === 'ok' && scanOverlay.ya_registrado
                ? 'bg-amber-900/85'
                : 'bg-zinc-900/90'}
            `}>
              {scanOverlay.estado === 'ok' ? (
                <>
                  {scanOverlay.ya_registrado
                    ? <AlertCircle className="size-12 text-amber-400" />
                    : <CheckCircle className="size-12 text-green-400" />
                  }
                  {scanOverlay.alumno.foto_url && (
                    <img
                      src={scanOverlay.alumno.foto_url}
                      alt="foto"
                      className="w-20 h-20 rounded-full object-cover border-2 border-white/30"
                    />
                  )}
                  <div className="text-center">
                    <p className="text-xl font-bold">
                      {scanOverlay.alumno.apellido}, {scanOverlay.alumno.nombre}
                    </p>
                    <p className="text-sm text-white/70 mt-1">
                      {scanOverlay.ya_registrado
                        ? 'Ya registrado en esta sesión'
                        : 'Asistencia registrada'
                      }
                    </p>
                    <p className="text-xs text-white/40 mt-0.5">
                      Confianza: {Math.round(scanOverlay.similitud * 100)}%
                    </p>
                  </div>
                </>
              ) : null}
            </div>
          )}
        </div>

        {/* Lista de asistentes */}
        {asistentes.length > 0 && (
          <div className="mx-4 mt-3 rounded-xl bg-zinc-900 overflow-hidden shrink-0">
            <div className="flex items-center gap-2 px-4 py-2 border-b border-zinc-800">
              <Users className="size-3.5 text-zinc-500" />
              <span className="text-xs font-medium text-zinc-400 uppercase tracking-wider">
                Registrados
              </span>
            </div>
            <div className="divide-y divide-zinc-800 max-h-40 overflow-y-auto">
              {asistentes.map(a => (
                <div key={a.id} className="flex items-center gap-3 px-4 py-2">
                  {a.alumno?.foto_url ? (
                    <img src={a.alumno.foto_url} alt="" className="w-8 h-8 rounded-full object-cover shrink-0" />
                  ) : (
                    <div className="w-8 h-8 rounded-full bg-zinc-700 flex items-center justify-center text-xs text-zinc-400 shrink-0">
                      {a.alumno?.nombre?.[0] ?? '?'}
                    </div>
                  )}
                  <p className="flex-1 text-sm font-medium truncate">
                    {a.alumno ? `${a.alumno.apellido}, ${a.alumno.nombre}` : '—'}
                  </p>
                  <span className="text-xs text-zinc-500 shrink-0">{formatHora(a.hora)}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Botón cerrar */}
        <div className="p-4 shrink-0">
          <button
            onClick={cerrarBloque}
            disabled={cerrando}
            className="w-full py-3.5 rounded-2xl bg-zinc-800 text-white font-bold border border-zinc-700 hover:bg-zinc-700 active:scale-95 transition-all disabled:opacity-50"
          >
            {cerrando ? 'Cerrando...' : 'Cerrar y generar reporte'}
          </button>
        </div>
      </div>
    )
  }

  // ── Estado C: Reporte ─────────────────────────────────────────────────────

  if (estado === 'reporte' && bloqueReporte) {
    const matNombre  = bloqueReporte.materia?.nombre ?? 'Sin materia'
    const asists     = bloqueReporte.asistencias ?? asistentes
    const fechaStr   = formatFecha(bloqueReporte.fecha)
    const horaApert  = formatHora(bloqueReporte.hora_apertura)
    const horaCierre = bloqueReporte.hora_cierre ? formatHora(bloqueReporte.hora_cierre) : '--:--'
    const generadoEn = new Date().toLocaleString('es-PE', {
      day: '2-digit', month: '2-digit', year: 'numeric',
      hour: '2-digit', minute: '2-digit',
    })

    return (
      <div className="min-h-screen bg-zinc-950 text-white flex flex-col items-center py-6 px-4">
        <h2 className="text-lg font-bold mb-4 self-start">Reporte generado</h2>

        {/* Tarjeta del reporte — capturada con html-to-image */}
        <div
          ref={reporteRef}
          style={{ width: 400, fontFamily: 'system-ui, sans-serif', backgroundColor: '#09090b' }}
          className="rounded-2xl overflow-hidden shadow-2xl"
        >
          {/* Cabecera verde oscuro */}
          <div style={{ backgroundColor: '#14532d', padding: '20px 20px 16px' }}>
            <p style={{ color: '#86efac', fontSize: 10, fontWeight: 700, letterSpacing: 2, textTransform: 'uppercase', margin: 0 }}>
              Charly Táctico Tedax · Academia Pre-Cadetes
            </p>
            <p style={{ color: '#ffffff', fontSize: 22, fontWeight: 800, margin: '6px 0 0', lineHeight: 1.2 }}>
              {matNombre}
            </p>
            <p style={{ color: '#bbf7d0', fontSize: 13, margin: '4px 0 0' }}>
              {fechaStr} &nbsp;·&nbsp; {horaApert} – {horaCierre}
            </p>
          </div>

          {/* Grid de asistentes */}
          <div style={{ padding: '16px 16px 8px', backgroundColor: '#18181b' }}>
            {asists.length === 0 ? (
              <p style={{ color: '#71717a', textAlign: 'center', fontSize: 13, padding: '24px 0' }}>
                No se registraron asistentes
              </p>
            ) : (
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(3, 1fr)',
                gap: 10,
              }}>
                {asists.map((a, i) => (
                  <div key={a.id ?? i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
                    {a.alumno?.foto_url ? (
                      <img
                        src={a.alumno.foto_url}
                        alt=""
                        style={{ width: 52, height: 52, borderRadius: '50%', objectFit: 'cover', border: '2px solid #22c55e' }}
                        crossOrigin="anonymous"
                      />
                    ) : (
                      <div style={{
                        width: 52, height: 52, borderRadius: '50%', backgroundColor: '#3f3f46',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        color: '#a1a1aa', fontSize: 18, fontWeight: 700, border: '2px solid #3f3f46',
                      }}>
                        {a.alumno?.nombre?.[0] ?? '?'}
                      </div>
                    )}
                    <p style={{
                      color: '#f4f4f5', fontSize: 10, fontWeight: 600,
                      textAlign: 'center', lineHeight: 1.3,
                      maxWidth: 90, overflow: 'hidden',
                      display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical',
                    }}>
                      {a.alumno ? `${a.alumno.apellido}\n${a.alumno.nombre}` : '—'}
                    </p>
                    <p style={{ color: '#6b7280', fontSize: 9 }}>{formatHora(a.hora)}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Footer */}
          <div style={{
            backgroundColor: '#14532d',
            padding: '10px 20px 14px',
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          }}>
            <p style={{ color: '#86efac', fontSize: 12, fontWeight: 700, margin: 0 }}>
              Total presentes: {asists.length}
            </p>
            <p style={{ color: '#4ade80', fontSize: 10, margin: 0 }}>
              Generado {generadoEn}
            </p>
          </div>
        </div>

        {/* Botones de acción */}
        <div className="w-full max-w-sm mt-6 flex flex-col gap-3">
          <button
            onClick={descargarImagen}
            className="w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl bg-green-700 text-white font-bold active:scale-95 transition-transform"
          >
            <Download className="size-4" />
            Descargar imagen
          </button>
          <button
            onClick={volverAlInicio}
            className="w-full py-3.5 rounded-2xl bg-zinc-800 text-white font-semibold border border-zinc-700 hover:bg-zinc-700 active:scale-95 transition-all"
          >
            Nueva asistencia
          </button>
        </div>
      </div>
    )
  }

  return null
}
