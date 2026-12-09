/* =====================================================================
   REPROGRAMAR UN TURNO (recepción)
   ---------------------------------------------------------------------
   Pasa el turno a otro día, horario o médico, sin anularlo y dar uno
   nuevo. Sirve para:
     - el paciente que llama para cambiar el día,
     - el que prefiere atenderse con otro médico,
     - el que no vino y pide otro turno,
     - los turnos que quedaron en un feriado o en una ausencia del médico.
   ===================================================================== */
import { useEffect, useState } from 'react';
import { api, mensajeDe } from '../servicios/api';
import { useDatos } from '../utilidades/useDatos';
import { hoy, fechaLarga, nombrePaciente } from '../utilidades/formato';
import { AvisoError, Campo, Icono } from './Basicos';
import { ElegirDiaYHora } from './DarTurno';
import { avisarListo } from './Notificaciones';
import type { Medico, Turno } from '../tipos';

export default function Reprogramar({ turno, alTerminar }: { turno: Turno; alTerminar: (cambio: boolean) => void }) {
  // Arranca en el día del turno si todavía no pasó; si ya pasó (no vino), en hoy
  const [fecha, setFecha] = useState(turno.fecha >= hoy() ? turno.fecha : hoy());
  const [hora, setHora] = useState('');
  const [error, setError] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [recargar, setRecargar] = useState(0);
  const [medicoId, setMedicoId] = useState(String(turno.medico_id));
  const [especialidadId, setEspecialidadId] = useState('');

  const medicos = useDatos<Medico[]>('/medicos');
  const activos = (medicos.datos || []).filter((m) => m.activo || m.id === turno.medico_id);
  const medico = activos.find((m) => String(m.id) === medicoId);
  const cambiaDeMedico = medicoId !== String(turno.medico_id);
  // Si el nuevo médico atiende varias especialidades y no la que tenía el turno, hay que elegir
  const hayQueElegirEspecialidad = cambiaDeMedico && medico !== undefined && medico.especialidades.length > 1
    && !medico.especialidades.some((e) => e.id === turno.especialidad_id);

  useEffect(() => setHora(''), [fecha, medicoId]);
  useEffect(() => setEspecialidadId(''), [medicoId]);

  async function guardar() {
    setGuardando(true);
    setError('');
    try {
      await api.post(`/turnos/${turno.id}/reprogramar`, {
        fecha, hora, medico_id: Number(medicoId), especialidad_id: especialidadId ? Number(especialidadId) : null,
      });
      const conQuien = cambiaDeMedico && medico ? ` con ${medico.titulo} ${medico.apellido}` : '';
      avisarListo(`${nombrePaciente(turno)}: turno pasado al ${fechaLarga(fecha).toLowerCase()} a las ${hora}${conQuien}.`);
      alTerminar(true);
    } catch (e) {
      setError(mensajeDe(e));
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
        <h3>Médico</h3>
        <div className="campos">
          <Campo etiqueta="Con quién se atiende" id="rp-medico" ancho>
            <select id="rp-medico" className="entrada" value={medicoId} onChange={(e) => setMedicoId(e.target.value)}>
              {activos.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.titulo} {m.apellido}, {m.nombre} — {m.especialidades.map((e) => e.nombre).join(', ')}{m.id === turno.medico_id ? ' (el mismo)' : ''}
                </option>
              ))}
            </select>
          </Campo>
          {hayQueElegirEspecialidad && (
            <Campo etiqueta="Especialidad" id="rp-especialidad">
              <select id="rp-especialidad" className="entrada" value={especialidadId} onChange={(e) => setEspecialidadId(e.target.value)}>
                <option value="">Elegí…</option>
                {medico!.especialidades.map((e) => <option key={e.id} value={e.id}>{e.nombre}</option>)}
              </select>
            </Campo>
          )}
        </div>
      </section>
      <section className="paso">
        <h3>Nuevo día y horario</h3>
        <ElegirDiaYHora id="rp-fecha" medicoId={medicoId} fecha={fecha} alCambiarFecha={setFecha} hora={hora} alElegirHora={setHora} recargar={recargar} />
      </section>
      <AvisoError>{error}</AvisoError>
      {hora && (
        <div className="botonera">
          <button type="button" className="boton" onClick={guardar} disabled={guardando || (hayQueElegirEspecialidad && !especialidadId)}>
            <Icono nombre="calendar-check" /> {guardando ? 'Guardando…' : `Pasar al ${fechaLarga(fecha).toLowerCase()} a las ${hora}${cambiaDeMedico && medico ? ` con ${medico.titulo} ${medico.apellido}` : ''}`}
          </button>
        </div>
      )}
    </div>
  );
}
