// Aviso a recepción cuando un médico termina con un paciente (con din-don)
import { useEffect, useRef } from 'react';
import { useDatos } from '../utilidades/useDatos';
import { hoy, nombrePaciente } from '../utilidades/formato';
import { avisarConsultorio } from './Notificaciones';
import { siguienteEnEspera } from './TableroDelConsultorio';
import { destrabarSonido, sonarAviso } from '../utilidades/sonido';
import type { EstadoTurno, Turno } from '../tipos';

// Revisa los turnos y avisa los que terminaron
export default function AvisosDelConsultorio() {
  const fecha = hoy();
  const turnos = useDatos<Turno[]>(`/turnos?fecha=${fecha}`, { cadaSegundos: 5 });
  const antes = useRef<Map<number, EstadoTurno> | null>(null);

  // destraba el sonido con el primer clic
  useEffect(() => {
    window.addEventListener('pointerdown', destrabarSonido);
    window.addEventListener('keydown', destrabarSonido);
    return () => {
      window.removeEventListener('pointerdown', destrabarSonido);
      window.removeEventListener('keydown', destrabarSonido);
    };
  }, []);

  useEffect(() => {
    if (!turnos.datos) return;
    const ahora = new Map(turnos.datos.map((t) => [t.id, t.estado]));
    // la primera vez no avisa nada, solo guarda
    if (antes.current) {
      for (const t of turnos.datos) {
        // si lo marcó recepción ya lo sabe
        if (antes.current.get(t.id) === 'atendiendo' && t.estado === 'atendido' && t.manejado_por !== 'recepcion') {
          const sigue = siguienteEnEspera(turnos.datos, t.medico_id);
          sonarAviso();
          avisarConsultorio(
            `${t.medico} terminó con ${nombrePaciente(t)}`,
            sigue ? `Hacé pasar a ${nombrePaciente(sigue)} (turno de las ${sigue.hora}).` : 'No hay nadie esperando para este médico.',
          );
        }
      }
    }
    antes.current = ahora;
  }, [turnos.datos]);

  return null;
}
