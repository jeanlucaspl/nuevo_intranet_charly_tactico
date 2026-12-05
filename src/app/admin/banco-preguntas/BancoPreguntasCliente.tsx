'use client'

import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { Plus, Trash2, BookOpen, AlertCircle } from 'lucide-react'
import type { Materia, BancoPregunta } from '@/lib/types'

const LETRAS = ['A', 'B', 'C', 'D', 'E'] as const

interface Props {
  materias: Materia[]
}

export function BancoPreguntasCliente({ materias }: Props) {
  const [materiaFiltro, setMateriaFiltro] = useState<string>('')
  const [preguntas, setPreguntas] = useState<BancoPregunta[]>([])
  const [cargando, setCargando] = useState(true)
  const [eliminando, setEliminando] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const cargarPreguntas = useCallback(async (mId: string) => {
    setCargando(true)
    setError(null)
    try {
      const url = mId
        ? `/api/banco-preguntas?materia_id=${mId}`
        : '/api/banco-preguntas'
      const res = await fetch(url)
      if (!res.ok) throw new Error('Error al cargar preguntas')
      const data = await res.json()
      setPreguntas(data)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error desconocido')
    } finally {
      setCargando(false)
    }
  }, [])

  useEffect(() => {
    cargarPreguntas(materiaFiltro)
  }, [materiaFiltro, cargarPreguntas])

  async function eliminarPregunta(id: string) {
    if (!confirm('¿Eliminar esta pregunta del banco? Esta acción no se puede deshacer.')) return
    setEliminando(id)
    try {
      const res = await fetch(`/api/banco-preguntas/${id}`, { method: 'DELETE' })
      if (!res.ok) throw new Error('Error al eliminar')
      setPreguntas(prev => prev.filter(p => p.id !== id))
    } catch (e) {
      alert(e instanceof Error ? e.message : 'Error al eliminar')
    } finally {
      setEliminando(null)
    }
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-white">
      {/* Header */}
      <div className="px-6 pt-8 pb-4 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Banco de Preguntas</h1>
          <p className="text-sm text-zinc-400 mt-0.5">
            {preguntas.length} pregunta{preguntas.length !== 1 ? 's' : ''} en el banco
          </p>
        </div>
        <Link
          href="/admin/banco-preguntas/nueva"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500 text-zinc-950 font-semibold text-sm hover:bg-amber-400 transition-colors"
        >
          <Plus className="size-4" />
          Nueva pregunta
        </Link>
      </div>

      <div className="flex gap-0">
        {/* Sidebar filtro */}
        <aside className="w-52 shrink-0 px-4 pb-8 pt-2 border-r border-zinc-800 min-h-screen">
          <p className="text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-3">
            Filtrar por materia
          </p>
          <div className="flex flex-col gap-1">
            <button
              onClick={() => setMateriaFiltro('')}
              className={`text-left px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                materiaFiltro === ''
                  ? 'bg-amber-500 text-zinc-950'
                  : 'text-zinc-300 hover:bg-zinc-800'
              }`}
            >
              Todas
            </button>
            {materias.map(m => (
              <button
                key={m.id}
                onClick={() => setMateriaFiltro(m.id)}
                className={`text-left px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  materiaFiltro === m.id
                    ? 'bg-amber-500 text-zinc-950'
                    : 'text-zinc-300 hover:bg-zinc-800'
                }`}
              >
                {m.nombre}
              </button>
            ))}
          </div>
        </aside>

        {/* Main content */}
        <main className="flex-1 px-6 py-4">
          {error && (
            <div className="flex items-center gap-2 text-red-400 text-sm mb-4 bg-red-900/20 border border-red-800/40 rounded-lg px-4 py-3">
              <AlertCircle className="size-4 shrink-0" />
              {error}
            </div>
          )}

          {cargando ? (
            <div className="flex flex-col gap-3">
              {[1, 2, 3].map(i => (
                <div key={i} className="h-32 rounded-xl bg-zinc-800 animate-pulse" />
              ))}
            </div>
          ) : preguntas.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <BookOpen className="size-12 text-zinc-700 mb-4" />
              <p className="text-zinc-400 font-medium mb-1">No hay preguntas en el banco</p>
              <p className="text-zinc-600 text-sm mb-6">
                Crea la primera pregunta para comenzar
              </p>
              <Link
                href="/admin/banco-preguntas/nueva"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500 text-zinc-950 font-semibold text-sm hover:bg-amber-400 transition-colors"
              >
                <Plus className="size-4" />
                Crear primera pregunta
              </Link>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {preguntas.map((p, idx) => {
                const correctaIdx = p.soluciones?.[0]?.alternativa_correcta ?? null
                const alts = [...(p.alternativas ?? [])].sort((a, b) => a.orden - b.orden)

                return (
                  <div
                    key={p.id}
                    className="rounded-xl bg-zinc-900 border border-zinc-800 p-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        {/* Top row */}
                        <div className="flex items-center gap-2 mb-2 flex-wrap">
                          <span className="text-xs font-bold text-zinc-500">#{idx + 1}</span>
                          {p.materia && (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-400 text-xs font-medium">
                              {p.materia.nombre}
                            </span>
                          )}
                          {p.subtema && (
                            <span className="text-xs text-zinc-500 italic">
                              {p.subtema}
                            </span>
                          )}
                        </div>

                        {/* Enunciado */}
                        <p className="text-sm text-zinc-100 leading-relaxed mb-3">
                          {p.enunciado_texto.length > 80
                            ? p.enunciado_texto.slice(0, 80) + '…'
                            : p.enunciado_texto}
                        </p>

                        {/* Alternativas */}
                        <div className="flex flex-wrap gap-2">
                          {alts.map(alt => {
                            const esCorrecta = alt.orden === correctaIdx
                            return (
                              <span
                                key={alt.id}
                                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium ${
                                  esCorrecta
                                    ? 'bg-green-500/20 text-green-400 ring-1 ring-green-500/40'
                                    : 'bg-zinc-800 text-zinc-400'
                                }`}
                              >
                                <span className={`font-bold ${esCorrecta ? 'text-green-300' : 'text-zinc-500'}`}>
                                  {LETRAS[alt.orden]}
                                </span>
                                {alt.texto.length > 30 ? alt.texto.slice(0, 30) + '…' : alt.texto}
                              </span>
                            )
                          })}
                        </div>
                      </div>

                      {/* Delete button */}
                      <button
                        onClick={() => eliminarPregunta(p.id)}
                        disabled={eliminando === p.id}
                        className="p-2 rounded-lg text-zinc-600 hover:text-red-400 hover:bg-red-900/20 transition-colors disabled:opacity-40 shrink-0"
                        title="Eliminar pregunta"
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </main>
      </div>
    </div>
  )
}
