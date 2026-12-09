/* =====================================================================
   CONEXIÓN DE LA PÁGINA PÚBLICA CON EL SERVIDOR
   ---------------------------------------------------------------------
   ÚNICO archivo de la página pública que habla con el servidor
   (carpeta "servidor", rutas /api/publico en servidor/rutas/publico.ts).
   El resto de la página solo llama a las funciones de `api`.

   - La página NUNCA se conecta directo a la base de datos.
   - Los cupos los decide el servidor según los horarios de cada médico
     (los carga administración en el panel), así que nadie puede reservar
     un horario que no existe o que ya está tomado.

   Todas son async. Si algo falla lanzan un Error: la página ya muestra un
   mensaje en ese caso.
   ===================================================================== */

export const CONFIG = {
  // Dirección del servidor. Vacío = el mismo sitio (el servidor sirve la página).
  // En desarrollo (npm run dev) Vite reenvía /api al servidor (ver vite.config.ts).
  urlApi: '',
  // WhatsApp para pacientes sin registrar (sin "+" ni espacios).
  // A CONFIRMAR: mientras esté vacío no se muestra el botón de WhatsApp.
  whatsappContacto: '',
  // Panel de administración (botón "Área privada")
  urlPanelAdmin: import.meta.env.DEV ? 'http://localhost:5174/administracion/' : '/administracion/',
  // Días hacia adelante en los que se buscan fechas, y máximo de fechas disponibles
  diasABuscar: 21,
  maxDiasMostrados: 8,
  // Duración de cada turno en minutos (si el médico no tiene "duracionMin")
  duracionTurnoMin: 30,
};

// ---------------------------------------------------------------------
// Forma de los datos que manda el servidor
// ---------------------------------------------------------------------

// Un médico tal como lo usa la página
export type MedicoWeb = {
  id: string;                 // código para la web: "gaston-palacio"
  nombre: string;             // "Dr. Gastón Palacio"
  inicial: string;
  foto: string | null;
  horario: string;            // "Lunes y Martes de 16:00 a 20:30"
  nota: string | null;
  horas: Record<number, [string, string][]>; // { díaDeLaSemana: [["16:00", "20:30"], ...] }
  duracionMin: number;
};

export type Paciente = { dni: string; nombre: string; apellido: string };

export type TurnoNuevo = { dni: string; especialidad: string; medicoId: string; medicoNombre?: string; fecha: string; hora: string };

// Error con el código HTTP que respondió el servidor (404, 409...)
export class ErrorDelServidor extends Error {
  estado: number;

  constructor(mensaje: string, estado: number) {
    super(mensaje);
    this.estado = estado;
  }
}

async function pedir<T>(ruta: string, opciones?: RequestInit): Promise<T> {
  const respuesta = await fetch(`${CONFIG.urlApi}/api/publico${ruta}`, opciones);
  const datos = await respuesta.json().catch(() => null);
  if (!respuesta.ok) {
    throw new ErrorDelServidor(datos?.error || 'No se pudo conectar con el centro. Intentá nuevamente.', respuesta.status);
  }
  return datos as T;
}

export const api = {
  /** Médicos con turnos online: { especialidades: [...], medicosPorEspecialidad: {...} } */
  obtenerMedicos() {
    return pedir<{ especialidades: string[]; medicosPorEspecialidad: Record<string, MedicoWeb[]> }>('/medicos');
  },

  /** Busca un paciente por DNI. Devuelve { dni, nombre, apellido } o null si no está registrado. */
  async obtenerPaciente(dni: string): Promise<Paciente | null> {
    try {
      return await pedir<Paciente>(`/pacientes/${encodeURIComponent(dni)}`);
    } catch (error) {
      if (error instanceof ErrorDelServidor && (error.estado === 404 || error.estado === 400)) return null;
      throw error;
    }
  },

  /** Horarios NO disponibles de un médico en una fecha ("AAAA-MM-DD"). Ej: ["16:00", "17:30"]
      Incluye los ya reservados, los que ya pasaron y los días de vacaciones del médico. */
  obtenerTurnosOcupados(medicoId: string, fecha: string) {
    return pedir<string[]>(`/medicos/${encodeURIComponent(medicoId)}/ocupados?fecha=${fecha}`);
  },

  /** Feriados de los próximos 90 días: { "2026-12-25": "Navidad", ... }
      Los carga administración en el panel (sección Feriados). */
  obtenerFeriados() {
    return pedir<Record<string, string>>('/feriados');
  },

  /** Guarda un turno { dni, especialidad, medicoId, medicoNombre, fecha, hora }.
      Lanza Error si no se pudo (por ejemplo, si otro paciente tomó el horario). */
  async guardarTurno(turno: TurnoNuevo) {
    await pedir('/turnos', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        dni: turno.dni, especialidad: turno.especialidad, medicoId: turno.medicoId, fecha: turno.fecha, hora: turno.hora,
      }),
    });
  },

  /** Indicaciones del médico para sus pacientes (se escriben en el panel). "" si no hay. */
  async obtenerIndicaciones(medicoId: string) {
    return (await pedir<{ texto: string }>(`/medicos/${encodeURIComponent(medicoId)}/indicaciones`)).texto || '';
  },
};
