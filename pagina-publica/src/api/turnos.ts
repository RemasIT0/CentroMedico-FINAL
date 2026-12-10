// Conexión de la web con el servidor (/api/publico). Los cupos los decide el servidor.

export const CONFIG = {
  // vacío = mismo sitio (en desarrollo Vite pasa /api al servidor)
  urlApi: '',
  // WhatsApp (falta confirmar el número, vacío no se muestra)
  whatsappContacto: '',
  // link al panel
  urlPanelAdmin: import.meta.env.DEV ? 'http://localhost:5174/administracion/' : '/administracion/',
  // cuántos días buscar y cuántos mostrar
  diasABuscar: 21,
  maxDiasMostrados: 8,
  // duración por defecto
  duracionTurnoMin: 30,
};


// médico como lo usa la página
export type MedicoWeb = {
  id: string;                 // "gaston-palacio"
  nombre: string;
  inicial: string;
  foto: string | null;
  horario: string;
  nota: string | null;
  horas: Record<number, [string, string][]>; // franjas por día de la semana
  duracionMin: number;
};

export type Paciente = { dni: string; nombre: string; apellido: string };

export type TurnoNuevo = { dni: string; especialidad: string; medicoId: string; medicoNombre?: string; fecha: string; hora: string };

// error con el código HTTP
export class ErrorDelServidor extends Error {
  estado: number;

  constructor(mensaje: string, estado: number) {
    super(mensaje);
    this.estado = estado;
  }
}

// Hace el pedido y tira error si falla
async function pedir<T>(ruta: string, opciones?: RequestInit): Promise<T> {
  const respuesta = await fetch(`${CONFIG.urlApi}/api/publico${ruta}`, opciones);
  const datos = await respuesta.json().catch(() => null);
  if (!respuesta.ok) {
    throw new ErrorDelServidor(datos?.error || 'No se pudo conectar con el centro. Intentá nuevamente.', respuesta.status);
  }
  return datos as T;
}

export const api = {
  // Médicos con turnos online
  obtenerMedicos() {
    return pedir<{ especialidades: string[]; medicosPorEspecialidad: Record<string, MedicoWeb[]> }>('/medicos');
  },

  // Busca el paciente por DNI (null si no está)
  async obtenerPaciente(dni: string): Promise<Paciente | null> {
    try {
      return await pedir<Paciente>(`/pacientes/${encodeURIComponent(dni)}`);
    } catch (error) {
      if (error instanceof ErrorDelServidor && (error.estado === 404 || error.estado === 400)) return null;
      throw error;
    }
  },

  // Horarios que no se pueden reservar ese día
  obtenerTurnosOcupados(medicoId: string, fecha: string) {
    return pedir<string[]>(`/medicos/${encodeURIComponent(medicoId)}/ocupados?fecha=${fecha}`);
  },

  // Feriados de los próximos 90 días
  obtenerFeriados() {
    return pedir<Record<string, string>>('/feriados');
  },

  // Guarda el turno
  async guardarTurno(turno: TurnoNuevo) {
    await pedir('/turnos', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        dni: turno.dni, especialidad: turno.especialidad, medicoId: turno.medicoId, fecha: turno.fecha, hora: turno.hora,
      }),
    });
  },

  // Indicaciones del médico ("" si no hay)
  async obtenerIndicaciones(medicoId: string) {
    return (await pedir<{ texto: string }>(`/medicos/${encodeURIComponent(medicoId)}/indicaciones`)).texto || '';
  },
};
