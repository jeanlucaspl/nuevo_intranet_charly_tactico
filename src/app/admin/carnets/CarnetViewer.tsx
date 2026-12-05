'use client'

import { useRef, useState } from 'react'
import { Download, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { Alumno, Apoderado } from '@/lib/types'

type AlumnoConApoderados = Alumno & { apoderados?: Apoderado[] }
type Props = { alumno: AlumnoConApoderados }

function fmt(iso: string | null) {
  if (!iso) return '—'
  const d = new Date(iso)
  return `${String(d.getUTCDate()).padStart(2,'0')}/${String(d.getUTCMonth()+1).padStart(2,'0')}/${d.getUTCFullYear()}`
}

const V1 = '#071a03'   // verde muy oscuro
const V2 = '#163d08'   // verde oscuro
const V3 = '#1a5a08'   // verde medio
const ORO = '#c8a800'

export function CarnetViewer({ alumno }: Props) {
  const ref = useRef<HTMLDivElement>(null)
  const [downloading, setDownloading] = useState(false)
  const [fotoData, setFotoData] = useState<string | null>(null)

  // Pre-cargar foto como data URL para que html-to-image la capture sin CORS
  useState(() => {
    if (!alumno.foto_url) return
    fetch(`/api/foto-proxy?url=${encodeURIComponent(alumno.foto_url)}`)
      .then(r => r.blob())
      .then(b => { const fr = new FileReader(); fr.onload = () => setFotoData(fr.result as string); fr.readAsDataURL(b) })
      .catch(() => setFotoData(null))
  })

  async function descargar() {
    if (!ref.current) return
    setDownloading(true)
    try {
      const { toPng } = await import('html-to-image')
      const url = await toPng(ref.current, { pixelRatio: 3, backgroundColor: '#ffffff' })
      const a = document.createElement('a')
      a.download = `carnet_${alumno.apellido}_${alumno.nombre}.png`.replace(/\s+/g, '_')
      a.href = url
      a.click()
    } catch (e) { console.error(e) }
    finally { setDownloading(false) }
  }

  const nombre    = `${alumno.apellido}, ${alumno.nombre}`
  const escuela   = alumno.escuela === 'oficiales'    ? 'Escuela de Oficiales'
                  : alumno.escuela === 'suboficiales' ? 'Escuela de Suboficiales'
                  : alumno.escuela ?? '—'
  const cadete    = alumno.sexo === 'F' ? 'CADETA' : 'CADETE'
  const apo       = alumno.apoderados?.[0] ?? null
  const matricula = `CHT-${new Date(alumno.creado_en).getFullYear()}-${alumno.id.slice(0,6).toUpperCase()}`

  const PW = 190   // ancho panel verde

  /* ── label helper ── */
  const lbl = (txt: string) => (
    <div style={{ color: V3, fontSize: 7, fontWeight: 700, letterSpacing: 1.8, marginBottom: 1 }}>{txt}</div>
  )
  const val = (txt: string | number | null | undefined, mono = false) => (
    <div style={{ color: '#111', fontSize: 12, fontWeight: 700, fontFamily: mono ? 'monospace' : 'inherit', letterSpacing: mono ? 1.5 : 0.2 }}>
      {txt ?? '—'}
    </div>
  )

  return (
    <div className="flex flex-col items-center gap-4">
      <div ref={ref} style={{
        width: 642, height: 405,
        borderRadius: 10, overflow: 'hidden',
        fontFamily: 'Arial, sans-serif',
        position: 'relative',
        boxShadow: '0 6px 28px rgba(0,0,0,0.3)',
        background: '#ffffff',
      }}>

        {/* ════ HEADER ÚNICO full-width ════ */}
        <div style={{
          position: 'absolute', top: 0, left: 0, right: 0, height: 48,
          background: `linear-gradient(90deg, ${V1} 0%, ${V2} 45%, ${V1} 100%)`,
          borderBottom: `3px solid ${ORO}`,
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '0 20px',
          zIndex: 3,
        }}>
          <div>
            <div style={{ color: ORO, fontSize: 8.5, fontWeight: 700, letterSpacing: 2.5, lineHeight: 1.2 }}>ACADEMIA PRE-CADETES</div>
            <div style={{ color: '#fff', fontSize: 14, fontWeight: 900, letterSpacing: 2.5 }}>CHARLY TÁCTICO TEDAX</div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ color: ORO, fontSize: 9.5, fontWeight: 700, letterSpacing: 1 }}>TARAPOTO, PERÚ</div>
            <div style={{ color: '#7aaa5a', fontSize: 7.5, letterSpacing: 1 }}>SAN MARTÍN</div>
          </div>
        </div>

        {/* ════ PANEL VERDE IZQUIERDO ════ */}
        <div style={{
          position: 'absolute', top: 48, left: 0, width: PW, bottom: 32,
          background: `linear-gradient(160deg, ${V1} 0%, ${V2} 40%, ${V3} 72%, ${V2} 100%)`,
          overflow: 'hidden',
          zIndex: 1,
        }}>
          {/* Marca de agua en panel verde */}
          <svg style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}>
            <defs>
              <linearGradient id="wg" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%"   stopColor="#fff" stopOpacity="0.06"/>
                <stop offset="48%"  stopColor="#b0d890" stopOpacity="0.16"/>
                <stop offset="52%"  stopColor="#fff" stopOpacity="0.20"/>
                <stop offset="100%" stopColor="#b0d890" stopOpacity="0.05"/>
              </linearGradient>
            </defs>
            <g transform="rotate(-42, 95, 180)"
               fontFamily="Arial Black, Arial, sans-serif"
               fontWeight="900" fontSize="9" letterSpacing="1.5" fill="url(#wg)">
              {[-30,-55,-10,-45,-20,-60,-35,-50,-15].map((x, i) => (
                <text key={i} x={x} y={36 + i * 46}>CHARLY TÁCTICO TEDAX</text>
              ))}
            </g>
          </svg>

          {/* Foto */}
          <div style={{
            position: 'absolute', top: 14, left: 12, right: 12, height: 196,
            borderRadius: 5, overflow: 'hidden',
            background: '#0a2204',
            border: `2px solid rgba(200,168,0,0.5)`,
            boxShadow: '0 3px 12px rgba(0,0,0,0.6)',
          }}>
            {(fotoData || alumno.foto_url) ? (
              <img src={fotoData ?? alumno.foto_url!} alt="foto"
                style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center 15%' }} />
            ) : (
              <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#5a8a4a', fontSize: 11 }}>
                SIN FOTO
              </div>
            )}
          </div>

          {/* Badge CADETE */}
          <div style={{
            position: 'absolute', top: 222, left: 12, right: 12, height: 22,
            background: `linear-gradient(90deg, ${ORO} 0%, #e0c000 50%, ${ORO} 100%)`,
            borderRadius: 3,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <span style={{ color: V1, fontSize: 10, fontWeight: 900, letterSpacing: 2 }}>{cadete}</span>
          </div>

          {/* Matrícula */}
          <div style={{ position: 'absolute', top: 252, left: 0, right: 0, textAlign: 'center' }}>
            <div style={{ color: 'rgba(200,168,0,0.5)', fontSize: 7, letterSpacing: 1, marginBottom: 3 }}>N° MATRÍCULA</div>
            <div style={{ color: '#c8e8a0', fontSize: 9, fontWeight: 900, fontFamily: 'monospace', letterSpacing: 1.5 }}>{matricula}</div>
          </div>
        </div>

        {/* ════ MARCA DE AGUA zona blanca ════ */}
        <svg style={{ position: 'absolute', top: 48, left: PW, width: 642 - PW, height: 405 - 48 - 32, pointerEvents: 'none', zIndex: 0 }}>
          <defs>
            <linearGradient id="wmw" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%"   stopColor="#1a7a08" stopOpacity="0.05"/>
              <stop offset="50%"  stopColor="#1a7a08" stopOpacity="0.09"/>
              <stop offset="100%" stopColor="#1a7a08" stopOpacity="0.04"/>
            </linearGradient>
          </defs>
          <g transform="rotate(-32, 220, 155)"
             fontFamily="Arial Black, Arial, sans-serif"
             fontWeight="900" fontSize="10" letterSpacing="2" fill="url(#wmw)">
            {[-70,-100,-40,-80,-20,-90,-55,-110].map((x, i) => (
              <text key={i} x={x} y={25 + i * 44}>CHARLY TÁCTICO TEDAX</text>
            ))}
          </g>
        </svg>

        {/* ════ DATOS — panel derecho ════ */}
        <div style={{
          position: 'absolute', top: 54, left: PW + 14, right: 12, bottom: 36,
          display: 'flex', flexDirection: 'column', justifyContent: 'space-evenly',
          zIndex: 1,
        }}>

          {/* Nombre */}
          <div style={{ paddingBottom: 6, borderBottom: '1px solid #ececec' }}>
            {lbl('APELLIDOS Y NOMBRES')}
            <div style={{ color: '#111', fontSize: 14.5, fontWeight: 900, lineHeight: 1.15 }}>{nombre}</div>
          </div>

          {/* DNI + Celular */}
          <div style={{ display: 'flex', gap: 22 }}>
            <div>{lbl('DNI')}{val(alumno.dni, true)}</div>
            <div>{lbl('CELULAR')}{val(alumno.telefono, true)}</div>
          </div>

          {/* F.Nac + Postula */}
          <div style={{ display: 'flex', gap: 22 }}>
            <div>{lbl('F. NACIMIENTO')}{val(fmt(alumno.fecha_nacimiento))}</div>
            <div>{lbl('POSTULA A')}{val(escuela)}</div>
          </div>

          {/* Talla + Peso + Fecha alta */}
          <div style={{ display: 'flex', gap: 22 }}>
            <div>{lbl('TALLA')}{val(alumno.talla ? `${alumno.talla} cm` : null)}</div>
            <div>{lbl('PESO')}{val(alumno.peso ? `${alumno.peso} kg` : null)}</div>
            <div>{lbl('FECHA DE ALTA')}{val(fmt(alumno.creado_en))}</div>
          </div>

          {/* Separador dorado */}
          <div style={{ height: 1, background: `linear-gradient(to right, ${ORO}55, #ececec)` }} />

          {/* Apoderado */}
          <div>
            {lbl('APODERADO')}
            {apo ? (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '2px 20px', marginTop: 1 }}>
                <div style={{ color: '#111', fontSize: 12, fontWeight: 700, width: '100%' }}>{apo.nombre}</div>
                {apo.dni && (
                  <div>
                    <div style={{ color: V3, fontSize: 6.5, fontWeight: 700, letterSpacing: 1.5 }}>DNI APO.</div>
                    <div style={{ color: '#333', fontSize: 11, fontFamily: 'monospace', letterSpacing: 1.5 }}>{apo.dni}</div>
                  </div>
                )}
                {apo.telefono && (
                  <div>
                    <div style={{ color: V3, fontSize: 6.5, fontWeight: 700, letterSpacing: 1.5 }}>CELULAR APO.</div>
                    <div style={{ color: '#333', fontSize: 11, fontFamily: 'monospace', letterSpacing: 1 }}>{apo.telefono}</div>
                  </div>
                )}
              </div>
            ) : (
              <div style={{ color: '#ccc', fontSize: 11 }}>—</div>
            )}
          </div>

        </div>

        {/* ════ FOOTER ÚNICO full-width ════ */}
        <div style={{
          position: 'absolute', bottom: 0, left: 0, right: 0, height: 32,
          background: `linear-gradient(90deg, ${V1} 0%, ${V2} 45%, ${V1} 100%)`,
          borderTop: `3px solid ${ORO}`,
          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
          zIndex: 3,
        }}>
          <span style={{ color: ORO, fontSize: 7, opacity: 0.6 }}>✦</span>
          <span style={{ color: ORO, fontSize: 8.5, fontWeight: 700, letterSpacing: 2.5 }}>
            &ldquo; EL PRIMER ERROR ES EL ÚLTIMO &rdquo;
          </span>
          <span style={{ color: ORO, fontSize: 7, opacity: 0.6 }}>✦</span>
        </div>

      </div>

      <Button onClick={descargar} disabled={downloading} className="bg-amber-500 hover:bg-amber-400 text-black font-bold gap-2">
        {downloading ? <Loader2 className="size-4 animate-spin" /> : <Download className="size-4" />}
        {downloading ? 'Generando...' : 'Descargar PNG'}
      </Button>
    </div>
  )
}
