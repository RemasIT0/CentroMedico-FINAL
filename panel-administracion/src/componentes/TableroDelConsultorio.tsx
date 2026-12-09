/* =====================================================================
   TABLERO DEL CONSULTORIO (recepción, solo HOY)
   ---------------------------------------------------------------------
   Una tarjeta por médico con sus pacientes del día, por color:
     VERDE  en consulta ahora (el médico lo llamó)
     ROJO   ya llegó y está esperando ser atendido
     AZUL   ya fue atendido
   Arriba de cada tarjeta dice si el médico está libre y a quién hay que
   hacer pasar. Los que todavía no llegaron se cuentan aparte.
   Usa la misma lista de turnos que la pantalla "Turnos" (no pide nada nuevo).
   ===================================================================== */
import { useState } from 'react';
import { nombrePaciente } from '../utilidades/formato';
import { activarSonido, destrabarSonido, sonarAviso, sonidoActivado } from '../utilidades/sonido';
import type { Turno } from '../tipos';

// El primero que espera (por horario): a ese hay que hacer pasar
export const siguienteEnEspera = (turnos: Turno[], medicoId: number) =>
  turnos.filter((t) => t.medico_id === medicoId && t.estado === 'en_espera').sort((a, b) => a.hora.localeCompare(b.hora))[0];

const COLOR = { atendiendo: ['chip-consulta', 'en consulta'], en_espera: ['chip-espera', 'esperando'], atendido: ['chip-atendido', 'ya atendido'] } as const;
const ORDEN = ['atendiendo', 'en_espera', 'atendido'] as const;

// Prender o apagar el "din-don" de los avisos (al prenderlo suena una vez, para probar el volumen)
function BotonSonido() {
  const [activo, setActivo] = useState(sonidoActivado);
  const cambiar = () => {
    activarSonido(!activo);
    setActivo(!activo);
    if (!activo) { destrabarSonido(); sonarAviso(); }
  };
  return (
    <button type="button" className="boton boton-texto boton-sonido" onClick={cambiar} aria-pressed={activo}
      title={activo ? 'Silenciar el sonido de los avisos' : 'Activar el sonido de los avisos'}>
      <i className={`bi ${activo ? 'bi-bell' : 'bi-bell-slash'}`} aria-hidden="true" /> {activo ? 'Sonido activado' : 'Sonido apagado'}
    </button>
  );
}

export default function TableroDelConsultorio({ turnos }: { turnos: Turno[] }) {
  // Un médico cuyo único turno del día está anulado no tiene nada que mostrar
  const medicos = [...new Map(turnos.filter((t) => t.estado !== 'cancelado').map((t) => [t.medico_id, t.medico])).entries()];
  return (
    <section className="tablero" aria-label="Tablero del consultorio">
      <div className="tablero-cabeza">
        <h2>Consultorios ahora</h2>
        <div className="leyenda" aria-hidden="true">
          <span><i className="chip-consulta" /> En consulta</span>
          <span><i className="chip-espera" /> Esperando</span>
          <span><i className="chip-atendido" /> Ya atendido</span>
        </div>
        <BotonSonido />
      </div>
      {!medicos.length && (
        <p className="tablero-vacio">Hoy no hay pacientes con turno todavía. Cuando un médico atienda, acá vas a ver en qué consultorio está cada paciente.</p>
      )}
      <div className="tablero-medicos">
        {medicos.map(([medicoId, medico]) => {
          const suyos = turnos.filter((t) => t.medico_id === medicoId);
          const adentro = suyos.find((t) => t.estado === 'atendiendo');
          const sigue = siguienteEnEspera(turnos, medicoId);
          const porLlegar = suyos.filter((t) => t.estado === 'pendiente').length;
          const visibles = ORDEN.flatMap((estado) => suyos.filter((t) => t.estado === estado).sort((a, b) => a.hora.localeCompare(b.hora)));
          return (
            <article key={medicoId} className="tablero-medico">
              <h3>{medico}</h3>
              {suyos[0]?.maneja_recepcion && <p className="tablero-recepcion"><i className="bi bi-person-badge" aria-hidden="true" /> Lo maneja recepción</p>}
              {adentro
                ? <p className="tablero-estado">Atendiendo a {nombrePaciente(adentro)}</p>
                : sigue
                  ? <p className="tablero-estado libre"><i className="bi bi-arrow-right-circle" aria-hidden="true" /> Libre: hacé pasar a {nombrePaciente(sigue)}</p>
                  : <p className="tablero-estado">Libre · nadie esperando</p>}
              {visibles.length > 0 && (
                <ul className="tablero-pacientes" style={{ listStyle: 'none', padding: 0, margin: 0 }}>
                  {visibles.map((t) => {
                    const [clase, texto] = COLOR[t.estado as keyof typeof COLOR];
                    return (
                      <li key={t.id} className={`paciente-chip ${clase}`} title={`${t.hora} · ${nombrePaciente(t)}: ${texto}`}>
                        <b>{t.hora}</b> {t.paciente_apellido}<span className="oculto-visual">: {texto}</span>
                      </li>
                    );
                  })}
                </ul>
              )}
              {porLlegar > 0 && <p className="tablero-por-llegar">{porLlegar} {porLlegar === 1 ? 'paciente todavía no llegó' : 'pacientes todavía no llegaron'}</p>}
            </article>
          );
        })}
      </div>
    </section>
  );
}
