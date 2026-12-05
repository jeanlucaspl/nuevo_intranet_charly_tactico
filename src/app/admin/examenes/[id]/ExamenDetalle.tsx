'use client'

import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import {
  ChevronLeft,
  Users,
  FileText,
  Search,
  X,
  AlertCircle,
  CheckCircle,
} from 'lucide-react'
import type { Materia, BancoPregunta, BancoAlternativa, PracticaPregunta, ResultadoExamen, Alumno } from '@/lib/types'

const LETRAS = ['A', 'B', 'C', 'D', 'E'] as const

// ── Local types ──────────────────────────────────────────────────────────────

interface PracticaPreguntaConDatos extends PracticaPregunta {
  pregunta: BancoPregunta & {
    alternativas: BancoAlternativa[]
    soluciones: { id: string; alternativa_correcta: number | null }[]
  }
}

interface PracticaConDatos {
  id: string
  titulo: string
  materia_id: string | null
  fecha: string
  creado_en: string
  materia: Materia | null
  preguntas: PracticaPreguntaConDatos[]
  total_resultados: number
}

interface Props {
  practica: PracticaConDatos
}

// ── Helpers ──────────────────────────────────────────────────────────────────

function formatFecha(iso: string) {
  const [y, m, d] = iso.split('-')
  return `${d}/${m}/${y}`
}

function puntajeBadge(p: number | null) {
  if (p === null) return 'bg-zinc-700 text-zinc-300'
  if (p >= 14) return 'bg-green-600/30 text-green-400 ring-1 ring-green-500/40'
  if (p >= 11) return 'bg-amber-500/25 text-amber-400 ring-1 ring-amber-500/40'
  return 'bg-red-700/30 text-red-400 ring-1 ring-red-500/40'
}

// ── Main component ───────────────────────────────────────────────────────────

export function ExamenDetalle({ practica }: Props) {
  const [tab, setTab] = useState<'preguntas' | 'resultados'>('preguntas')
  const [resultados, setResultados] = useState<ResultadoExamen[]>([])
  const [cargandoResultados, setCargandoResultados] = useState(false)
  const [mostrarFormulario, setMostrarFormulario] = useState(false)

  const cargarResultados = useCallback(async () => {
    setCargandoResultados(true)
    try {
      const res = await fetch(`/api/practicas/${practica.id}/resultados`)
      if (res.ok) {
        const data = await res.json()
        setResultados(data)
      }
    } finally {
      setCargandoResultados(false)
    }
  }, [practica.id])

  useEffect(() => {
    if (tab === 'resultados') {
      cargarResultados()
    }
  }, [tab, cargarResultados])

  const preguntas = Array.isArray(practica.preguntas) ? practica.preguntas : []

  return (
    <div className="min-h-screen bg-zinc-950 text-white">
      {/* Header */}
      <div className="px-6 pt-6 pb-4 border-b border-zinc-800">
        <Link
          href="/admin/examenes"
          className="inline-flex items-center gap-1 text-sm text-zinc-400 hover:text-white mb-4 transition-colors"
        >
          <ChevronLeft className="size-4" />
          Exámenes
        </Link>

        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <h1 className="text-xl font-bold tracking-tight leading-snug">{practica.titulo}</h1>
            <div className="flex items-center gap-3 mt-1 flex-wrap text-sm text-zinc-400">
              {practica.materia && (
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-md bg-amber-500/15 text-amber-400 text-xs font-medium">
                  {practica.materia.nombre}
                </span>
              )}
              <span>{formatFecha(practica.fecha)}</span>
              <span>{preguntas.length} pregunta{preguntas.length !== 1 ? 's' : ''}</span>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 mt-5">
          <button
            onClick={() => setTab('preguntas')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              tab === 'preguntas'
                ? 'bg-zinc-800 text-white'
                : 'text-zinc-500 hover:text-zinc-300'
            }`}
          >
            <FileText className="size-4" />
            Preguntas
          </button>
          <button
            onClick={() => setTab('resultados')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              tab === 'resultados'
                ? 'bg-zinc-800 text-white'
                : 'text-zinc-500 hover:text-zinc-300'
            }`}
          >
            <Users className="size-4" />
            Resultados
            {practica.total_resultados > 0 && (
              <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-amber-500 text-zinc-950 text-xs font-bold">
                {practica.total_resultados}
              </span>
            )}
          </button>
        </div>
      </div>

      <div className="px-6 py-5">
        {/* ── Tab Preguntas ── */}
        {tab === 'preguntas' && (
          <div className="flex flex-col gap-4 max-w-2xl">
            {preguntas.map((pp) => {
              const p = pp.pregunta
              if (!p) return null
              const correctaIdx = p.soluciones?.[0]?.alternativa_correcta ?? null
              const alts = [...(p.alternativas ?? [])].sort((a, b) => a.orden - b.orden)

              return (
                <div key={pp.id} className="rounded-xl bg-zinc-900 border border-zinc-800 p-5">
                  <div className="flex items-start gap-3 mb-3">
                    <span className="shrink-0 w-7 h-7 rounded-full bg-zinc-800 flex items-center justify-center text-xs font-bold text-zinc-400">
                      {pp.orden}
                    </span>
                    <div className="flex-1 min-w-0">
                      {p.subtema && (
                        <p className="text-xs text-zinc-500 italic mb-1">{p.subtema}</p>
                      )}
                      <p className="text-sm text-zinc-100 leading-relaxed">
                        {p.enunciado_texto.length > 120
                          ? p.enunciado_texto.slice(0, 120) + '…'
                          : p.enunciado_texto}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col gap-1.5 pl-10">
                    {alts.map(alt => {
                      const esCorrecta = alt.orden === correctaIdx
                      return (
                        <div
                          key={alt.id}
                          className={`flex items-start gap-2.5 rounded-lg px-3 py-2 text-sm ${
                            esCorrecta
                              ? 'bg-green-500/15 text-green-300'
                              : 'text-zinc-400'
                          }`}
                        >
                          <span className={`font-bold shrink-0 ${esCorrecta ? 'text-green-400' : 'text-zinc-600'}`}>
                            {LETRAS[alt.orden]}.
                          </span>
                          <span className="leading-snug">{alt.texto}</span>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {/* ── Tab Resultados ── */}
        {tab === 'resultados' && (
          <div className="max-w-2xl">
            <div className="flex items-center justify-between mb-5">
              <p className="text-sm text-zinc-400">
                {resultados.length} resultado{resultados.length !== 1 ? 's' : ''} registrados
              </p>
              <button
                onClick={() => setMostrarFormulario(true)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500 text-zinc-950 font-semibold text-sm hover:bg-amber-400 transition-colors"
              >
                Registrar resultado
              </button>
            </div>

            {cargandoResultados ? (
              <div className="flex flex-col gap-2">
                {[1, 2, 3].map(i => <div key={i} className="h-14 rounded-lg bg-zinc-800 animate-pulse" />)}
              </div>
            ) : resultados.length === 0 ? (
              <div className="text-center py-14 text-zinc-500 text-sm">
                No hay resultados registrados para este examen.
              </div>
            ) : (
              <div className="rounded-xl bg-zinc-900 border border-zinc-800 overflow-hidden">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-zinc-800">
                      <th className="text-left px-4 py-3 text-xs font-semibold text-zinc-500 uppercase tracking-wider w-10">#</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-zinc-500 uppercase tracking-wider">Alumno</th>
                      <th className="text-right px-4 py-3 text-xs font-semibold text-zinc-500 uppercase tracking-wider">Puntaje</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-800">
                    {resultados.map((r, idx) => {
                      const alumno = r.alumno as Alumno | undefined
                      return (
                        <tr key={r.id} className="hover:bg-zinc-800/40 transition-colors">
                          <td className="px-4 py-3 text-zinc-500 font-mono text-xs">{idx + 1}</td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-3">
                              {alumno?.foto_url ? (
                                <img
                                  src={alumno.foto_url}
                                  alt=""
                                  className="w-8 h-8 rounded-full object-cover shrink-0"
                                />
                              ) : (
                                <div className="w-8 h-8 rounded-full bg-zinc-700 flex items-center justify-center text-xs font-bold text-zinc-400 shrink-0">
                                  {alumno?.nombre?.[0] ?? '?'}
                                </div>
                              )}
                              <div>
                                <p className="font-medium text-white">
                                  {alumno ? `${alumno.apellido}, ${alumno.nombre}` : '—'}
                                </p>
                                {alumno?.dni && (
                                  <p className="text-xs text-zinc-500">{alumno.dni}</p>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <span className={`inline-flex items-center px-2.5 py-1 rounded-lg text-sm font-bold ${puntajeBadge(r.puntaje)}`}>
                              {r.puntaje !== null ? r.puntaje.toFixed(2) : '—'}
                            </span>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {/* Inline form modal */}
            {mostrarFormulario && (
              <RegistrarResultadoModal
                practicaId={practica.id}
                preguntas={preguntas}
                onClose={() => setMostrarFormulario(false)}
                onSuccess={() => {
                  setMostrarFormulario(false)
                  cargarResultados()
                }}
              />
            )}
          </div>
        )}
      </div>
    </div>
  )
}

// ── Modal para registrar resultado ──────────────────────────────────────────

interface ModalProps {
  practicaId: string
  preguntas: PracticaPreguntaConDatos[]
  onClose: () => void
  onSuccess: () => void
}

function RegistrarResultadoModal({ practicaId, preguntas, onClose, onSuccess }: ModalProps) {
  const [busqueda, setBusqueda] = useState('')
  const [alumnos, setAlumnos] = useState<Alumno[]>([])
  const [cargandoAlumnos, setCargandoAlumnos] = useState(false)
  const [alumnoSeleccionado, setAlumnoSeleccionado] = useState<Alumno | null>(null)
  const [respuestas, setRespuestas] = useState<Record<string, string>>({})
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [exito, setExito] = useState(false)

  // Buscar alumnos
  useEffect(() => {
    if (!busqueda || busqueda.length < 2) {
      setAlumnos([])
      return
    }
    const timer = setTimeout(async () => {
      setCargandoAlumnos(true)
      try {
        const res = await fetch(`/api/alumnos?q=${encodeURIComponent(busqueda)}&activo=true`)
        if (res.ok) setAlumnos(await res.json())
      } finally {
        setCargandoAlumnos(false)
      }
    }, 350)
    return () => clearTimeout(timer)
  }, [busqueda])

  function seleccionarAlumno(a: Alumno) {
    setAlumnoSeleccionado(a)
    setBusqueda('')
    setAlumnos([])
  }

  function marcarRespuesta(orden: number, letra: string) {
    setRespuestas(prev => {
      const key = orden.toString()
      if (prev[key] === letra) {
        const next = { ...prev }
        delete next[key]
        return next
      }
      return { ...prev, [key]: letra }
    })
  }

  async function handleSubmit() {
    if (!alumnoSeleccionado) {
      setError('Selecciona un alumno')
      return
    }
    setGuardando(true)
    setError(null)
    try {
      const res = await fetch(`/api/practicas/${practicaId}/resultados`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          alumno_id: alumnoSeleccionado.id,
          respuestas,
        }),
      })
      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error ?? `Error ${res.status}`)
      }
      setExito(true)
      setTimeout(onSuccess, 1200)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error al guardar')
      setGuardando(false)
    }
  }

  const totalRespondidas = Object.keys(respuestas).length
  const totalPreguntas = preguntas.length

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 p-0 sm:p-4">
      <div className="w-full sm:max-w-xl bg-zinc-900 rounded-t-2xl sm:rounded-2xl border border-zinc-800 shadow-2xl flex flex-col max-h-[90vh]">
        {/* Modal header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-800 shrink-0">
          <h3 className="font-bold text-white">Registrar resultado</h3>
          <button onClick={onClose} className="text-zinc-500 hover:text-white transition-colors">
            <X className="size-5" />
          </button>
        </div>

        <div className="overflow-y-auto flex-1 px-5 py-4">
          {exito ? (
            <div className="flex flex-col items-center justify-center py-10 text-center">
              <CheckCircle className="size-10 text-green-400 mb-3" />
              <p className="font-semibold text-white">Resultado registrado</p>
            </div>
          ) : (
            <>
              {/* Alumno search */}
              <div className="mb-5">
                <label className="block text-sm font-medium text-zinc-300 mb-2">
                  Alumno <span className="text-red-400">*</span>
                </label>

                {alumnoSeleccionado ? (
                  <div className="flex items-center gap-3 bg-zinc-800 rounded-lg px-3 py-2.5 border border-zinc-700">
                    {alumnoSeleccionado.foto_url ? (
                      <img src={alumnoSeleccionado.foto_url} alt="" className="w-8 h-8 rounded-full object-cover shrink-0" />
                    ) : (
                      <div className="w-8 h-8 rounded-full bg-zinc-600 flex items-center justify-center text-xs font-bold text-zinc-300 shrink-0">
                        {alumnoSeleccionado.nombre[0]}
                      </div>
                    )}
                    <div className="flex-1">
                      <p className="text-sm font-medium text-white">
                        {alumnoSeleccionado.apellido}, {alumnoSeleccionado.nombre}
                      </p>
                      {alumnoSeleccionado.dni && (
                        <p className="text-xs text-zinc-500">{alumnoSeleccionado.dni}</p>
                      )}
                    </div>
                    <button
                      onClick={() => setAlumnoSeleccionado(null)}
                      className="text-zinc-600 hover:text-zinc-300 transition-colors"
                    >
                      <X className="size-4" />
                    </button>
                  </div>
                ) : (
                  <div className="relative">
                    <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none">
                      <Search className="size-4 text-zinc-500" />
                    </div>
                    <input
                      type="text"
                      value={busqueda}
                      onChange={e => setBusqueda(e.target.value)}
                      placeholder="Buscar por nombre o DNI..."
                      className="w-full h-10 rounded-lg bg-zinc-800 border border-zinc-700 text-white pl-9 pr-3 text-sm placeholder:text-zinc-600 focus:outline-none focus:ring-1 focus:ring-amber-500"
                    />
                    {alumnos.length > 0 && (
                      <div className="absolute top-full left-0 right-0 mt-1 bg-zinc-800 border border-zinc-700 rounded-lg shadow-xl z-10 max-h-48 overflow-y-auto">
                        {cargandoAlumnos ? (
                          <p className="text-xs text-zinc-500 px-3 py-2">Buscando...</p>
                        ) : (
                          alumnos.map(a => (
                            <button
                              key={a.id}
                              onClick={() => seleccionarAlumno(a)}
                              className="w-full text-left flex items-center gap-3 px-3 py-2.5 hover:bg-zinc-700 transition-colors text-sm"
                            >
                              {a.foto_url ? (
                                <img src={a.foto_url} alt="" className="w-7 h-7 rounded-full object-cover shrink-0" />
                              ) : (
                                <div className="w-7 h-7 rounded-full bg-zinc-600 flex items-center justify-center text-xs font-bold text-zinc-300 shrink-0">
                                  {a.nombre[0]}
                                </div>
                              )}
                              <div>
                                <span className="text-white">{a.apellido}, {a.nombre}</span>
                                {a.dni && <span className="text-zinc-500 ml-2 text-xs">{a.dni}</span>}
                              </div>
                            </button>
                          ))
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Questions */}
              <div className="mb-4">
                <div className="flex items-center justify-between mb-3">
                  <label className="text-sm font-medium text-zinc-300">Respuestas</label>
                  <span className="text-xs text-zinc-500">
                    {totalRespondidas} / {totalPreguntas} respondidas
                  </span>
                </div>

                <div className="flex flex-col gap-3">
                  {preguntas.map(pp => {
                    const p = pp.pregunta
                    if (!p) return null
                    const respuestaActual = respuestas[pp.orden.toString()]

                    return (
                      <div key={pp.id} className="rounded-lg bg-zinc-800 border border-zinc-700 p-3">
                        <p className="text-xs text-zinc-400 mb-2 leading-snug">
                          <span className="font-bold text-zinc-300 mr-1">{pp.orden}.</span>
                          {p.enunciado_texto.length > 70
                            ? p.enunciado_texto.slice(0, 70) + '…'
                            : p.enunciado_texto}
                        </p>
                        <div className="flex gap-1.5 flex-wrap">
                          {LETRAS.map((letra) => {
                            const seleccionada = respuestaActual === letra
                            return (
                              <button
                                key={letra}
                                onClick={() => marcarRespuesta(pp.orden, letra)}
                                className={`w-9 h-9 rounded-lg text-sm font-bold transition-colors ${
                                  seleccionada
                                    ? 'bg-amber-500 text-zinc-950'
                                    : 'bg-zinc-700 text-zinc-400 hover:bg-zinc-600 hover:text-white'
                                }`}
                              >
                                {letra}
                              </button>
                            )
                          })}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>

              {error && (
                <div className="flex items-center gap-2 text-red-400 text-sm bg-red-900/20 border border-red-800/40 rounded-lg px-4 py-3 mb-4">
                  <AlertCircle className="size-4 shrink-0" />
                  {error}
                </div>
              )}
            </>
          )}
        </div>

        {/* Modal footer */}
        {!exito && (
          <div className="px-5 py-4 border-t border-zinc-800 flex gap-3 shrink-0">
            <button
              onClick={onClose}
              className="flex-1 py-2.5 rounded-xl bg-zinc-800 text-white font-semibold text-sm border border-zinc-700 hover:bg-zinc-700 transition-colors"
            >
              Cancelar
            </button>
            <button
              onClick={handleSubmit}
              disabled={guardando || !alumnoSeleccionado}
              className="flex-1 py-2.5 rounded-xl bg-amber-500 text-zinc-950 font-bold text-sm hover:bg-amber-400 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {guardando ? 'Guardando...' : 'Guardar resultado'}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
