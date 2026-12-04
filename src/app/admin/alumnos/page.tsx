import Link from 'next/link'
import { UserPlus } from 'lucide-react'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { AlumnosCliente } from './AlumnosCliente'

export default function AlumnosPage() {
  return (
    <div className="p-8 space-y-6 max-w-6xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900">Alumnos</h1>
          <p className="text-sm text-zinc-400 mt-0.5">Gestión de alumnos registrados</p>
        </div>
        <Link
          href="/admin/alumnos/nuevo"
          className={cn(buttonVariants(), 'bg-amber-500 hover:bg-amber-400 text-white font-semibold gap-2')}
        >
          <UserPlus className="size-4" />
          Nuevo alumno
        </Link>
      </div>

      <AlumnosCliente />
    </div>
  )
}
