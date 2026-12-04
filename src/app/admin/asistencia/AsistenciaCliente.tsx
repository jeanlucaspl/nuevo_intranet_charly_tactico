'use client'

import { useRef, useState, useEffect, useCallback } from 'react'
import { CheckCircle, XCircle, AlertCircle, Clock, FlipHorizontal } from 'lucide-react'

type Tipo = 'entrada' | 'salida'

type ResultadoAlumno = {
  id: string
  nombre: string
  apellido: string
  foto_url: string | null
}

type Resultado =
  | { estado: 'ok';            alumno: ResultadoAlumno; tipo: Tipo; ya_registrado: boolean; similitud: number }
  | { estado: 'no_encontrado'; motivo: string }
  | { estado: 'error';         mensaje: string }

type IngresoReciente = {
  id: string
  tipo: Tipo
  hora: string
  similitud: number | null
  alumno: { id: string; nombre: string; apellido: string; foto_url: string | null } | null
}

// Intervalo entre scans automáticos (ms)
const SCAN_INTERVAL = 2500
// Pausa después de un resultado exitoso antes de volver a escanear (ms)
const PAUSA_OK = 4000
// Pausa después de no encontrar (evita spam al servidor) (ms)
const PAUSA_NO_ENCONTRADO = 1500

export function AsistenciaCliente() {
  const videoRef    = useRef<HTMLVideoElement>(null)
  const canvasRef   = useRef<HTMLCanvasElement>(null)
  const streamRef   = useRef<MediaStream | null>(null)
  const scanTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const [tipo, setTipo]             = useState<Tipo>('entrada')
  const [procesando, setProcesando] = useState(false)
  const [resultado, setResultado]   = useState<Resultado | null>(null)
  const [recientes, setRecientes]   = useState<IngresoReciente[]>([])
  const [camError, setCamError]     = useState<string | null>(null)
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment')
  const [escaneando, setEscaneando] = useState(false)

  // Ref para acceder al tipo actual dentro del callback sin re-crear
  const tipoRef = useRef<Tipo>(tipo)
  useEffect(() => { tipoRef.current = tipo }, [tipo])

  // ── Cámara ────────────────────────────────────────────────────────────────

  const iniciarCamara = useCallback(async (facing?: 'environment' | 'user') => {
    setCamError(null)
    streamRef.current?.getTracks().forEach(t => t.stop())
    const mode = facing ?? facingMode
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: mode }, width: { ideal: 1280 }, height: { ideal: 720 } }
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

  async function girarCamara() {
    const nuevo = facingMode === 'environment' ? 'user' : 'environment'
    setFacingMode(nuevo)
    streamRef.current?.getTracks().forEach(t => t.stop())
    streamRef.current = null
    await new Promise(r => setTimeout(r, 300))
    await iniciarCamara(nuevo)
  }

  // ── Scan automático ───────────────────────────────────────────────────────

  const capturarYEnviar = useCallback(async () => {
    const video  = videoRef.current
    const canvas = canvasRef.current
    if (!video || !canvas || video.readyState < 2) return

    canvas.width  = video.videoWidth
    canvas.height = video.videoHeight
    canvas.getContext('2d')!.drawImage(video, 0, 0)

    return new Promise<void>(resolve => {
      canvas.toBlob(async blob => {
        if (!blob) { resolve(); return }

        setProcesando(true)
        const fd = new FormData()
        fd.append('foto', blob, 'scan.jpg')
        fd.append('tipo', tipoRef.current)

        try {
          const res  = await fetch('/api/asistencia', { method: 'POST', body: fd })
          const data = await res.json()

          if (!res.ok && res.status !== 200) {
            // Error del servidor — no mostrar, solo reintentar
          } else if (!data.identificado) {
            // No reconocido — sin feedback visual, sigue escaneando
          } else {
            setResultado({
              estado: 'ok',
              alumno: data.alumno,
              tipo: data.tipo ?? tipoRef.current,
              ya_registrado: data.ya_registrado ?? false,
              similitud: data.similitud ?? 0,
            })
            cargarRecientes()
          }
        } catch { /* sin conexión, reintentar */ }

        setProcesando(false)
        resolve()
      }, 'image/jpeg', 0.85)
    })
  }, [])

  const programarSiguienteScan = useCallback((pausa: number) => {
    if (scanTimerRef.current) clearTimeout(scanTimerRef.current)
    scanTimerRef.current = setTimeout(async () => {
      await capturarYEnviar()
      programarSiguienteScan(SCAN_INTERVAL)
    }, pausa)
  }, [capturarYEnviar])

  // Limpiar resultado y reanudar scan después de mostrarlo
  useEffect(() => {
    if (!resultado) return
    const pausa = resultado.estado === 'ok' ? PAUSA_OK : PAUSA_NO_ENCONTRADO
    const t = setTimeout(() => setResultado(null), pausa)
    return () => clearTimeout(t)
  }, [resultado])

  // Iniciar/detener scan según si hay resultado o está procesando
  useEffect(() => {
    if (camError) return
    if (resultado) {
      // Pausar scan mientras se muestra el resultado
      if (scanTimerRef.current) clearTimeout(scanTimerRef.current)
      setEscaneando(false)
    } else {
      setEscaneando(true)
      programarSiguienteScan(SCAN_INTERVAL)
    }
    return () => {
      if (scanTimerRef.current) clearTimeout(scanTimerRef.current)
    }
  }, [resultado, camError, programarSiguienteScan])

  useEffect(() => {
    iniciarCamara()
    cargarRecientes()

    function detenerCamara() {
      streamRef.current?.getTracks().forEach(t => t.stop())
      streamRef.current = null
    }
    window.addEventListener('beforeunload', detenerCamara)
    return () => {
      detenerCamara()
      window.removeEventListener('beforeunload', detenerCamara)
      if (scanTimerRef.current) clearTimeout(scanTimerRef.current)
    }
  }, [iniciarCamara])

  // ── Helpers ───────────────────────────────────────────────────────────────

  async function cargarRecientes() {
    const hoy = new Date().toISOString().slice(0, 10)
    try {
      const res = await fetch(`/api/asistencia?fecha=${hoy}`)
      if (res.ok) setRecientes(await res.json())
    } catch { /* silencioso */ }
  }

  function formatHora(iso: string) {
    return new Date(iso).toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' })
  }

  const hoyStr = new Date().toLocaleDateString('es-PE', { weekday: 'long', day: 'numeric', month: 'long' })

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <div className="min-h-screen bg-zinc-950 text-white flex flex-col">

      {/* Header */}
      <div className="flex items-center justify-between px-4 pt-4 pb-2">
        <div>
          <h1 className="text-lg font-bold tracking-tight">Asistencia</h1>
          <p className="text-xs text-zinc-400 capitalize">{hoyStr}</p>
        </div>
        <div className="flex gap-1 bg-zinc-800 rounded-lg p-1">
          {(['entrada', 'salida'] as Tipo[]).map(t => (
            <button
              key={t}
              onClick={() => setTipo(t)}
              className={`px-3 py-1 rounded-md text-sm font-medium transition-colors capitalize ${
                tipo === t ? 'bg-amber-500 text-zinc-950' : 'text-zinc-400 hover:text-white'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {/* Cámara */}
      <div className={`relative flex-1 mx-4 rounded-2xl overflow-hidden bg-zinc-900 min-h-[320px] transition-all ${
        escaneando && !resultado ? 'ring-2 ring-amber-500/40' : ''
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
        {escaneando && !resultado && !procesando && (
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
        {resultado && (
          <div className={`absolute inset-0 flex flex-col items-center justify-center gap-3 p-6
            ${resultado.estado === 'ok' && !resultado.ya_registrado ? 'bg-green-900/85' :
              resultado.estado === 'ok' && resultado.ya_registrado  ? 'bg-amber-900/85' :
                                                                       'bg-zinc-900/90'}
          `}>
            {resultado.estado === 'ok' ? (
              <>
                {resultado.ya_registrado
                  ? <AlertCircle className="size-12 text-amber-400" />
                  : <CheckCircle className="size-12 text-green-400" />
                }
                {resultado.alumno.foto_url && (
                  <img
                    src={resultado.alumno.foto_url}
                    alt="foto"
                    className="w-20 h-20 rounded-full object-cover border-2 border-white/30"
                  />
                )}
                <div className="text-center">
                  <p className="text-xl font-bold">
                    {resultado.alumno.apellido}, {resultado.alumno.nombre}
                  </p>
                  <p className="text-sm text-white/70 mt-1">
                    {resultado.ya_registrado
                      ? `Ya registró ${resultado.tipo} hoy`
                      : `${resultado.tipo.charAt(0).toUpperCase() + resultado.tipo.slice(1)} registrada`
                    }
                  </p>
                  <p className="text-xs text-white/40 mt-0.5">
                    Confianza: {Math.round(resultado.similitud * 100)}%
                  </p>
                </div>
              </>
            ) : (
              <>
                <XCircle className="size-12 text-red-400" />
                <p className="text-sm text-center text-white/80">
                  {resultado.estado === 'no_encontrado' ? resultado.motivo : resultado.mensaje}
                </p>
              </>
            )}
          </div>
        )}
      </div>

      {/* Log del día */}
      {recientes.length > 0 && (
        <div className="mx-4 my-4 rounded-xl bg-zinc-900 overflow-hidden">
          <div className="flex items-center gap-2 px-4 py-2.5 border-b border-zinc-800">
            <Clock className="size-3.5 text-zinc-500" />
            <span className="text-xs font-medium text-zinc-400 uppercase tracking-wider">Hoy</span>
          </div>
          <div className="divide-y divide-zinc-800 max-h-52 overflow-y-auto">
            {recientes.map(r => (
              <div key={r.id} className="flex items-center gap-3 px-4 py-2.5">
                {r.alumno?.foto_url ? (
                  <img src={r.alumno.foto_url} alt="" className="w-8 h-8 rounded-full object-cover" />
                ) : (
                  <div className="w-8 h-8 rounded-full bg-zinc-700 flex items-center justify-center text-xs text-zinc-400">
                    {r.alumno?.nombre?.[0] ?? '?'}
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">
                    {r.alumno ? `${r.alumno.apellido}, ${r.alumno.nombre}` : '—'}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-xs text-zinc-400">{formatHora(r.hora)}</p>
                  <span className={`text-xs font-medium ${r.tipo === 'entrada' ? 'text-green-400' : 'text-amber-400'}`}>
                    {r.tipo}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
