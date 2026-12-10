// Validación de lo que llega de los formularios (nunca confiar en el navegador)
// Ej: leerCampos(req.body, { dni: { tipo: 'dni', obligatorio: true } })

// Error con mensaje para mostrarle al usuario
export class ErrorDeDatos extends Error {
  estado: number; // 400, 403, 404 o 409

  constructor(mensaje: string, estado = 400) {
    super(mensaje);
    this.estado = estado;
  }
}

export type TipoDeCampo = 'texto' | 'dni' | 'correo' | 'usuario' | 'fecha' | 'hora' | 'entero' | 'booleano' | 'opcion';

export type Regla = {
  tipo: TipoDeCampo;
  obligatorio?: boolean;
  nombre?: string;               // nombre para los mensajes
  max?: number;
  min?: number;
  valores?: readonly string[];   // para tipo opcion
  porDefecto?: boolean;
};

export type Reglas = Record<string, Regla>;

// tipo del valor según la regla
type ValorDe<R extends Regla> =
  R extends { tipo: 'opcion'; valores: readonly (infer V)[] } ? V
    : R['tipo'] extends 'entero' ? number
      : R['tipo'] extends 'booleano' ? boolean
        : string;

// lo que devuelve leerCampos (los obligatorios nunca son null)
export type DatosLeidos<RR extends Reglas> = {
  [K in keyof RR]: RR[K] extends { tipo: 'booleano' } | { obligatorio: true }
    ? ValorDe<RR[K]>
    : ValorDe<RR[K]> | null;
};

// cada formato devuelve [valor] o [null, "qué está mal"]
type Resultado = [unknown] | [null, string];

const FORMATOS: Record<TipoDeCampo, (v: unknown, regla: Regla) => Resultado> = {
  texto: (v, regla) => {
    const texto = String(v);
    if (regla.max && texto.length > regla.max) return [null, `no puede tener más de ${regla.max} caracteres`];
    return [texto];
  },
  dni: (v) => {
    // acepta puntos y espacios, pero no letras
    const dni = String(v).trim().replace(/[.\s-]/g, '');
    return /^\d{7,8}$/.test(dni) ? [dni] : [null, 'debe tener 7 u 8 números, sin letras'];
  },
  correo: (v) => {
    const correo = String(v).toLowerCase();
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo) && correo.length <= 150 ? [correo] : [null, 'no es un correo válido'];
  },
  // nombre de usuario tipo "lgomez"
  usuario: (v) => {
    const usuario = String(v).toLowerCase();
    return /^[a-z0-9._-]{3,40}$/.test(usuario)
      ? [usuario]
      : [null, 'debe tener de 3 a 40 caracteres: letras sin acentos, números, punto, guion o guion bajo (sin espacios)'];
  },
  fecha: (v) => {
    const fecha = String(v);
    const valida = /^\d{4}-\d{2}-\d{2}$/.test(fecha) && !Number.isNaN(Date.parse(`${fecha}T00:00:00Z`))
      && new Date(`${fecha}T00:00:00Z`).toISOString().startsWith(fecha); // descarta 2026-02-30
    return valida ? [fecha] : [null, 'no es una fecha válida'];
  },
  hora: (v) => {
    const hora = String(v).slice(0, 5);
    return /^([01]\d|2[0-3]):[0-5]\d$/.test(hora) ? [hora] : [null, 'no es una hora válida (HH:MM)'];
  },
  entero: (v, regla) => {
    const numero = Number(v);
    if (!Number.isInteger(numero)) return [null, 'debe ser un número entero'];
    if (regla.min !== undefined && numero < regla.min) return [null, `debe ser al menos ${regla.min}`];
    if (regla.max !== undefined && numero > regla.max) return [null, `no puede ser mayor a ${regla.max}`];
    return [numero];
  },
  booleano: (v) => [v === true || v === 'true' || v === 1 || v === '1'],
  opcion: (v, regla) => {
    const valores = regla.valores ?? [];
    return valores.includes(v as string) ? [v] : [null, `debe ser uno de: ${valores.join(', ')}`];
  },
};

// Revisa y limpia los campos del formulario según las reglas
export function leerCampos<const RR extends Reglas>(cuerpo: unknown, reglas: RR): DatosLeidos<RR> {
  const entrada = (cuerpo ?? {}) as Record<string, unknown>;
  const datos: Record<string, unknown> = {};
  for (const [campo, regla] of Object.entries(reglas)) {
    let valor = entrada[campo];
    if (typeof valor === 'string') valor = valor.trim();
    const nombreVisible = regla.nombre || campo.replaceAll('_', ' ');

    if (valor === undefined || valor === null || valor === '') {
      if (regla.obligatorio) throw new ErrorDeDatos(`Falta completar: ${nombreVisible}.`);
      datos[campo] = regla.tipo === 'booleano' ? Boolean(regla.porDefecto) : null;
      continue;
    }
    const [limpio, problema] = FORMATOS[regla.tipo](valor, regla);
    if (problema) throw new ErrorDeDatos(`El campo "${nombreVisible}" ${problema}.`);
    datos[campo] = limpio;
  }
  return datos as DatosLeidos<RR>;
}

// Lee el id de la URL (/pacientes/15)
export function leerId(valor: unknown): number {
  const id = Number(valor);
  if (!Number.isInteger(id) || id <= 0) throw new ErrorDeDatos('Identificador inválido.', 404);
  return id;
}
