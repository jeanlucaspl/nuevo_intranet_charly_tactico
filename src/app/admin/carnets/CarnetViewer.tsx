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

const VERDE_OSCURO = '#071a03'
const VERDE_MED    = '#163d08'
const VERDE_MEDIO  = '#1a5a08'
const ORO          = '#c8a800'

export function CarnetViewer({ alumno }: Props) {
  const carnetRef = useRef<HTMLDivElement>(null)
  const [downloading, setDownloading] = useState(false)

  async function descargar() {
    if (!carnetRef.current) return
    setDownloading(true)
    try {
      const { toPng } = await import('html-to-image')
      const dataUrl = await toPng(carnetRef.current, { pixelRatio: 3, backgroundColor: '#ffffff' })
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
  const escuelaLabel   = alumno.escuela === 'oficiales'    ? 'Escuela de Oficiales'
                       : alumno.escuela === 'suboficiales' ? 'Escuela de Suboficiales'
                       : alumno.escuela ?? '—'
  const cadeteLabel    = alumno.sexo === 'F' ? 'CADETA' : 'CADETE'
  const apoderado      = alumno.apoderados?.[0] ?? null
  const matricula      = `CHT-${new Date(alumno.creado_en).getFullYear()}-${alumno.id.slice(0,6).toUpperCase()}`

  /* ─── Ancho del panel verde ─── */
  const PW = 192   // panel width px

  return (
    <div className="flex flex-col items-center gap-4">

      {/* Carnet CR80 */}
      <div
        ref={carnetRef}
        style={{
          width: 642, height: 405,
          borderRadius: 10,
          overflow: 'hidden',
          fontFamily: 'Arial, sans-serif',
          position: 'relative',
          boxShadow: '0 6px 28px rgba(0,0,0,0.3)',
          background: '#ffffff',
        }}
      >

        {/* ══════════════════════════════════════
            BLOQUE VERDE — cubre columna izq
            completa (top → bottom) + se funde
            visualmente con el header derecho
        ══════════════════════════════════════ */}
        <div style={{
          position: 'absolute', top: 0, left: 0, width: PW, bottom: 0,
          background: `linear-gradient(160deg, ${VERDE_OSCURO} 0%, ${VERDE_MED} 40%, ${VERDE_MEDIO} 70%, ${VERDE_MED} 100%)`,
          overflow: 'hidden',
          zIndex: 1,
        }}>
          {/* Marca de agua cromada SOLO en el panel verde */}
          <svg style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}>
            <defs>
              <linearGradient id="wg" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%"   stopColor="#ffffff" stopOpacity="0.07"/>
                <stop offset="45%"  stopColor="#b0d890" stopOpacity="0.17"/>
                <stop offset="55%"  stopColor="#ffffff" stopOpacity="0.21"/>
                <stop offset="100%" stopColor="#b0d890" stopOpacity="0.06"/>
              </linearGradient>
            </defs>
            <g transform="rotate(-42, 96, 202)"
               fontFamily="Arial Black, Arial, sans-serif"
               fontWeight="900" fontSize="9" letterSpacing="1.5" fill="url(#wg)">
              {[-20,-30,-10,-50,-5,-60,-25,-45].map((x, i) => (
                <text key={i} x={x} y={40 + i * 50}>{`CHARLY TÁCTICO TEDAX`}</text>
              ))}
            </g>
          </svg>

          {/* ── Texto del header dentro del panel verde ── */}
          <div style={{
            position: 'absolute', top: 0, left: 0, right: 0, height: 50,
            display: 'flex', flexDirection: 'column', justifyContent: 'center',
            padding: '0 14px',
            borderBottom: `2px solid rgba(200,168,0,0.4)`,
          }}>
            <div style={{ color: ORO, fontSize: 8, fontWeight: 700, letterSpacing: 2, lineHeight: 1.3 }}>ACADEMIA PRE-CADETES</div>
            <div style={{ color: '#fff', fontSize: 11, fontWeight: 900, letterSpacing: 1.5 }}>CHARLY TÁCTICO TEDAX</div>
          </div>

          {/* ── Foto ── */}
          <div style={{
            position: 'absolute', top: 60, left: 14, right: 14, height: 200,
            borderRadius: 5, overflow: 'hidden',
            background: '#0a2204',
            border: `2px solid rgba(200,168,0,0.55)`,
            boxShadow: '0 3px 14px rgba(0,0,0,0.6)',
          }}>
            {alumno.foto_url ? (
              <img src={alumno.foto_url} alt="foto"
                style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center top' }}
                crossOrigin="anonymous" />
            ) : (
              <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#5a8a4a', fontSize: 11 }}>
                SIN FOTO
              </div>
            )}
          </div>

          {/* ── Badge CADETE ── */}
          <div style={{
            position: 'absolute', top: 272, left: 14, right: 14, height: 22,
            background: `linear-gradient(90deg, ${ORO} 0%, #e0c000 50%, ${ORO} 100%)`,
            borderRadius: 3,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <span style={{ color: VERDE_OSCURO, fontSize: 10, fontWeight: 900, letterSpacing: 2 }}>{cadeteLabel}</span>
          </div>

          {/* ── Matrícula ── */}
          <div style={{ position: 'absolute', top: 302, left: 0, right: 0, textAlign: 'center' }}>
            <div style={{ color: 'rgba(200,168,0,0.55)', fontSize: 7, letterSpacing: 1, marginBottom: 3 }}>N° MATRÍCULA</div>
            <div style={{ color: '#c8e8a0', fontSize: 9, fontWeight: 900, fontFamily: 'monospace', letterSpacing: 1.5 }}>{matricula}</div>
          </div>

          {/* ── Pie del panel verde (frase) ── */}
          <div style={{
            position: 'absolute', bottom: 0, left: 0, right: 0, height: 34,
            borderTop: `2px solid rgba(200,168,0,0.35)`,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <span style={{ color: 'rgba(200,168,0,0.6)', fontSize: 7, letterSpacing: 1, writingMode: 'horizontal-tb' }}>✦ CT ✦</span>
          </div>
        </div>

        {/* ══════════════════════════════════════
            HEADER DERECHO — mismo tono, alineado
        ══════════════════════════════════════ */}
        <div style={{
          position: 'absolute', top: 0, left: PW, right: 0, height: 50,
          background: `linear-gradient(90deg, ${VERDE_MED} 0%, ${VERDE_OSCURO} 100%)`,
          borderBottom: `3px solid ${ORO}`,
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '0 18px 0 14px',
          zIndex: 2,
        }}>
          <div>
            <div style={{ color: ORO, fontSize: 9, fontWeight: 700, letterSpacing: 2 }}>ACADEMIA PRE-CADETES</div>
            <div style={{ color: '#fff', fontSize: 13.5, fontWeight: 900, letterSpacing: 2.5 }}>CHARLY TÁCTICO TEDAX</div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ color: ORO, fontSize: 9.5, fontWeight: 700, letterSpacing: 1 }}>TARAPOTO, PERÚ</div>
            <div style={{ color: '#7aaa5a', fontSize: 7.5, letterSpacing: 1 }}>SAN MARTÍN</div>
          </div>
        </div>

        {/* ══════════════════════════════════════
            MARCA DE AGUA en la zona blanca
        ══════════════════════════════════════ */}
        <svg style={{ position: 'absolute', top: 50, left: PW, right: 0, bottom: 34, width: 642 - PW, height: 405 - 84, pointerEvents: 'none', zIndex: 0 }}>
          <defs>
            <linearGradient id="wmw" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%"   stopColor="#1a7a08" stopOpacity="0.06"/>
              <stop offset="50%"  stopColor="#1a7a08" stopOpacity="0.11"/>
              <stop offset="100%" stopColor="#1a7a08" stopOpacity="0.05"/>
            </linearGradient>
          </defs>
          <g transform="rotate(-32, 225, 160)"
             fontFamily="Arial Black, Arial, sans-serif"
             fontWeight="900" fontSize="10" letterSpacing="2" fill="url(#wmw)">
            {[-60,-90,-30,-70,-20,-80,-50,-100].map((x, i) => (
              <text key={i} x={x} y={30 + i * 46}>{`CHARLY TÁCTICO TEDAX`}</text>
            ))}
          </g>
        </svg>

        {/* ══════════════════════════════════════
            DATOS — panel derecho
        ══════════════════════════════════════ */}
        <div style={{
          position: 'absolute', top: 56, left: PW + 14, right: 14, bottom: 38,
          display: 'flex', flexDirection: 'column', justifyContent: 'space-evenly',
          zIndex: 1,
        }}>

          {/* Nombre */}
          <div style={{ paddingBottom: 7, borderBottom: `1px solid #ebebeb` }}>
            <div style={{ color: VERDE_MEDIO, fontSize: 7, fontWeight: 700, letterSpacing: 2, marginBottom: 2 }}>APELLIDOS Y NOMBRES</div>
            <div style={{ color: '#111', fontSize: 15, fontWeight: 900, lineHeight: 1.15, letterSpacing: 0.3 }}>{nombreCompleto}</div>
          </div>

          {/* DNI + Celular */}
          <div style={{ display: 'flex', gap: 24 }}>
            <div>
              <div style={{ color: VERDE_MEDIO, fontSize: 7, fontWeight: 700, letterSpacing: 2, marginBottom: 2 }}>DNI</div>
              <div style={{ color: '#111', fontSize: 13, fontWeight: 700, fontFamily: 'monospace', letterSpacing: 2 }}>{alumno.dni ?? '— — — — — —'}</div>
            </div>
            <div>
              <div style={{ color: VERDE_MEDIO, fontSize: 7, fontWeight: 700, letterSpacing: 2, marginBottom: 2 }}>CELULAR</div>
              <div style={{ color: '#111', fontSize: 13, fontWeight: 700, fontFamily: 'monospace', letterSpacing: 1 }}>{alumno.telefono ?? '—'}</div>
            </div>
          </div>

          {/* F.Nacimiento + Postula */}
          <div style={{ display: 'flex', gap: 24 }}>
            <div>
              <div style={{ color: VERDE_MEDIO, fontSize: 7, fontWeight: 700, letterSpacing: 2, marginBottom: 2 }}>F. NACIMIENTO</div>
              <div style={{ color: '#222', fontSize: 12, fontWeight: 700 }}>{formatFecha(alumno.fecha_nacimiento)}</div>
            </div>
            <div>
              <div style={{ color: VERDE_MEDIO, fontSize: 7, fontWeight: 700, letterSpacing: 2, marginBottom: 2 }}>POSTULA A</div>
              <div style={{ color: '#222', fontSize: 12, fontWeight: 700 }}>{escuelaLabel}</div>
            </div>
          </div>

          {/* Fecha de alta */}
          <div>
            <div style={{ color: VERDE_MEDIO, fontSize: 7, fontWeight: 700, letterSpacing: 2, marginBottom: 2 }}>FECHA DE ALTA</div>
            <div style={{ color: '#222', fontSize: 12, fontWeight: 700 }}>{formatFecha(alumno.creado_en)}</div>
          </div>

          {/* Separador */}
          <div style={{ height: 1, background: `linear-gradient(to right, ${ORO}66, #e8e8e8)` }} />

          {/* Apoderado */}
          <div>
            <div style={{ color: VERDE_MEDIO, fontSize: 7, fontWeight: 700, letterSpacing: 2, marginBottom: 2 }}>APODERADO</div>
            {apoderado ? (
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 12 }}>
                <div style={{ color: '#111', fontSize: 12, fontWeight: 700 }}>{apoderado.nombre}</div>
                {apoderado.telefono && (
                  <div style={{ color: VERDE_MEDIO, fontSize: 11, fontFamily: 'monospace', letterSpacing: 1 }}>{apoderado.telefono}</div>
                )}
              </div>
            ) : (
              <div style={{ color: '#ccc', fontSize: 11 }}>—</div>
            )}
          </div>

        </div>

        {/* ══ BARRA INFERIOR (zona blanca) ══ */}
        <div style={{
          position: 'absolute', bottom: 0, left: PW, right: 0, height: 34,
          background: `linear-gradient(90deg, ${VERDE_MED} 0%, ${VERDE_OSCURO} 100%)`,
          borderTop: `3px solid ${ORO}`,
          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
          zIndex: 2,
        }}>
          <span style={{ color: ORO, fontSize: 7, opacity: 0.7 }}>✦</span>
          <span style={{ color: ORO, fontSize: 8.5, fontWeight: 700, letterSpacing: 2.5 }}>
            &ldquo; EL PRIMER ERROR ES EL ÚLTIMO &rdquo;
          </span>
          <span style={{ color: ORO, fontSize: 7, opacity: 0.7 }}>✦</span>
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
