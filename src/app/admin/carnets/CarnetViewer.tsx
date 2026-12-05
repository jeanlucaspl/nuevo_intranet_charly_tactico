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

// ── Paleta ─────────────────────────────────────────────────────────────────
// El banner tiene fondo negro/camuflaje gris + amarillo.
// Propuesta: carbón oscuro + dorado. Negro/gris: continuidad visual con el
// banner. Dorado (#c8a800): eco del amarillo del banner, da jerarquía.

const CARBON1 = '#0d0d0d'   // carbón muy oscuro
const CARBON2 = '#1f1f1f'   // carbón medio
const CARBON3 = '#2e2e2e'   // carbón claro
const ORO     = '#c8a800'   // dorado (eco del amarillo del banner)

const BANNER_H = 89         // px — banner 1926×266 a 642px ancho: 266×(642/1926)≈89

const PW = 190              // ancho panel izquierdo

// ── Helpers de label/valor ─────────────────────────────────────────────────

const lbl = (txt: string) => (
  <div style={{ color: '#888', fontSize: 7, fontWeight: 700, letterSpacing: 1.8, marginBottom: 1 }}>{txt}</div>
)
const val = (txt: string | number | null | undefined, mono = false) => (
  <div style={{ color: '#111', fontSize: 12, fontWeight: 700, fontFamily: mono ? 'monospace' : 'inherit', letterSpacing: mono ? 1.5 : 0.2 }}>
    {txt ?? '—'}
  </div>
)

// ── Frente del carnet ───────────────────────────────────────────────────────

function CarnetFrente({ alumno, fotoData }: { alumno: AlumnoConApoderados; fotoData: string | null }) {
  const nombre    = `${alumno.apellido}, ${alumno.nombre}`
  const escuela   = alumno.escuela === 'oficiales'    ? 'Escuela de Oficiales'
                  : alumno.escuela === 'suboficiales' ? 'Escuela de Suboficiales'
                  : alumno.escuela ?? '—'
  const cadete    = alumno.sexo === 'F' ? 'CADETA' : 'CADETE'
  const apo       = alumno.apoderados?.[0] ?? null
  const matricula = `CHT-${new Date(alumno.creado_en).getFullYear()}-${alumno.id.slice(0,6).toUpperCase()}`

  return (
    <div style={{ width: 642, height: 405, borderRadius: 10, overflow: 'hidden',
      fontFamily: 'Arial, sans-serif', position: 'relative',
      boxShadow: '0 6px 28px rgba(0,0,0,0.4)', background: '#fff' }}>

      {/* BANNER */}
      <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: BANNER_H, zIndex: 3, overflow: 'hidden' }}>
        <img src="/banner_carnet.png" alt="banner"
          style={{ width: '100%', height: '100%', objectFit: 'fill', display: 'block' }} />
      </div>

      {/* PANEL IZQUIERDO — carbón oscuro */}
      <div style={{ position: 'absolute', top: BANNER_H, left: 0, width: PW, bottom: 32,
        background: `linear-gradient(160deg, ${CARBON1} 0%, ${CARBON2} 40%, ${CARBON3} 72%, ${CARBON2} 100%)`,
        overflow: 'hidden', zIndex: 1 }}>

        {/* Marca de agua diagonal — solo texto, sin logo */}
        <svg style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}>
          <defs>
            <linearGradient id="wg" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%"   stopColor={ORO} stopOpacity="0.04"/>
              <stop offset="48%"  stopColor={ORO} stopOpacity="0.14"/>
              <stop offset="52%"  stopColor="#fff" stopOpacity="0.16"/>
              <stop offset="100%" stopColor={ORO} stopOpacity="0.04"/>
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
        <div style={{ position: 'absolute', top: 14, left: 12, right: 12, height: 196,
          borderRadius: 5, overflow: 'hidden', background: '#0a0a0a',
          border: `2px solid rgba(200,168,0,0.5)`, boxShadow: '0 3px 12px rgba(0,0,0,0.6)' }}>
          {(fotoData || alumno.foto_url) ? (
            <img src={fotoData ?? alumno.foto_url!} alt="foto"
              style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center top' }} />
          ) : (
            <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center',
              justifyContent: 'center', color: '#555', fontSize: 11 }}>SIN FOTO</div>
          )}
        </div>

        {/* Badge CADETE */}
        <div style={{ position: 'absolute', top: 222, left: 12, right: 12, height: 22,
          background: `linear-gradient(90deg, ${ORO} 0%, #e0c000 50%, ${ORO} 100%)`,
          borderRadius: 3, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <span style={{ color: CARBON1, fontSize: 10, fontWeight: 900, letterSpacing: 2 }}>{cadete}</span>
        </div>

        {/* Matrícula */}
        <div style={{ position: 'absolute', top: 252, left: 0, right: 0, textAlign: 'center' }}>
          <div style={{ color: `rgba(200,168,0,0.5)`, fontSize: 7, letterSpacing: 1, marginBottom: 3 }}>N° MATRÍCULA</div>
          <div style={{ color: '#c8e090', fontSize: 9, fontWeight: 900, fontFamily: 'monospace', letterSpacing: 1.5 }}>{matricula}</div>
        </div>
      </div>

      {/* ZONA BLANCA — sin logo de marca de agua */}
      {/* (eliminado por decisión de diseño) */}

      {/* DATOS — panel derecho */}
      <div style={{ position: 'absolute', top: BANNER_H + 6, left: PW + 14, right: 12, bottom: 36,
        display: 'flex', flexDirection: 'column', justifyContent: 'space-evenly', zIndex: 1 }}>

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

        {/* F.Nac + Sexo + Postula */}
        <div style={{ display: 'flex', gap: 22 }}>
          <div>{lbl('F. NACIMIENTO')}{val(fmt(alumno.fecha_nacimiento))}</div>
          <div>{lbl('SEXO')}{val(alumno.sexo === 'M' ? 'Masculino' : alumno.sexo === 'F' ? 'Femenino' : '—')}</div>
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
                  <div style={{ color: '#888', fontSize: 6.5, fontWeight: 700, letterSpacing: 1.5 }}>DNI APO.</div>
                  <div style={{ color: '#333', fontSize: 11, fontFamily: 'monospace', letterSpacing: 1.5 }}>{apo.dni}</div>
                </div>
              )}
              {apo.telefono && (
                <div>
                  <div style={{ color: '#888', fontSize: 6.5, fontWeight: 700, letterSpacing: 1.5 }}>CELULAR APO.</div>
                  <div style={{ color: '#333', fontSize: 11, fontFamily: 'monospace', letterSpacing: 1 }}>{apo.telefono}</div>
                </div>
              )}
            </div>
          ) : (
            <div style={{ color: '#ccc', fontSize: 11 }}>—</div>
          )}
        </div>
      </div>

      {/* FOOTER */}
      <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: 32,
        background: `linear-gradient(90deg, ${CARBON1} 0%, ${CARBON2} 45%, ${CARBON1} 100%)`,
        borderTop: `3px solid ${ORO}`,
        display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, zIndex: 3 }}>
        <span style={{ color: ORO, fontSize: 7, opacity: 0.6 }}>✦</span>
        <span style={{ color: ORO, fontSize: 8.5, fontWeight: 700, letterSpacing: 2.5 }}>
          &ldquo; EL PRIMER ERROR ES EL ÚLTIMO &rdquo;
        </span>
        <span style={{ color: ORO, fontSize: 7, opacity: 0.6 }}>✦</span>
      </div>
    </div>
  )
}

// ── Reverso del carnet ──────────────────────────────────────────────────────

function CarnetReverso() {
  const horarios = [
    { turno: 'Mañana',   hora: '08:00 – 12:00 hrs' },
    { turno: 'Tarde',    hora: '15:00 – 19:00 hrs' },
    { turno: 'Nocturno', hora: '21:00 – 23:00 hrs' },
    { turno: 'Sáb. simulacro', hora: '10:00 – 12:00 hrs' },
  ]

  return (
    <div style={{ width: 642, height: 405, borderRadius: 10, overflow: 'hidden',
      fontFamily: 'Arial, sans-serif', position: 'relative',
      boxShadow: '0 6px 28px rgba(0,0,0,0.4)',
      background: `linear-gradient(160deg, ${CARBON1} 0%, ${CARBON2} 50%, ${CARBON1} 100%)` }}>

      {/* BANNER */}
      <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: BANNER_H, zIndex: 3, overflow: 'hidden' }}>
        <img src="/banner_carnet.png" alt="banner"
          style={{ width: '100%', height: '100%', objectFit: 'fill', display: 'block' }} />
      </div>

      {/* Marca de agua diagonal en el fondo */}
      <svg style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none', zIndex: 1 }}>
        <defs>
          <linearGradient id="wg2" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%"   stopColor={ORO} stopOpacity="0.03"/>
            <stop offset="50%"  stopColor={ORO} stopOpacity="0.09"/>
            <stop offset="100%" stopColor={ORO} stopOpacity="0.03"/>
          </linearGradient>
        </defs>
        <g transform="rotate(-28, 321, 202)"
           fontFamily="Arial Black, Arial, sans-serif"
           fontWeight="900" fontSize="13" letterSpacing="2" fill="url(#wg2)">
          {[-60,-20,20,60,100,140,180].map((x, i) => (
            <text key={i} x={x} y={80 + i * 48}>CHARLY TÁCTICO TEDAX</text>
          ))}
        </g>
      </svg>

      {/* CONTENIDO */}
      <div style={{ position: 'absolute', top: BANNER_H + 10, left: 0, right: 0, bottom: 32,
        display: 'flex', flexDirection: 'row', zIndex: 2, padding: '0 20px', gap: 16 }}>

        {/* Columna izquierda — Inversión */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-evenly', paddingRight: 12,
          borderRight: `1px solid rgba(200,168,0,0.25)` }}>

          <div>
            <div style={{ color: ORO, fontSize: 7.5, fontWeight: 900, letterSpacing: 2, textTransform: 'uppercase', marginBottom: 8 }}>
              Inversión en tu futuro
            </div>
            <div style={{ marginBottom: 8 }}>
              <div style={{ color: '#fff', fontSize: 11, fontWeight: 700, marginBottom: 2 }}>Matrícula: <span style={{ color: ORO }}>S/ 200.00</span></div>
              <div style={{ color: '#aaa', fontSize: 8.5, lineHeight: 1.4 }}>Incluye plan académico oficial{'\n'}(libros) + uniforme reglamentario</div>
            </div>
            <div>
              <div style={{ color: '#fff', fontSize: 11, fontWeight: 700, marginBottom: 2 }}>Mensualidad: <span style={{ color: ORO }}>S/ 300.00</span></div>
              <div style={{ color: '#aaa', fontSize: 8.5, lineHeight: 1.4 }}>Acceso a los tres turnos de instrucción</div>
            </div>
          </div>

          {/* Dirección */}
          <div style={{ marginTop: 6, padding: '6px 8px', borderRadius: 4,
            background: 'rgba(200,168,0,0.08)', border: `1px solid rgba(200,168,0,0.2)` }}>
            <div style={{ color: ORO, fontSize: 7, fontWeight: 700, letterSpacing: 1.5, marginBottom: 2 }}>UBICACIÓN</div>
            <div style={{ color: '#ddd', fontSize: 9, lineHeight: 1.4 }}>Av. Túpac Amaru 187, 9 de Abril</div>
            <div style={{ color: '#888', fontSize: 8, marginTop: 3 }}>📞 929 787 678  ·  997 731 007</div>
          </div>
        </div>

        {/* Columna derecha — Horarios */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-evenly' }}>
          <div>
            <div style={{ color: ORO, fontSize: 7.5, fontWeight: 900, letterSpacing: 2, textTransform: 'uppercase', marginBottom: 8 }}>
              Horarios de instrucción
            </div>
            {horarios.map(({ turno, hora }) => (
              <div key={turno} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                padding: '4px 0', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                <div style={{ color: '#ccc', fontSize: 9.5, fontWeight: 600 }}>{turno}</div>
                <div style={{ color: '#fff', fontSize: 9, fontFamily: 'monospace', letterSpacing: 0.5 }}>{hora}</div>
              </div>
            ))}
          </div>

          {/* Frase */}
          <div style={{ marginTop: 8, textAlign: 'center', padding: '6px 4px' }}>
            <div style={{ color: 'rgba(200,168,0,0.6)', fontSize: 7, letterSpacing: 1, fontStyle: 'italic', lineHeight: 1.5 }}>
              &ldquo;Forjamos tu camino hacia la vocación policial.{'\n'}Tu primera formación, nuestro mayor compromiso.&rdquo;
            </div>
          </div>
        </div>
      </div>

      {/* FOOTER */}
      <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: 32,
        background: `linear-gradient(90deg, ${CARBON1} 0%, ${CARBON2} 45%, ${CARBON1} 100%)`,
        borderTop: `3px solid ${ORO}`,
        display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, zIndex: 3 }}>
        <span style={{ color: ORO, fontSize: 7, opacity: 0.6 }}>✦</span>
        <span style={{ color: '#aaa', fontSize: 7.5, letterSpacing: 2 }}>
          ACADEMIA PRE POLICIAL CHARLY TÁCTICO TEDAX
        </span>
        <span style={{ color: ORO, fontSize: 7, opacity: 0.6 }}>✦</span>
      </div>
    </div>
  )
}

// ── Componente principal ────────────────────────────────────────────────────

export function CarnetViewer({ alumno }: Props) {
  const frenteRef = useRef<HTMLDivElement>(null)
  const reversoRef = useRef<HTMLDivElement>(null)
  const [downloading, setDownloading] = useState<'frente' | 'reverso' | null>(null)
  const [fotoData, setFotoData] = useState<string | null>(null)

  // Pre-cargar foto para html-to-image (evita CORS con Supabase)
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
      const url = await toPng(ref.current, { pixelRatio: 3, backgroundColor: '#ffffff' })
      const a = document.createElement('a')
      a.download = `carnet_${lado}_${alumno.apellido}_${alumno.nombre}.png`.replace(/\s+/g, '_')
      a.href = url
      a.click()
    } catch (e) { console.error(e) }
    finally { setDownloading(null) }
  }

  return (
    <div className="flex flex-col items-center gap-8">
      {/* Frente */}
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

      {/* Reverso */}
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
