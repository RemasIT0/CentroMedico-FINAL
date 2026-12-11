// Empleados (solo admin)
import { useState } from 'react';
import { api, mensajeDe } from '../servicios/api';
import { useDatos } from '../utilidades/useDatos';
import { dniConPuntos, fechaCorta } from '../utilidades/formato';
import { AvisoError, Cargando, Campo, Vacio, Ventana, Icono } from '../componentes/Basicos';
import { avisarListo, pedirTexto } from '../componentes/Notificaciones';
import AccesoAlPanel from '../componentes/AccesoAlPanel';
import type { FormEvent, InputHTMLAttributes } from 'react';
import type { CambioDeCampo, Empleado } from '../tipos';

const PUESTOS = ['Secretaria', 'Recepción', 'Limpieza', 'Mantenimiento', 'Enfermería', 'Administración'];
// Si el puesto usa el panel (limpieza o mantenimiento no)
const usaElPanel = (puesto = '') => /secretar|recepci|administr/.test(puesto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase());

// datos del formulario
type DatosEmpleado = { nombre: string; apellido: string; dni: string; puesto: string; telefono: string; correo: string; fecha_ingreso: string; activo: boolean };

const VACIO: DatosEmpleado = { nombre: '', apellido: '', dni: '', puesto: '', telefono: '', correo: '', fecha_ingreso: '', activo: true };

// Pantalla de empleados
export default function Empleados() {
  const empleados = useDatos<Empleado[]>('/empleados');
  const [editando, setEditando] = useState<Empleado | 'nuevo' | null>(null);
  const lista = empleados.datos || [];
  const sinUsuario = lista.filter((e) => e.activo && !e.usuario_id && usaElPanel(e.puesto)).length;

  return (
    <main className="pagina">
      <div className="pagina-encabezado">
        <div><h1>Empleados</h1><p className="resumen">Personal del centro.{sinUsuario > 0 && <> {sinUsuario === 1 ? '1 persona no tiene' : `${sinUsuario} personas no tienen`} usuario para el panel: tocá <b>Darle acceso</b> en su fila.</>}</p></div>
        <div className="acciones"><button className="boton" onClick={() => setEditando('nuevo')}><i className="bi bi-plus-lg" aria-hidden="true" /> Empleado nuevo</button></div>
      </div>
      <AvisoError>{empleados.error}</AvisoError>
      {empleados.cargando ? <Cargando /> : !lista.length ? <Vacio icono="people">Todavía no hay empleados cargados.</Vacio> : (
        <div className="tabla-contenedor">
          <table className="tabla">
            <thead><tr><th>Apellido y nombre</th><th>Puesto</th><th>DNI</th><th>Teléfono</th><th>Ingreso</th><th>Acceso al panel</th><th /></tr></thead>
            <tbody>
              {lista.map((e) => (
                <tr key={e.id} className={e.activo ? '' : 'inactivo'}>
                  <td><strong>{e.apellido}, {e.nombre}</strong>{!e.activo && <><br /><span className="chico">Ya no trabaja</span></>}</td>
                  <td>{e.puesto}</td>
                  <td className="num">{e.dni ? dniConPuntos(e.dni) : '—'}</td>
                  <td>{e.telefono || '—'}</td>
                  <td>{fechaCorta(e.fecha_ingreso) || '—'}</td>
                  <td>
                    {!e.usuario_id && !usaElPanel(e.puesto)
                      ? <span className="apoyo">No usa el panel</span>
                      : <AccesoAlPanel compacto alCambiar={empleados.recargar}
                      acceso={e.usuario_id ? { id: e.usuario_id, usuario: e.usuario_nombre ?? '', activo: Boolean(e.usuario_activo) } : null}
                      persona={{ nombre: e.nombre, apellido: e.apellido, empleado_id: e.id }} />}
                  </td>
                  <td className="acciones-fila"><button className="boton boton-texto boton-chico" onClick={() => setEditando(e)}><Icono nombre="pencil" /> Modificar</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Ventana abierta={Boolean(editando)} titulo={editando === 'nuevo' ? 'Empleado nuevo' : 'Modificar empleado'} alCerrar={() => setEditando(null)}>
        {editando && <FormularioEmpleado empleado={editando === 'nuevo' ? null : editando} alTerminar={() => { setEditando(null); empleados.recargar(); }} />}
      </Ventana>
    </main>
  );
}

// Formulario de alta o edición
function FormularioEmpleado({ empleado, alTerminar }: { empleado: Empleado | null; alTerminar: () => void }) {
  const [datos, setDatos] = useState<DatosEmpleado>(() => {
    if (!empleado) return VACIO;
    return {
      nombre: empleado.nombre, apellido: empleado.apellido, dni: empleado.dni ?? '', puesto: empleado.puesto,
      telefono: empleado.telefono ?? '', correo: empleado.correo ?? '',
      fecha_ingreso: empleado.fecha_ingreso ? empleado.fecha_ingreso.slice(0, 10) : '',
      activo: empleado.activo,
    };
  });
  const [error, setError] = useState('');
  const [guardando, setGuardando] = useState(false);
  const cambiar = (campo: string) => (e: CambioDeCampo) => setDatos({ ...datos, [campo]: (e.target as HTMLInputElement).type === 'checkbox' ? e.target.checked : e.target.value });

  // Guarda el empleado
  async function guardar(e: FormEvent) {
    e.preventDefault();
    if (guardando) return; // evita que se mande dos veces
    setGuardando(true);
    setError('');
    try {
      if (empleado) await api.put(`/empleados/${empleado.id}`, datos);
      else await api.post('/empleados', datos);
      avisarListo(empleado ? 'Datos del empleado guardados.' : 'Empleado cargado.');
      alTerminar();
    } catch (err) {
      setError(mensajeDe(err));
      setGuardando(false);
    }
  }

  // Borra el empleado, pidiendo el motivo
  async function borrar() {
    if (!empleado || guardando) return;
    const quien = `${empleado.apellido}, ${empleado.nombre}`;
    const motivo = await pedirTexto({
      titulo: 'Borrar empleado',
      mensaje: `Se borra la ficha de ${quien}. No se puede deshacer.`
        + (empleado.usuario_id ? ` Su usuario del panel (${empleado.usuario_nombre}) queda bloqueado y su historial se conserva.` : '')
        + ' El motivo queda anotado en el historial de actividad.',
      etiqueta: 'Motivo (por ejemplo: renunció, terminó el contrato, se cargó por error)',
      aceptar: 'Borrar empleado',
      minimo: 5,
      peligro: true,
    });
    if (!motivo) return;
    setGuardando(true);
    setError('');
    try {
      await api.delete(`/empleados/${empleado.id}`, { motivo });
      avisarListo(`${quien} fue borrado.`);
      alTerminar();
    } catch (err) {
      setError(mensajeDe(err));
      setGuardando(false);
    }
  }

  // Arma un campo de texto
  const texto = (campo: Exclude<keyof DatosEmpleado, 'activo'>, etiqueta: string, extra: InputHTMLAttributes<HTMLInputElement> = {}) => (
    <Campo etiqueta={etiqueta} id={`e-${campo}`}><input id={`e-${campo}`} className="entrada" value={datos[campo]} onChange={cambiar(campo)} {...extra} /></Campo>
  );

  return (
    <form className="formulario" onSubmit={guardar}>
      <div className="campos">
        {texto('apellido', 'Apellido', { required: true, autoFocus: true })}
        {texto('nombre', 'Nombre', { required: true })}
        <Campo etiqueta="Puesto" id="e-puesto">
          <input id="e-puesto" className="entrada" list="puestos" value={datos.puesto} onChange={cambiar('puesto')} placeholder="Secretaria, Limpieza…" required />
          <datalist id="puestos">{PUESTOS.map((p) => <option key={p} value={p} />)}</datalist>
        </Campo>
        {texto('dni', 'DNI', { inputMode: 'numeric' })}
        {texto('telefono', 'Teléfono', { inputMode: 'tel' })}
        {texto('correo', 'Correo', { type: 'email' })}
        {texto('fecha_ingreso', 'Fecha de ingreso', { type: 'date' })}
        <label className="marca-casilla campo-ancho"><input type="checkbox" checked={datos.activo} onChange={cambiar('activo')} />Trabaja actualmente en el centro</label>
      </div>
      <AvisoError>{error}</AvisoError>
      <div className="botonera">
        <button className="boton" type="submit" disabled={guardando}><Icono nombre="check2" /> {guardando ? 'Guardando…' : 'Guardar'}</button>
        {empleado && <button type="button" className="boton boton-peligro" onClick={borrar} disabled={guardando}><Icono nombre="trash3" /> Borrar empleado</button>}
      </div>
    </form>
  );
}
