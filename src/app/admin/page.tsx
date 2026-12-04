import { createServerClient } from '@/lib/supabase-server'
import { Card, CardContent } from '@/components/ui/card'
import { Users, ClipboardCheck, BookOpen, DollarSign, ArrowRight } from 'lucide-react'
import { FechaHoy } from './FechaHoy'

async function getStats() {
  const sb = createServerClient()
  const hoy = new Date().toISOString().split('T')[0]

  const [
    { count: totalAlumnos },
    { count: alumnosActivos },
    { count: totalPracticas },
    { count: asistenciasHoy },
  ] = await Promise.all([
    sb.from('alumnos').select('*', { count: 'exact', head: true }),
    sb.from('alumnos').select('*', { count: 'exact', head: true }).eq('activo', true),
    sb.from('practicas').select('*', { count: 'exact', head: true }),
    sb.from('asistencias').select('*', { count: 'exact', head: true }).gte('hora', hoy),
  ])

  return { totalAlumnos, alumnosActivos, totalPracticas, asistenciasHoy }
}

export default async function DashboardPage() {
  const stats = await getStats()

  const cards = [
    {
      label: 'Alumnos activos',
      value: stats.alumnosActivos ?? 0,
      sub: `${stats.totalAlumnos ?? 0} registrados en total`,
      icon: Users,
      accent: 'bg-blue-50 text-blue-600',
    },
    {
      label: 'Asistencias hoy',
      value: stats.asistenciasHoy ?? 0,
      sub: 'registros del día de hoy',
      icon: ClipboardCheck,
      accent: 'bg-green-50 text-green-600',
    },
    {
      label: 'Exámenes',
      value: stats.totalPracticas ?? 0,
      sub: 'creados en el banco',
      icon: BookOpen,
      accent: 'bg-amber-50 text-amber-600',
    },
  ]

  const accesos = [
    { label: 'Tomar asistencia', href: '/admin/asistencia', icon: ClipboardCheck, desc: 'Registrá presentes con la cámara' },
    { label: 'Nuevo alumno',     href: '/admin/alumnos/nuevo', icon: Users,         desc: 'Inscribí y registrá la cara' },
    { label: 'Nuevo examen',     href: '/admin/examenes/nuevo', icon: BookOpen,     desc: 'Armá una práctica desde el banco' },
    { label: 'Registrar pago',   href: '/admin/pagos',          icon: DollarSign,   desc: 'Anotá un ingreso o cuota' },
  ]

  return (
    <div className="p-10 max-w-5xl space-y-10">

      {/* Encabezado */}
      <div className="space-y-1">
        <h1 className="text-3xl font-bold tracking-tight text-zinc-900">Dashboard</h1>
        <FechaHoy />
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        {cards.map(({ label, value, sub, icon: Icon, accent }) => (
          <Card key={label} className="bg-white border border-zinc-200 shadow-none rounded-xl">
            <CardContent className="p-6 space-y-4">
              <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${accent}`}>
                <Icon className="size-5" />
              </div>
              <div>
                <p className="text-4xl font-bold text-zinc-900 tracking-tight">{value}</p>
                <p className="text-sm font-medium text-zinc-700 mt-1">{label}</p>
                <p className="text-xs text-zinc-400 mt-0.5">{sub}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Accesos rápidos */}
      <div className="space-y-3">
        <h2 className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">Accesos rápidos</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {accesos.map(({ label, href, icon: Icon, desc }) => (
            <a
              key={href}
              href={href}
              className="group flex items-center gap-4 p-5 rounded-xl bg-white border border-zinc-200 hover:border-amber-300 hover:shadow-sm transition-all"
            >
              <div className="w-10 h-10 rounded-lg bg-zinc-100 group-hover:bg-amber-50 flex items-center justify-center transition-colors shrink-0">
                <Icon className="size-5 text-zinc-500 group-hover:text-amber-600 transition-colors" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-zinc-800 group-hover:text-zinc-900">{label}</p>
                <p className="text-xs text-zinc-400 mt-0.5">{desc}</p>
              </div>
              <ArrowRight className="size-4 text-zinc-300 group-hover:text-amber-500 group-hover:translate-x-0.5 transition-all shrink-0" />
            </a>
          ))}
        </div>
      </div>

    </div>
  )
}
