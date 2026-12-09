/* =====================================================================
   MI AGENDA (médico)
   ---------------------------------------------------------------------
   Izquierda: el paciente que se está atendiendo (o el que sigue, si no
   hay nadie en consulta), con su último diagnóstico y alergias, y los
   botones para llamar, registrar la consulta o marcar que no vino.
   Derecha: la agenda del día, un renglón por cupo (los libres también).

   Se actualiza sola cada 20 segundos: cuando recepción marca que un
   paciente llegó, el médico lo ve sin recargar.
   ===================================================================== */
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../servicios/api';
import { useSesion } from '../sesion/ContextoSesion';
import { useDatos } from '../utilidades/useDatos';
import { hoy, sumarDias, fechaLarga, dniConPuntos, edad, nombrePaciente } from '../utilidades/formato';
import { Sello, AvisoError, Cargando, Vacio, Campo } from '../componentes/Basicos';
import { avisarListo } from '../componentes/Notificaciones';

// Orden de llegada al consultorio: primero los que ya están en la sala de espera
const ordenarPorLlamar = (a, b) =>
  (a.estado === 'en_espera' ? 0 : 1) - (b.estado === 'en_espera' ? 0 : 1) || a.hora.localeCompare(b.hora);

export default function MiAgenda() {
  const { usuario } = useSesion();
  const [fecha, setFecha] = useState(hoy());
  const [error, setError] = useState('');
  const [recienSellado, setRecienSellado] = useState(null);

  const base = `medico_id=${usuario.medico_id}&fecha=${fecha}`;
  const turnos = useDatos(`/turnos?${base}`, { cadaSegundos: 20 });
  const cupos = useDatos(`/turnos/cupos?${base}`);

  const lista = turnos.datos || [];
  const actual = lista.find((t) => t.estado === 'atendiendo');
  const porLlamar = lista.filter((t) => t.estado === 'en_espera' || t.estado === 'pendiente').sort(ordenarPorLlamar);
  const principal = actual || porLlamar[0];       // la tarjeta grande
  const despues = actual ? porLlamar[0] : porLlamar[1];

  // Devuelve true si se pudo guardar. Con recargar:false la tarjeta muestra
  // primero el sello y después pide pasar al siguiente paciente.
  async function cambiarEstado(turno, estado, { recargar = true } = {}) {
    setError('');
    try {
      await api.patch(`/turnos/${turno.id}/estado`, { estado });
      setRecienSellado(turno.id);
      if (recargar) await turnos.recargar();
      return true;
    } catch (e) { setError(e.message); return false; }
  }

  const cuenta = (estado) => lista.filter((t) => t.estado === estado).length;
  const activos = lista.filter((t) => t.estado !== 'cancelado').length;

  return (
    <main className="pagina">
      <div className="pagina-encabezado">
        <div>
          <h1>{fechaLarga(fecha)}</h1>
          <p className="resumen">
            {activos} {activos === 1 ? 'turno' : 'turnos'} · {cuenta('atendido')} atendidos · {cuenta('en_espera')} en espera
          </p>
        </div>
        <div className="acciones selector-dia">
          <button className="boton boton-borde boton-chico" onClick={() => setFecha(sumarDias(fecha, -1))} aria-label="Día anterior"><i className="bi bi-chevron-left" /></button>
          <button className="boton boton-borde boton-chico" onClick={() => setFecha(hoy())} disabled={fecha === hoy()}>Hoy</button>
          <button className="boton boton-borde boton-chico" onClick={() => setFecha(sumarDias(fecha, 1))} aria-label="Día siguiente"><i className="bi bi-chevron-right" /></button>
        </div>
      </div>

      <AvisoError>{error || turnos.error}</AvisoError>

      {turnos.cargando ? <Cargando /> : (
        <div className="agenda">
          <section className="agenda-principal" aria-label="Paciente actual">
            {principal
              ? <TarjetaPaciente key={principal.id} turno={principal} enConsulta={principal === actual}
                  recienSellado={recienSellado === principal.id} alCambiar={cambiarEstado}
                  alTerminar={async () => { setRecienSellado(principal.id); await turnos.recargar(); }} />
              : <Vacio icono="cup-hot">{lista.length ? 'No queda nadie por atender en este día.' : 'No hay turnos en este día.'}</Vacio>}

            {despues && (
              <div className="siguiente">
                <span className="hora-grande">{despues.hora}</span>
                <div>
                  <h3>Sigue: {nombrePaciente(despues)}</h3>
                  <p className="apoyo">{despues.estado === 'en_espera' ? 'Ya está en la sala de espera' : 'Todavía no llegó'} · {despues.obra_social || 'Sin obra social'}</p>
                </div>
                <Sello estado={despues.estado} />
              </div>
            )}
          </section>

          <aside className="agenda-lateral" aria-label="Agenda del día">
            <h2>Agenda del día</h2>
            <p className="apoyo chico">Un renglón por cupo. Tocá un paciente para ver su ficha.</p>
            <Renglones turnos={lista} cupos={cupos.datos?.cupos || []} actual={actual} recienSellado={recienSellado} />
          </aside>
        </div>
      )}
    </main>
  );
}

// Tarjeta grande: el paciente en consulta, o el próximo a llamar
function TarjetaPaciente({ turno, enConsulta, recienSellado, alCambiar, alTerminar }) {
  const ficha = useDatos(`/pacientes/${turno.paciente_id}`);
  const [registrando, setRegistrando] = useState(false);
  const [sellado, setSellado] = useState(null);   // estado final ya guardado
  const ultima = ficha.datos?.consultas?.[0];
  const alergias = ficha.datos?.antecedentes?.filter((a) => a.tipo === 'alergia') || [];
  const anios = edad(ficha.datos?.fecha_nacimiento);

  // El momento del sello: se estampa sobre esta tarjeta, se deja ver
  // un instante y recién después pasa al siguiente paciente.
  async function sellarYSeguir(estado) {
    setRegistrando(false);
    setSellado(estado);
    await new Promise((listo) => setTimeout(listo, 900));
    alTerminar();
  }
  async function terminarCon(estado) {
    if (await alCambiar(turno, estado, { recargar: false })) sellarYSeguir(estado);
  }

  return (
    <article className="en-consulta">
      {sellado
        ? <Sello estado={sellado} grande nuevo />
        : <Sello estado={turno.estado} grande nuevo={recienSellado} />}
      <h2>{nombrePaciente(turno)}</h2>
      <div className="datos-paciente">
        <span>Turno <strong>{turno.hora}</strong></span>
        <span>DNI <strong>{dniConPuntos(turno.dni)}</strong></span>
        {anios !== null && <span><strong>{anios}</strong> años</span>}
        <span>{turno.obra_social || 'Sin obra social'}{turno.numero_afiliado ? ` · ${turno.numero_afiliado}` : ''}</span>
      </div>

      <div className="ultima-vez">
        {alergias.length > 0 && <p className="alerta"><i className="bi bi-exclamation-triangle" aria-hidden="true" /> Alergias: {alergias.map((a) => a.descripcion).join(', ')}</p>}
        {ultima
          ? <p><strong>Última consulta ({ultima.fecha.slice(0, 10).split('-').reverse().join('/')}):</strong> {ultima.diagnostico || ultima.motivo || 'sin diagnóstico cargado'}{ultima.indicaciones ? `. ${ultima.indicaciones}` : ''}</p>
          : <p className="apoyo">{ficha.cargando ? 'Buscando historial…' : 'Primera consulta: no hay historial cargado.'}</p>}
      </div>

      {sellado ? null : registrando
        ? <FormularioConsulta turno={turno} alCancelar={() => setRegistrando(false)} alGuardar={() => sellarYSeguir('atendido')} />
        : (
          <div className="botonera">
            {enConsulta
              ? <button className="boton" onClick={() => setRegistrando(true)}><i className="bi bi-pencil-square" aria-hidden="true" /> Registrar consulta y terminar</button>
              : <button className="boton" onClick={() => alCambiar(turno, 'atendiendo')}><i className="bi bi-megaphone" aria-hidden="true" /> Llamar</button>}
            <Link className="boton boton-borde" to={`/pacientes/${turno.paciente_id}`}>Ver historial</Link>
            {enConsulta
              ? <button className="boton boton-texto" onClick={() => terminarCon('atendido')}>Terminar sin registrar</button>
              : <button className="boton boton-peligro" onClick={() => terminarCon('ausente')}>No vino</button>}
          </div>
        )}
    </article>
  );
}

function FormularioConsulta({ turno, alCancelar, alGuardar }) {
  const [datos, setDatos] = useState({ motivo: '', diagnostico: '', indicaciones: '', notas: '' });
  const [error, setError] = useState('');
  const [guardando, setGuardando] = useState(false);
  const cambiar = (campo) => (e) => setDatos({ ...datos, [campo]: e.target.value });

  async function guardar(e) {
    e.preventDefault();
    setGuardando(true);
    setError('');
    try {
      await api.post(`/turnos/${turno.id}/consulta`, datos);
      avisarListo(`Consulta de ${nombrePaciente(turno)} registrada.`);
      alGuardar();
    } catch (err) {
      setError(err.message);
      setGuardando(false);
    }
  }

  return (
    <form className="formulario" onSubmit={guardar}>
      <div className="campos">
        <Campo etiqueta="Motivo de consulta" id="motivo" ancho>
          <input id="motivo" className="entrada" value={datos.motivo} onChange={cambiar('motivo')} autoFocus />
        </Campo>
        <Campo etiqueta="Diagnóstico" id="diagnostico" ancho>
          <textarea id="diagnostico" className="entrada" value={datos.diagnostico} onChange={cambiar('diagnostico')} />
        </Campo>
        <Campo etiqueta="Indicaciones y tratamiento" id="indicaciones">
          <textarea id="indicaciones" className="entrada" value={datos.indicaciones} onChange={cambiar('indicaciones')} />
        </Campo>
        <Campo etiqueta="Notas privadas" id="notas">
          <textarea id="notas" className="entrada" value={datos.notas} onChange={cambiar('notas')} />
        </Campo>
      </div>
      <AvisoError>{error}</AvisoError>
      <div className="botonera">
        <button className="boton" type="submit" disabled={guardando}>{guardando ? 'Guardando…' : 'Guardar y terminar consulta'}</button>
        <button className="boton boton-texto" type="button" onClick={alCancelar}>Volver</button>
      </div>
    </form>
  );
}

// Renglones de la agenda: cupos del horario + turnos dados (incluso fuera de horario)
function Renglones({ turnos, cupos, actual, recienSellado }) {
  const filas = useMemo(() => {
    const horas = new Set([...cupos, ...turnos.map((t) => t.hora)]);
    return [...horas].sort().flatMap((hora) => {
      const delCupo = turnos.filter((t) => t.hora === hora);
      const ocupado = delCupo.some((t) => t.estado !== 'cancelado');
      return [...delCupo.map((t) => ({ hora, turno: t })), ...(ocupado ? [] : [{ hora, turno: null }])];
    });
  }, [turnos, cupos]);

  if (!filas.length) return <Vacio icono="calendar-x">Este día no tenés horario de atención.</Vacio>;

  return (
    <div>
      {filas.map(({ hora, turno }) => {
        if (!turno) {
          return (
            <div key={`libre-${hora}`} className="renglon libre">
              <span className="hora">{hora}</span><span className="quien">Cupo libre</span><span />
            </div>
          );
        }
        const terminado = ['atendido', 'ausente', 'cancelado'].includes(turno.estado);
        const clases = ['renglon', terminado && 'atenuado', turno === actual && 'actual', turno.estado === 'cancelado' && 'anulado'];
        return (
          <Link key={turno.id} to={`/pacientes/${turno.paciente_id}`} className={clases.filter(Boolean).join(' ')}
            style={{ textDecoration: 'none', color: 'inherit' }}>
            <span className="hora">{hora}</span>
            <span className="quien"><span>{nombrePaciente(turno)}</span><small>{turno.obra_social || 'Sin obra social'}</small></span>
            {turno.estado !== 'pendiente' && <Sello estado={turno.estado} nuevo={turno.id === recienSellado} />}
          </Link>
        );
      })}
    </div>
  );
}
