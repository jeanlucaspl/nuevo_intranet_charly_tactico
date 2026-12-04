'use client'

import { useEffect, useState } from 'react'
import { Search } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { CarnetViewer } from './CarnetViewer'
import type { Alumno, Apoderado } from '@/lib/types'

type AlumnoConApoderados = Alumno & { apoderados?: Apoderado[] }

export default function CarnetsPage() {
  const [alumnos, setAlumnos] = useState<AlumnoConApoderados[]>([])
  const [loading, setLoading] = useState(true)
  const [q, setQ] = useState('')
  const [selected, setSelected] = useState<AlumnoConApoderados | null>(null)

  useEffect(() => {
    const t = setTimeout(async () => {
      setLoading(true)
      const params = new URLSearchParams({ q, activo: 'true' })
      const res = await fetch(`/api/alumnos?${params}`)
      const data = await res.json()
      setAlumnos(Array.isArray(data) ? data : [])
      setLoading(false)
    }, 300)
    return () => clearTimeout(t)
  }, [q])

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-zinc-900">Carnets</h1>
        <p className="text-zinc-500 text-sm mt-1">Generá y descargá los carnets de identificación de cada alumno.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[320px_1fr] gap-6">

        {/* Panel izquierdo — lista de alumnos */}
        <div className="flex flex-col gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-zinc-400" />
            <Input
              placeholder="Buscar alumno..."
              value={q}
              onChange={e => setQ(e.target.value)}
              className="pl-9 bg-white"
            />
          </div>

          <div className="bg-white rounded-xl border border-zinc-200 overflow-hidden max-h-[75vh] overflow-y-auto">
            {loading ? (
              Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="px-4 py-3 border-b border-zinc-100">
                  <Skeleton className="h-10 w-full" />
                </div>
              ))
            ) : alumnos.length === 0 ? (
              <p className="px-4 py-10 text-center text-zinc-400 text-sm">Sin resultados</p>
            ) : (
              alumnos.map(a => (
                <button
                  key={a.id}
                  onClick={() => setSelected(a)}
                  className={`w-full flex items-center gap-3 px-4 py-3 border-b border-zinc-100 text-left transition-colors hover:bg-zinc-50 ${selected?.id === a.id ? 'bg-amber-50 border-l-2 border-l-amber-500' : ''}`}
                >
                  <div className="size-9 rounded-full bg-zinc-100 overflow-hidden shrink-0 flex items-center justify-center">
                    {a.foto_url ? (
                      <img src={a.foto_url} alt="" className="size-full object-cover" />
                    ) : (
                      <span className="text-xs font-semibold text-zinc-400">{a.apellido[0]}{a.nombre[0]}</span>
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-zinc-900 truncate">{a.apellido}, {a.nombre}</p>
                    <p className="text-xs text-zinc-400 truncate">{a.dni ?? 'Sin DNI'} · {a.escuela ?? '—'}</p>
                  </div>
                </button>
              ))
            )}
          </div>

          {!loading && alumnos.length > 0 && (
            <p className="text-xs text-zinc-400 text-right">{alumnos.length} alumno{alumnos.length !== 1 ? 's' : ''}</p>
          )}
        </div>

        {/* Panel derecho — carnet */}
        <div className="flex items-start justify-center">
          {selected ? (
            <CarnetViewer alumno={selected} />
          ) : (
            <div className="flex flex-col items-center justify-center h-64 text-zinc-300 select-none">
              <svg width="64" height="64" fill="none" viewBox="0 0 64 64">
                <rect x="8" y="16" width="48" height="32" rx="4" stroke="currentColor" strokeWidth="2"/>
                <circle cx="22" cy="32" r="6" stroke="currentColor" strokeWidth="2"/>
                <line x1="34" y1="26" x2="52" y2="26" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                <line x1="34" y1="32" x2="52" y2="32" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                <line x1="34" y1="38" x2="44" y2="38" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
              </svg>
              <p className="mt-3 text-sm">Seleccioná un alumno para ver su carnet</p>
            </div>
          )}
        </div>

      </div>
    </div>
  )
}
