// ============================================================
// Tipos TypeScript — Intranet Charly Táctico
// Refleja el schema de Supabase (supabase/schema.sql)
// ============================================================

export type Database = {
  public: {
    Tables: {
      alumnos: { Row: Alumno; Insert: AlumnoInsert; Update: Partial<AlumnoInsert> }
      materias: { Row: Materia; Insert: MateriaInsert; Update: Partial<MateriaInsert> }
      aulas: { Row: Aula; Insert: AulaInsert; Update: Partial<AulaInsert> }
      bloques_asistencia: { Row: BloqueAsistencia; Insert: BloqueAsistenciaInsert; Update: Partial<BloqueAsistenciaInsert> }
      asistencias: { Row: Asistencia; Insert: AsistenciaInsert; Update: Partial<AsistenciaInsert> }
      banco_preguntas: { Row: BancoPregunta; Insert: BancoPreguntaInsert; Update: Partial<BancoPreguntaInsert> }
      banco_subitems: { Row: BancoSubitem; Insert: BancoSubitemInsert; Update: Partial<BancoSubitemInsert> }
      banco_alternativas: { Row: BancoAlternativa; Insert: BancoAlternativaInsert; Update: Partial<BancoAlternativaInsert> }
      banco_soluciones: { Row: BancoSolucion; Insert: BancoSolucionInsert; Update: Partial<BancoSolucionInsert> }
      practicas: { Row: Practica; Insert: PracticaInsert; Update: Partial<PracticaInsert> }
      practica_preguntas: { Row: PracticaPregunta; Insert: PracticaPreguntaInsert; Update: Partial<PracticaPreguntaInsert> }
      resultados_examen: { Row: ResultadoExamen; Insert: ResultadoExamenInsert; Update: Partial<ResultadoExamenInsert> }
      pagos: { Row: Pago; Insert: PagoInsert; Update: Partial<PagoInsert> }
      ingresos: { Row: Ingreso; Insert: IngresoInsert; Update: Partial<IngresoInsert> }
      apoderados: { Row: Apoderado; Insert: ApoderadoInsert; Update: Partial<ApoderadoInsert> }
    }
  }
}

// ── Alumnos ───────────────────────────────────────────────────

export type Alumno = {
  id: string
  nombre: string
  apellido: string
  dni: string | null
  email: string | null
  telefono: string | null
  telefono2: string | null
  sexo: 'M' | 'F' | null
  fecha_nacimiento: string | null
  direccion: string | null
  talla_uniforme: string | null
  talla: number | null       // altura en cm
  peso: number | null        // peso en kg
  escuela: string | null
  turno: 'mañana' | 'tarde' | 'noche' | null
  ingreso_pnp: boolean
  foto_url: string | null
  face_embedding: number[] | null   // vector 512D
  activo: boolean
  creado_en: string
}

export type AlumnoInsert = Omit<Alumno, 'id' | 'creado_en' | 'ingreso_pnp'> & {
  ingreso_pnp?: boolean
}

// ── Materias ──────────────────────────────────────────────────

export type Materia = {
  id: string
  nombre: string
  sector: 'academico' | 'fisico' | 'entrevista' | null
  activo: boolean
  creado_en: string
}

export type MateriaInsert = Omit<Materia, 'id' | 'creado_en'>

// ── Aulas ─────────────────────────────────────────────────────

export type Aula = {
  id: string
  nombre: string
  activo: boolean
  creado_en: string
}

export type AulaInsert = Omit<Aula, 'id' | 'creado_en'>

// ── Bloques de asistencia ─────────────────────────────────────

export type BloqueAsistencia = {
  id: string
  materia_id: string | null
  aula_id: string | null
  fecha: string
  hora_apertura: string
  hora_cierre: string | null
  cerrado: boolean
  creado_en: string
  // joins opcionales
  materia?: Materia
  aula?: Aula
}

export type BloqueAsistenciaInsert = Omit<BloqueAsistencia, 'id' | 'creado_en' | 'materia' | 'aula'>

// ── Asistencias ───────────────────────────────────────────────

export type Asistencia = {
  id: string
  alumno_id: string
  bloque_id: string
  hora: string
  verificado_facial: boolean
  // joins opcionales
  alumno?: Alumno
  bloque?: BloqueAsistencia
}

export type AsistenciaInsert = Omit<Asistencia, 'id' | 'alumno' | 'bloque'>

// ── Banco de preguntas ────────────────────────────────────────

export type BancoPregunta = {
  id: string
  materia_id: string | null
  subtema: string
  tipo: 'simple' | 'texto_base'
  enunciado_texto: string
  enunciado_imagen_url: string | null
  enunciado_post: string
  activo: boolean
  creado_en: string
  // joins opcionales
  materia?: Materia
  subitems?: BancoSubitem[]
  alternativas?: BancoAlternativa[]
  soluciones?: BancoSolucion[]
}

export type BancoPreguntaInsert = Omit<BancoPregunta, 'id' | 'creado_en' | 'materia' | 'subitems' | 'alternativas' | 'soluciones'>

export type BancoSubitem = {
  id: string
  pregunta_id: string
  orden: number
  texto: string
  imagen_url: string | null
  alternativas?: BancoAlternativa[]
  soluciones?: BancoSolucion[]
}

export type BancoSubitemInsert = Omit<BancoSubitem, 'id' | 'alternativas' | 'soluciones'>

export type BancoAlternativa = {
  id: string
  pregunta_id: string | null
  subitem_id: string | null
  orden: number    // 0=A, 1=B, 2=C, 3=D, 4=E
  texto: string
  imagen_url: string | null
}

export type BancoAlternativaInsert = Omit<BancoAlternativa, 'id'>

export type BancoSolucion = {
  id: string
  pregunta_id: string | null
  subitem_id: string | null
  alternativa_correcta: number | null   // 0-4
  desarrollo_texto: string
  desarrollo_imagen_url: string | null
}

export type BancoSolucionInsert = Omit<BancoSolucion, 'id'>

// ── Prácticas ─────────────────────────────────────────────────

export type Practica = {
  id: string
  titulo: string
  materia_id: string | null
  fecha: string
  creado_en: string
  materia?: Materia
  preguntas?: PracticaPregunta[]
}

export type PracticaInsert = Omit<Practica, 'id' | 'creado_en' | 'materia' | 'preguntas'>

export type PracticaPregunta = {
  id: string
  practica_id: string
  pregunta_id: string
  subitem_id: string | null
  orden: number
  pregunta?: BancoPregunta
  subitem?: BancoSubitem
}

export type PracticaPreguntaInsert = Omit<PracticaPregunta, 'id' | 'pregunta' | 'subitem'>

// ── Resultados ────────────────────────────────────────────────

export type ResultadoExamen = {
  id: string
  practica_id: string
  alumno_id: string
  respuestas: Record<string, string> | null   // {"1":"A","2":"C",...}
  puntaje: number | null
  fecha: string
  via_omr: boolean
  alumno?: Alumno
  practica?: Practica
}

export type ResultadoExamenInsert = Omit<ResultadoExamen, 'id' | 'alumno' | 'practica'>

// ── Pagos ─────────────────────────────────────────────────────

export type Pago = {
  id: string
  alumno_id: string
  monto: number
  concepto: string
  metodo: 'efectivo' | 'transferencia' | 'yape' | 'plin' | 'otro' | null
  fecha: string
  notas: string | null
  creado_en: string
  alumno?: Alumno
}

export type PagoInsert = Omit<Pago, 'id' | 'creado_en' | 'alumno'>

// ── Respuestas del servidor API (FastAPI local) ───────────────

export type VerificarCaraResponse =
  | { identificado: true;  alumno_id: string; similitud: number }
  | { identificado: false; motivo: string }

export type RegistrarCaraResponse = {
  embedding: number[]
}

export type OmrResultado = {
  q: number
  detected: string | null   // 'A'|'B'|'C'|'D'|'E' o null
  status: 'ok' | 'blank' | 'double'
  counts: number[]
}

export type OmrResponse = {
  results: OmrResultado[]
  dni: string
}

// ── Helpers ───────────────────────────────────────────────────

export const LETRAS = ['A', 'B', 'C', 'D', 'E'] as const
export type Letra = typeof LETRAS[number]

export const SECTORES = {
  academico:  'Académico',
  fisico:     'Físico',
  entrevista: 'Entrevista',
} as const

export const TURNOS = {
  mañana: 'Mañana',
  tarde:  'Tarde',
  noche:  'Noche',
} as const

export const METODOS_PAGO = {
  efectivo:      'Efectivo',
  transferencia: 'Transferencia',
  yape:          'Yape',
  plin:          'Plin',
  otro:          'Otro',
} as const

// ── Ingresos ──────────────────────────────────────────────────

export type Ingreso = {
  id: string
  alumno_id: string
  tipo: 'entrada' | 'salida'
  hora: string
  similitud: number | null
  creado_en: string
  alumno?: Pick<Alumno, 'id' | 'nombre' | 'apellido' | 'foto_url'>
}

export type IngresoInsert = Omit<Ingreso, 'id' | 'creado_en' | 'alumno'>

// ── Apoderados ────────────────────────────────────────────────

export type Apoderado = {
  id: string
  alumno_id: string
  nombre: string
  dni: string | null
  telefono: string | null
  creado_en: string
}

export type ApoderadoInsert = Omit<Apoderado, 'id' | 'creado_en'>
