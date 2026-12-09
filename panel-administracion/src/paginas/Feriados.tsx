/* =====================================================================
   FERIADOS (solo admin)
   ---------------------------------------------------------------------
   Días en que el centro no atiende. En esas fechas el servidor no ofrece
   cupos, ni en la página web ni en recepción (servidor/logica/cupos.ts).
   Sirve también para cierres propios: feriados provinciales, días no
   laborables o vacaciones de todo el centro.

   Si al cargar un feriado ya había turnos dados ese día, se listan para
   avisarles a los pacientes y reprogramarlos.
   ===================================================================== */
import { useState } from 'react';
import { api, mensajeDe } from '../servicios/api';
import { useDatos } from '../utilidades/useDatos';
import { hoy, fechaLarga } from '../utilidades/formato';
import { AvisoError, Cargando, Campo, Vacio, Icono } from '../componentes/Basicos';
import TurnosAfectados from '../componentes/TurnosAfectados';
import { avisarListo, confirmar } from '../componentes/Notificaciones';
import type { FormEvent } from 'react';
import type { Feriado, TurnoAfectado } from '../tipos';

// Días entre hoy y una fecha "AAAA-MM-DD"
const diasHasta = (fecha: string) => Math.round((Date.parse(`${fecha}T12:00:00Z`) - Date.parse(`${hoy()}T12:00:00Z`)) / 86400000);
const cuandoEs = (dias: number) => (dias === 0 ? 'hoy' : dias === 1 ? 'mañana' : `en ${dias} días`);

export default function Feriados() {
  const feriados = useDatos<Feriado[]>('/feriados');
  const [nuevo, setNuevo] = useState({ fecha: '', nombre: '' });
  const [error, setError] = useState('');
  const [afectados, setAfectados] = useState<TurnoAfectado[]>([]);
  const [vista, setVista] = useState('proximos');

  const todos = feriados.datos || [];
  const proximos = todos.filter((f) => f.fecha >= hoy());
  const anios = [...new Set(todos.map((f) => f.fecha.slice(0, 4)))];
  const lista = vista === 'proximos' ? proximos : todos.filter((f) => f.fecha.startsWith(vista));
  const siguiente = proximos[0];

  async function agregar(e: FormEvent) {
    e.preventDefault();
    setError('');
    try {
      const { turnos_afectados: turnos, nombre, fecha } = await api.post<Feriado & { turnos_afectados: TurnoAfectado[] }>('/feriados', nuevo);
      avisarListo(`${nombre} cargado: el ${fechaLarga(fecha).toLowerCase()} no se ofrecen cupos.`);
      setNuevo({ fecha: '', nombre: '' });
      setAfectados(turnos);
      feriados.recargar();
    } catch (err) { setError(mensajeDe(err)); }
  }

  async function quitar(f: Feriado) {
    if (!await confirmar({ titulo: 'Quitar feriado', mensaje: `¿Quitar ${f.nombre} (${fechaLarga(f.fecha).toLowerCase()})? Ese día se vuelven a ofrecer cupos según los horarios de cada médico.`, aceptar: 'Quitar', peligro: true })) return;
    setError('');
    try { await api.delete(`/feriados/${f.id}`); avisarListo(`${f.nombre} quitado: ese día vuelve a tener cupos.`); feriados.recargar(); } catch (err) { setError(mensajeDe(err)); }
  }

  return (
    <main className="pagina">
      <div className="pagina-encabezado">
        <div>
          <h1>Feriados</h1>
          <p className="resumen">
            Estos días el centro no atiende: no se ofrecen turnos ni en la web ni en recepción.
            {siguiente && <> El próximo es <strong>{siguiente.nombre}</strong>, {cuandoEs(diasHasta(siguiente.fecha))}.</>}
          </p>
        </div>
      </div>

      <form className="franja franja-feriado" onSubmit={agregar}>
        <Campo etiqueta="Fecha" id="fe-fecha">
          <input id="fe-fecha" type="date" className="entrada" min={hoy()} value={nuevo.fecha} onChange={(e) => setNuevo({ ...nuevo, fecha: e.target.value })} />
        </Campo>
        <Campo etiqueta="Nombre" id="fe-nombre">
          <input id="fe-nombre" className="entrada" value={nuevo.nombre} onChange={(e) => setNuevo({ ...nuevo, nombre: e.target.value })} placeholder="Feriado provincial, cierre del centro…" maxLength={120} />
        </Campo>
        <button className="boton" type="submit" disabled={!nuevo.fecha || !nuevo.nombre.trim()}><Icono nombre="plus-lg" /> Agregar feriado</button>
      </form>
      <AvisoError>{error || feriados.error}</AvisoError>
      <TurnosAfectados turnos={afectados} alCerrar={() => setAfectados([])} />

      <div className="filtros" role="group" aria-label="Qué feriados ver">
        <button type="button" className="filtro" aria-pressed={vista === 'proximos'} onClick={() => setVista('proximos')}>
          Próximos <span className="filtro-cuenta">{proximos.length}</span>
        </button>
        {anios.map((anio) => (
          <button key={anio} type="button" className="filtro" aria-pressed={vista === anio} onClick={() => setVista(anio)}>
            {anio} <span className="filtro-cuenta">{todos.filter((f) => f.fecha.startsWith(anio)).length}</span>
          </button>
        ))}
      </div>

      {feriados.cargando ? <Cargando /> : !lista.length ? (
        <Vacio icono="calendar2-heart">No hay feriados cargados {vista === 'proximos' ? 'para los próximos meses' : `en ${vista}`}. Agregalos con el formulario de arriba.</Vacio>
      ) : (
        <ul className="feriados">
          {lista.map((f) => {
            const dias = diasHasta(f.fecha);
            return (
              <li key={f.id} className={dias < 0 ? 'pasado' : ''}>
                <span className="feriado-fecha num">{f.fecha.slice(8, 10)}/{f.fecha.slice(5, 7)}</span>
                <span className="feriado-nombre">
                  {f.nombre}
                  <small>{fechaLarga(f.fecha)} de {f.fecha.slice(0, 4)}{dias >= 0 && dias <= 30 ? ` · ${cuandoEs(dias)}` : ''}{dias < 0 ? ' · ya pasó' : ''}</small>
                </span>
                {dias >= 0 && (
                  <button type="button" className="boton boton-peligro boton-chico" onClick={() => quitar(f)} aria-label={`Quitar ${f.nombre}`}>
                    <i className="bi bi-x-lg" aria-hidden="true" />
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
