'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ChevronLeft, CheckCircle, AlertCircle } from 'lucide-react'
import type { Materia } from '@/lib/types'

const LETRAS = ['A', 'B', 'C', 'D', 'E'] as const

interface Props {
  materias: Materia[]
}

type Estado = 'form' | 'exito' | 'error'

export function NuevaPreguntaForm({ materias }: Props) {
  const [estado, setEstado] = useState<Estado>('form')
  const [errorMsg, setErrorMsg] = useState('')
  const [guardando, setGuardando] = useState(false)

  const [materiaId, setMateriaId] = useState('')
  const [subtema, setSubtema] = useState('')
  const [enunciado, setEnunciado] = useState('')
  const [alternativas, setAlternativas] = useState<string[]>(['', '', '', '', ''])
  const [correcta, setCorrecta] = useState<number | null>(null)

  function actualizarAlternativa(idx: number, valor: string) {
    setAlternativas(prev => {
      const next = [...prev]
      next[idx] = valor
      return next
    })
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!enunciado.trim()) return
    if (correcta === null) {
      setErrorMsg('Debes seleccionar la alternativa correcta')
      return
    }
    if (alternativas.some(a => !a.trim())) {
      setErrorMsg('Todas las alternativas son obligatorias')
      return
    }

    setGuardando(true)
    setErrorMsg('')

    try {
      const res = await fetch('/api/banco-preguntas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          materia_id: materiaId || null,
          subtema: subtema.trim(),
          enunciado_texto: enunciado.trim(),
          alternativas: alternativas.map((texto, orden) => ({ texto: texto.trim(), orden })),
          alternativa_correcta: correcta,
        }),
      })

      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error ?? `Error ${res.status}`)
      }

      setEstado('exito')
    } catch (e) {
      setErrorMsg(e instanceof Error ? e.message : 'Error desconocido')
      setEstado('error')
    } finally {
      setGuardando(false)
    }
  }

  function resetForm() {
    setMateriaId('')
    setSubtema('')
    setEnunciado('')
    setAlternativas(['', '', '', '', ''])
    setCorrecta(null)
    setErrorMsg('')
    setEstado('form')
  }

  if (estado === 'exito') {
    return (
      <div className="min-h-screen bg-zinc-950 text-white flex flex-col items-center justify-center px-6">
        <div className="w-full max-w-md text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-green-500/20 mb-5">
            <CheckCircle className="size-8 text-green-400" />
          </div>
          <h2 className="text-xl font-bold mb-2">Pregunta guardada</h2>
          <p className="text-zinc-400 text-sm mb-8">
            La pregunta fue agregada al banco correctamente.
          </p>
          <div className="flex flex-col gap-3">
            <button
              onClick={resetForm}
              className="w-full py-3 rounded-xl bg-amber-500 text-zinc-950 font-bold hover:bg-amber-400 transition-colors"
            >
              Crear otra pregunta
            </button>
            <Link
              href="/admin/banco-preguntas"
              className="w-full py-3 rounded-xl bg-zinc-800 text-white font-semibold text-center border border-zinc-700 hover:bg-zinc-700 transition-colors"
            >
              Ver banco de preguntas
            </Link>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-white">
      {/* Header */}
      <div className="px-6 pt-6 pb-4 border-b border-zinc-800">
        <Link
          href="/admin/banco-preguntas"
          className="inline-flex items-center gap-1 text-sm text-zinc-400 hover:text-white mb-4 transition-colors"
        >
          <ChevronLeft className="size-4" />
          Banco de preguntas
        </Link>
        <h1 className="text-2xl font-bold tracking-tight">Nueva pregunta</h1>
        <p className="text-sm text-zinc-400 mt-0.5">Pregunta de selección múltiple (tipo simple)</p>
      </div>

      <form onSubmit={handleSubmit} className="px-6 py-6 max-w-2xl flex flex-col gap-6">

        {/* Materia + Subtema */}
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1">
            <label className="block text-sm font-medium text-zinc-300 mb-1.5">
              Materia
            </label>
            <select
              value={materiaId}
              onChange={e => setMateriaId(e.target.value)}
              className="w-full h-10 rounded-lg bg-zinc-800 border border-zinc-700 text-white px-3 text-sm focus:outline-none focus:ring-1 focus:ring-amber-500"
            >
              <option value="">Sin materia</option>
              {materias.map(m => (
                <option key={m.id} value={m.id}>{m.nombre}</option>
              ))}
            </select>
          </div>
          <div className="flex-1">
            <label className="block text-sm font-medium text-zinc-300 mb-1.5">
              Subtema <span className="text-zinc-500 font-normal">(opcional)</span>
            </label>
            <input
              type="text"
              value={subtema}
              onChange={e => setSubtema(e.target.value)}
              placeholder="Ej: Fracciones, Sintaxis..."
              className="w-full h-10 rounded-lg bg-zinc-800 border border-zinc-700 text-white px-3 text-sm placeholder:text-zinc-600 focus:outline-none focus:ring-1 focus:ring-amber-500"
            />
          </div>
        </div>

        {/* Enunciado */}
        <div>
          <label className="block text-sm font-medium text-zinc-300 mb-1.5">
            Enunciado <span className="text-red-400">*</span>
          </label>
          <textarea
            value={enunciado}
            onChange={e => setEnunciado(e.target.value)}
            required
            rows={4}
            placeholder="Escribe aquí el texto de la pregunta..."
            className="w-full rounded-lg bg-zinc-800 border border-zinc-700 text-white px-3 py-2.5 text-sm placeholder:text-zinc-600 focus:outline-none focus:ring-1 focus:ring-amber-500 resize-none"
          />
        </div>

        {/* Alternativas */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="block text-sm font-medium text-zinc-300">
              Alternativas <span className="text-red-400">*</span>
            </label>
            <span className="text-xs text-zinc-500">Selecciona la correcta con el radio</span>
          </div>
          <div className="flex flex-col gap-2">
            {LETRAS.map((letra, idx) => {
              const esCorrecta = correcta === idx
              return (
                <div
                  key={idx}
                  className={`flex items-center gap-3 rounded-lg border px-3 py-2.5 transition-colors ${
                    esCorrecta
                      ? 'border-green-500/60 bg-green-500/10'
                      : 'border-zinc-700 bg-zinc-800 hover:border-zinc-600'
                  }`}
                >
                  <input
                    type="radio"
                    name="correcta"
                    value={idx}
                    checked={esCorrecta}
                    onChange={() => setCorrecta(idx)}
                    className="w-4 h-4 accent-green-500 shrink-0"
                  />
                  <span className={`text-sm font-bold w-5 shrink-0 ${esCorrecta ? 'text-green-400' : 'text-zinc-500'}`}>
                    {letra}
                  </span>
                  <input
                    type="text"
                    value={alternativas[idx]}
                    onChange={e => actualizarAlternativa(idx, e.target.value)}
                    required
                    placeholder={`Alternativa ${letra}`}
                    className="flex-1 bg-transparent text-white text-sm placeholder:text-zinc-600 focus:outline-none"
                  />
                </div>
              )
            })}
          </div>
          {correcta === null && (
            <p className="text-xs text-zinc-500 mt-1.5">Selecciona cuál es la respuesta correcta</p>
          )}
          {correcta !== null && (
            <p className="text-xs text-green-400 mt-1.5">
              Respuesta correcta: {LETRAS[correcta]}
            </p>
          )}
        </div>

        {/* Error */}
        {errorMsg && (
          <div className="flex items-center gap-2 text-red-400 text-sm bg-red-900/20 border border-red-800/40 rounded-lg px-4 py-3">
            <AlertCircle className="size-4 shrink-0" />
            {errorMsg}
          </div>
        )}

        {/* Submit */}
        <button
          type="submit"
          disabled={guardando || !enunciado.trim() || correcta === null}
          className="w-full py-3.5 rounded-xl bg-amber-500 text-zinc-950 font-bold text-sm hover:bg-amber-400 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {guardando ? 'Guardando...' : 'Guardar pregunta'}
        </button>
      </form>
    </div>
  )
}
