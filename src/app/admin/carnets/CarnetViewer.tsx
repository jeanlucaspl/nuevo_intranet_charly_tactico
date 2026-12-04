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
      backgroundColor: '#ffffff',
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

        {/* ── Fondo militar + marca de agua ── */}
        <svg style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}>
          <defs>
            {/* Patrón de líneas diagonales finas */}
            <pattern id="diag" x="0" y="0" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)">
              <line x1="0" y1="6" x2="12" y2="6" stroke="#1a5c0a" strokeWidth="0.4" strokeOpacity="0.12"/>
            </pattern>
            {/* Patrón de puntos militares */}
            <pattern id="dots" x="0" y="0" width="18" height="18" patternUnits="userSpaceOnUse">
              <circle cx="9" cy="9" r="0.8" fill="#1a5c0a" fillOpacity="0.12"/>
            </pattern>
            {/* Marca de agua texto diagonal */}
            <pattern id="wm" x="0" y="0" width="210" height="110" patternUnits="userSpaceOnUse" patternTransform="rotate(-30)">
              <text x="5" y="48" fill="#1a5c0a" fillOpacity="0.08" fontSize="12" fontWeight="bold" fontFamily="Arial, sans-serif" letterSpacing="2">
                CHARLY TÁCTICO TEDAX
              </text>
            </pattern>
          </defs>

          {/* Capas de fondo: líneas diagonales + puntos */}
          <rect width="642" height="405" fill="url(#diag)" />
          <rect width="642" height="405" fill="url(#dots)" />

          {/* Marca de agua texto */}
          <rect width="642" height="405" fill="url(#wm)" />

          {/* Banda verde izquierda */}
          <rect x="0" y="52" width="6" height="317" fill="#1a4a0a" fillOpacity="0.7"/>
          {/* Banda verde derecha */}
          <rect x="636" y="52" width="6" height="317" fill="#1a4a0a" fillOpacity="0.7"/>

          {/* Estrellas militares de fondo grandes (marca de agua) */}
          {/* estrella de 5 puntas como path centrado en distintos puntos */}
          <g fillOpacity="0.04" fill="#1a5c0a">
            {/* estrella grande centro-izq */}
            <path transform="translate(110,228) scale(22)" d="M0,-1 L0.224,-0.309 L0.951,-0.309 L0.363,0.118 L0.588,0.809 L0,0.382 L-0.588,0.809 L-0.363,0.118 L-0.951,-0.309 L-0.224,-0.309 Z"/>
            {/* estrella grande centro-der */}
            <path transform="translate(500,200) scale(18)" d="M0,-1 L0.224,-0.309 L0.951,-0.309 L0.363,0.118 L0.588,0.809 L0,0.382 L-0.588,0.809 L-0.363,0.118 L-0.951,-0.309 L-0.224,-0.309 Z"/>
            {/* estrella pequeña */}
            <path transform="translate(380,310) scale(12)" d="M0,-1 L0.224,-0.309 L0.951,-0.309 L0.363,0.118 L0.588,0.809 L0,0.382 L-0.588,0.809 L-0.363,0.118 L-0.951,-0.309 L-0.224,-0.309 Z"/>
          </g>

          {/* Escudo fantasma central grande */}
          <path
            d="M321 80 L400 110 L400 200 Q400 270 321 300 Q242 270 242 200 L242 110 Z"
            fill="#1a5c0a" fillOpacity="0.03" stroke="#1a5c0a" strokeOpacity="0.06" strokeWidth="1"
          />
          <text x="321" y="210" textAnchor="middle" fill="#1a5c0a" fillOpacity="0.05" fontSize="36" fontWeight="900" fontFamily="Arial, sans-serif">CT</text>
        </svg>

        {/* ── Adornos esquinas ── */}
        <svg style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}>
          {/* esquina sup-izq */}
          <line x1="6" y1="52" x2="6" y2="18" stroke="#1a5c0a" strokeWidth="2.5"/>
          <line x1="6" y1="18" x2="38" y2="18" stroke="#1a5c0a" strokeWidth="2.5"/>
          {/* esquina sup-der */}
          <line x1="636" y1="52" x2="636" y2="18" stroke="#1a5c0a" strokeWidth="2.5"/>
          <line x1="636" y1="18" x2="604" y2="18" stroke="#1a5c0a" strokeWidth="2.5"/>
          {/* esquina inf-izq */}
          <line x1="6" y1="353" x2="6" y2="387" stroke="#1a5c0a" strokeWidth="2.5"/>
          <line x1="6" y1="387" x2="38" y2="387" stroke="#1a5c0a" strokeWidth="2.5"/>
          {/* esquina inf-der */}
          <line x1="636" y1="353" x2="636" y2="387" stroke="#1a5c0a" strokeWidth="2.5"/>
          <line x1="636" y1="387" x2="604" y2="387" stroke="#1a5c0a" strokeWidth="2.5"/>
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
