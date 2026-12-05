'use client'

import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Plus, BookOpen, FileText, AlertCircle, Calendar, Users } from 'lucide-react'
import type { Materia } from '@/lib/types'

interface PracticaResumen {
  id: string
  titulo: string
  materia_id: string | null
  fecha: string
  creado_en: string
  materia: Materia | null
  total_preguntas: number
}

interface Props {
  materias: Materia[]
}

function formatFecha(iso: string) {
  const [y, m, d] = iso.split('-')
  return `${d}/${m}/${y}`
}

export function ExamenesCliente({ materias }: Props) {
  const router = useRouter()
  const [materiaFiltro, setMateriaFiltro] = useState<string>('')
  const [practicas, setPracticas] = useState<PracticaResumen[]>([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [resultadosCount, setResultadosCount] = useState<Record<string, number>>({})

  const cargarPracticas = useCallback(async (mId: string) => {
    setCargando(true)
    setError(null)
    try {
      const url = mId
        ? `/api/practicas?materia_id=${mId}`
        : '/api/practicas'
      const res = await fetch(url)
      if (!res.ok) throw new Error('Error al cargar exámenes')
      const data: PracticaResumen[] = await res.json()
      setPracticas(data)

      // Fetch result counts for each practica
      const counts: Record<string, number> = {}
      await Promise.all(
        data.map(async (p) => {
          try {
            const r = await fetch(`/api/practicas/${p.id}/resultados`)
            if (r.ok) {
              const resultados = await r.json()
              counts[p.id] = Array.isArray(resultados) ? resultados.length : 0
            }
          } catch {
            counts[p.id] = 0
          }
        })
      )
      setResultadosCount(counts)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error desconocido')
    } finally {
      setCargando(false)
    }
  }, [])

  useEffect(() => {
    cargarPracticas(materiaFiltro)
  }, [materiaFiltro, cargarPracticas])

  // Unique materias present in loaded practicas (for tab display)
  const materiasEnUso = materias.filter(m =>
    practicas.some(p => p.materia_id === m.id)
  )

  return (
    <div className="min-h-screen bg-zinc-950 text-white">
      {/* Header */}
      <div className="px-6 pt-8 pb-5 flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Exámenes</h1>
          <p className="text-sm text-zinc-400 mt-0.5">
            {practicas.length} examen{practicas.length !== 1 ? 'es' : ''} registrados
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Link
            href="/admin/banco-preguntas"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-zinc-700 text-zinc-300 font-semibold text-sm hover:bg-zinc-800 transition-colors"
          >
            <BookOpen className="size-4" />
            Banco de preguntas
          </Link>
          <Link
            href="/admin/examenes/nuevo"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500 text-zinc-950 font-semibold text-sm hover:bg-amber-400 transition-colors"
          >
            <Plus className="size-4" />
            Nuevo examen
          </Link>
        </div>
      </div>

      {/* Filter tabs */}
      <div className="px-6 pb-4 flex items-center gap-2 overflow-x-auto">
        <button
          onClick={() => setMateriaFiltro('')}
          className={`px-4 py-2 rounded-lg text-sm font-medium shrink-0 transition-colors ${
            materiaFiltro === ''
              ? 'bg-amber-500 text-zinc-950'
              : 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'
          }`}
        >
          Todas las materias
        </button>
        {materiasEnUso.map(m => (
          <button
            key={m.id}
            onClick={() => setMateriaFiltro(m.id)}
            className={`px-4 py-2 rounded-lg text-sm font-medium shrink-0 transition-colors ${
              materiaFiltro === m.id
                ? 'bg-amber-500 text-zinc-950'
                : 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'
            }`}
          >
            {m.nombre}
          </button>
        ))}
      </div>

      <div className="px-6 pb-8">
        {error && (
          <div className="flex items-center gap-2 text-red-400 text-sm mb-4 bg-red-900/20 border border-red-800/40 rounded-lg px-4 py-3">
            <AlertCircle className="size-4 shrink-0" />
            {error}
          </div>
        )}

        {cargando ? (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-36 rounded-xl bg-zinc-800 animate-pulse" />
            ))}
          </div>
        ) : practicas.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <FileText className="size-12 text-zinc-700 mb-4" />
            <p className="text-zinc-400 font-medium mb-1">No hay exámenes creados</p>
            <p className="text-zinc-600 text-sm mb-6">
              Crea tu primer examen usando el banco de preguntas
            </p>
            <Link
              href="/admin/examenes/nuevo"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500 text-zinc-950 font-semibold text-sm hover:bg-amber-400 transition-colors"
            >
              <Plus className="size-4" />
              Crear primer examen
            </Link>
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {practicas.map(p => (
              <button
                key={p.id}
                onClick={() => router.push(`/admin/examenes/${p.id}`)}
                className="text-left rounded-xl bg-zinc-900 border border-zinc-800 p-4 hover:border-amber-500/40 hover:bg-zinc-800/50 transition-all group"
              >
                <div className="flex items-start justify-between gap-2 mb-3">
                  <h3 className="font-semibold text-white text-sm leading-tight group-hover:text-amber-100 transition-colors line-clamp-2">
                    {p.titulo}
                  </h3>
                  {p.materia && (
                    <span className="shrink-0 inline-flex items-center px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-400 text-xs font-medium">
                      {p.materia.nombre}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-4 text-xs text-zinc-500">
                  <span className="flex items-center gap-1">
                    <Calendar className="size-3" />
                    {formatFecha(p.fecha)}
                  </span>
                  <span className="flex items-center gap-1">
                    <FileText className="size-3" />
                    {p.total_preguntas} pregunta{p.total_preguntas !== 1 ? 's' : ''}
                  </span>
                  <span className="flex items-center gap-1">
                    <Users className="size-3" />
                    {resultadosCount[p.id] ?? '—'} resultado{resultadosCount[p.id] !== 1 ? 's' : ''}
                  </span>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
