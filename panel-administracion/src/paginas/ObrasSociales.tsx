/* OBRAS SOCIALES (solo admin): alta, cambio de nombre y desactivación.
   Una obra social que ya no se atiende se desactiva (no se borra), así
   los pacientes que la tenían conservan el dato. */
import { useState } from 'react';
import { api, mensajeDe } from '../servicios/api';
import { useDatos } from '../utilidades/useDatos';
import { AvisoError, Cargando, Campo, Vacio, Icono } from '../componentes/Basicos';
import { avisarListo, pedirTexto } from '../componentes/Notificaciones';
import type { FormEvent } from 'react';
import type { ObraSocial } from '../tipos';

export default function ObrasSociales() {
  const obras = useDatos<ObraSocial[]>('/obras-sociales');
  const [filtro, setFiltro] = useState('');
  const [nueva, setNueva] = useState('');
  const [error, setError] = useState('');
  const [estado, setEstado] = useState<'activas' | 'inactivas' | 'todas'>('activas');
  const todas = obras.datos || [];
  const cuantas = { activas: todas.filter((o) => o.activa).length, inactivas: todas.filter((o) => !o.activa).length, todas: todas.length };
  const lista = todas.filter((o) => (estado === 'todas' || (estado === 'activas') === o.activa)
    && o.nombre.toLowerCase().includes(filtro.toLowerCase()));

  async function agregar(e: FormEvent) {
    e.preventDefault();
    setError('');
    try { await api.post('/obras-sociales', { nombre: nueva }); avisarListo(`${nueva} agregada.`); setNueva(''); obras.recargar(); } catch (err) { setError(mensajeDe(err)); }
  }
  async function alternar(o: ObraSocial) {
    setError('');
    try { await api.put(`/obras-sociales/${o.id}`, { nombre: o.nombre, activa: !o.activa }); avisarListo(o.activa ? `${o.nombre} ya no se ofrece.` : `${o.nombre} se vuelve a ofrecer.`); obras.recargar(); } catch (err) { setError(mensajeDe(err)); }
  }
  async function renombrar(o: ObraSocial) {
    const nombre = await pedirTexto({ titulo: 'Cambiar nombre', etiqueta: 'Nuevo nombre de la obra social', valor: o.nombre });
    if (!nombre || nombre === o.nombre) return;
    try { await api.put(`/obras-sociales/${o.id}`, { nombre, activa: o.activa }); avisarListo(`Ahora se llama ${nombre}.`); obras.recargar(); } catch (err) { setError(mensajeDe(err)); }
  }

  return (
    <main className="pagina">
      <div className="pagina-encabezado">
        <div><h1>Obras sociales</h1><p className="resumen">{cuantas.activas} se atienden · {cuantas.inactivas} desactivadas</p></div>
      </div>
      <div className="botonera" style={{ marginBottom: 22, alignItems: 'flex-end' }}>
        <div className="buscador">
          <i className="bi bi-search" aria-hidden="true" />
          <label className="oculto-visual" htmlFor="filtro-os">Buscar obra social</label>
          <input id="filtro-os" className="entrada" placeholder="Buscar" value={filtro} onChange={(e) => setFiltro(e.target.value)} />
        </div>
        <form className="botonera" onSubmit={agregar} style={{ alignItems: 'flex-end' }}>
          <Campo etiqueta="Agregar obra social" id="nueva-os"><input id="nueva-os" className="entrada" value={nueva} onChange={(e) => setNueva(e.target.value)} /></Campo>
          <button className="boton" type="submit" disabled={!nueva.trim()}><Icono nombre="plus-lg" /> Agregar</button>
        </form>
      </div>
      <div className="filtros" role="group" aria-label="Estado">
        {([['activas', 'Activadas'], ['inactivas', 'Desactivadas'], ['todas', 'Todas']] as const).map(([valor, texto]) => (
          <button key={valor} type="button" className="filtro" aria-pressed={estado === valor} onClick={() => setEstado(valor)}>
            {texto} <span className="filtro-cuenta">{cuantas[valor]}</span>
          </button>
        ))}
      </div>
      <AvisoError>{error || obras.error}</AvisoError>
      {obras.cargando ? <Cargando /> : !lista.length ? (
        <Vacio icono="search">{filtro ? `Ninguna obra social ${estado === 'todas' ? '' : estado === 'activas' ? 'activada ' : 'desactivada '}coincide con «${filtro}».` : estado === 'inactivas' ? 'No hay obras sociales desactivadas.' : 'No hay obras sociales.'}</Vacio>
      ) : (
        <div className="tabla-contenedor">
          <table className="tabla">
            <thead><tr><th>Nombre</th><th>Estado</th><th /></tr></thead>
            <tbody>
              {lista.map((o) => (
                <tr key={o.id} className={o.activa ? '' : 'inactivo'}>
                  <td><strong>{o.nombre}</strong></td>
                  <td>{o.activa ? 'Se atiende' : 'No se atiende'}</td>
                  <td className="acciones-fila">
                    <button className="boton boton-texto boton-chico" onClick={() => renombrar(o)}><Icono nombre="pencil" /> Cambiar nombre</button>
                    <button className="boton boton-texto boton-chico" onClick={() => alternar(o)}><Icono nombre={o.activa ? 'eye-slash' : 'eye'} />{o.activa ? 'Desactivar' : 'Activar'}</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}
