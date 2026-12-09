/* =====================================================================
   CONEXIÓN DE LA PÁGINA PÚBLICA CON EL SERVIDOR
   ---------------------------------------------------------------------
   ÚNICO archivo de la página pública que habla con el servidor
   (carpeta "servidor", rutas /api/publico en servidor/rutas/publico.js).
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
  // En desarrollo (npm run dev) Vite reenvía /api al servidor (ver vite.config.js).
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

async function pedir(ruta, opciones) {
  const respuesta = await fetch(`${CONFIG.urlApi}/api/publico${ruta}`, opciones);
  const datos = await respuesta.json().catch(() => null);
  if (!respuesta.ok) {
    const error = new Error(datos?.error || 'No se pudo conectar con el centro. Intentá nuevamente.');
    error.estado = respuesta.status;
    throw error;
  }
  return datos;
}

export const api = {
  /** Médicos con turnos online: { especialidades: [...], medicosPorEspecialidad: {...} } */
  obtenerMedicos() {
    return pedir('/medicos');
  },

  /** Busca un paciente por DNI. Devuelve { dni, nombre, apellido } o null si no está registrado. */
  async obtenerPaciente(dni) {
    try {
      return await pedir(`/pacientes/${encodeURIComponent(dni)}`);
    } catch (error) {
      if (error.estado === 404 || error.estado === 400) return null;
      throw error;
    }
  },

  /** Horarios NO disponibles de un médico en una fecha ("AAAA-MM-DD"). Ej: ["16:00", "17:30"]
      Incluye los ya reservados, los que ya pasaron y los días de vacaciones del médico. */
  obtenerTurnosOcupados(medicoId, fecha) {
    return pedir(`/medicos/${encodeURIComponent(medicoId)}/ocupados?fecha=${fecha}`);
  },

  /** Feriados de los próximos 90 días: { "2026-12-25": "Navidad", ... }
      Los carga administración en el panel (sección Feriados). */
  obtenerFeriados() {
    return pedir('/feriados');
  },

  /** Guarda un turno { dni, especialidad, medicoId, medicoNombre, fecha, hora }.
      Lanza Error si no se pudo (por ejemplo, si otro paciente tomó el horario). */
  async guardarTurno(turno) {
    await pedir('/turnos', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        dni: turno.dni, especialidad: turno.especialidad, medicoId: turno.medicoId, fecha: turno.fecha, hora: turno.hora,
      }),
    });
  },

  /** Indicaciones del médico para sus pacientes (se escriben en el panel). "" si no hay. */
  async obtenerIndicaciones(medicoId) {
    return (await pedir(`/medicos/${encodeURIComponent(medicoId)}/indicaciones`)).texto || '';
  },
};
