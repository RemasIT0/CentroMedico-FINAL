/* =====================================================================
   REPROGRAMAR UN TURNO (recepción)
   ---------------------------------------------------------------------
   Pasa el turno a otro día u horario del MISMO médico, sin anularlo y
   dar uno nuevo. Sirve para:
     - el paciente que llama para cambiar el día,
     - el que no vino y pide otro turno,
     - los turnos que quedaron en un feriado o en una ausencia del médico.
   ===================================================================== */
import { useEffect, useState } from 'react';
import { api } from '../servicios/api';
import { hoy, fechaLarga, nombrePaciente } from '../utilidades/formato';
import { AvisoError } from './Basicos';
import { ElegirDiaYHora } from './DarTurno';
import { avisarListo } from './Notificaciones';

export default function Reprogramar({ turno, alTerminar }) {
  // Arranca en el día del turno si todavía no pasó; si ya pasó (no vino), en hoy
  const [fecha, setFecha] = useState(turno.fecha >= hoy() ? turno.fecha : hoy());
  const [hora, setHora] = useState('');
  const [error, setError] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [recargar, setRecargar] = useState(0);

  useEffect(() => setHora(''), [fecha]);

  async function guardar() {
    setGuardando(true);
    setError('');
    try {
      await api.post(`/turnos/${turno.id}/reprogramar`, { fecha, hora });
      avisarListo(`${nombrePaciente(turno)}: turno pasado al ${fechaLarga(fecha).toLowerCase()} a las ${hora}.`);
      alTerminar(true);
    } catch (e) {
      setError(e.message);
      setGuardando(false);
      setRecargar((n) => n + 1); // por si otro tomó ese cupo mientras tanto
    }
  }

  return (
    <div className="formulario">
      <div className="elegido">
        <i className="bi bi-calendar-event" aria-hidden="true" />
        <span>
          <strong>{nombrePaciente(turno)}</strong> · {turno.medico}
          <small className="debajo">Tenía turno el {fechaLarga(turno.fecha).toLowerCase()} a las {turno.hora}{turno.estado === 'ausente' ? ' y no vino' : ''}</small>
        </span>
      </div>
      <section className="paso">
        <h3>Nuevo día y horario</h3>
        <ElegirDiaYHora id="rp-fecha" medicoId={turno.medico_id} fecha={fecha} alCambiarFecha={setFecha} hora={hora} alElegirHora={setHora} recargar={recargar} />
      </section>
      <AvisoError>{error}</AvisoError>
      {hora && (
        <div className="botonera">
          <button type="button" className="boton" onClick={guardar} disabled={guardando}>
            {guardando ? 'Guardando…' : `Pasar al ${fechaLarga(fecha).toLowerCase()} a las ${hora}`}
          </button>
        </div>
      )}
    </div>
  );
}
