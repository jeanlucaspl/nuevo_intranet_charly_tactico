'use client'

import { useState, useRef } from 'react'
import { Printer, RefreshCw, X, Eye, EyeOff, AlertCircle, FileText } from 'lucide-react'
import type { Materia } from '@/lib/types'

const LETRAS = ['A', 'B', 'C', 'D', 'E'] as const
const CANTIDADES = [10, 20, 30, 50] as const

type Alternativa = { id: string; orden: number; texto: string }
type Solucion    = { id: string; alternativa_correcta: number | null }
type Pregunta    = {
  id: string
  numero: number
  enunciado_texto: string
  subtema: string
  alternativas: Alternativa[]
  soluciones: Solucion[]
}

interface Props { materias: Materia[] }

function fmt(iso: string) {
  const [y, m, d] = iso.split('-')
  return `${d}/${m}/${y}`
}

// ── Ficha imprimible ─────────────────────────────────────────────────────────

function FichaImprimible({
  preguntas,
  titulo,
  fecha,
  nombreMateria,
  mostrarClaves,
  onToggleClaves,
  onCerrar,
}: {
  preguntas: Pregunta[]
  titulo: string
  fecha: string
  nombreMateria: string
  mostrarClaves: boolean
  onToggleClaves: () => void
  onCerrar: () => void
}) {
  const mitad = Math.ceil(preguntas.length / 2)
  const izq   = preguntas.slice(0, mitad)
  const der   = preguntas.slice(mitad)

  return (
    <div
      style={{
        position: 'fixed', inset: 0, zIndex: 100,
        background: '#fff', overflowY: 'auto',
      }}
    >
      {/* Print CSS */}
      <style>{`
        @media print {
          .no-print { display: none !important; }
          @page { margin: 12mm 10mm; size: A4; }
        }
      `}</style>

      {/* Barra de control (no imprime) */}
      <div className="no-print sticky top-0 z-10 bg-white border-b border-zinc-200 px-6 py-3 flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-2 text-sm text-zinc-500">
          <FileText className="size-4" />
          <span>{titulo}</span>
          <span className="text-zinc-300">·</span>
          <span>{preguntas.length} preguntas</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={onToggleClaves}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm border border-zinc-200 hover:bg-zinc-50 text-zinc-600"
          >
            {mostrarClaves ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
            {mostrarClaves ? 'Ocultar claves' : 'Mostrar claves'}
          </button>
          <button
            onClick={() => window.print()}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm bg-amber-500 hover:bg-amber-400 text-zinc-900 font-semibold"
          >
            <Printer className="size-3.5" />
            Imprimir
          </button>
          <button
            onClick={onCerrar}
            className="p-1.5 rounded-lg hover:bg-zinc-100 text-zinc-500"
            title="Cerrar"
          >
            <X className="size-4" />
          </button>
        </div>
      </div>

      {/* Contenido imprimible */}
      <div style={{ maxWidth: 740, margin: '0 auto', padding: '24px 24px 32px', fontFamily: 'Arial, sans-serif', fontSize: 10 }}>

        {/* Cabecera */}
        <div style={{ textAlign: 'center', borderBottom: '2px solid #000', paddingBottom: 8, marginBottom: 12 }}>
          <div style={{ fontSize: 9, fontWeight: 700, letterSpacing: 1.5, textTransform: 'uppercase', color: '#333' }}>
            Academia Pre-Cadetes · Charly Táctico Tedax
          </div>
          <div style={{ fontSize: 15, fontWeight: 900, letterSpacing: 1, textTransform: 'uppercase', marginTop: 3 }}>
            {titulo}
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8, fontSize: 9, gap: 20 }}>
            <span>Alumno: {'_'.repeat(44)}</span>
            <span>Fecha: {fmt(fecha)}</span>
            <span>Puntaje: _____ / {preguntas.length}</span>
          </div>
        </div>

        {/* Instrucción */}
        <div style={{ fontSize: 8.5, color: '#555', marginBottom: 10, fontStyle: 'italic' }}>
          Instrucciones: Marque con una (X) la alternativa correcta para cada pregunta.
        </div>

        {/* Preguntas — 2 columnas */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0 24px', alignItems: 'start' }}>
          {/* columna izquierda */}
          <div>
            {izq.map(p => (
              <PreguntaItem key={p.id} pregunta={p} />
            ))}
          </div>
          {/* columna derecha */}
          <div>
            {der.map(p => (
              <PreguntaItem key={p.id} pregunta={p} />
            ))}
          </div>
        </div>

        {/* Claves */}
        {mostrarClaves && (
          <div style={{ marginTop: 16, borderTop: '1px dashed #aaa', paddingTop: 10 }}>
            <div style={{ fontSize: 8.5, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 6, color: '#444' }}>
              Clave de respuestas
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px 16px' }}>
              {preguntas.map(p => {
                const sol = p.soluciones?.[0]
                const letra = sol?.alternativa_correcta !== null && sol?.alternativa_correcta !== undefined
                  ? LETRAS[sol.alternativa_correcta]
                  : '?'
                return (
                  <span key={p.id} style={{ fontSize: 9, fontFamily: 'monospace', fontWeight: 700 }}>
                    {p.numero}.{letra}
                  </span>
                )
              })}
            </div>
          </div>
        )}

        {/* Pie */}
        <div style={{ marginTop: 24, borderTop: '1px solid #ddd', paddingTop: 8, textAlign: 'center', fontSize: 8, color: '#999' }}>
          Charly Táctico Tedax · Tarapoto, Perú
        </div>
      </div>
    </div>
  )
}

function PreguntaItem({ pregunta: p }: { pregunta: Pregunta }) {
  return (
    <div style={{ marginBottom: 9, pageBreakInside: 'avoid' }}>
      <div style={{ fontWeight: 700, fontSize: 9.5, lineHeight: 1.35 }}>
        <span style={{ marginRight: 3 }}>{p.numero}.</span>
        {p.enunciado_texto}
      </div>
      <div style={{ paddingLeft: 10, marginTop: 2 }}>
        {p.alternativas.map(alt => (
          <div key={alt.id} style={{ display: 'flex', gap: 4, lineHeight: 1.3, fontSize: 9 }}>
            <span style={{ fontWeight: 600, minWidth: 14 }}>{LETRAS[alt.orden]})</span>
            <span>{alt.texto}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

// ── Componente principal ─────────────────────────────────────────────────────

export function PruebasBasicasCliente({ materias }: Props) {
  const [materiaId, setMateriaId]       = useState('')
  const [cantidad, setCantidad]         = useState<typeof CANTIDADES[number]>(20)
  const [titulo, setTitulo]             = useState('')
  const [fecha, setFecha]               = useState(() => new Date().toISOString().slice(0, 10))
  const [cargando, setCargando]         = useState(false)
  const [error, setError]               = useState<string | null>(null)
  const [preguntas, setPreguntas]       = useState<Pregunta[] | null>(null)
  const [mostrarClaves, setMostrarClaves] = useState(false)

  const materiaSeleccionada = materias.find(m => m.id === materiaId)

  async function generar() {
    if (!materiaId) return
    setCargando(true)
    setError(null)
    try {
      const res = await fetch(`/api/pruebas-basicas?materia_id=${materiaId}&cantidad=${cantidad}`)
      const data = await res.json()
      if (!res.ok) { setError(data.error ?? 'Error al generar'); return }
      if (data.preguntas.length === 0) {
        setError('No hay preguntas en el banco para esta materia. Agregá preguntas primero.')
        return
      }
      if (data.preguntas.length < cantidad) {
        setError(`Solo hay ${data.total_disponibles} pregunta(s) disponibles. Se generó la ficha con todas.`)
      }
      setPreguntas(data.preguntas)
    } finally {
      setCargando(false)
    }
  }

  const tituloFinal = titulo.trim() || (materiaSeleccionada ? `Prueba de ${materiaSeleccionada.nombre}` : 'Prueba')

  return (
    <div className="min-h-screen bg-zinc-950 text-white">
      {/* Ficha overlay */}
      {preguntas && (
        <FichaImprimible
          preguntas={preguntas}
          titulo={tituloFinal}
          fecha={fecha}
          nombreMateria={materiaSeleccionada?.nombre ?? ''}
          mostrarClaves={mostrarClaves}
          onToggleClaves={() => setMostrarClaves(v => !v)}
          onCerrar={() => { setPreguntas(null); setMostrarClaves(false) }}
        />
      )}

      {/* Header */}
      <div className="px-6 pt-8 pb-6 border-b border-zinc-800">
        <h1 className="text-2xl font-bold tracking-tight">Pruebas Básicas</h1>
        <p className="text-sm text-zinc-400 mt-1">Genera una ficha imprimible con preguntas aleatorias del banco</p>
      </div>

      <div className="max-w-2xl mx-auto px-6 py-8 space-y-8">

        {/* Materia */}
        <div>
          <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-3">
            Materia
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {materias.map(m => (
              <button
                key={m.id}
                onClick={() => { setMateriaId(m.id); setError(null) }}
                className={`px-3 py-2.5 rounded-xl text-sm font-medium text-left transition-all border ${
                  materiaId === m.id
                    ? 'bg-amber-500 text-zinc-950 border-amber-500 font-semibold'
                    : 'bg-zinc-900 text-zinc-300 border-zinc-800 hover:border-zinc-600 hover:text-white'
                }`}
              >
                {m.nombre}
              </button>
            ))}
          </div>
          {materias.length === 0 && (
            <p className="text-sm text-zinc-500 mt-2">No hay materias académicas activas.</p>
          )}
        </div>

        {/* Cantidad */}
        <div>
          <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-3">
            Cantidad de preguntas
          </label>
          <div className="flex gap-2">
            {CANTIDADES.map(c => (
              <button
                key={c}
                onClick={() => setCantidad(c)}
                className={`px-5 py-2 rounded-xl text-sm font-semibold transition-all border ${
                  cantidad === c
                    ? 'bg-amber-500 text-zinc-950 border-amber-500'
                    : 'bg-zinc-900 text-zinc-300 border-zinc-800 hover:border-zinc-600 hover:text-white'
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>

        {/* Fecha */}
        <div>
          <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-3">
            Fecha del examen
          </label>
          <input
            type="date"
            value={fecha}
            onChange={e => setFecha(e.target.value)}
            className="bg-zinc-900 border border-zinc-700 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-amber-500 w-full max-w-xs [color-scheme:dark]"
          />
        </div>

        {/* Título personalizado */}
        <div>
          <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-3">
            Título personalizado <span className="text-zinc-600 normal-case font-normal">(opcional)</span>
          </label>
          <input
            type="text"
            value={titulo}
            onChange={e => setTitulo(e.target.value)}
            placeholder={materiaSeleccionada ? `Prueba de ${materiaSeleccionada.nombre}` : 'Título de la prueba...'}
            className="bg-zinc-900 border border-zinc-700 rounded-xl px-4 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-amber-500 w-full"
          />
        </div>

        {/* Error */}
        {error && (
          <div className="flex items-start gap-2 bg-red-900/20 border border-red-700/40 rounded-xl px-4 py-3 text-sm text-red-400">
            <AlertCircle className="size-4 mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Botón */}
        <div className="flex gap-3 pt-2">
          <button
            onClick={generar}
            disabled={!materiaId || cargando}
            className="flex items-center gap-2 px-6 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-bold text-sm disabled:opacity-40 transition-all active:scale-95"
          >
            {cargando
              ? <><RefreshCw className="size-4 animate-spin" /> Generando...</>
              : <><Printer className="size-4" /> Generar ficha</>
            }
          </button>
        </div>

        {/* Info */}
        <p className="text-xs text-zinc-600 pb-4">
          Las preguntas se seleccionan aleatoriamente del banco. Cada vez que generes se obtiene una combinación diferente.
        </p>

      </div>
    </div>
  )
}
