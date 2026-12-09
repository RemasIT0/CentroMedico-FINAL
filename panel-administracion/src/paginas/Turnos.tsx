/* =====================================================================
   TURNOS DEL DÍA (recepción y administración)
   ---------------------------------------------------------------------
   Los turnos del día agrupados por médico. Desde acá recepción:
     - marca que el paciente llegó (pasa a "en espera" y el médico lo ve),
     - marca que no vino, o anula el turno (libera el cupo),
     - reprograma un turno a otro día, horario o médico,
     - da turnos nuevos (botón "Dar turno").
   Si el día es feriado, o el médico cargó una ausencia después de que se
   dieron turnos, esos turnos se marcan para reprogramar.

   Para encontrar rápido los días con turnos:
     - la TIRA DE DÍAS (dos semanas) muestra cuántos turnos hay cada día,
       cuántos esperan y si alguno hay que reprogramar;
     - si el día elegido está vacío, se ofrece ir al próximo día con turnos.
   HOY, arriba, el TABLERO DEL CONSULTORIO: por médico, sus pacientes en
   verde (en consulta), rojo (esperando) y azul (ya atendido), y a quién
   hacer pasar. HOY, cada médico muestra también su ritmo: quién está en consulta y hace
   cuánto, y si va atrasado (con la hora aproximada de cada paciente).
   Se actualiza sola: cada 5 segundos si es hoy, cada 20 si es otro día.
   ===================================================================== */
import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api, mensajeDe } from '../servicios/api';
import { useDatos } from '../utilidades/useDatos';
import { hoy, sumarDias, fechaLarga, dniConPuntos, nombrePaciente } from '../utilidades/formato';
import { Sello, Aviso, AvisoError, Cargando, Vacio, Ventana, Icono } from '../componentes/Basicos';
import DarTurno from '../componentes/DarTurno';
import TiraDeDias, { ProximoDiaConTurnos } from '../componentes/TiraDeDias';
import TableroDelConsultorio from '../componentes/TableroDelConsultorio';
import Reprogramar from '../componentes/Reprogramar';
import { avisarListo, confirmar } from '../componentes/Notificaciones';
import { ritmoDelMedico, useAhora, yaEsLaHora, TOLERANCIA_MIN } from '../utilidades/ritmo';
import type { Ritmo } from '../utilidades/ritmo';
import type { EstadoTurno, Feriado, Turno } from '../tipos';

const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;
const REPROGRAMAR = 'reprogramar' as const; // no es un estado: abre la ventana para elegir otro día

// Turno que quedó en un día sin atención (feriado o ausencia cargada después de darlo)
const sinAtencion = (t: Turno) => ['pendiente', 'en_espera'].includes(t.estado) && (t.feriado || t.medico_ausente);

// Qué botones mostrar según el estado del turno: [estado nuevo, texto, estilo, ícono]
type Accion = [estado: EstadoTurno | typeof REPROGRAMAR, texto: string, estilo: string, icono: string];
const ACCIONES: Partial<Record<EstadoTurno, Accion[]>> = {
  pendiente: [['en_espera', 'Llegó', 'boton-borde', 'door-open'], ['ausente', 'No vino', 'boton-texto', 'person-x'], [REPROGRAMAR, 'Reprogramar', 'boton-texto', 'calendar2-range'], ['cancelado', 'Anular', 'boton-peligro', 'x-circle']],
  en_espera: [['pendiente', 'Deshacer llegada', 'boton-texto', 'arrow-counterclockwise'], ['cancelado', 'Anular', 'boton-peligro', 'x-circle']],
  ausente: [['pendiente', 'Deshacer', 'boton-texto', 'arrow-counterclockwise'], [REPROGRAMAR, 'Darle otro día', 'boton-texto', 'calendar2-range']],
};

// Con un médico que no usa el panel (ese día lo maneja recepción), la secretaria también
// lo hace pasar al consultorio y marca cuando sale.
const DEL_CONSULTORIO: Partial<Record<EstadoTurno, Accion[]>> = {
  pendiente: [['atendiendo', 'Hacer pasar', 'boton', 'box-arrow-in-right']],
  en_espera: [['atendiendo', 'Hacer pasar', 'boton', 'box-arrow-in-right']],
  atendiendo: [['atendido', 'Ya salió', 'boton', 'box-arrow-right'], ['en_espera', 'Volver a la sala', 'boton-texto', 'arrow-counterclockwise']],
};
const accionesDe = (t: Turno): Accion[] => [...(t.maneja_recepcion ? DEL_CONSULTORIO[t.estado] || [] : []), ...(ACCIONES[t.estado] || [])];

// La llegada y el consultorio se marcan el día del turno; "no vino", cuando ya pasó su horario (el servidor controla lo mismo)
const sePuedeHoy = (t: Turno, estado: Accion[0]) => (['en_espera', 'atendiendo', 'atendido'].includes(estado) ? t.fecha === hoy() : estado === 'ausente' ? yaEsLaHora(t) : true);

// Cómo se cuenta cada cambio en el cartelito de "Listo"
const HECHO: Partial<Record<EstadoTurno, string>> = { atendiendo: 'pasó al consultorio', atendido: 'salió del consultorio, quedó atendido', en_espera: 'está en la sala de espera', pendiente: 'se deshizo la llegada', ausente: 'quedó como que no vino', cancelado: 'turno anulado, el cupo quedó libre' };

export default function Turnos() {
  const [parametros] = useSearchParams();
  const [fecha, setFecha] = useState(parametros.get('fecha') || hoy());
  useEffect(() => { const pedida = parametros.get('fecha'); if (pedida) setFecha(pedida); }, [parametros]);
  const [reprogramando, setReprogramando] = useState<Turno | null>(null);
  const [filtro, setFiltro] = useState('todos');
  const [darTurno, setDarTurno] = useState(false);
  const [error, setError] = useState('');
  const [recienSellado, setRecienSellado] = useState<number | null>(null);
  const [verAnulados, setVerAnulados] = useState(false);
  // Hoy se actualiza cada 5 segundos (el tablero del consultorio); otros días, cada 20
  const turnos = useDatos<Turno[]>(`/turnos?fecha=${fecha}`, { cadaSegundos: fecha === hoy() ? 5 : 20 });
  const feriado = useDatos<Feriado[]>(`/feriados?desde=${fecha}&hasta=${fecha}`).datos?.[0];
  const ahora = useAhora();
  const esHoy = fecha === hoy();
  // La tira de días se vuelve a pedir cuando cambia algo en la lista del día
  const [cambios, setCambios] = useState(0);
  const recargarTodo = async () => { await turnos.recargar(); setCambios((n) => n + 1); };

  const lista = turnos.datos || [];
  // Los anulados no se muestran salvo que se pidan (el tablero y los totales tampoco los cuentan)
  const anulados = lista.filter((t) => t.estado === 'cancelado').length;
  const porMedico = agruparPorMedico(verAnulados ? lista : lista.filter((t) => t.estado !== 'cancelado'));
  const visibles = filtro === 'todos' ? porMedico : porMedico.filter((g) => String(g.medicoId) === filtro);
  const cuenta = (estado: EstadoTurno) => lista.filter((t) => t.estado === estado).length;
  const activos = lista.filter((t) => t.estado !== 'cancelado').length;
  const aReprogramar = lista.filter(sinAtencion).length;

  async function cambiarEstado(turno: Turno, estado: Accion[0]) {
    if (estado === REPROGRAMAR) { setReprogramando(turno); return; }
    if (estado === 'cancelado' && !await confirmar({ titulo: 'Anular turno', mensaje: `¿Anular el turno de ${nombrePaciente(turno)} a las ${turno.hora}? El cupo queda libre para otro paciente.`, aceptar: 'Anular turno', peligro: true })) return;
    setError('');
    try {
      await api.patch(`/turnos/${turno.id}/estado`, { estado });
      setRecienSellado(turno.id);
      avisarListo(`${nombrePaciente(turno)}: ${HECHO[estado] || 'turno actualizado'}.`, estado === 'cancelado' ? () => deshacerAnulacion(turno) : undefined);
      await recargarTodo();
    } catch (e) { setError(mensajeDe(e)); }
  }

  // "Hoy lo maneja recepción": solo por hoy, mañana vuelve a lo habitual del médico
  async function cambiarManejo(medicoId: number, recepcion: boolean) {
    setError('');
    try {
      await api.put(`/medicos/${medicoId}/manejo-de-hoy`, { maneja_recepcion: recepcion });
      avisarListo(recepcion ? 'Hoy recepción hace pasar a los pacientes de este médico y marca cuando salen.' : 'Hoy el médico maneja su consultorio desde el panel.');
      await recargarTodo();
    } catch (e) { setError(mensajeDe(e)); }
  }

  // "Deshacer" del cartelito: el turno vuelve a estar dado, si su horario sigue libre
  async function deshacerAnulacion(turno: Turno) {
    setError('');
    try {
      await api.patch(`/turnos/${turno.id}/estado`, { estado: 'pendiente' });
      avisarListo(`${nombrePaciente(turno)}: se deshizo la anulación, el turno de las ${turno.hora} sigue en pie.`);
      await recargarTodo();
    } catch (e) { setError(mensajeDe(e)); }
  }

  return (
    <main className="pagina">
      <div className="pagina-encabezado">
        <div>
          <h1>{fechaLarga(fecha)}</h1>
          <p className="resumen">
            {activos} {activos === 1 ? 'turno' : 'turnos'} · {cuenta('en_espera')} en espera · {cuenta('atendiendo')} en consulta · {cuenta('atendido')} atendidos
            {anulados > 0 && (
              <> · <button type="button" className="enlace-boton" aria-pressed={verAnulados} onClick={() => setVerAnulados(!verAnulados)}>
                {verAnulados ? 'ocultar' : 'ver'} {anulados} {anulados === 1 ? 'anulado' : 'anulados'}
              </button></>
            )}
          </p>
        </div>
        <div className="acciones">
          <div className="selector-dia">
            <button className="boton boton-borde boton-chico" onClick={() => setFecha(sumarDias(fecha, -1))} aria-label="Día anterior"><i className="bi bi-chevron-left" /></button>
            <label className="oculto-visual" htmlFor="fecha-turnos">Día</label>
            <input id="fecha-turnos" type="date" className="entrada" value={fecha} onChange={(e) => e.target.value && setFecha(e.target.value)} />
            <button className="boton boton-borde boton-chico" onClick={() => setFecha(sumarDias(fecha, 1))} aria-label="Día siguiente"><i className="bi bi-chevron-right" /></button>
          </div>
          <button className="boton" onClick={() => setDarTurno(true)}><i className="bi bi-plus-lg" aria-hidden="true" /> Dar turno</button>
        </div>
      </div>

      <TiraDeDias fecha={fecha} alElegir={setFecha} cambios={cambios} />

      {esHoy && <TableroDelConsultorio turnos={lista} />}

      {porMedico.length > 1 && (
        <div className="filtros" role="group" aria-label="Filtrar por médico">
          <button className="filtro" aria-pressed={filtro === 'todos'} onClick={() => setFiltro('todos')}>Todos</button>
          {porMedico.map((g) => (
            <button key={g.medicoId} className="filtro" aria-pressed={filtro === String(g.medicoId)} onClick={() => setFiltro(String(g.medicoId))}>{g.medico}</button>
          ))}
        </div>
      )}

      <AvisoError>{error || turnos.error}</AvisoError>
      {feriado && (
        <Aviso icono="calendar2-heart">
          <strong>Feriado: {feriado.nombre}.</strong> El centro no atiende: no se ofrecen cupos este día.
        </Aviso>
      )}
      {aReprogramar > 0 && (
        <Aviso tipo="error" icono="telephone">
          <strong>{aReprogramar === 1 ? '1 turno cae' : `${aReprogramar} turnos caen`} en un día sin atención.</strong> Avisale al paciente y usá “Reprogramar”.
        </Aviso>
      )}

      {turnos.cargando ? <Cargando /> : !visibles.length ? (
        <Vacio icono="calendar2-week">
          No hay turnos para este día.
          <ProximoDiaConTurnos despuesDe={fecha} alElegir={setFecha} />
        </Vacio>
      ) : visibles.map((grupo) => {
        const ritmo = esHoy ? ritmoDelMedico(grupo.turnos, ahora) : null;
        return (
        <section key={grupo.medicoId} className="medico-del-dia">
          <header>
            <h2>{grupo.medico}</h2>
            <span className="apoyo">{grupo.especialidades} · {plural(grupo.turnos.filter((t) => t.estado !== 'cancelado').length, 'turno', 'turnos')} · {grupo.turnos.filter((t) => t.estado === 'en_espera').length} en espera</span>
            {ritmo && <RitmoDelMedico ritmo={ritmo} />}
            {esHoy && (
              <label className="interruptor" title="Para un médico que hoy no usa la computadora: recepción lo hace pasar y marca cuando sale. Mañana vuelve a lo habitual.">
                <input type="checkbox" checked={grupo.turnos[0].maneja_recepcion} onChange={(e) => cambiarManejo(grupo.medicoId, e.target.checked)} />
                Hoy lo maneja recepción
              </label>
            )}
          </header>
          {grupo.turnos.map((t) => (
            <div key={t.id} className={`turno-fila${t.estado === 'cancelado' ? ' anulado' : ''}${sinAtencion(t) ? ' sin-atencion' : ''}`}>
              <span className="hora">{t.hora}</span>
              <span className="quien">
                <Link to={`/pacientes/${t.paciente_id}`}>{nombrePaciente(t)}</Link>
                <small>DNI {dniConPuntos(t.dni)}{t.paciente_telefono ? ` · ${t.paciente_telefono}` : ''}{t.origen === 'web' ? ' · sacado por la web' : ''}</small>
                {ritmo?.estimadas.has(t.id) && <small className="estimada"><i className="bi bi-hourglass-split" aria-hidden="true" /> Se atendería aprox. a las {ritmo.estimadas.get(t.id)}</small>}
                {sinAtencion(t) && <small className="alerta-fila"><i className="bi bi-exclamation-triangle" aria-hidden="true" /> {t.feriado ? `Feriado (${t.feriado})` : 'El médico no atiende ese día'}: hay que reprogramar</small>}
              </span>
              <span className="cobertura">{t.obra_social || 'Sin obra social'}<small>{t.numero_afiliado}</small></span>
              <span>{t.estado !== 'pendiente' && <Sello estado={t.estado} nuevo={t.id === recienSellado} />}</span>
              <span className="acciones-fila">
                {accionesDe(t).filter(([estado]) => sePuedeHoy(t, estado)).map(([estado, texto, estilo, icono]) => (
                  <button key={estado} className={`boton boton-chico ${estilo}`} onClick={() => cambiarEstado(t, estado)}><Icono nombre={icono} />{texto}</button>
                ))}
              </span>
            </div>
          ))}
        </section>
        );
      })}

      <Ventana abierta={Boolean(reprogramando)} titulo="Reprogramar turno" alCerrar={() => setReprogramando(null)}>
        {reprogramando && <Reprogramar turno={reprogramando} alTerminar={() => { setReprogramando(null); recargarTodo(); }} />}
      </Ventana>

      <Ventana abierta={darTurno} titulo="Dar turno" alCerrar={() => setDarTurno(false)}>
        <DarTurno fechaInicial={fecha} alTerminar={() => { setDarTurno(false); recargarTodo(); }} />
      </Ventana>
    </main>
  );
}

type GrupoDelMedico = { medicoId: number; medico: string; especialidades: Set<string>; turnos: Turno[] };

function agruparPorMedico(turnos: Turno[]) {
  const grupos = new Map<number, GrupoDelMedico>();
  for (const t of turnos) {
    if (!grupos.has(t.medico_id)) grupos.set(t.medico_id, { medicoId: t.medico_id, medico: t.medico, especialidades: new Set(), turnos: [] });
    const grupo = grupos.get(t.medico_id)!;
    grupo.turnos.push(t);
    if (t.especialidad) grupo.especialidades.add(t.especialidad);
  }
  return [...grupos.values()]
    .map((g) => ({ ...g, especialidades: [...g.especialidades].join(', ') }))
    .sort((a, b) => a.turnos[0].hora.localeCompare(b.turnos[0].hora));
}

// Ritmo del médico HOY: quién está en consulta y si va atrasado
function RitmoDelMedico({ ritmo }: { ritmo: Ritmo }) {
  const partes: ReactNode[] = [];
  const { enConsulta, atraso } = ritmo;
  if (enConsulta) {
    partes.push(
      <span key="consulta" className={`ritmo ${enConsulta.demas ? 'ritmo-atrasado' : 'ritmo-consulta'}`}>
        <i className="bi bi-door-closed" aria-hidden="true" /> En consulta: {enConsulta.turno.paciente_apellido}
        {enConsulta.minutos !== null && <> · {enConsulta.minutos} min{enConsulta.demas ? ` (${enConsulta.demas} de más)` : ''}</>}
      </span>,
    );
  }
  if (ritmo.hayCola) {
    partes.push(atraso >= TOLERANCIA_MIN
      ? <span key="atraso" className="ritmo ritmo-atrasado"><i className="bi bi-hourglass-split" aria-hidden="true" /> Atraso aprox. {atraso} min</span>
      : <span key="atraso" className="ritmo ritmo-al-dia"><i className="bi bi-check2-circle" aria-hidden="true" /> Al día</span>);
  }
  return partes.length ? <span className="ritmos">{partes}</span> : null;
}

