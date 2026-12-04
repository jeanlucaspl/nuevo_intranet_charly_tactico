'use client'

import { useEffect, useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { Search, UserCheck, UserX, Pencil, Trash2, Brain, PowerOff } from 'lucide-react'
import { toast } from 'sonner'
import type { Alumno, Apoderado } from '@/lib/types'

type AlumnoConApoderados = Alumno & { apoderados?: Apoderado[] }

export function AlumnosCliente() {
  const router = useRouter()
  const [alumnos, setAlumnos]   = useState<AlumnoConApoderados[]>([])
  const [loading, setLoading]   = useState(true)
  const [q, setQ]               = useState('')
  const [activo, setActivo]     = useState('true')

  const fetchAlumnos = useCallback(async () => {
    setLoading(true)
    const params = new URLSearchParams({ q, activo })
    const res = await fetch(`/api/alumnos?${params}`)
    const data = await res.json()
    setAlumnos(Array.isArray(data) ? data : [])
    setLoading(false)
  }, [q, activo])

  useEffect(() => {
    const t = setTimeout(fetchAlumnos, 300)
    return () => clearTimeout(t)
  }, [fetchAlumnos])

  async function handleDesactivar(id: string, nombre: string) {
    if (!confirm(`¿Desactivar a ${nombre}?`)) return
    const res = await fetch(`/api/alumnos/${id}`, { method: 'DELETE' })
    if (res.ok) { toast.success(`${nombre} desactivado`); fetchAlumnos() }
    else toast.error('Error al desactivar')
  }

  async function handleEliminar(id: string, nombre: string) {
    if (!confirm(`¿Eliminar a ${nombre} definitivamente? Esta acción no se puede deshacer.`)) return
    const res = await fetch(`/api/alumnos/${id}?hard=true`, { method: 'DELETE' })
    if (res.ok) { toast.success(`${nombre} eliminado`); fetchAlumnos() }
    else toast.error('Error al eliminar')
  }

  return (
    <div className="space-y-4">
      {/* Filtros */}
      <div className="flex gap-3 flex-wrap">
        <div className="relative flex-1 min-w-56">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-zinc-400" />
          <Input
            placeholder="Buscar por nombre, apellido o DNI..."
            value={q}
            onChange={e => setQ(e.target.value)}
            className="pl-9 bg-white"
          />
        </div>
        <Select value={activo} onValueChange={v => setActivo(v ?? 'true')}>
          <SelectTrigger className="w-32 bg-white">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="true">Activos</SelectItem>
            <SelectItem value="false">Inactivos</SelectItem>
            <SelectItem value="todos">Todos</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Tabla */}
      <div className="bg-white rounded-xl border border-zinc-200 overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-zinc-100 bg-zinc-50">
              <th className="text-left px-4 py-3 text-xs font-semibold text-zinc-500 uppercase tracking-wide">Alumno</th>
              <th className="text-left px-4 py-3 text-xs font-semibold text-zinc-500 uppercase tracking-wide">DNI</th>
              <th className="text-left px-4 py-3 text-xs font-semibold text-zinc-500 uppercase tracking-wide">Celular</th>
              <th className="text-left px-4 py-3 text-xs font-semibold text-zinc-500 uppercase tracking-wide">Talla/Peso</th>
              <th className="text-left px-4 py-3 text-xs font-semibold text-zinc-500 uppercase tracking-wide">Uniforme</th>
              <th className="text-left px-4 py-3 text-xs font-semibold text-zinc-500 uppercase tracking-wide">Apoderados</th>
              <th className="text-left px-4 py-3 text-xs font-semibold text-zinc-500 uppercase tracking-wide">Cara</th>
              <th className="text-left px-4 py-3 text-xs font-semibold text-zinc-500 uppercase tracking-wide">Estado</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {loading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <tr key={i}>
                  <td className="px-4 py-3" colSpan={9}>
                    <Skeleton className="h-8 w-full" />
                  </td>
                </tr>
              ))
            ) : alumnos.length === 0 ? (
              <tr>
                <td colSpan={9} className="px-4 py-12 text-center text-zinc-400 text-sm">
                  No se encontraron alumnos
                </td>
              </tr>
            ) : (
              alumnos.map(a => (
                <tr key={a.id} className="hover:bg-zinc-50 transition-colors">
                  {/* Foto + nombre */}
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="size-9 rounded-full bg-zinc-100 overflow-hidden shrink-0 flex items-center justify-center">
                        {a.foto_url ? (
                          <img src={a.foto_url} alt="" className="size-full object-cover" />
                        ) : (
                          <span className="text-sm font-semibold text-zinc-400">
                            {a.apellido[0]}{a.nombre[0]}
                          </span>
                        )}
                      </div>
                      <div>
                        <p className="font-medium text-zinc-900">{a.apellido}, {a.nombre}</p>
                        {a.escuela && <p className="text-xs text-zinc-400">{a.escuela}</p>}
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-zinc-600 font-mono text-xs">{a.dni ?? '—'}</td>
                  <td className="px-4 py-3 text-zinc-600 text-sm">{a.telefono ?? '—'}</td>
                  <td className="px-4 py-3 text-zinc-600 text-sm">
                    {a.talla || a.peso
                      ? <span>{a.talla ? `${a.talla}cm` : '—'} / {a.peso ? `${a.peso}kg` : '—'}</span>
                      : '—'}
                  </td>
                  <td className="px-4 py-3">
                    {a.talla_uniforme
                      ? <Badge variant="outline" className="text-xs font-normal">{a.talla_uniforme}</Badge>
                      : <span className="text-zinc-300 text-xs">—</span>}
                  </td>
                  <td className="px-4 py-3">
                    {a.apoderados && a.apoderados.length > 0 ? (
                      <div className="space-y-0.5">
                        {a.apoderados.map(ap => (
                          <div key={ap.id} className="text-xs">
                            <span className="text-zinc-700 font-medium">{ap.nombre}</span>
                            {ap.telefono && <span className="text-zinc-400 ml-1">{ap.telefono}</span>}
                          </div>
                        ))}
                      </div>
                    ) : <span className="text-zinc-300 text-xs">—</span>}
                  </td>
                  {/* Indicador cara registrada */}
                  <td className="px-4 py-3">
                    {(a as any).face_embedding ? (
                      <div className="flex items-center gap-1 text-green-600">
                        <Brain className="size-3.5" />
                        <span className="text-xs">OK</span>
                      </div>
                    ) : (
                      <span className="text-xs text-zinc-300">Sin cara</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    {a.activo ? (
                      <div className="flex items-center gap-1 text-green-600">
                        <UserCheck className="size-3.5" />
                        <span className="text-xs">Activo</span>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1 text-zinc-400">
                        <UserX className="size-3.5" />
                        <span className="text-xs">Baja</span>
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1 justify-end">
                      <button
                        onClick={() => router.push(`/admin/alumnos/${a.id}`)}
                        className="p-1.5 rounded hover:bg-zinc-100 text-zinc-400 hover:text-zinc-700 transition-colors"
                        title="Editar"
                      >
                        <Pencil className="size-3.5" />
                      </button>
                      {a.activo && (
                        <button
                          onClick={() => handleDesactivar(a.id, `${a.nombre} ${a.apellido}`)}
                          className="p-1.5 rounded hover:bg-amber-50 text-zinc-400 hover:text-amber-500 transition-colors"
                          title="Desactivar"
                        >
                          <PowerOff className="size-3.5" />
                        </button>
                      )}
                      <button
                        onClick={() => handleEliminar(a.id, `${a.nombre} ${a.apellido}`)}
                        className="p-1.5 rounded hover:bg-red-50 text-zinc-400 hover:text-red-500 transition-colors"
                        title="Eliminar definitivamente"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        {/* Footer contador */}
        {!loading && alumnos.length > 0 && (
          <div className="px-4 py-2.5 border-t border-zinc-100 bg-zinc-50">
            <p className="text-xs text-zinc-400">{alumnos.length} alumno{alumnos.length !== 1 ? 's' : ''}</p>
          </div>
        )}
      </div>
    </div>
  )
}
