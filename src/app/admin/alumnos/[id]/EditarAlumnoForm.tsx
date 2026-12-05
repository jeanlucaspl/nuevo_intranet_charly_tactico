'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { DateInput } from '@/components/DateInput'
import { DniInput } from '@/components/DniInput'
import { toast } from 'sonner'
import { Loader2, X, UserPlus } from 'lucide-react'
import type { Alumno, Apoderado } from '@/lib/types'

type AlumnoCompleto = Alumno & { apoderados?: Apoderado[] }
type ApoForm = { id?: string; nombre: string; dni: string; telefono: string }

export function EditarAlumnoForm({ alumno }: { alumno: AlumnoCompleto }) {
  const router = useRouter()
  const [saving, setSaving] = useState(false)

  const [form, setForm] = useState({
    nombre:            alumno.nombre ?? '',
    apellido:          alumno.apellido ?? '',
    dni:               alumno.dni ?? '',
    email:             alumno.email ?? '',
    telefono:          alumno.telefono ?? '',
    telefono2:         alumno.telefono2 ?? '',
    sexo:              alumno.sexo ?? '',
    fecha_nacimiento:  alumno.fecha_nacimiento ?? '',
    escuela:           alumno.escuela ?? '',
    talla_uniforme:    alumno.talla_uniforme ?? '',
    talla:             alumno.talla?.toString() ?? '',
    peso:              alumno.peso?.toString() ?? '',
    direccion:         alumno.direccion ?? '',
  })

  const [apoderados, setApoderados] = useState<ApoForm[]>(
    alumno.apoderados?.map(a => ({ id: a.id, nombre: a.nombre, dni: a.dni ?? '', telefono: a.telefono ?? '' })) ?? []
  )

  function set(field: string, value: string) {
    setForm(f => ({ ...f, [field]: value }))
  }

  function setApo(i: number, field: keyof ApoForm, value: string) {
    setApoderados(a => a.map((ap, idx) => idx === i ? { ...ap, [field]: value } : ap))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!form.nombre || !form.apellido) { toast.error('Nombre y apellido son obligatorios'); return }
    setSaving(true)

    const body = {
      nombre:           form.nombre,
      apellido:         form.apellido,
      dni:              form.dni || null,
      email:            form.email || null,
      telefono:         form.telefono || null,
      telefono2:        form.telefono2 || null,
      sexo:             form.sexo || null,
      fecha_nacimiento: form.fecha_nacimiento || null,
      escuela:          form.escuela || null,
      talla_uniforme:   form.talla_uniforme || null,
      talla:            form.talla ? parseFloat(form.talla) : null,
      peso:             form.peso  ? parseFloat(form.peso)  : null,
      direccion:        form.direccion || null,
    }

    const res = await fetch(`/api/alumnos/${alumno.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })

    if (!res.ok) { toast.error('Error al guardar'); setSaving(false); return }

    // Sincronizar apoderados
    const sb_res = await fetch(`/api/alumnos/${alumno.id}/apoderados`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(apoderados.filter(a => a.nombre.trim())),
    })
    if (!sb_res.ok) toast.warning('Alumno guardado pero hubo un error con los apoderados')

    toast.success('Alumno actualizado')
    router.push('/admin/alumnos')
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">

      {/* Datos básicos */}
      <div className="bg-white rounded-xl border border-zinc-200 p-6 space-y-4">
        <h2 className="text-sm font-semibold text-zinc-700">Datos básicos</h2>
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label>Apellido <span className="text-red-400">*</span></Label>
            <Input value={form.apellido} onChange={e => set('apellido', e.target.value)} required />
          </div>
          <div className="space-y-1.5">
            <Label>Nombre <span className="text-red-400">*</span></Label>
            <Input value={form.nombre} onChange={e => set('nombre', e.target.value)} required />
          </div>
          <div className="space-y-1.5">
            <Label>DNI</Label>
            <DniInput value={form.dni} onChange={v => set('dni', v)}
              onFound={d => { set('nombre', d.nombres); set('apellido', `${d.apellido_paterno} ${d.apellido_materno}`.trim()) }} />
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
          <div className="space-y-1.5">
            <Label>Dirección</Label>
            <Input value={form.direccion} onChange={e => set('direccion', e.target.value)} />
          </div>
        </div>
      </div>

      {/* Contacto */}
      <div className="bg-white rounded-xl border border-zinc-200 p-6 space-y-4">
        <h2 className="text-sm font-semibold text-zinc-700">Contacto</h2>
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label>Celular</Label>
            <Input value={form.telefono} onChange={e => set('telefono', e.target.value)} placeholder="929 787 678" />
          </div>
          <div className="space-y-1.5">
            <Label>Celular 2</Label>
            <Input value={form.telefono2} onChange={e => set('telefono2', e.target.value)} />
          </div>
          <div className="col-span-2 space-y-1.5">
            <Label>Email</Label>
            <Input type="email" value={form.email} onChange={e => set('email', e.target.value)} />
          </div>
        </div>
      </div>

      {/* Academia */}
      <div className="bg-white rounded-xl border border-zinc-200 p-6 space-y-4">
        <h2 className="text-sm font-semibold text-zinc-700">Academia</h2>
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label>Escuela PNP</Label>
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
                {['XS','S','M','L','XL','XXL'].map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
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

      {/* Apoderados */}
      <div className="bg-white rounded-xl border border-zinc-200 p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-zinc-700">Apoderados</h2>
          <button type="button" onClick={() => setApoderados(a => [...a, { nombre: '', dni: '', telefono: '' }])}
            className="flex items-center gap-1.5 text-xs font-medium text-amber-600 hover:text-amber-500">
            <UserPlus className="size-3.5" /> Agregar
          </button>
        </div>
        {apoderados.length === 0 && <p className="text-sm text-zinc-300 text-center py-3">Sin apoderados</p>}
        <div className="space-y-3">
          {apoderados.map((ap, i) => (
            <div key={i} className="relative bg-zinc-50 rounded-lg p-3 border border-zinc-100">
              <button type="button" onClick={() => setApoderados(a => a.filter((_, idx) => idx !== i))}
                className="absolute top-2.5 right-2.5 p-1 rounded hover:bg-red-100 text-zinc-300 hover:text-red-500">
                <X className="size-3.5" />
              </button>
              <div className="grid grid-cols-3 gap-2 pr-6">
                <div className="col-span-3 space-y-1">
                  <Label className="text-xs">Nombre y apellido</Label>
                  <Input value={ap.nombre} onChange={e => setApo(i, 'nombre', e.target.value)} className="bg-white h-8 text-sm" />
                </div>
                <div className="col-span-2 space-y-1">
                  <Label className="text-xs">DNI apoderado</Label>
                  <DniInput value={ap.dni} onChange={v => setApo(i, 'dni', v)}
                    onFound={d => setApo(i, 'nombre', `${d.nombres} ${d.apellido_paterno} ${d.apellido_materno}`.trim())}
                    className="bg-white h-8 text-sm" />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Celular</Label>
                  <Input value={ap.telefono} onChange={e => setApo(i, 'telefono', e.target.value)} className="bg-white h-8 text-sm" placeholder="929..." />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="flex gap-3">
        <Button type="submit" disabled={saving} className="bg-amber-500 hover:bg-amber-400 text-white font-semibold gap-2">
          {saving && <Loader2 className="size-4 animate-spin" />}
          {saving ? 'Guardando...' : 'Guardar cambios'}
        </Button>
        <Button type="button" variant="outline" onClick={() => router.push('/admin/alumnos')}>Cancelar</Button>
      </div>
    </form>
  )
}
