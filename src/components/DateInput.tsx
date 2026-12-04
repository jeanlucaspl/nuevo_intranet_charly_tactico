'use client'

import { useState, useEffect } from 'react'
import { Input } from '@/components/ui/input'

// Convierte ISO (yyyy-mm-dd) → dd/mm/yyyy para mostrar
function isoToDisplay(iso: string): string {
  if (!iso) return ''
  const [y, m, d] = iso.split('-')
  if (!y || !m || !d) return ''
  return `${d}/${m}/${y}`
}

// Convierte dd/mm/yyyy → ISO (yyyy-mm-dd) para almacenar
function displayToIso(display: string): string {
  const match = display.match(/^(\d{2})\/(\d{2})\/(\d{4})$/)
  if (!match) return ''
  return `${match[3]}-${match[2]}-${match[1]}`
}

type Props = {
  value: string          // ISO: yyyy-mm-dd
  onChange: (iso: string) => void
  placeholder?: string
  className?: string
}

export function DateInput({ value, onChange, placeholder = 'dd/mm/yyyy', className }: Props) {
  const [display, setDisplay] = useState(() => isoToDisplay(value))

  // Sincronizar si el valor ISO cambia desde afuera
  useEffect(() => {
    setDisplay(isoToDisplay(value))
  }, [value])

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    let raw = e.target.value.replace(/[^\d/]/g, '')

    // Auto-insertar barras
    if (raw.length === 2 && !raw.includes('/')) raw += '/'
    if (raw.length === 5 && raw.split('/').length === 2) raw += '/'
    raw = raw.slice(0, 10)

    setDisplay(raw)

    // Notificar ISO solo cuando la fecha esté completa y válida
    const iso = displayToIso(raw)
    onChange(iso)
  }

  return (
    <Input
      value={display}
      onChange={handleChange}
      placeholder={placeholder}
      maxLength={10}
      inputMode="numeric"
      className={className}
    />
  )
}
