/* =====================================================================
   MI AGENDA (médico)
   ---------------------------------------------------------------------
   Izquierda: el paciente que se está atendiendo (o el que sigue, si no
   hay nadie en consulta), con su último diagnóstico y alergias, y los
   botones para llamar, registrar la consulta o marcar que no vino.
   Derecha: la agenda del día, un renglón por cupo (los libres también).
   Arriba: la tira de días con cuántos pacientes tiene cada día; si el
   día está vacío, un botón lleva al próximo día con pacientes.

   Se actualiza sola cada 20 segundos: cuando recepción marca que un
   paciente llegó, el médico lo ve sin recargar.

   Las consultas no siempre duran lo que dura el turno. Por eso, HOY:
     - la tarjeta del paciente en consulta muestra hace cuánto está
       adentro y avisa cuando se pasa del tiempo del turno;
     - arriba se ve el atraso estimado para los que esperan;
     - si terminó antes y el siguiente ya llegó, se avisa que puede
       llamarlo aunque todavía no sea su hora.
   ===================================================================== */
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, mensajeDe } from '../servicios/api';
import { useUsuario } from '../sesion/ContextoSesion';
import { useDatos } from '../utilidades/useDatos';
import { hoy, sumarDias, fechaLarga, dniConPuntos, edad, nombrePaciente } from '../utilidades/formato';
import { Sello, AvisoError, Cargando, Vacio, Campo, Icono, Ventana } from '../componentes/Basicos';
import { avisarListo } from '../componentes/Notificaciones';
import TiraDeDias, { ProximoDiaConTurnos } from '../componentes/TiraDeDias';
import type { FormEvent } from 'react';
import { ritmoDelMedico, useAhora, horaDe, yaEsLaHora, TOLERANCIA_MIN } from '../utilidades/ritmo';
import type { Ritmo } from '../utilidades/ritmo';
import type { CambioDeCampo, CuposDelDia, EstadoTurno, FichaPaciente, Turno } from '../tipos';

// Cambia el estado de un turno; devuelve true si se pudo guardar
type CambiarEstado = (turno: Turno, estado: EstadoTurno, opciones?: { recargar?: boolean }) => Promise<boolean>;

// Orden de llegada al consultorio: primero los que ya están en la sala de espera
const ordenarPorLlamar = (a: Turno, b: Turno) =>
  (a.estado === 'en_espera' ? 0 : 1) - (b.estado === 'en_espera' ? 0 : 1) || a.hora.localeCompare(b.hora);

export default function MiAgenda() {
  const usuario = useUsuario();
  const [fecha, setFecha] = useState(hoy());
  const [error, setError] = useState('');
  const [recienSellado, setRecienSellado] = useState<number | null>(null);

  const base = `medico_id=${usuario.medico_id}&fecha=${fecha}`;
  const turnos = useDatos<Turno[]>(`/turnos?${base}`, { cadaSegundos: 20 });
  const cupos = useDatos<CuposDelDia>(`/turnos/cupos?${base}`);

  const lista = turnos.datos || [];
  const actual = lista.find((t) => t.estado === 'atendiendo');
  const porLlamar = lista.filter((t) => t.estado === 'en_espera' || t.estado === 'pendiente').sort(ordenarPorLlamar);
  const principal = actual || porLlamar[0];       // la tarjeta grande
  const despues = actual ? porLlamar[0] : porLlamar[1];

  // Devuelve true si se pudo guardar. Con recargar:false la tarjeta muestra
  // primero el sello y después pide pasar al siguiente paciente.
  const cambiarEstado: CambiarEstado = async (turno, estado, { recargar = true } = {}) => {
    setError('');
    try {
      await api.patch(`/turnos/${turno.id}/estado`, { estado });
      setRecienSellado(turno.id);
      if (recargar) await turnos.recargar();
      return true;
    } catch (e) { setError(mensajeDe(e)); return false; }
  };

  const cuenta = (estado: EstadoTurno) => lista.filter((t) => t.estado === estado).length;
  const activos = lista.filter((t) => t.estado !== 'cancelado').length;
  const ahora = useAhora();
  const ritmo = fecha === hoy() ? ritmoDelMedico(lista, ahora) : null;

  return (
    <main className="pagina">
      <div className="pagina-encabezado">
        <div>
          <h1>{fechaLarga(fecha)}</h1>
          <p className="resumen">
            {activos} {activos === 1 ? 'turno' : 'turnos'} · {cuenta('atendido')} atendidos · {cuenta('en_espera')} en espera
            {ritmo?.hayCola && (ritmo.atraso >= TOLERANCIA_MIN
              ? <span className="ritmo ritmo-atrasado"><i className="bi bi-hourglass-split" aria-hidden="true" /> Vas aprox. {ritmo.atraso} min atrasado</span>
              : <span className="ritmo ritmo-al-dia"><i className="bi bi-check2-circle" aria-hidden="true" /> Vas al día</span>)}
          </p>
        </div>
        <div className="acciones selector-dia">
          <button className="boton boton-borde boton-chico" onClick={() => setFecha(sumarDias(fecha, -1))} aria-label="Día anterior"><i className="bi bi-chevron-left" /></button>
          <button className="boton boton-borde boton-chico" onClick={() => setFecha(hoy())} disabled={fecha === hoy()}>Hoy</button>
          <button className="boton boton-borde boton-chico" onClick={() => setFecha(sumarDias(fecha, 1))} aria-label="Día siguiente"><i className="bi bi-chevron-right" /></button>
        </div>
      </div>

      <TiraDeDias fecha={fecha} alElegir={setFecha} cambios={recienSellado ?? 0} />

      <AvisoError>{error || turnos.error}</AvisoError>

      {lista[0]?.maneja_recepcion && (
        <p className="apoyo aviso-recepcion"><Icono nombre="person-badge" /> Este día recepción hace pasar a tus pacientes y marca cuando salen. Igual podés llamarlos y cargar las consultas desde acá.</p>
      )}
      {fecha === hoy() && <SinRegistrar turnos={lista} alGuardar={turnos.recargar} />}

      {turnos.cargando ? <Cargando /> : (
        <div className="agenda">
          <section className="agenda-principal" aria-label="Paciente actual">
            {principal
              ? <TarjetaPaciente key={principal.id} turno={principal} enConsulta={principal === actual} ritmo={ritmo}
                  recienSellado={recienSellado === principal.id} alCambiar={cambiarEstado}
                  alTerminar={async () => { setRecienSellado(principal.id); await turnos.recargar(); }} />
              : (
                <Vacio icono="cup-hot">
                  {lista.length ? 'No queda nadie por atender en este día.' : 'No tenés pacientes este día.'}
                  <ProximoDiaConTurnos despuesDe={fecha} alElegir={setFecha} />
                </Vacio>
              )}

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
            <h2><Icono nombre="list-ul" /> Agenda del día</h2>
            <p className="apoyo chico">Un renglón por cupo. Tocá un paciente para ver su ficha.</p>
            <Renglones turnos={lista} cupos={cupos.datos?.cupos || []} actual={actual} recienSellado={recienSellado} />
          </aside>
        </div>
      )}
    </main>
  );
}

// Tarjeta grande: el paciente en consulta, o el próximo a llamar
type PropsTarjeta = { turno: Turno; enConsulta: boolean; ritmo: Ritmo | null; recienSellado: boolean; alCambiar: CambiarEstado; alTerminar: () => void };

function TarjetaPaciente({ turno, enConsulta, ritmo, recienSellado, alCambiar, alTerminar }: PropsTarjeta) {
  const ficha = useDatos<FichaPaciente>(`/pacientes/${turno.paciente_id}`);
  const [registrando, setRegistrando] = useState(false);
  const [sellado, setSellado] = useState<EstadoTurno | null>(null);   // estado final ya guardado
  const ultima = ficha.datos?.consultas?.[0];
  const deTipo = (tipo: string) => (ficha.datos?.antecedentes || []).filter((a) => a.tipo === tipo).map((a) => a.descripcion);
  const alergias = deTipo('alergia');
  const medicacion = deTipo('medicacion');
  const enfermedades = deTipo('enfermedad');
  const anios = edad(ficha.datos?.fecha_nacimiento);

  // El momento del sello: se estampa sobre esta tarjeta, se deja ver
  // un instante y recién después pasa al siguiente paciente.
  async function sellarYSeguir(estado: EstadoTurno) {
    setRegistrando(false);
    setSellado(estado);
    await new Promise((listo) => setTimeout(listo, 900));
    alTerminar();
  }
  async function terminarCon(estado: EstadoTurno) {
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
      {!sellado && <TiempoDeConsulta turno={turno} enConsulta={enConsulta} ritmo={ritmo} />}

      <div className="ultima-vez">
        {alergias.length > 0 && <p className="alerta"><i className="bi bi-exclamation-triangle" aria-hidden="true" /> Alergias: {alergias.join(', ')}</p>}
        {medicacion.length > 0 && <p className="toma"><i className="bi bi-capsule" aria-hidden="true" /> <strong>Toma:</strong> {medicacion.join(' · ')}</p>}
        {enfermedades.length > 0 && <p><strong>Enfermedades:</strong> {enfermedades.join(', ')}</p>}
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
              : turno.fecha === hoy() && <button className="boton" onClick={() => alCambiar(turno, 'atendiendo')}><i className="bi bi-megaphone" aria-hidden="true" /> Llamar</button>}
            <Link className="boton boton-borde" to={`/pacientes/${turno.paciente_id}`}><Icono nombre="clipboard2-pulse" /> Ver historial</Link>
            {enConsulta
              ? <button className="boton boton-texto" onClick={() => terminarCon('atendido')}><Icono nombre="check2" /> Terminar sin registrar</button>
              : turno.estado === 'pendiente' && yaEsLaHora(turno) && <button className="boton boton-peligro" onClick={() => terminarCon('ausente')}><Icono nombre="person-x" /> No vino</button>}
          </div>
        )}
    </article>
  );
}

// Pacientes de HOY que se terminaron con "Terminar sin registrar": la consulta se
// puede cargar hasta que termine el día (después ya no).
function SinRegistrar({ turnos, alGuardar }: { turnos: Turno[]; alGuardar: () => void }) {
  const [cargando, setCargando] = useState<Turno | null>(null);
  const pendientes = turnos.filter((t) => t.estado === 'atendido' && !t.consulta_id);
  if (!pendientes.length) return null;
  return (
    <div className="sin-registrar" role="status">
      <p><Icono nombre="journal-plus" /> <strong>{pendientes.length === 1 ? 'Un paciente quedó' : `${pendientes.length} pacientes quedaron`} sin consulta registrada.</strong> Podés cargarla hasta el final del día.</p>
      <div className="botonera">
        {pendientes.map((t) => (
          <button key={t.id} className="boton boton-borde boton-chico" onClick={() => setCargando(t)}>
            <Icono nombre="pencil-square" /> {t.hora} · {nombrePaciente(t)}
          </button>
        ))}
      </div>
      <Ventana abierta={Boolean(cargando)} titulo={cargando ? `Consulta de ${nombrePaciente(cargando)} (${cargando.hora})` : ''} alCerrar={() => setCargando(null)}>
        {cargando && <FormularioConsulta turno={cargando} tardia alCancelar={() => setCargando(null)} alGuardar={() => { setCargando(null); alGuardar(); }} />}
      </Ventana>
    </div>
  );
}

function FormularioConsulta({ turno, tardia = false, alCancelar, alGuardar }: { turno: Turno; tardia?: boolean; alCancelar: () => void; alGuardar: () => void }) {
  const [datos, setDatos] = useState({ motivo: '', diagnostico: '', indicaciones: '', notas: '' });
  const [error, setError] = useState('');
  const [guardando, setGuardando] = useState(false);
  const cambiar = (campo: string) => (e: CambioDeCampo) => setDatos({ ...datos, [campo]: e.target.value });

  async function guardar(e: FormEvent) {
    e.preventDefault();
    setGuardando(true);
    setError('');
    try {
      await api.post(`/turnos/${turno.id}/consulta`, datos);
      avisarListo(`Consulta de ${nombrePaciente(turno)} registrada.`);
      alGuardar();
    } catch (err) {
      setError(mensajeDe(err));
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
        <Campo etiqueta="Notas privadas (solo las ves vos)" id="notas">
          <textarea id="notas" className="entrada" value={datos.notas} onChange={cambiar('notas')} />
        </Campo>
      </div>
      <AvisoError>{error}</AvisoError>
      <div className="botonera">
        <button className="boton" type="submit" disabled={guardando}><Icono nombre="check2-circle" /> {guardando ? 'Guardando…' : tardia ? 'Guardar consulta' : 'Guardar y terminar consulta'}</button>
        <button className="boton boton-texto" type="button" onClick={alCancelar}>Volver</button>
      </div>
    </form>
  );
}

// Renglones de la agenda: cupos del horario + turnos dados (incluso fuera de horario)
type PropsRenglones = { turnos: Turno[]; cupos: string[]; actual: Turno | undefined; recienSellado: number | null };

function Renglones({ turnos, cupos, actual, recienSellado }: PropsRenglones) {
  const filas = useMemo(() => {
    // Los turnos anulados no le sirven al médico: ese renglón queda como cupo libre
    const vigentes = turnos.filter((t) => t.estado !== 'cancelado');
    const horas = new Set([...cupos, ...vigentes.map((t) => t.hora)]);
    return [...horas].sort().flatMap((hora) => {
      const delCupo = vigentes.filter((t) => t.hora === hora);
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

// Cuánto lleva la consulta (o cuándo llegó el que sigue). Solo para hoy.
function TiempoDeConsulta({ turno, enConsulta, ritmo }: { turno: Turno; enConsulta: boolean; ritmo: Ritmo | null }) {
  if (!ritmo) return null;
  if (enConsulta && ritmo.enConsulta?.turno.id === turno.id && ritmo.enConsulta.minutos !== null) {
    const { desde, minutos, demas } = ritmo.enConsulta;
    return demas
      ? <p className="tiempo-consulta pasado-de-tiempo"><i className="bi bi-stopwatch" aria-hidden="true" /> En consulta desde las {desde} · <strong>{minutos} min</strong>: {demas} min más que el turno ({turno.duracion} min).{ritmo.hayCola ? ' Los que esperan se van corriendo.' : ''}</p>
      : <p className="tiempo-consulta"><i className="bi bi-stopwatch" aria-hidden="true" /> En consulta desde las {desde} · <strong>{minutos} de {turno.duracion} min</strong></p>;
  }
  if (!enConsulta && turno.estado === 'en_espera') {
    const llego = horaDe(turno.llego_en);
    const antes = turno.hora > horaDe(new Date().toISOString())!;
    return (
      <p className="tiempo-consulta">
        <i className="bi bi-door-open" aria-hidden="true" /> {llego ? `Llegó a las ${llego}` : 'Ya llegó'}
        {antes ? '. Su turno todavía no empezó: si estás libre, podés llamarlo antes.' : ritmo.estimadas.has(turno.id) ? `. Esperando desde su turno de las ${turno.hora}.` : ''}
      </p>
    );
  }
  return null;
}

