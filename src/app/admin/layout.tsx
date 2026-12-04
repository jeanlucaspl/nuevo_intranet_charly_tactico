import { Sidebar } from '@/components/layout/Sidebar'

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen bg-zinc-50">
      {/* Sidebar oculto en móvil — solo visible desde md en adelante */}
      <div className="hidden md:flex md:flex-col md:shrink-0">
        <Sidebar />
      </div>
      <main className="flex-1 overflow-auto min-w-0">
        {children}
      </main>
    </div>
  )
}
