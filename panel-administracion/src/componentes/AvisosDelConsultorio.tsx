/* =====================================================================
   AVISOS DEL CONSULTORIO PARA RECEPCIÓN
   ---------------------------------------------------------------------
   Cuando un médico termina con un paciente (lo marca como atendido),
   a recepción le aparece un aviso en cualquier pantalla del panel:
     "Dr. Palacio terminó con Ríos, Carlos — Hacé pasar a Sosa, Marta"

   Cómo funciona (simple a propósito): cada 5 segundos se piden los
   turnos de hoy, con la misma sesión y los mismos permisos de siempre,
   y se comparan con los de la vez anterior. Si un turno pasó de
   "en consulta" a "atendido", se avisa. No hace falta nada especial en
   el servidor.

   Cada aviso suena con un "din-don" (utilidades/sonido.ts), salvo que
   se haya silenciado desde el tablero de Turnos.

   Se pone una sola vez en Aplicacion.tsx, solo para admin y secretaría.
   ===================================================================== */
import { useEffect, useRef } from 'react';
import { useDatos } from '../utilidades/useDatos';
import { hoy, nombrePaciente } from '../utilidades/formato';
import { avisarConsultorio } from './Notificaciones';
import { siguienteEnEspera } from './TableroDelConsultorio';
import { destrabarSonido, sonarAviso } from '../utilidades/sonido';
import type { EstadoTurno, Turno } from '../tipos';

export default function AvisosDelConsultorio() {
  const fecha = hoy();
  const turnos = useDatos<Turno[]>(`/turnos?fecha=${fecha}`, { cadaSegundos: 5 });
  const antes = useRef<Map<number, EstadoTurno> | null>(null);

  // El navegador solo deja sonar después de un clic o una tecla en la página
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
    // La primera vez solo se guarda cómo está todo (no se avisa lo que ya pasó)
    if (antes.current) {
      for (const t of turnos.datos) {
        // Si lo marcó recepción ("Ya salió"), ya lo sabe: no hace falta avisarle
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
