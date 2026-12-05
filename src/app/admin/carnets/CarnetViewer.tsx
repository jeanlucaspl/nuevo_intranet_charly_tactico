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

// ── Paleta táctica ────────────────────────────────────────────────────────
const BG        = '#F5F6F2'   // fondo principal — blanco piedra suave
const SIDEBAR   = '#E7EAE1'   // fondo columna foto — verde salvia claro
const VERDE_OSC = '#1B2618'   // verde táctico oscuro (bordes, footer, títulos)
const AMARILLO  = '#EAB308'   // amarillo institucional (acento)
const TEXTO     = '#111827'   // texto principal
const LABEL     = '#4B5563'   // etiquetas pequeñas
const VERDE_BOT = '#15803D'   // verde bosque — precios

const BANNER_H = 115  // px — banner 1926×345 a 642px ancho
const PW       = 190  // ancho panel izquierdo

// ── Helpers ───────────────────────────────────────────────────────────────
const lbl = (txt: string) => (
  <div style={{ color: LABEL, fontSize: 6.5, fontWeight: 700, letterSpacing: 1.8, marginBottom: 1,
    textTransform: 'uppercase' }}>{txt}</div>
)
const val = (txt: string | number | null | undefined, mono = false) => (
  <div style={{ color: TEXTO, fontSize: 11.5, fontWeight: 700,
    fontFamily: mono ? 'monospace' : 'inherit', letterSpacing: mono ? 1.2 : 0.2 }}>
    {txt ?? '—'}
  </div>
)

// ── Título de sección con barra de acento ─────────────────────────────────
const SecTitle = ({ children }: { children: string }) => (
  <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginBottom: 7 }}>
    <div style={{ width: 3, height: 13, background: AMARILLO, borderRadius: 2, flexShrink: 0 }} />
    <div style={{ color: VERDE_OSC, fontSize: 7.5, fontWeight: 900, letterSpacing: 1.8,
      textTransform: 'uppercase' }}>{children}</div>
  </div>
)

// ══════════════════════════════════════════════════════════════════════════
// FRENTE
// ══════════════════════════════════════════════════════════════════════════

function CarnetFrente({ alumno, fotoData }: { alumno: AlumnoConApoderados; fotoData: string | null }) {
  const nombre    = `${alumno.apellido}, ${alumno.nombre}`
  const escuela   = alumno.escuela === 'oficiales'    ? 'Esc. de Oficiales'
                  : alumno.escuela === 'suboficiales' ? 'Esc. de Suboficiales'
                  : alumno.escuela ?? '—'
  const cadete    = alumno.sexo === 'F' ? 'CADETA' : 'CADETE'
  const apo       = alumno.apoderados?.[0] ?? null
  const matricula = `CHT-${new Date(alumno.creado_en).getFullYear()}-${alumno.id.slice(0,6).toUpperCase()}`

  return (
    <div style={{
      width: 642, height: 405, borderRadius: 10,
      fontFamily: 'Arial, sans-serif', position: 'relative',
      boxShadow: '0 6px 28px rgba(0,0,0,0.3)',
      background: '#0a0c09',   /* oscuro — las esquinas redondeadas muestran esto (igual al banner) */
    }}>

      {/* Fondo de zona de datos (blanco piedra, cubre área derecha debajo del banner) */}
      <div style={{
        position: 'absolute', top: BANNER_H, left: PW, right: 0, bottom: 32,
        background: BG, zIndex: 0,
      }} />

      {/* BANNER — esquinas redondeadas arriba */}
      <div style={{
        position: 'absolute', top: 0, left: 0, right: 0, height: BANNER_H,
        zIndex: 3, borderRadius: '10px 10px 0 0', overflow: 'hidden',
      }}>
        <img src="/banner_carnet.png" alt="banner"
          style={{ width: '100%', height: '100%', objectFit: 'fill', display: 'block' }} />
      </div>

      {/* SIDEBAR IZQUIERDA — fondo salvia, toda la franja */}
      <div style={{
        position: 'absolute', top: BANNER_H, left: 0, width: PW, bottom: 0,
        background: SIDEBAR, overflow: 'hidden', zIndex: 1,
        borderRight: `1px solid #cdd1c8`,
        borderRadius: '0 0 0 10px',
      }}>

        {/* Marca de agua diagonal — texto en tono táctico */}
        <svg style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}>
          <defs>
            <linearGradient id="wg" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%"   stopColor={VERDE_OSC} stopOpacity="0.04"/>
              <stop offset="48%"  stopColor={VERDE_OSC} stopOpacity="0.14"/>
              <stop offset="52%"  stopColor={AMARILLO}  stopOpacity="0.10"/>
              <stop offset="100%" stopColor={VERDE_OSC} stopOpacity="0.04"/>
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

        {/* Foto — proporción 3:4, borde oliva sólido */}
        <div style={{
          position: 'absolute', top: 10, left: 12, right: 12, height: 165,
          borderRadius: 6, overflow: 'hidden', background: '#d0d4cc',
          border: `2px solid ${VERDE_OSC}`,
        }}>
          {(fotoData || alumno.foto_url) ? (
            <img src={fotoData ?? alumno.foto_url!} alt="foto"
              style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center top' }} />
          ) : (
            <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center',
              justifyContent: 'center', color: '#888', fontSize: 10 }}>SIN FOTO</div>
          )}
        </div>

        {/* Badge CADETE — verde oscuro con amarillo vibrante (eco del banner) */}
        <div style={{
          position: 'absolute', top: 183, left: 12, right: 12, height: 20,
          background: VERDE_OSC,
          borderRadius: 3, display: 'flex', alignItems: 'center', justifyContent: 'center',
          border: `1px solid ${AMARILLO}44`,
        }}>
          <span style={{ color: '#FACC15', fontSize: 9.5, fontWeight: 900, letterSpacing: 2.5 }}>{cadete}</span>
        </div>

        {/* Matrícula — caja estilo número de serie */}
        <div style={{ position: 'absolute', top: 212, left: 10, right: 10 }}>
          <div style={{ color: LABEL, fontSize: 6.5, letterSpacing: 1.5, fontWeight: 700,
            textTransform: 'uppercase', textAlign: 'center', marginBottom: 4 }}>N° Matrícula</div>
          <div style={{
            background: BG, border: `1.5px dashed ${VERDE_OSC}66`,
            borderRadius: 4, padding: '3px 6px', textAlign: 'center',
          }}>
            <div style={{ color: VERDE_OSC, fontSize: 9, fontWeight: 900,
              fontFamily: 'monospace', letterSpacing: 1.5 }}>{matricula}</div>
          </div>
        </div>
      </div>

      {/* ZONA DATOS — escudo como marca de agua central */}
      <div style={{
        position: 'absolute', top: BANNER_H, left: PW, right: 0, bottom: 0,
        display: 'flex', alignItems: 'center', justifyContent: 'flex-end',
        paddingRight: 10, pointerEvents: 'none', zIndex: 0,
      }}>
        <img src="/logo_charly.png" alt=""
          style={{ width: 170, height: 'auto', opacity: 0.06 }} />
      </div>

      {/* DATOS */}
      <div style={{
        position: 'absolute', top: BANNER_H + 8, left: PW + 12, right: 10, bottom: 36,
        display: 'flex', flexDirection: 'column', justifyContent: 'space-evenly', zIndex: 1,
      }}>

        {/* Nombre */}
        <div style={{ paddingBottom: 5, borderBottom: `1px solid #d1d5c8` }}>
          {lbl('Apellidos y Nombres')}
          <div style={{ color: TEXTO, fontSize: 13.5, fontWeight: 900, lineHeight: 1.15 }}>{nombre}</div>
        </div>

        {/* DNI + Celular */}
        <div style={{ display: 'flex', gap: 20 }}>
          <div>{lbl('DNI')}{val(alumno.dni, true)}</div>
          <div>{lbl('Celular')}{val(alumno.telefono, true)}</div>
        </div>

        {/* F.Nac + Sexo + Postula */}
        <div style={{ display: 'flex', gap: 16 }}>
          <div>{lbl('F. Nacimiento')}{val(fmt(alumno.fecha_nacimiento))}</div>
          <div>{lbl('Sexo')}{val(alumno.sexo === 'M' ? 'Masculino' : alumno.sexo === 'F' ? 'Femenino' : '—')}</div>
          <div>{lbl('Postula a')}{val(escuela)}</div>
        </div>

        {/* Talla + Peso + Fecha alta */}
        <div style={{ display: 'flex', gap: 20 }}>
          <div>{lbl('Talla')}{val(alumno.talla ? `${alumno.talla} cm` : null)}</div>
          <div>{lbl('Peso')}{val(alumno.peso ? `${alumno.peso} kg` : null)}</div>
          <div>{lbl('Fecha de alta')}{val(fmt(alumno.creado_en))}</div>
        </div>

        {/* Separador */}
        <div style={{ height: 1, background: `linear-gradient(to right, ${AMARILLO}55, transparent)` }} />

        {/* Apoderado */}
        <div>
          {lbl('Apoderado')}
          {apo ? (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '2px 18px', marginTop: 1 }}>
              <div style={{ color: TEXTO, fontSize: 11.5, fontWeight: 700, width: '100%' }}>{apo.nombre}</div>
              {apo.dni && (
                <div>
                  {lbl('DNI Apo.')}
                  <div style={{ color: TEXTO, fontSize: 10.5, fontFamily: 'monospace', letterSpacing: 1.2 }}>{apo.dni}</div>
                </div>
              )}
              {apo.telefono && (
                <div>
                  {lbl('Cel. Apo.')}
                  <div style={{ color: TEXTO, fontSize: 10.5, fontFamily: 'monospace' }}>{apo.telefono}</div>
                </div>
              )}
            </div>
          ) : (
            <div style={{ color: '#aaa', fontSize: 10 }}>—</div>
          )}
        </div>
      </div>

      {/* FOOTER — franja sólida oscura */}
      <div style={{
        position: 'absolute', bottom: 0, left: 0, right: 0, height: 32,
        background: VERDE_OSC, borderTop: `2px solid ${AMARILLO}`,
        borderRadius: '0 0 10px 10px',
        display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, zIndex: 3,
      }}>
        <span style={{ color: AMARILLO, fontSize: 7, opacity: 0.7 }}>✦</span>
        <span style={{ color: '#fff', fontSize: 8.5, fontWeight: 700, letterSpacing: 2 }}>
          &ldquo; EL PRIMER ERROR ES EL ÚLTIMO &rdquo;
        </span>
        <span style={{ color: AMARILLO, fontSize: 7, opacity: 0.7 }}>✦</span>
      </div>
    </div>
  )
}

// ══════════════════════════════════════════════════════════════════════════
// REVERSO
// ══════════════════════════════════════════════════════════════════════════

function CarnetReverso() {
  const horarios = [
    { turno: 'Mañana',         hora: '08:00 – 12:00 hrs' },
    { turno: 'Tarde',          hora: '15:00 – 19:00 hrs' },
    { turno: 'Nocturno',       hora: '21:00 – 23:00 hrs' },
    { turno: 'Sáb. simulacro', hora: '10:00 – 12:00 hrs' },
  ]

  return (
    <div style={{
      width: 642, height: 405, borderRadius: 10,
      fontFamily: 'Arial, sans-serif', position: 'relative',
      boxShadow: '0 6px 28px rgba(0,0,0,0.3)',
      background: '#0a0c09',
    }}>

      {/* Fondo de zona de datos */}
      <div style={{
        position: 'absolute', top: BANNER_H, left: 0, right: 0, bottom: 42,
        background: BG, zIndex: 0,
      }} />

      {/* BANNER */}
      <div style={{
        position: 'absolute', top: 0, left: 0, right: 0, height: BANNER_H,
        zIndex: 3, borderRadius: '10px 10px 0 0', overflow: 'hidden',
      }}>
        <img src="/banner_carnet.png" alt="banner"
          style={{ width: '100%', height: '100%', objectFit: 'fill', display: 'block' }} />
      </div>

      {/* Escudo marca de agua central */}
      <div style={{
        position: 'absolute', top: BANNER_H, left: 0, right: 0, bottom: 0,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        pointerEvents: 'none', zIndex: 0,
      }}>
        <img src="/logo_charly.png" alt=""
          style={{ width: 200, height: 'auto', opacity: 0.06, filter: 'grayscale(100%)' }} />
      </div>

      {/* CONTENIDO */}
      <div style={{
        position: 'absolute', top: BANNER_H + 10, left: 0, right: 0, bottom: 42,
        display: 'flex', flexDirection: 'row', zIndex: 2, padding: '0 18px', gap: 14,
      }}>

        {/* Columna izquierda */}
        <div style={{
          flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
          paddingRight: 12, borderRight: `1px solid #cdd1c8`,
        }}>
          <div>
            <SecTitle>Inversión en tu futuro</SecTitle>

            <div style={{ marginBottom: 8 }}>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
                <span style={{ color: TEXTO, fontSize: 10, fontWeight: 700 }}>Matrícula:</span>
                <span style={{ color: VERDE_BOT, fontSize: 11.5, fontWeight: 900 }}>S/ 200.00</span>
              </div>
              <div style={{ color: LABEL, fontSize: 8, lineHeight: 1.4 }}>
                Plan académico oficial (libros) + uniforme reglamentario
              </div>
            </div>

            <div style={{ marginBottom: 10 }}>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
                <span style={{ color: TEXTO, fontSize: 10, fontWeight: 700 }}>Mensualidad:</span>
                <span style={{ color: VERDE_BOT, fontSize: 11.5, fontWeight: 900 }}>S/ 300.00</span>
              </div>
              <div style={{ color: LABEL, fontSize: 8, lineHeight: 1.4 }}>
                Acceso a los tres turnos de instrucción
              </div>
            </div>

            {/* Ubicación */}
            <div style={{
              padding: '5px 8px', borderRadius: 4,
              background: '#fff', border: `1px solid #cdd1c8`,
              display: 'flex', gap: 5, alignItems: 'flex-start',
            }}>
              <span style={{ fontSize: 11, lineHeight: 1 }}>📍</span>
              <div>
                <div style={{ color: LABEL, fontSize: 6.5, fontWeight: 700, letterSpacing: 1.2,
                  textTransform: 'uppercase', marginBottom: 1 }}>Ubicación</div>
                <div style={{ color: TEXTO, fontSize: 8.5, lineHeight: 1.4 }}>
                  Av. Túpac Amaru 187, 9 de Abril
                </div>
              </div>
            </div>
          </div>

          {/* Emergencias */}
          <div style={{
            padding: '5px 8px', borderRadius: 4,
            background: '#FEF2F2', border: `1.5px solid #FCA5A5`,
          }}>
            <div style={{ color: '#B91C1C', fontSize: 7, fontWeight: 900, letterSpacing: 1.5,
              textTransform: 'uppercase', marginBottom: 2 }}>⚠ Emergencias — Comunicarse</div>
            <div style={{ color: TEXTO, fontSize: 10.5, fontWeight: 800,
              fontFamily: 'monospace', letterSpacing: 0.8 }}>
              929 787 678  ·  997 731 007
            </div>
          </div>
        </div>

        {/* Columna derecha */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div>
            <SecTitle>Horarios de instrucción</SecTitle>

            {horarios.map(({ turno, hora }) => (
              <div key={turno} style={{
                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                padding: '4.5px 0', borderBottom: `1px solid #d1d5c8`,
              }}>
                <div style={{ color: TEXTO, fontSize: 9.5, fontWeight: 600 }}>{turno}</div>
                <div style={{ color: VERDE_OSC, fontSize: 9, fontFamily: 'monospace',
                  fontWeight: 700, letterSpacing: 0.3 }}>{hora}</div>
              </div>
            ))}
          </div>

          {/* Frase */}
          <div style={{
            textAlign: 'center', padding: '5px 4px',
            borderTop: `1px solid #d1d5c8`, marginTop: 4,
          }}>
            <div style={{ color: LABEL, fontSize: 7.5, fontStyle: 'italic', lineHeight: 1.5 }}>
              &ldquo;Forjamos tu camino hacia la vocación policial.
              Tu primera formación, nuestro mayor compromiso.&rdquo;
            </div>
          </div>
        </div>
      </div>

      {/* FOOTER */}
      <div style={{
        position: 'absolute', bottom: 0, left: 0, right: 0, height: 42,
        background: VERDE_OSC, borderTop: `2px solid ${AMARILLO}`,
        borderRadius: '0 0 10px 10px',
        display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center', gap: 1, zIndex: 3,
      }}>
        <span style={{ color: '#fff', fontSize: 9, fontWeight: 900, letterSpacing: 1.5 }}>
          ACADEMIA PRE CADETES CHARLY TÁCTICO TEDAX
        </span>
        <span style={{ color: `${AMARILLO}cc`, fontSize: 7, letterSpacing: 1 }}>
          Tarapoto · San Martín · Perú
        </span>
      </div>
    </div>
  )
}

// ══════════════════════════════════════════════════════════════════════════
// COMPONENTE PRINCIPAL
// ══════════════════════════════════════════════════════════════════════════

export function CarnetViewer({ alumno }: Props) {
  const frenteRef  = useRef<HTMLDivElement>(null)
  const reversoRef = useRef<HTMLDivElement>(null)
  const [downloading, setDownloading] = useState<'frente' | 'reverso' | null>(null)
  const [fotoData, setFotoData]       = useState<string | null>(null)

  useState(() => {
    if (!alumno.foto_url) return
    fetch(`/api/foto-proxy?url=${encodeURIComponent(alumno.foto_url)}`)
      .then(r => r.blob())
      .then(b => { const fr = new FileReader(); fr.onload = () => setFotoData(fr.result as string); fr.readAsDataURL(b) })
      .catch(() => setFotoData(null))
  })

  async function descargar(lado: 'frente' | 'reverso') {
    const ref = lado === 'frente' ? frenteRef : reversoRef
    if (!ref.current) return
    setDownloading(lado)
    try {
      const { toPng } = await import('html-to-image')
      const url = await toPng(ref.current, { pixelRatio: 3, backgroundColor: BG })
      const a = document.createElement('a')
      a.download = `carnet_${lado}_${alumno.apellido}_${alumno.nombre}.png`.replace(/\s+/g, '_')
      a.href = url
      a.click()
    } catch (e) { console.error(e) }
    finally { setDownloading(null) }
  }

  return (
    <div className="flex flex-col items-center gap-8">
      <div className="flex flex-col items-center gap-3">
        <p className="text-xs font-semibold text-zinc-400 uppercase tracking-widest">Frente</p>
        <div ref={frenteRef}>
          <CarnetFrente alumno={alumno} fotoData={fotoData} />
        </div>
        <Button onClick={() => descargar('frente')} disabled={downloading !== null}
          className="bg-amber-500 hover:bg-amber-400 text-black font-bold gap-2">
          {downloading === 'frente' ? <Loader2 className="size-4 animate-spin" /> : <Download className="size-4" />}
          {downloading === 'frente' ? 'Generando...' : 'Descargar frente'}
        </Button>
      </div>

      <div className="flex flex-col items-center gap-3">
        <p className="text-xs font-semibold text-zinc-400 uppercase tracking-widest">Reverso</p>
        <div ref={reversoRef}>
          <CarnetReverso />
        </div>
        <Button onClick={() => descargar('reverso')} disabled={downloading !== null}
          className="bg-zinc-700 hover:bg-zinc-600 text-white font-bold gap-2">
          {downloading === 'reverso' ? <Loader2 className="size-4 animate-spin" /> : <Download className="size-4" />}
          {downloading === 'reverso' ? 'Generando...' : 'Descargar reverso'}
        </Button>
      </div>
    </div>
  )
}
