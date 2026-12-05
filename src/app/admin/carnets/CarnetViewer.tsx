'use client'

import { useRef, useState } from 'react'
import { Download, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { Alumno, Apoderado } from '@/lib/types'

type AlumnoConApoderados = Alumno & { apoderados?: Apoderado[] }
type Props = { alumno: AlumnoConApoderados }

function formatFecha(iso: string | null) {
  if (!iso) return '—'
  const d = new Date(iso)
  return `${String(d.getUTCDate()).padStart(2,'0')}/${String(d.getUTCMonth()+1).padStart(2,'0')}/${d.getUTCFullYear()}`
}

export function CarnetViewer({ alumno }: Props) {
  const carnetRef = useRef<HTMLDivElement>(null)
  const [downloading, setDownloading] = useState(false)

  async function descargar() {
    if (!carnetRef.current) return
    setDownloading(true)
    try {
      const { toPng } = await import('html-to-image')
      const dataUrl = await toPng(carnetRef.current, {
        pixelRatio: 3,
        backgroundColor: '#ffffff',
      })
      const link = document.createElement('a')
      link.download = `carnet_${alumno.apellido}_${alumno.nombre}.png`.replace(/\s+/g, '_')
      link.href = dataUrl
      link.click()
    } catch (e) {
      console.error('Error generando imagen:', e)
    } finally {
      setDownloading(false)
    }
  }

  const nombreCompleto = `${alumno.apellido}, ${alumno.nombre}`
  const escuelaLabel = alumno.escuela === 'oficiales' ? 'Escuela de Oficiales'
    : alumno.escuela === 'suboficiales' ? 'Escuela de Suboficiales'
    : alumno.escuela ?? '—'

  const cadeteLabel = alumno.sexo === 'F' ? 'CADETA' : 'CADETE'
  const apoderado = alumno.apoderados?.[0] ?? null
  const matricula = `CHT-${new Date(alumno.creado_en).getFullYear()}-${alumno.id.slice(0, 6).toUpperCase()}`

  return (
    <div className="flex flex-col items-center gap-4">

      {/* Carnet CR80: 642×405px */}
      <div
        ref={carnetRef}
        style={{
          width: 642,
          height: 405,
          borderRadius: 10,
          overflow: 'hidden',
          fontFamily: 'Arial, sans-serif',
          position: 'relative',
          boxShadow: '0 6px 28px rgba(0,0,0,0.3)',
          background: '#ffffff',
        }}
      >

        {/* ══ BARRA SUPERIOR ══ */}
        <div style={{
          position: 'absolute', top: 0, left: 0, right: 0, height: 50,
          background: 'linear-gradient(90deg, #071a03 0%, #163d08 50%, #071a03 100%)',
          borderBottom: '3px solid #c8a800',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '0 20px',
          zIndex: 2,
        }}>
          <div>
            <div style={{ color: '#c8a800', fontSize: 9, fontWeight: 700, letterSpacing: 2.5, lineHeight: 1.3 }}>ACADEMIA PRE-CADETES</div>
            <div style={{ color: '#ffffff', fontSize: 13.5, fontWeight: 900, letterSpacing: 2.5, lineHeight: 1.2 }}>CHARLY TÁCTICO TEDAX</div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ color: '#c8a800', fontSize: 10, fontWeight: 700, letterSpacing: 1 }}>TARAPOTO, PERÚ</div>
            <div style={{ color: '#7aaa5a', fontSize: 7.5, letterSpacing: 1 }}>SAN MARTÍN</div>
          </div>
        </div>

        {/* ══ PANEL VERDE IZQUIERDO (foto + marca de agua) ══ */}
        <div style={{
          position: 'absolute', top: 50, left: 0, width: 190, bottom: 34,
          background: 'linear-gradient(155deg, #071a03 0%, #1a5a08 35%, #0e3206 70%, #163a08 100%)',
          overflow: 'hidden',
          zIndex: 1,
        }}>

          {/* Marca de agua "CHARLY TÁCTICO TEDAX" — solo en panel verde */}
          <svg style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}>
            <defs>
              <linearGradient id="wg" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%"   stopColor="#ffffff" stopOpacity="0.08"/>
                <stop offset="45%"  stopColor="#c8e8b0" stopOpacity="0.18"/>
                <stop offset="55%"  stopColor="#ffffff" stopOpacity="0.22"/>
                <stop offset="100%" stopColor="#c8e8b0" stopOpacity="0.07"/>
              </linearGradient>
            </defs>
            <g transform="rotate(-42, 95, 170)" fontFamily="Arial Black, Arial, sans-serif" fontWeight="900" fontSize="9.5" letterSpacing="1.5" fill="url(#wg)">
              <text x="-40" y="50">CHARLY TÁCTICO TEDAX</text>
              <text x="-70" y="94">CHARLY TÁCTICO TEDAX</text>
              <text x="-20" y="138">CHARLY TÁCTICO TEDAX</text>
              <text x="-55" y="182">CHARLY TÁCTICO TEDAX</text>
              <text x="-10" y="226">CHARLY TÁCTICO TEDAX</text>
              <text x="-65" y="270">CHARLY TÁCTICO TEDAX</text>
              <text x="-30" y="314">CHARLY TÁCTICO TEDAX</text>
              <text x="-75" y="358">CHARLY TÁCTICO TEDAX</text>
            </g>
          </svg>

          {/* Foto */}
          <div style={{
            position: 'absolute', top: 18, left: 18, right: 18,
            height: 196,
            borderRadius: 5,
            overflow: 'hidden',
            background: '#0a2204',
            border: '2px solid rgba(200,168,0,0.6)',
            boxShadow: '0 2px 12px rgba(0,0,0,0.5)',
          }}>
            {alumno.foto_url ? (
              <img
                src={alumno.foto_url}
                alt="foto"
                style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center top' }}
                crossOrigin="anonymous"
              />
            ) : (
              <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#5a8a4a', fontSize: 11 }}>
                SIN FOTO
              </div>
            )}
          </div>

          {/* Badge CADETE */}
          <div style={{
            position: 'absolute', top: 226, left: 18, right: 18, height: 24,
            background: 'linear-gradient(90deg, #c8a800 0%, #e0c000 50%, #c8a800 100%)',
            borderRadius: 3,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <span style={{ color: '#071a03', fontSize: 10, fontWeight: 900, letterSpacing: 2 }}>{cadeteLabel}</span>
          </div>

          {/* Matrícula */}
          <div style={{ position: 'absolute', top: 258, left: 0, right: 0, textAlign: 'center' }}>
            <div style={{ color: 'rgba(200,168,0,0.6)', fontSize: 7, letterSpacing: 1, marginBottom: 3 }}>N° MATRÍCULA</div>
            <div style={{ color: '#c8e8a0', fontSize: 9.5, fontWeight: 900, fontFamily: 'monospace', letterSpacing: 1.5 }}>
              {matricula}
            </div>
          </div>

        </div>

        {/* ══ PANEL DERECHO BLANCO (datos) ══ */}
        <div style={{
          position: 'absolute', top: 56, left: 198, right: 14, bottom: 40,
          display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 9,
          zIndex: 1,
        }}>

          {/* Nombre */}
          <div style={{ paddingBottom: 8, borderBottom: '1px solid #e8e8e8' }}>
            <div style={{ color: '#1a5a08', fontSize: 7.5, fontWeight: 700, letterSpacing: 2, marginBottom: 2 }}>APELLIDOS Y NOMBRES</div>
            <div style={{ color: '#111', fontSize: 15, fontWeight: 900, letterSpacing: 0.3, lineHeight: 1.2 }}>
              {nombreCompleto}
            </div>
          </div>

          {/* DNI + Fecha nacimiento */}
          <div style={{ display: 'flex', gap: 20 }}>
            <div>
              <div style={{ color: '#1a5a08', fontSize: 7.5, fontWeight: 700, letterSpacing: 2, marginBottom: 1 }}>DNI</div>
              <div style={{ color: '#111', fontSize: 13, fontWeight: 700, fontFamily: 'monospace', letterSpacing: 2 }}>
                {alumno.dni ?? '— — — — — —'}
              </div>
            </div>
            <div>
              <div style={{ color: '#1a5a08', fontSize: 7.5, fontWeight: 700, letterSpacing: 2, marginBottom: 1 }}>F. NACIMIENTO</div>
              <div style={{ color: '#111', fontSize: 12, fontWeight: 700 }}>
                {formatFecha(alumno.fecha_nacimiento)}
              </div>
            </div>
          </div>

          {/* Postula a */}
          <div>
            <div style={{ color: '#1a5a08', fontSize: 7.5, fontWeight: 700, letterSpacing: 2, marginBottom: 1 }}>POSTULA A</div>
            <div style={{ color: '#222', fontSize: 12, fontWeight: 700 }}>{escuelaLabel}</div>
          </div>

          {/* Fecha de alta */}
          <div>
            <div style={{ color: '#1a5a08', fontSize: 7.5, fontWeight: 700, letterSpacing: 2, marginBottom: 1 }}>FECHA DE ALTA</div>
            <div style={{ color: '#222', fontSize: 12, fontWeight: 700 }}>{formatFecha(alumno.creado_en)}</div>
          </div>

          {/* Separador */}
          <div style={{ height: 1, background: 'linear-gradient(to right, #c8a800, #e8e8e8)' }} />

          {/* Apoderado */}
          <div>
            <div style={{ color: '#1a5a08', fontSize: 7.5, fontWeight: 700, letterSpacing: 2, marginBottom: 2 }}>APODERADO</div>
            {apoderado ? (
              <div>
                <div style={{ color: '#111', fontSize: 12, fontWeight: 700, lineHeight: 1.3 }}>{apoderado.nombre}</div>
                {apoderado.telefono && (
                  <div style={{ color: '#1a5a08', fontSize: 11, fontFamily: 'monospace', letterSpacing: 1, marginTop: 1 }}>
                    {apoderado.telefono}
                  </div>
                )}
              </div>
            ) : (
              <div style={{ color: '#bbb', fontSize: 11 }}>—</div>
            )}
          </div>

        </div>

        {/* ══ BARRA INFERIOR ══ */}
        <div style={{
          position: 'absolute', bottom: 0, left: 0, right: 0, height: 34,
          background: 'linear-gradient(90deg, #071a03 0%, #163d08 50%, #071a03 100%)',
          borderTop: '3px solid #c8a800',
          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
          zIndex: 2,
        }}>
          <span style={{ color: '#c8a800', fontSize: 7, opacity: 0.7 }}>✦</span>
          <span style={{ color: '#c8a800', fontSize: 8.5, fontWeight: 700, letterSpacing: 2.5 }}>
            &ldquo; EL PRIMER ERROR ES EL ÚLTIMO &rdquo;
          </span>
          <span style={{ color: '#c8a800', fontSize: 7, opacity: 0.7 }}>✦</span>
        </div>

      </div>

      {/* Botón descargar */}
      <Button onClick={descargar} disabled={downloading} className="bg-amber-500 hover:bg-amber-400 text-black font-bold gap-2">
        {downloading ? <Loader2 className="size-4 animate-spin" /> : <Download className="size-4" />}
        {downloading ? 'Generando...' : 'Descargar PNG'}
      </Button>
    </div>
  )
}
