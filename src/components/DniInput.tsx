'use client'

import { useState } from 'react'
import { Input } from '@/components/ui/input'
import { toast } from 'sonner'
import { Search, Loader2, CheckCircle } from 'lucide-react'

type DniData = {
  dni: string
  nombres: string
  apellido_paterno: string
  apellido_materno: string
}

type Props = {
  value: string
  onChange: (dni: string) => void
  onFound: (data: DniData) => void
  placeholder?: string
  className?: string
}

export function DniInput({ value, onChange, onFound, placeholder = '12345678', className }: Props) {
  const [loading, setLoading]   = useState(false)
  const [encontrado, setEncontrado] = useState(false)

  async function buscar() {
    if (!/^\d{8}$/.test(value)) {
      toast.error('El DNI debe tener 8 dígitos')
      return
    }
    setLoading(true)
    setEncontrado(false)
    try {
      const cfUrl = 'https://madera-labrada-dni.jeanlucaspl-2015.workers.dev'
      const res = await fetch(`${cfUrl}?dni=${value}`)
      const data = await res.json()
      if (!res.ok) {
        toast.error(data.error ?? 'DNI no encontrado')
        return
      }
      onFound(data)
      setEncontrado(true)
      toast.success(`DNI encontrado`)
    } catch {
      toast.error('Error al consultar el DNI')
    } finally {
      setLoading(false)
    }
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Enter') { e.preventDefault(); buscar() }
  }

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const v = e.target.value.replace(/\D/g, '').slice(0, 8)
    onChange(v)
    setEncontrado(false)
  }

  return (
    <div className={`relative flex items-center ${className ?? ''}`}>
      <Input
        value={value}
        onChange={handleChange}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        maxLength={8}
        className="pr-9 font-mono"
        inputMode="numeric"
      />
      <button
        type="button"
        onClick={buscar}
        disabled={loading || value.length !== 8}
        className="absolute right-2 text-zinc-400 hover:text-amber-500 disabled:opacity-30 transition-colors"
        title="Consultar DNI en RENIEC"
      >
        {loading    ? <Loader2 className="size-4 animate-spin" />  :
         encontrado ? <CheckCircle className="size-4 text-green-500" /> :
                     <Search className="size-4" />}
      </button>
    </div>
  )
}
