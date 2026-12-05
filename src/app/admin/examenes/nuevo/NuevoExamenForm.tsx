'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { ChevronLeft, ChevronUp, ChevronDown, AlertCircle, CheckSquare, Square } from 'lucide-react'
import type { Materia, BancoPregunta } from '@/lib/types'

const LETRAS = ['A', 'B', 'C', 'D', 'E'] as const

interface Props {
  materias: Materia[]
}

type Paso = 1 | 2 | 3

export function NuevoExamenForm({ materias }: Props) {
  const router = useRouter()

  // Step 1 state
  const [titulo, setTitulo] = useState('')
  const [materiaId, setMateriaId] = useState('')
  const [fecha, setFecha] = useState(() => new Date().toISOString().slice(0, 10))

  // Step 2 state
  const [preguntas, setPreguntas] = useState<BancoPregunta[]>([])
  const [cargandoPreguntas, setCargandoPreguntas] = useState(false)
  const [seleccionadas, setSeleccionadas] = useState<Set<string>>(new Set())

  // Step 3 state
  const [ordenadas, setOrdenadas] = useState<BancoPregunta[]>([])

  const [paso, setPaso] = useState<Paso>(1)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Load questions when entering step 2 (filtered by materia if set)
  useEffect(() => {
    if (paso !== 2) return
    async function cargar() {
      setCargandoPreguntas(true)
      try {
        const url = materiaId
          ? `/api/banco-preguntas?materia_id=${materiaId}`
          : '/api/banco-preguntas'
        const res = await fetch(url)
        if (res.ok) {
          const data = await res.json()
          setPreguntas(data)
        }
      } finally {
        setCargandoPreguntas(false)
      }
    }
    cargar()
  }, [paso, materiaId])

  function irPaso2() {
    if (!titulo.trim() || !fecha) return
    setPaso(2)
  }

  function irPaso3() {
    if (seleccionadas.size === 0) {
      setError('Selecciona al menos una pregunta')
      return
    }
    setError(null)
    const ordenInit = preguntas.filter(p => seleccionadas.has(p.id))
    setOrdenadas(ordenInit)
    setPaso(3)
  }

  function toggleSeleccion(id: string) {
    setSeleccionadas(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  function moverArriba(idx: number) {
    if (idx === 0) return
    setOrdenadas(prev => {
      const next = [...prev]
      ;[next[idx - 1], next[idx]] = [next[idx], next[idx - 1]]
      return next
    })
  }

  function moverAbajo(idx: number) {
    setOrdenadas(prev => {
      if (idx === prev.length - 1) return prev
      const next = [...prev]
      ;[next[idx], next[idx + 1]] = [next[idx + 1], next[idx]]
      return next
    })
  }

  async function crearExamen() {
    if (ordenadas.length === 0) return
    setGuardando(true)
    setError(null)
    try {
      const res = await fetch('/api/practicas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          titulo: titulo.trim(),
          materia_id: materiaId || null,
          fecha,
          pregunta_ids: ordenadas.map(p => p.id),
        }),
      })

      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error ?? `Error ${res.status}`)
      }

      const practica = await res.json()
      router.push(`/admin/examenes/${practica.id}`)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error al crear examen')
      setGuardando(false)
    }
  }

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
        <h1 className="text-2xl font-bold tracking-tight">Nuevo examen</h1>

        {/* Step indicator */}
        <div className="flex items-center gap-2 mt-4">
          {([1, 2, 3] as Paso[]).map((n) => (
            <div key={n} className="flex items-center gap-2">
              <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-colors ${
                paso === n
                  ? 'bg-amber-500 text-zinc-950'
                  : paso > n
                  ? 'bg-green-600 text-white'
                  : 'bg-zinc-800 text-zinc-500'
              }`}>
                {n}
              </div>
              <span className={`text-xs font-medium ${paso === n ? 'text-amber-400' : 'text-zinc-500'}`}>
                {n === 1 ? 'Datos' : n === 2 ? 'Preguntas' : 'Revisar'}
              </span>
              {n < 3 && <div className="w-8 h-px bg-zinc-700 mx-1" />}
            </div>
          ))}
        </div>
      </div>

      <div className="px-6 py-6 max-w-2xl">
        {error && (
          <div className="flex items-center gap-2 text-red-400 text-sm mb-5 bg-red-900/20 border border-red-800/40 rounded-lg px-4 py-3">
            <AlertCircle className="size-4 shrink-0" />
            {error}
          </div>
        )}

        {/* ── PASO 1 ── */}
        {paso === 1 && (
          <div className="flex flex-col gap-5">
            <div>
              <label className="block text-sm font-medium text-zinc-300 mb-1.5">
                Título del examen <span className="text-red-400">*</span>
              </label>
              <input
                type="text"
                value={titulo}
                onChange={e => setTitulo(e.target.value)}
                required
                placeholder="Ej: Práctica 1 — Razonamiento Matemático"
                className="w-full h-10 rounded-lg bg-zinc-800 border border-zinc-700 text-white px-3 text-sm placeholder:text-zinc-600 focus:outline-none focus:ring-1 focus:ring-amber-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-zinc-300 mb-1.5">
                Materia
              </label>
              <select
                value={materiaId}
                onChange={e => setMateriaId(e.target.value)}
                className="w-full h-10 rounded-lg bg-zinc-800 border border-zinc-700 text-white px-3 text-sm focus:outline-none focus:ring-1 focus:ring-amber-500"
              >
                <option value="">Sin materia</option>
                {materias.map(m => (
                  <option key={m.id} value={m.id}>{m.nombre}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-zinc-300 mb-1.5">
                Fecha <span className="text-red-400">*</span>
              </label>
              <input
                type="date"
                value={fecha}
                onChange={e => setFecha(e.target.value)}
                required
                className="w-full h-10 rounded-lg bg-zinc-800 border border-zinc-700 text-white px-3 text-sm focus:outline-none focus:ring-1 focus:ring-amber-500"
              />
            </div>

            <button
              onClick={irPaso2}
              disabled={!titulo.trim() || !fecha}
              className="w-full py-3.5 rounded-xl bg-amber-500 text-zinc-950 font-bold text-sm hover:bg-amber-400 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Continuar: seleccionar preguntas
            </button>
          </div>
        )}

        {/* ── PASO 2 ── */}
        {paso === 2 && (
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <p className="text-sm text-zinc-400">
                Selecciona las preguntas del examen
              </p>
              <span className="text-sm font-medium text-amber-400">
                {seleccionadas.size} seleccionada{seleccionadas.size !== 1 ? 's' : ''}
              </span>
            </div>

            {!materiaId && (
              <div className="text-sm text-zinc-500 bg-zinc-900 rounded-lg px-4 py-3 border border-zinc-800">
                No asignaste una materia. Se muestran todas las preguntas disponibles.
              </div>
            )}

            {cargandoPreguntas ? (
              <div className="flex flex-col gap-2">
                {[1, 2, 3, 4].map(i => (
                  <div key={i} className="h-16 rounded-lg bg-zinc-800 animate-pulse" />
                ))}
              </div>
            ) : preguntas.length === 0 ? (
              <div className="text-center py-12 text-zinc-500 text-sm">
                No hay preguntas en el banco para esta materia.{' '}
                <Link href="/admin/banco-preguntas/nueva" className="text-amber-400 underline">
                  Crear una
                </Link>
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                {preguntas.map(p => {
                  const esSel = seleccionadas.has(p.id)
                  return (
                    <button
                      key={p.id}
                      onClick={() => toggleSeleccion(p.id)}
                      className={`flex items-start gap-3 text-left rounded-lg border px-4 py-3 transition-colors ${
                        esSel
                          ? 'border-amber-500/60 bg-amber-500/10'
                          : 'border-zinc-700 bg-zinc-900 hover:border-zinc-600'
                      }`}
                    >
                      <div className="mt-0.5 shrink-0 text-amber-400">
                        {esSel
                          ? <CheckSquare className="size-4" />
                          : <Square className="size-4 text-zinc-600" />
                        }
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-zinc-200 leading-snug">
                          {p.enunciado_texto.length > 100
                            ? p.enunciado_texto.slice(0, 100) + '…'
                            : p.enunciado_texto}
                        </p>
                        {p.subtema && (
                          <p className="text-xs text-zinc-500 mt-0.5 italic">{p.subtema}</p>
                        )}
                      </div>
                    </button>
                  )
                })}
              </div>
            )}

            <div className="flex gap-3 pt-2">
              <button
                onClick={() => setPaso(1)}
                className="flex-1 py-3 rounded-xl bg-zinc-800 text-white font-semibold text-sm border border-zinc-700 hover:bg-zinc-700 transition-colors"
              >
                Volver
              </button>
              <button
                onClick={irPaso3}
                disabled={seleccionadas.size === 0}
                className="flex-1 py-3 rounded-xl bg-amber-500 text-zinc-950 font-bold text-sm hover:bg-amber-400 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Continuar: revisar orden
              </button>
            </div>
          </div>
        )}

        {/* ── PASO 3 ── */}
        {paso === 3 && (
          <div className="flex flex-col gap-4">
            <div>
              <p className="text-sm text-zinc-400 mb-1">Revisa y ordena las preguntas del examen.</p>
              <p className="text-xs text-zinc-500">Usa los botones para cambiar el orden.</p>
            </div>

            {/* Summary */}
            <div className="rounded-lg bg-zinc-900 border border-zinc-800 px-4 py-3 flex flex-wrap gap-4 text-sm">
              <div>
                <span className="text-zinc-500">Título: </span>
                <span className="text-white font-medium">{titulo}</span>
              </div>
              {materiaId && (
                <div>
                  <span className="text-zinc-500">Materia: </span>
                  <span className="text-amber-400 font-medium">
                    {materias.find(m => m.id === materiaId)?.nombre}
                  </span>
                </div>
              )}
              <div>
                <span className="text-zinc-500">Fecha: </span>
                <span className="text-white font-medium">
                  {fecha.split('-').reverse().join('/')}
                </span>
              </div>
              <div>
                <span className="text-zinc-500">Preguntas: </span>
                <span className="text-white font-medium">{ordenadas.length}</span>
              </div>
            </div>

            {/* Ordered list */}
            <div className="flex flex-col gap-2">
              {ordenadas.map((p, idx) => {
                const correctaIdx = p.soluciones?.[0]?.alternativa_correcta ?? null
                const alts = [...(p.alternativas ?? [])].sort((a, b) => a.orden - b.orden)

                return (
                  <div
                    key={p.id}
                    className="flex items-start gap-3 rounded-lg bg-zinc-900 border border-zinc-800 px-4 py-3"
                  >
                    <div className="flex flex-col gap-1 shrink-0 mt-0.5">
                      <button
                        onClick={() => moverArriba(idx)}
                        disabled={idx === 0}
                        className="p-1 rounded text-zinc-600 hover:text-white hover:bg-zinc-700 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                      >
                        <ChevronUp className="size-3.5" />
                      </button>
                      <button
                        onClick={() => moverAbajo(idx)}
                        disabled={idx === ordenadas.length - 1}
                        className="p-1 rounded text-zinc-600 hover:text-white hover:bg-zinc-700 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                      >
                        <ChevronDown className="size-3.5" />
                      </button>
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xs font-bold text-zinc-500 w-5">{idx + 1}.</span>
                        {p.subtema && (
                          <span className="text-xs text-zinc-500 italic">{p.subtema}</span>
                        )}
                      </div>
                      <p className="text-sm text-zinc-200 leading-snug mb-2">
                        {p.enunciado_texto.length > 90
                          ? p.enunciado_texto.slice(0, 90) + '…'
                          : p.enunciado_texto}
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {alts.map(alt => (
                          <span
                            key={alt.id}
                            className={`text-xs px-2 py-0.5 rounded ${
                              alt.orden === correctaIdx
                                ? 'bg-green-500/20 text-green-400'
                                : 'bg-zinc-800 text-zinc-500'
                            }`}
                          >
                            {LETRAS[alt.orden]}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>

            <div className="flex gap-3 pt-2">
              <button
                onClick={() => setPaso(2)}
                className="flex-1 py-3 rounded-xl bg-zinc-800 text-white font-semibold text-sm border border-zinc-700 hover:bg-zinc-700 transition-colors"
              >
                Volver
              </button>
              <button
                onClick={crearExamen}
                disabled={guardando}
                className="flex-1 py-3 rounded-xl bg-amber-500 text-zinc-950 font-bold text-sm hover:bg-amber-400 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {guardando ? 'Creando examen...' : 'Crear examen'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
