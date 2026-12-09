/* =====================================================================
   VALIDACIÓN DE LOS DATOS QUE LLEGAN DE LOS FORMULARIOS
   ---------------------------------------------------------------------
   Nunca se confía en lo que manda el navegador: todo se revisa acá antes
   de llegar a la base de datos.

   Uso:
     const datos = leerCampos(req.body, {
       dni:    { tipo: 'dni', obligatorio: true },
       nombre: { tipo: 'texto', max: 100, obligatorio: true },
     });
   Devuelve solo esos campos, limpios. Si algo está mal, lanza un
   ErrorDeDatos con un mensaje que se le muestra al usuario.
   ===================================================================== */

// Error "esperable": se muestra el mensaje tal cual al usuario
export class ErrorDeDatos extends Error {
  constructor(mensaje, estado = 400) {
    super(mensaje);
    this.estado = estado; // 400 = datos mal cargados, 403 = sin permiso, 404 = no existe, 409 = conflicto
  }
}

const FORMATOS = {
  texto: (v, regla) => {
    const texto = String(v);
    if (regla.max && texto.length > regla.max) return [null, `no puede tener más de ${regla.max} caracteres`];
    return [texto];
  },
  dni: (v) => {
    const dni = String(v).replace(/\D/g, ''); // acepta "12.345.678"
    return /^\d{7,8}$/.test(dni) ? [dni] : [null, 'debe tener 7 u 8 números'];
  },
  correo: (v) => {
    const correo = String(v).toLowerCase();
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo) && correo.length <= 150 ? [correo] : [null, 'no es un correo válido'];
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
  opcion: (v, regla) => (regla.valores.includes(v) ? [v] : [null, `debe ser uno de: ${regla.valores.join(', ')}`]),
};

export function leerCampos(cuerpo, reglas) {
  const datos = {};
  for (const [campo, regla] of Object.entries(reglas)) {
    let valor = cuerpo?.[campo];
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
  return datos;
}

// Número de id que viene en la dirección (/pacientes/15)
export function leerId(valor) {
  const id = Number(valor);
  if (!Number.isInteger(id) || id <= 0) throw new ErrorDeDatos('Identificador inválido.', 404);
  return id;
}
