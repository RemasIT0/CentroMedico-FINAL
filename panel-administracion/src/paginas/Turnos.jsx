/* =====================================================================
   TURNOS DEL DÍA (recepción y administración)
   ---------------------------------------------------------------------
   Los turnos del día agrupados por médico. Desde acá recepción:
     - marca que el paciente llegó (pasa a "en espera" y el médico lo ve),
     - marca que no vino, o anula el turno (libera el cupo),
     - reprograma un turno a otro día u horario del mismo médico,
     - da turnos nuevos (botón "Dar turno").
   Si el día es feriado, o el médico cargó una ausencia después de que se
   dieron turnos, esos turnos se marcan para reprogramar.
   Se actualiza sola cada 20 segundos.
   ===================================================================== */
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../servicios/api';
import { useDatos } from '../utilidades/useDatos';
import { hoy, sumarDias, fechaLarga, dniConPuntos, nombrePaciente } from '../utilidades/formato';
import { Sello, Aviso, AvisoError, Cargando, Vacio, Ventana } from '../componentes/Basicos';
import DarTurno from '../componentes/DarTurno';
import Reprogramar from '../componentes/Reprogramar';
import { avisarListo, confirmar } from '../componentes/Notificaciones';

const REPROGRAMAR = 'reprogramar'; // no es un estado: abre la ventana para elegir otro día

// Turno que quedó en un día sin atención (feriado o ausencia cargada después de darlo)
const sinAtencion = (t) => ['pendiente', 'en_espera'].includes(t.estado) && (t.feriado || t.medico_ausente);

// Qué botones mostrar según el estado del turno: [estado nuevo, texto, estilo]
const ACCIONES = {
  pendiente: [['en_espera', 'Llegó', 'boton-borde'], ['ausente', 'No vino', 'boton-texto'], [REPROGRAMAR, 'Reprogramar', 'boton-texto'], ['cancelado', 'Anular', 'boton-peligro']],
  en_espera: [['pendiente', 'Deshacer llegada', 'boton-texto'], ['cancelado', 'Anular', 'boton-peligro']],
  ausente: [['pendiente', 'Deshacer', 'boton-texto'], [REPROGRAMAR, 'Darle otro día', 'boton-texto']],
};

// Cómo se cuenta cada cambio en el cartelito de "Listo"
const HECHO = { en_espera: 'llegó, está en la sala de espera', pendiente: 'se deshizo la llegada', ausente: 'quedó como que no vino', cancelado: 'turno anulado, el cupo quedó libre' };

export default function Turnos() {
  const [parametros] = useSearchParams();
  const [fecha, setFecha] = useState(parametros.get('fecha') || hoy());
  useEffect(() => { if (parametros.get('fecha')) setFecha(parametros.get('fecha')); }, [parametros]);
  const [reprogramando, setReprogramando] = useState(null);
  const [filtro, setFiltro] = useState('todos');
  const [darTurno, setDarTurno] = useState(false);
  const [error, setError] = useState('');
  const [recienSellado, setRecienSellado] = useState(null);
  const turnos = useDatos(`/turnos?fecha=${fecha}`, { cadaSegundos: 20 });
  const feriado = useDatos(`/feriados?desde=${fecha}&hasta=${fecha}`).datos?.[0];

  const lista = turnos.datos || [];
  const porMedico = agruparPorMedico(lista);
  const visibles = filtro === 'todos' ? porMedico : porMedico.filter((g) => String(g.medicoId) === filtro);
  const cuenta = (estado) => lista.filter((t) => t.estado === estado).length;
  const activos = lista.filter((t) => t.estado !== 'cancelado').length;
  const aReprogramar = lista.filter(sinAtencion).length;

  async function cambiarEstado(turno, estado) {
    if (estado === REPROGRAMAR) { setReprogramando(turno); return; }
    if (estado === 'cancelado' && !await confirmar({ titulo: 'Anular turno', mensaje: `¿Anular el turno de ${nombrePaciente(turno)} a las ${turno.hora}? El cupo queda libre para otro paciente.`, aceptar: 'Anular turno', peligro: true })) return;
    setError('');
    try {
      await api.patch(`/turnos/${turno.id}/estado`, { estado });
      setRecienSellado(turno.id);
      avisarListo(`${nombrePaciente(turno)}: ${HECHO[estado] || 'turno actualizado'}.`);
      await turnos.recargar();
    } catch (e) { setError(e.message); }
  }

  return (
    <main className="pagina">
      <div className="pagina-encabezado">
        <div>
          <h1>{fechaLarga(fecha)}</h1>
          <p className="resumen">{activos} turnos · {cuenta('en_espera')} en espera · {cuenta('atendiendo')} en consulta · {cuenta('atendido')} atendidos</p>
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
        <Vacio icono="calendar2-week">No hay turnos para este día.</Vacio>
      ) : visibles.map((grupo) => (
        <section key={grupo.medicoId} className="medico-del-dia">
          <header>
            <h2>{grupo.medico}</h2>
            <span className="apoyo">{grupo.especialidades} · {grupo.turnos.filter((t) => t.estado !== 'cancelado').length} turnos · {grupo.turnos.filter((t) => t.estado === 'en_espera').length} en espera</span>
          </header>
          {grupo.turnos.map((t) => (
            <div key={t.id} className={`turno-fila${t.estado === 'cancelado' ? ' anulado' : ''}${sinAtencion(t) ? ' sin-atencion' : ''}`}>
              <span className="hora">{t.hora}</span>
              <span className="quien">
                <Link to={`/pacientes/${t.paciente_id}`}>{nombrePaciente(t)}</Link>
                <small>DNI {dniConPuntos(t.dni)}{t.paciente_telefono ? ` · ${t.paciente_telefono}` : ''}{t.origen === 'web' ? ' · sacado por la web' : ''}</small>
                {sinAtencion(t) && <small className="alerta-fila"><i className="bi bi-exclamation-triangle" aria-hidden="true" /> {t.feriado ? `Feriado (${t.feriado})` : 'El médico no atiende ese día'}: hay que reprogramar</small>}
              </span>
              <span className="cobertura">{t.obra_social || 'Sin obra social'}<small>{t.numero_afiliado}</small></span>
              <span>{t.estado !== 'pendiente' && <Sello estado={t.estado} nuevo={t.id === recienSellado} />}</span>
              <span className="acciones-fila">
                {(ACCIONES[t.estado] || []).map(([estado, texto, estilo]) => (
                  <button key={estado} className={`boton boton-chico ${estilo}`} onClick={() => cambiarEstado(t, estado)}>{texto}</button>
                ))}
              </span>
            </div>
          ))}
        </section>
      ))}

      <Ventana abierta={Boolean(reprogramando)} titulo="Reprogramar turno" alCerrar={() => setReprogramando(null)}>
        {reprogramando && <Reprogramar turno={reprogramando} alTerminar={() => { setReprogramando(null); turnos.recargar(); }} />}
      </Ventana>

      <Ventana abierta={darTurno} titulo="Dar turno" alCerrar={() => setDarTurno(false)}>
        <DarTurno fechaInicial={fecha} alTerminar={() => { setDarTurno(false); turnos.recargar(); }} />
      </Ventana>
    </main>
  );
}

function agruparPorMedico(turnos) {
  const grupos = new Map();
  for (const t of turnos) {
    if (!grupos.has(t.medico_id)) grupos.set(t.medico_id, { medicoId: t.medico_id, medico: t.medico, especialidades: new Set(), turnos: [] });
    const grupo = grupos.get(t.medico_id);
    grupo.turnos.push(t);
    if (t.especialidad) grupo.especialidades.add(t.especialidad);
  }
  return [...grupos.values()]
    .map((g) => ({ ...g, especialidades: [...g.especialidades].join(', ') }))
    .sort((a, b) => a.turnos[0].hora.localeCompare(b.turnos[0].hora));
}
