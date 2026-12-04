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
    const html2canvas = (await import('html2canvas')).default
    const canvas = await html2canvas(carnetRef.current, {
      scale: 3,
      useCORS: true,
      backgroundColor: null,
    })
    const link = document.createElement('a')
    link.download = `carnet_${alumno.apellido}_${alumno.nombre}.png`.replace(/\s+/g, '_')
    link.href = canvas.toDataURL('image/png')
    link.click()
    setDownloading(false)
  }

  const nombreCompleto = `${alumno.apellido}, ${alumno.nombre}`
  const escuelaLabel = alumno.escuela === 'oficiales' ? 'Escuela de Oficiales PNP'
    : alumno.escuela === 'suboficiales' ? 'Escuela de Suboficiales PNP'
    : alumno.escuela ?? 'Postulante PNP'

  const cadeteLabel = alumno.sexo === 'F' ? 'CADETA' : 'CADETE'

  const apoderado = alumno.apoderados?.[0] ?? null
  const matricula = `CHT-${new Date(alumno.creado_en).getFullYear()}-${alumno.id.slice(0, 6).toUpperCase()}`

  return (
    <div className="flex flex-col items-center gap-4">

      {/* Carnet — proporción CR80: 85.6×54mm → 642×405px en pantalla */}
      <div
        ref={carnetRef}
        style={{
          width: 642,
          height: 405,
          borderRadius: 10,
          overflow: 'hidden',
          fontFamily: '"Arial Black", Arial, sans-serif',
          position: 'relative',
          boxShadow: '0 8px 32px rgba(0,0,0,0.5)',
          background: 'linear-gradient(145deg, #1a2d0a 0%, #243b10 60%, #1a2d0a 100%)',
        }}
      >
        {/* Patrón hexagonal de fondo */}
        <svg style={{ position: 'absolute', inset: 0, opacity: 0.07 }} width="642" height="405">
          <defs>
            <pattern id="hex" x="0" y="0" width="40" height="46" patternUnits="userSpaceOnUse">
              <polygon points="20,2 38,13 38,33 20,44 2,33 2,13" fill="none" stroke="#c8a800" strokeWidth="1"/>
            </pattern>
          </defs>
          <rect width="642" height="405" fill="url(#hex)"/>
        </svg>

        {/* Barra superior negra */}
        <div style={{
          position: 'absolute', top: 0, left: 0, right: 0, height: 50,
          background: '#0a0f04',
          borderBottom: '3px solid #c8a800',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '0 20px',
        }}>
          <div>
            <div style={{ color: '#c8a800', fontSize: 10, fontWeight: 900, letterSpacing: 2, lineHeight: 1.2 }}>ACADEMIA PRE-CADETES</div>
            <div style={{ color: '#ffffff', fontSize: 13, fontWeight: 900, letterSpacing: 3, lineHeight: 1.2 }}>CHARLY TÁCTICO</div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ color: '#c8a800', fontSize: 10, fontWeight: 700, letterSpacing: 1 }}>TARAPOTO, PERÚ</div>
            <div style={{ color: '#5a7a3a', fontSize: 8, letterSpacing: 1 }}>SAN MARTÍN</div>
          </div>
        </div>

        {/* Líneas decorativas diagonales */}
        <svg style={{ position: 'absolute', top: 50, left: 0, opacity: 0.15 }} width="642" height="355">
          {[0,1,2,3,4].map(i => (
            <line key={i} x1={-50 + i*180} y1="0" x2={150 + i*180} y2="355" stroke="#c8a800" strokeWidth="12"/>
          ))}
        </svg>

        {/* Foto del alumno */}
        <div style={{
          position: 'absolute', top: 68, left: 20,
          width: 152, height: 192,
          border: '3px solid #c8a800',
          borderRadius: 4,
          overflow: 'hidden',
          background: '#0a0f04',
          boxShadow: '0 0 0 1px #0a0f04, 0 0 0 4px #c8a800',
        }}>
          {alumno.foto_url ? (
            <img
              src={alumno.foto_url}
              alt="foto"
              style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center top' }}
              crossOrigin="anonymous"
            />
          ) : (
            <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#c8a800', fontSize: 11 }}>
              SIN FOTO
            </div>
          )}
        </div>

        {/* Badge CADETE/CADETA debajo de la foto */}
        <div style={{
          position: 'absolute', top: 272, left: 20, width: 152, height: 24,
          background: '#c8a800',
          borderRadius: '0 0 4px 4px',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <span style={{ color: '#0a0f04', fontSize: 10, fontWeight: 900, letterSpacing: 1 }}>
            {cadeteLabel}
          </span>
        </div>

        {/* N° de matrícula debajo del badge */}
        <div style={{ position: 'absolute', top: 302, left: 20, width: 152, textAlign: 'center' }}>
          <div style={{ color: '#5a7a3a', fontSize: 7, letterSpacing: 1, marginBottom: 2 }}>N° MATRÍCULA</div>
          <div style={{ color: '#c8a800', fontSize: 9, fontWeight: 900, fontFamily: 'monospace', letterSpacing: 1 }}>
            {matricula}
          </div>
        </div>

        {/* Datos del alumno — derecha */}
        <div style={{ position: 'absolute', top: 60, left: 196, right: 16, bottom: 44 }}>

          {/* Nombre */}
          <div style={{ marginBottom: 10 }}>
            <div style={{ color: '#c8a800', fontSize: 8, letterSpacing: 2, marginBottom: 1 }}>APELLIDOS Y NOMBRES</div>
            <div style={{ color: '#ffffff', fontSize: 15, fontWeight: 900, letterSpacing: 0.5, lineHeight: 1.2, textShadow: '0 1px 3px rgba(0,0,0,0.8)' }}>
              {nombreCompleto}
            </div>
          </div>

          {/* DNI + Fecha nacimiento */}
          <div style={{ display: 'flex', gap: 20, marginBottom: 10 }}>
            <div>
              <div style={{ color: '#c8a800', fontSize: 8, letterSpacing: 2, marginBottom: 1 }}>DNI</div>
              <div style={{ color: '#ffffff', fontSize: 13, fontWeight: 700, fontFamily: 'monospace', letterSpacing: 2 }}>
                {alumno.dni ?? '— — — — — — — —'}
              </div>
            </div>
            <div>
              <div style={{ color: '#c8a800', fontSize: 8, letterSpacing: 2, marginBottom: 1 }}>F. NACIMIENTO</div>
              <div style={{ color: '#ffffff', fontSize: 12, fontWeight: 700 }}>
                {formatFecha(alumno.fecha_nacimiento)}
              </div>
            </div>
          </div>

          {/* Postula a */}
          <div style={{ marginBottom: 10 }}>
            <div style={{ color: '#c8a800', fontSize: 8, letterSpacing: 2, marginBottom: 1 }}>POSTULA A</div>
            <div style={{ color: '#e0e0e0', fontSize: 12, fontWeight: 700, letterSpacing: 0.5 }}>
              {escuelaLabel}
            </div>
          </div>

          {/* Fecha de alta */}
          <div style={{ marginBottom: 10 }}>
            <div style={{ color: '#c8a800', fontSize: 8, letterSpacing: 2, marginBottom: 1 }}>FECHA DE ALTA</div>
            <div style={{ color: '#e0e0e0', fontSize: 12, fontWeight: 700 }}>
              {formatFecha(alumno.creado_en)}
            </div>
          </div>

          {/* Línea separadora */}
          <div style={{ width: '100%', height: 1, background: 'linear-gradient(to right, #c8a800, transparent)', marginBottom: 10 }} />

          {/* Apoderado */}
          <div>
            <div style={{ color: '#c8a800', fontSize: 8, letterSpacing: 2, marginBottom: 1 }}>APODERADO</div>
            {apoderado ? (
              <div style={{ display: 'flex', gap: 16, alignItems: 'baseline' }}>
                <div style={{ color: '#ffffff', fontSize: 12, fontWeight: 700 }}>{apoderado.nombre}</div>
                {apoderado.telefono && (
                  <div style={{ color: '#c8a800', fontSize: 11, fontFamily: 'monospace', letterSpacing: 1 }}>{apoderado.telefono}</div>
                )}
              </div>
            ) : (
              <div style={{ color: '#5a7a3a', fontSize: 11 }}>—</div>
            )}
          </div>

        </div>

        {/* Barra inferior */}
        <div style={{
          position: 'absolute', bottom: 0, left: 0, right: 0, height: 38,
          background: '#0a0f04',
          borderTop: '3px solid #c8a800',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <span style={{ color: '#c8a800', fontSize: 9, fontWeight: 900, letterSpacing: 3, textTransform: 'uppercase' }}>
            &ldquo; El primer error es el último &rdquo;
          </span>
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
