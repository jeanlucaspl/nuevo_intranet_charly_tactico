'use client'

export function FechaHoy() {
  const hoy = new Date().toLocaleDateString('es-PE', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
  })
  return <p className="text-zinc-400 text-sm capitalize mt-0.5">{hoy}</p>
}
