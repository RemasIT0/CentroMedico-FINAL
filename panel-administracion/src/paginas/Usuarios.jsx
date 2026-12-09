/* =====================================================================
   USUARIOS (solo admin): quién puede entrar al panel y con qué rol.
   ---------------------------------------------------------------------
   - Médico: hay que vincularlo con su ficha de médico (así ve su agenda).
   - Secretaría: conviene vincularla con su ficha de empleado.
   - Admin: puede vincularse con un médico si además atiende.
   La lista se ordena por la última actividad. Tocando un usuario se abre
   su perfil con el historial de lo que hizo (PerfilUsuario.jsx).
   ===================================================================== */
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../servicios/api';
import { useSesion } from '../sesion/ContextoSesion';
import { useDatos } from '../utilidades/useDatos';
import { ROLES, hoy } from '../utilidades/formato';
import { diaDe, haceCuanto } from '../utilidades/actividad';
import { AvisoError, Cargando, Campo, Ventana } from '../componentes/Basicos';
import { avisarListo, pedirTexto } from '../componentes/Notificaciones';

export default function Usuarios() {
  const { usuario: yo } = useSesion();
  const usuarios = useDatos('/usuarios', { cadaSegundos: 60 });
  const [editando, setEditando] = useState(null);
  const [error, setError] = useState('');
  const lista = usuarios.datos || [];
  const hoyEntraron = lista.filter((u) => u.ultima_conexion && diaDe(u.ultima_conexion) === hoy()).length;

  async function nuevaClave(u) {
    const clave = await pedirTexto({ titulo: 'Nueva contraseña', mensaje: `Para ${u.correo}. Después pasásela en persona.`, etiqueta: 'Contraseña nueva (mínimo 8 caracteres)', tipoCampo: 'password', minimo: 8, aceptar: 'Cambiar contraseña' });
    if (!clave) return;
    setError('');
    try { await api.post(`/usuarios/${u.id}/clave`, { clave }); avisarListo(`Contraseña cambiada para ${u.correo}.`); } catch (e) { setError(e.message); }
  }

  return (
    <main className="pagina">
      <div className="pagina-encabezado">
        <div>
          <h1>Usuarios</h1>
          <p className="resumen">{lista.length} {lista.length === 1 ? 'usuario' : 'usuarios'} · {hoyEntraron} entraron hoy. Tocá uno para ver su historial.</p>
        </div>
        <div className="acciones"><button className="boton" onClick={() => setEditando('nuevo')}><i className="bi bi-person-plus" aria-hidden="true" /> Usuario nuevo</button></div>
      </div>
      <AvisoError>{error || usuarios.error}</AvisoError>

      {usuarios.cargando ? <Cargando /> : (
        <div className="tabla-contenedor">
          <table className="tabla tabla-usuarios">
            <thead><tr><th>Usuario</th><th>Rol</th><th>Última conexión</th><th>Estado</th><th /></tr></thead>
            <tbody>
              {lista.map((u) => {
                const conexion = haceCuanto(u.ultima_conexion);
                const hoyMismo = u.ultima_conexion && diaDe(u.ultima_conexion) === hoy();
                return (
                  <tr key={u.id} className={u.activo ? '' : 'inactivo'}>
                    <td>
                      <Link to={`/usuarios/${u.id}`} className="enlace-fuerte">{u.nombre}</Link>
                      {u.id === yo.id && <span className="apoyo"> (vos)</span>}
                      <small className="debajo">{u.correo}</small>
                    </td>
                    <td>{ROLES[u.rol]}</td>
                    <td>
                      {conexion
                        ? <span className={hoyMismo ? 'conexion-hoy' : ''}>{hoyMismo && <i className="bi bi-circle-fill" aria-hidden="true" />} {conexion}</span>
                        : <span className="apoyo">Nunca entró</span>}
                    </td>
                    <td>{u.activo ? 'Puede entrar' : 'Bloqueado'}</td>
                    <td className="acciones-fila">
                      <Link className="boton boton-texto boton-chico" to={`/usuarios/${u.id}`}>Historial <i className="bi bi-arrow-right" aria-hidden="true" /></Link>
                      <button className="boton boton-texto boton-chico" onClick={() => setEditando(u)}>Modificar</button>
                      <button className="boton boton-texto boton-chico" onClick={() => nuevaClave(u)}>Nueva contraseña</button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <Ventana abierta={Boolean(editando)} titulo={editando === 'nuevo' ? 'Usuario nuevo' : 'Modificar usuario'} alCerrar={() => setEditando(null)}>
        {editando && <FormularioUsuario usuario={editando === 'nuevo' ? null : editando} alTerminar={() => { setEditando(null); usuarios.recargar(); }} />}
      </Ventana>
    </main>
  );
}

export function FormularioUsuario({ usuario, alTerminar }) {
  const medicos = useDatos('/medicos');
  const empleados = useDatos('/empleados');
  const [datos, setDatos] = useState({
    correo: usuario?.correo || '', clave: '', rol: usuario?.rol || 'secretaria',
    medico_id: usuario?.medico_id || '', empleado_id: usuario?.empleado_id || '', activo: usuario ? usuario.activo : true,
  });
  const [error, setError] = useState('');
  const cambiar = (campo) => (e) => setDatos({ ...datos, [campo]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  async function guardar(e) {
    e.preventDefault();
    setError('');
    const cuerpo = { ...datos, medico_id: datos.medico_id || null, empleado_id: datos.rol === 'medico' ? null : datos.empleado_id || null };
    try {
      if (usuario) await api.put(`/usuarios/${usuario.id}`, cuerpo);
      else await api.post('/usuarios', cuerpo);
      avisarListo(usuario ? 'Usuario actualizado.' : `Usuario ${cuerpo.correo} creado.`);
      alTerminar();
    } catch (err) { setError(err.message); }
  }

  return (
    <form className="formulario" onSubmit={guardar}>
      <div className="campos">
        <Campo etiqueta="Correo" id="u-correo">
          <input id="u-correo" type="email" className="entrada" value={datos.correo} onChange={cambiar('correo')} disabled={Boolean(usuario)} autoFocus={!usuario} />
        </Campo>
        {!usuario && (
          <Campo etiqueta="Contraseña inicial (mínimo 8)" id="u-clave">
            <input id="u-clave" className="entrada" value={datos.clave} onChange={cambiar('clave')} autoComplete="new-password" />
          </Campo>
        )}
        <Campo etiqueta="Rol" id="u-rol">
          <select id="u-rol" className="entrada" value={datos.rol} onChange={cambiar('rol')}>
            <option value="secretaria">Secretaría: turnos y pacientes, sin datos clínicos</option>
            <option value="medico">Médico: su agenda y sus pacientes</option>
            <option value="admin">Administración: todo</option>
          </select>
        </Campo>
        {datos.rol !== 'secretaria' && (
          <Campo etiqueta={datos.rol === 'medico' ? 'Ficha de médico' : 'Si también atiende: ficha de médico'} id="u-medico">
            <select id="u-medico" className="entrada" value={datos.medico_id} onChange={cambiar('medico_id')}>
              <option value="">{datos.rol === 'medico' ? 'Elegí…' : 'No atiende'}</option>
              {(medicos.datos || []).filter((m) => !m.usuario_id || m.usuario_id === usuario?.id)
                .map((m) => <option key={m.id} value={m.id}>{m.titulo} {m.apellido}, {m.nombre}</option>)}
            </select>
          </Campo>
        )}
        {datos.rol !== 'medico' && !datos.medico_id && (
          <Campo etiqueta="Ficha de empleado" id="u-empleado">
            <select id="u-empleado" className="entrada" value={datos.empleado_id} onChange={cambiar('empleado_id')}>
              <option value="">Sin vincular</option>
              {(empleados.datos || []).filter((e) => !e.usuario_id || e.usuario_id === usuario?.id)
                .map((e) => <option key={e.id} value={e.id}>{e.apellido}, {e.nombre} · {e.puesto}</option>)}
            </select>
          </Campo>
        )}
        {usuario && <label className="marca-casilla campo-ancho"><input type="checkbox" checked={datos.activo} onChange={cambiar('activo')} />Puede entrar al panel</label>}
      </div>
      <AvisoError>{error}</AvisoError>
      <div className="botonera"><button className="boton" type="submit">{usuario ? 'Guardar cambios' : 'Crear usuario'}</button></div>
    </form>
  );
}
