import Link from 'next/link'
import { ChevronLeft } from 'lucide-react'
import { NuevoAlumnoForm } from './NuevoAlumnoForm'
// Sin Button asChild — Base UI no lo soporta

export default function NuevoAlumnoPage() {
  return (
    <div className="p-8 max-w-3xl space-y-6">
      <div>
        <Link
          href="/admin/alumnos"
          className="flex items-center gap-1 text-sm text-zinc-400 hover:text-zinc-700 transition-colors mb-4"
        >
          <ChevronLeft className="size-4" /> Volver a alumnos
        </Link>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900">Nuevo alumno</h1>
        <p className="text-sm text-zinc-400 mt-0.5">
          Completá los datos y registrá la cara para el reconocimiento facial
        </p>
      </div>
      <NuevoAlumnoForm />
    </div>
  )
}
