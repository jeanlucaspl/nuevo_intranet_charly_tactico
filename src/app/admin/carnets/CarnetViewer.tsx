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

      {/* Carnet — CR80: 85.6×54mm → 642×405px */}
      <div
        ref={carnetRef}
        style={{
          width: 642,
          height: 405,
          borderRadius: 8,
          overflow: 'hidden',
          fontFamily: 'Arial, sans-serif',
          position: 'relative',
          boxShadow: '0 4px 24px rgba(0,0,0,0.25)',
          background: '#ffffff',
          border: '1px solid #ccc',
        }}
      >

        {/* ── Marca de agua cromada diagonal ── */}
        <svg style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}>
          <defs>
            {/* Gradiente cromado: simula reflejo metálico */}
            <linearGradient id="chrome1" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%"   stopColor="#b8d4b0" stopOpacity="0.55"/>
              <stop offset="30%"  stopColor="#4a8a40" stopOpacity="0.30"/>
              <stop offset="50%"  stopColor="#d4edd0" stopOpacity="0.60"/>
              <stop offset="70%"  stopColor="#3a7a30" stopOpacity="0.28"/>
              <stop offset="100%" stopColor="#a0c89a" stopOpacity="0.50"/>
            </linearGradient>
            <linearGradient id="chrome2" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%"   stopColor="#8ab888" stopOpacity="0.40"/>
              <stop offset="40%"  stopColor="#e0f4dc" stopOpacity="0.65"/>
              <stop offset="60%"  stopColor="#2a6a28" stopOpacity="0.22"/>
              <stop offset="100%" stopColor="#c0dcc0" stopOpacity="0.45"/>
            </linearGradient>
          </defs>

          {/* Texto diagonal repetido — efecto marca de agua cromada */}
          <g transform="rotate(-32, 321, 202)" fontFamily="Arial Black, Arial, sans-serif" fontWeight="900" fontSize="22" letterSpacing="3">
            <text x="-80"  y="80"  fill="url(#chrome1)">CHARLY TÁCTICO TEDAX</text>
            <text x="-140" y="130" fill="url(#chrome2)">CHARLY TÁCTICO TEDAX</text>
            <text x="-20"  y="180" fill="url(#chrome1)">CHARLY TÁCTICO TEDAX</text>
            <text x="-100" y="230" fill="url(#chrome2)">CHARLY TÁCTICO TEDAX</text>
            <text x="-40"  y="280" fill="url(#chrome1)">CHARLY TÁCTICO TEDAX</text>
            <text x="-120" y="330" fill="url(#chrome2)">CHARLY TÁCTICO TEDAX</text>
            <text x="-10"  y="380" fill="url(#chrome1)">CHARLY TÁCTICO TEDAX</text>
            <text x="-90"  y="430" fill="url(#chrome2)">CHARLY TÁCTICO TEDAX</text>
          </g>
        </svg>

        {/* ── Adornos esquinas (zona blanca) ── */}
        <svg style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}>
          <line x1="10" y1="55"  x2="10"  y2="20"  stroke="#1a5c0a" strokeWidth="2"/>
          <line x1="10" y1="20"  x2="42"  y2="20"  stroke="#1a5c0a" strokeWidth="2"/>
          <line x1="632" y1="55" x2="632" y2="20"  stroke="#1a5c0a" strokeWidth="2"/>
          <line x1="632" y1="20" x2="600" y2="20"  stroke="#1a5c0a" strokeWidth="2"/>
          <line x1="10" y1="348" x2="10"  y2="383" stroke="#1a5c0a" strokeWidth="2"/>
          <line x1="10" y1="383" x2="42"  y2="383" stroke="#1a5c0a" strokeWidth="2"/>
          <line x1="632" y1="348" x2="632" y2="383" stroke="#1a5c0a" strokeWidth="2"/>
          <line x1="632" y1="383" x2="600" y2="383" stroke="#1a5c0a" strokeWidth="2"/>
        </svg>

        {/* ── Barra superior ── */}
        <div style={{
          position: 'absolute', top: 0, left: 0, right: 0, height: 52,
          background: 'linear-gradient(90deg, #0f2d06 0%, #1a4a0a 60%, #0f2d06 100%)',
          borderBottom: '3px solid #c8a800',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '0 18px',
        }}>
          <div>
            <div style={{ color: '#c8a800', fontSize: 10, fontWeight: 700, letterSpacing: 2.5, lineHeight: 1.3 }}>
              ACADEMIA PRE-CADETES
            </div>
            <div style={{ color: '#ffffff', fontSize: 13, fontWeight: 900, letterSpacing: 2.5, lineHeight: 1.2 }}>
              CHARLY TÁCTICO TEDAX
            </div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ color: '#c8a800', fontSize: 10, fontWeight: 700, letterSpacing: 1 }}>TARAPOTO, PERÚ</div>
            <div style={{ color: '#a0c080', fontSize: 8, letterSpacing: 1 }}>SAN MARTÍN</div>
          </div>
        </div>

        {/* ── Foto ── */}
        <div style={{
          position: 'absolute', top: 68, left: 18,
          width: 150, height: 192,
          border: '2px solid #1a5c0a',
          borderRadius: 4,
          overflow: 'hidden',
          background: '#e8e8e8',
          boxShadow: '0 0 0 3px #c8a800',
        }}>
          {alumno.foto_url ? (
            <img
              src={alumno.foto_url}
              alt="foto"
              style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center top' }}
              crossOrigin="anonymous"
            />
          ) : (
            <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#888', fontSize: 11 }}>
              SIN FOTO
            </div>
          )}
        </div>

        {/* Badge CADETE bajo la foto */}
        <div style={{
          position: 'absolute', top: 272, left: 18, width: 150, height: 22,
          background: '#1a4a0a',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          borderRadius: '0 0 4px 4px',
        }}>
          <span style={{ color: '#c8a800', fontSize: 10, fontWeight: 900, letterSpacing: 1.5 }}>{cadeteLabel}</span>
        </div>

        {/* Matrícula bajo el badge */}
        <div style={{ position: 'absolute', top: 300, left: 18, width: 150, textAlign: 'center' }}>
          <div style={{ color: '#888', fontSize: 7, letterSpacing: 1, marginBottom: 2 }}>N° MATRÍCULA</div>
          <div style={{ color: '#1a4a0a', fontSize: 9, fontWeight: 900, fontFamily: 'monospace', letterSpacing: 1 }}>
            {matricula}
          </div>
        </div>

        {/* Línea vertical separadora */}
        <div style={{
          position: 'absolute', top: 60, left: 185, width: 1, bottom: 42,
          background: 'linear-gradient(to bottom, #c8a800, #1a5c0a66, #c8a800)',
        }} />

        {/* ── Datos derecha ── */}
        <div style={{ position: 'absolute', top: 60, left: 196, right: 14, bottom: 42 }}>

          {/* Nombre */}
          <div style={{ marginBottom: 9, paddingBottom: 7, borderBottom: '1px solid #e0e0e0' }}>
            <div style={{ color: '#1a5c0a', fontSize: 7.5, fontWeight: 700, letterSpacing: 2, marginBottom: 2 }}>
              APELLIDOS Y NOMBRES
            </div>
            <div style={{ color: '#111', fontSize: 15, fontWeight: 900, letterSpacing: 0.3, lineHeight: 1.2 }}>
              {nombreCompleto}
            </div>
          </div>

          {/* DNI + Fecha nacimiento */}
          <div style={{ display: 'flex', gap: 18, marginBottom: 8 }}>
            <div>
              <div style={{ color: '#1a5c0a', fontSize: 7.5, fontWeight: 700, letterSpacing: 2, marginBottom: 1 }}>DNI</div>
              <div style={{ color: '#111', fontSize: 13, fontWeight: 700, fontFamily: 'monospace', letterSpacing: 2 }}>
                {alumno.dni ?? '— — — — — —'}
              </div>
            </div>
            <div>
              <div style={{ color: '#1a5c0a', fontSize: 7.5, fontWeight: 700, letterSpacing: 2, marginBottom: 1 }}>F. NACIMIENTO</div>
              <div style={{ color: '#111', fontSize: 12, fontWeight: 700 }}>
                {formatFecha(alumno.fecha_nacimiento)}
              </div>
            </div>
          </div>

          {/* Postula a */}
          <div style={{ marginBottom: 8 }}>
            <div style={{ color: '#1a5c0a', fontSize: 7.5, fontWeight: 700, letterSpacing: 2, marginBottom: 1 }}>POSTULA A</div>
            <div style={{ color: '#222', fontSize: 11.5, fontWeight: 700 }}>{escuelaLabel}</div>
          </div>

          {/* Fecha de alta */}
          <div style={{ marginBottom: 8 }}>
            <div style={{ color: '#1a5c0a', fontSize: 7.5, fontWeight: 700, letterSpacing: 2, marginBottom: 1 }}>FECHA DE ALTA</div>
            <div style={{ color: '#222', fontSize: 11.5, fontWeight: 700 }}>{formatFecha(alumno.creado_en)}</div>
          </div>

          {/* Separador */}
          <div style={{ width: '100%', height: 1, background: '#e0e0e0', marginBottom: 8 }} />

          {/* Apoderado */}
          <div>
            <div style={{ color: '#1a5c0a', fontSize: 7.5, fontWeight: 700, letterSpacing: 2, marginBottom: 2 }}>APODERADO</div>
            {apoderado ? (
              <div>
                <div style={{ color: '#111', fontSize: 11.5, fontWeight: 700, lineHeight: 1.3 }}>{apoderado.nombre}</div>
                {apoderado.telefono && (
                  <div style={{ color: '#1a5c0a', fontSize: 11, fontFamily: 'monospace', letterSpacing: 1, marginTop: 1 }}>
                    {apoderado.telefono}
                  </div>
                )}
              </div>
            ) : (
              <div style={{ color: '#aaa', fontSize: 11 }}>—</div>
            )}
          </div>

        </div>

        {/* ── Barra inferior ── */}
        <div style={{
          position: 'absolute', bottom: 0, left: 0, right: 0, height: 36,
          background: 'linear-gradient(90deg, #0f2d06 0%, #1a4a0a 60%, #0f2d06 100%)',
          borderTop: '3px solid #c8a800',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          gap: 8,
        }}>
          <span style={{ color: '#c8a800', fontSize: 8, opacity: 0.6 }}>✦</span>
          <span style={{ color: '#c8a800', fontSize: 9, fontWeight: 700, letterSpacing: 2.5 }}>
            &ldquo; EL PRIMER ERROR ES EL ÚLTIMO &rdquo;
          </span>
          <span style={{ color: '#c8a800', fontSize: 8, opacity: 0.6 }}>✦</span>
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
