/* EMPLEADOS (solo admin): secretaría, limpieza, mantenimiento, etc. */
import { useState } from 'react';
import { api } from '../servicios/api';
import { useDatos } from '../utilidades/useDatos';
import { dniConPuntos, fechaCorta } from '../utilidades/formato';
import { AvisoError, Cargando, Campo, Vacio, Ventana } from '../componentes/Basicos';
import { avisarListo } from '../componentes/Notificaciones';

const PUESTOS = ['Secretaria', 'Recepción', 'Limpieza', 'Mantenimiento', 'Enfermería', 'Administración'];
const VACIO = { nombre: '', apellido: '', dni: '', puesto: 'Secretaria', telefono: '', correo: '', fecha_ingreso: '', activo: true };

export default function Empleados() {
  const empleados = useDatos('/empleados');
  const [editando, setEditando] = useState(null); // null, 'nuevo' o el empleado
  const lista = empleados.datos || [];

  return (
    <main className="pagina">
      <div className="pagina-encabezado">
        <div><h1>Empleados</h1><p className="resumen">Personal del centro. Para que alguien use el panel, creale un usuario en la sección Usuarios.</p></div>
        <div className="acciones"><button className="boton" onClick={() => setEditando('nuevo')}><i className="bi bi-plus-lg" aria-hidden="true" /> Empleado nuevo</button></div>
      </div>
      <AvisoError>{empleados.error}</AvisoError>
      {empleados.cargando ? <Cargando /> : !lista.length ? <Vacio icono="people">Todavía no hay empleados cargados.</Vacio> : (
        <div className="tabla-contenedor">
          <table className="tabla">
            <thead><tr><th>Apellido y nombre</th><th>Puesto</th><th>DNI</th><th>Teléfono</th><th>Ingreso</th><th>Usuario del panel</th><th /></tr></thead>
            <tbody>
              {lista.map((e) => (
                <tr key={e.id} className={e.activo ? '' : 'inactivo'}>
                  <td><strong>{e.apellido}, {e.nombre}</strong>{!e.activo && <><br /><span className="chico">Ya no trabaja</span></>}</td>
                  <td>{e.puesto}</td>
                  <td className="num">{e.dni ? dniConPuntos(e.dni) : '—'}</td>
                  <td>{e.telefono || '—'}</td>
                  <td>{fechaCorta(e.fecha_ingreso) || '—'}</td>
                  <td>{e.usuario_correo || <span className="apoyo">Sin acceso</span>}</td>
                  <td className="acciones-fila"><button className="boton boton-texto boton-chico" onClick={() => setEditando(e)}>Modificar</button></td>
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

function FormularioEmpleado({ empleado, alTerminar }) {
  const [datos, setDatos] = useState(() => {
    if (!empleado) return VACIO;
    const copia = {};
    for (const campo of Object.keys(VACIO)) copia[campo] = empleado[campo] ?? '';
    copia.fecha_ingreso = copia.fecha_ingreso ? String(copia.fecha_ingreso).slice(0, 10) : '';
    copia.activo = empleado.activo;
    return copia;
  });
  const [error, setError] = useState('');
  const cambiar = (campo) => (e) => setDatos({ ...datos, [campo]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  async function guardar(e) {
    e.preventDefault();
    setError('');
    try {
      if (empleado) await api.put(`/empleados/${empleado.id}`, datos);
      else await api.post('/empleados', datos);
      avisarListo(empleado ? 'Datos del empleado guardados.' : 'Empleado cargado.');
      alTerminar();
    } catch (err) { setError(err.message); }
  }

  const texto = (campo, etiqueta, extra = {}) => (
    <Campo etiqueta={etiqueta} id={`e-${campo}`}><input id={`e-${campo}`} className="entrada" value={datos[campo]} onChange={cambiar(campo)} {...extra} /></Campo>
  );

  return (
    <form className="formulario" onSubmit={guardar}>
      <div className="campos">
        {texto('apellido', 'Apellido', { required: true, autoFocus: true })}
        {texto('nombre', 'Nombre', { required: true })}
        <Campo etiqueta="Puesto" id="e-puesto">
          <input id="e-puesto" className="entrada" list="puestos" value={datos.puesto} onChange={cambiar('puesto')} />
          <datalist id="puestos">{PUESTOS.map((p) => <option key={p} value={p} />)}</datalist>
        </Campo>
        {texto('dni', 'DNI', { inputMode: 'numeric' })}
        {texto('telefono', 'Teléfono', { inputMode: 'tel' })}
        {texto('correo', 'Correo', { type: 'email' })}
        {texto('fecha_ingreso', 'Fecha de ingreso', { type: 'date' })}
        <label className="marca-casilla campo-ancho"><input type="checkbox" checked={datos.activo} onChange={cambiar('activo')} />Trabaja actualmente en el centro</label>
      </div>
      <AvisoError>{error}</AvisoError>
      <div className="botonera"><button className="boton" type="submit">Guardar</button></div>
    </form>
  );
}
