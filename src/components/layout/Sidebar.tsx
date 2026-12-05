'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { cn } from '@/lib/utils'
import {
  Users,
  ClipboardCheck,
  BookOpen,
  DollarSign,
  LayoutDashboard,
  LogOut,
  GraduationCap,
  IdCard,
  FileText,
} from 'lucide-react'

const NAV = [
  { label: 'Dashboard',       href: '/admin',                   icon: LayoutDashboard },
  { label: 'Alumnos',         href: '/admin/alumnos',           icon: Users },
  { label: 'Asistencia',      href: '/admin/asistencia',        icon: ClipboardCheck },
  { label: 'Exámenes',        href: '/admin/examenes',          icon: BookOpen },
  { label: 'Pruebas Básicas', href: '/admin/pruebas-basicas',   icon: FileText },
  { label: 'Carnets',         href: '/admin/carnets',           icon: IdCard },
  { label: 'Pagos',           href: '/admin/pagos',             icon: DollarSign },
]

export function Sidebar() {
  const pathname = usePathname()
  const router = useRouter()

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST' })
    router.push('/login')
  }

  return (
    <aside className="flex flex-col w-60 min-h-screen bg-white border-r border-zinc-100">

      {/* Logo */}
      <div className="px-6 pt-8 pb-6">
        <div className="flex items-center gap-2.5">
          <div className="bg-amber-500 rounded-lg p-1.5">
            <GraduationCap className="text-white size-4" />
          </div>
          <div className="leading-tight">
            <p className="text-zinc-900 font-semibold text-sm tracking-tight">Charly Táctico</p>
            <p className="text-zinc-400 text-xs">Panel Admin</p>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 space-y-0.5">
        <p className="text-[10px] font-semibold text-zinc-400 uppercase tracking-wider px-3 pb-2">
          Menú
        </p>
        {NAV.map(({ label, href, icon: Icon }) => {
          const active = pathname === href || (href !== '/admin' && pathname.startsWith(href))
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                'flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-all',
                active
                  ? 'bg-amber-50 text-amber-700 font-medium'
                  : 'text-zinc-500 hover:text-zinc-900 hover:bg-zinc-50 font-normal'
              )}
            >
              <Icon className={cn('size-4 shrink-0', active ? 'text-amber-600' : 'text-zinc-400')} />
              {label}
            </Link>
          )
        })}
      </nav>

      {/* Logout */}
      <div className="px-3 py-6">
        <button
          onClick={handleLogout}
          className="flex items-center gap-3 w-full px-3 py-2 rounded-lg text-sm text-zinc-400 hover:text-zinc-700 hover:bg-zinc-50 transition-all"
        >
          <LogOut className="size-4 shrink-0" />
          Cerrar sesión
        </button>
      </div>
    </aside>
  )
}
