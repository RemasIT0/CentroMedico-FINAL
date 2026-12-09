/* =====================================================================
   USUARIOS (solo admin): quién puede entrar al panel y con qué rol.
   ---------------------------------------------------------------------
   Cada usuario entra con su NOMBRE DE USUARIO (o con su correo, si lo tiene).
   Lo más cómodo es darle acceso desde Empleados o desde la ficha del médico:
   la persona ya queda vinculada y se sugiere el nombre de usuario.
   - Médico: hay que vincularlo con su ficha de médico (así ve su agenda).
   - Secretaría: conviene vincularla con su ficha de empleado.
   - Admin: puede vincularse con un médico si además atiende.
   BLOQUEAR EL ACCESO: botón "Bloquear acceso" en la fila. El usuario no
   se borra (queda su historial) y se le puede devolver el acceso cuando
   se quiera. Si estaba usando el panel, queda afuera en el acto. A un
   administrador no se le puede bloquear (para bloquearlo, primero hay
   que cambiarle el rol).
   La lista se ordena por la última actividad. Tocando un usuario se abre
   su perfil con el historial de lo que hizo (PerfilUsuario.tsx).
   ===================================================================== */
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api, mensajeDe } from '../servicios/api';
import { useUsuario } from '../sesion/ContextoSesion';
import { useDatos } from '../utilidades/useDatos';
import { ROLES, hoy, sugerirUsuario } from '../utilidades/formato';
import { diaDe, haceCuanto } from '../utilidades/actividad';
import { AvisoError, Cargando, Campo, Ventana, Icono } from '../componentes/Basicos';
import { avisarListo, confirmar, pedirTexto } from '../componentes/Notificaciones';
import type { FormEvent } from 'react';
import type { CambioDeCampo, Empleado, Medico, Rol, UsuarioDelPanel } from '../tipos';

export default function Usuarios() {
  const yo = useUsuario();
  const usuarios = useDatos<UsuarioDelPanel[]>('/usuarios', { cadaSegundos: 60 });
  const [editando, setEditando] = useState<UsuarioDelPanel | 'nuevo' | null>(null);
  const [error, setError] = useState('');
  const lista = usuarios.datos || [];
  const hoyEntraron = lista.filter((u) => u.ultima_conexion && diaDe(u.ultima_conexion) === hoy()).length;

  async function nuevaClave(u: UsuarioDelPanel) {
    const clave = await pedirTexto({ titulo: 'Nueva contraseña', mensaje: `Para ${u.nombre} (entra como ${u.usuario}). Después pasásela en persona.`, etiqueta: 'Contraseña nueva (mínimo 8 caracteres)', tipoCampo: 'password', minimo: 8, aceptar: 'Cambiar contraseña' });
    if (!clave) return;
    setError('');
    try { await api.post(`/usuarios/${u.id}/clave`, { clave }); avisarListo(`Contraseña cambiada para ${u.usuario}.`); } catch (e) { setError(mensajeDe(e)); }
  }

  async function cambiarAcceso(u: UsuarioDelPanel, activo: boolean) {
    const ok = await confirmar(activo
      ? { titulo: 'Permitir el acceso', mensaje: `${u.nombre} va a poder volver a entrar al panel como ${u.usuario}, con su misma contraseña.`, aceptar: 'Permitir el acceso' }
      : { titulo: 'Bloquear el acceso', mensaje: `${u.nombre} no va a poder entrar más al panel. Si lo está usando ahora, queda afuera en el acto. Su historial se conserva y podés devolverle el acceso cuando quieras.`, aceptar: 'Bloquear el acceso', peligro: true });
    if (!ok) return;
    setError('');
    try {
      await api.patch(`/usuarios/${u.id}/acceso`, { activo });
      avisarListo(activo ? `${u.nombre} puede volver a entrar.` : `${u.nombre} ya no puede entrar al panel.`);
      usuarios.recargar();
    } catch (e) { setError(mensajeDe(e)); }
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
                      <small className="debajo">Entra como <b>{u.usuario}</b>{u.correo ? ` · ${u.correo}` : ''}</small>
                    </td>
                    <td>{ROLES[u.rol]}</td>
                    <td>
                      {conexion
                        ? <span className={hoyMismo ? 'conexion-hoy' : ''}>{hoyMismo && <i className="bi bi-circle-fill" aria-hidden="true" />} {conexion}</span>
                        : <span className="apoyo">Nunca entró</span>}
                    </td>
                    <td>{u.activo ? 'Puede entrar' : <span className="bloqueado"><i className="bi bi-slash-circle" aria-hidden="true" /> Bloqueado</span>}</td>
                    <td className="acciones-fila">
                      <Link className="boton boton-texto boton-chico" to={`/usuarios/${u.id}`}>Historial <i className="bi bi-arrow-right" aria-hidden="true" /></Link>
                      <button className="boton boton-texto boton-chico" onClick={() => setEditando(u)}><Icono nombre="pencil" /> Modificar</button>
                      <button className="boton boton-texto boton-chico" onClick={() => nuevaClave(u)}><Icono nombre="key" /> Nueva contraseña</button>
                      {u.rol !== 'admin' && u.id !== yo.id && (u.activo
                        ? <button className="boton boton-peligro boton-chico" onClick={() => cambiarAcceso(u, false)}><Icono nombre="slash-circle" /> Bloquear acceso</button>
                        : <button className="boton boton-borde boton-chico" onClick={() => cambiarAcceso(u, true)}><Icono nombre="unlock" /> Permitir acceso</button>)}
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

// Crear o modificar un usuario. "para" se usa al darle acceso desde Empleados o desde
// la ficha del médico: la persona ya está elegida y se sugiere su nombre de usuario.
//   para = { medico_id } o { empleado_id }, con { nombre, apellido, rol }
// Los datos del formulario (los ids, como texto: así los manejan los select)
type DatosUsuario = {
  usuario: string; correo: string; clave: string; rol: Rol;
  medico_id: string; empleado_id: string; activo: boolean;
};

type ParaQuien = { nombre: string; apellido: string; rol: Rol; medico_id?: number; empleado_id?: number };
type PropsFormulario = { usuario?: UsuarioDelPanel | null; para?: ParaQuien | null; alTerminar: () => void };

export function FormularioUsuario({ usuario = null, para = null, alTerminar }: PropsFormulario) {
  const medicos = useDatos<Medico[]>(para ? null : '/medicos');
  const empleados = useDatos<Empleado[]>(para ? null : '/empleados');
  const [datos, setDatos] = useState<DatosUsuario>({
    usuario: usuario?.usuario || (para ? sugerirUsuario(para.nombre, para.apellido) : ''),
    correo: usuario?.correo || '', clave: '',
    rol: usuario?.rol || para?.rol || 'secretaria',
    medico_id: String(usuario?.medico_id || para?.medico_id || ''), empleado_id: String(usuario?.empleado_id || para?.empleado_id || ''),
    activo: usuario ? usuario.activo : true,
  });
  // Mientras no lo escriban a mano, el nombre de usuario se sugiere según la persona elegida
  const [usuarioEscrito, setUsuarioEscrito] = useState(Boolean(usuario));
  const [error, setError] = useState('');

  function cambiar(campo: keyof DatosUsuario) {
    return (e: CambioDeCampo) => {
      const valor = (e.target as HTMLInputElement).type === 'checkbox' ? e.target.checked : e.target.value;
      const nuevos = { ...datos, [campo]: valor };
      if (campo === 'usuario') setUsuarioEscrito(Boolean(valor));
      if (!usuarioEscrito && (campo === 'medico_id' || campo === 'empleado_id')) {
        const lista: { id: number; nombre: string; apellido: string }[] = (campo === 'medico_id' ? medicos.datos : empleados.datos) || [];
        const persona = lista.find((x) => String(x.id) === String(valor));
        nuevos.usuario = persona ? sugerirUsuario(persona.nombre, persona.apellido) : '';
      }
      setDatos(nuevos);
    };
  }

  async function guardar(e: FormEvent) {
    e.preventDefault();
    setError('');
    // Un administrador siempre puede entrar (el servidor no deja bloquearlo)
    const cuerpo = { ...datos, activo: datos.rol === 'admin' ? true : datos.activo, correo: datos.correo || null, medico_id: datos.medico_id || null, empleado_id: datos.rol === 'medico' ? null : datos.empleado_id || null };
    try {
      if (usuario) await api.put(`/usuarios/${usuario.id}`, cuerpo);
      else await api.post('/usuarios', cuerpo);
      avisarListo(usuario ? 'Usuario actualizado.' : `Listo: entra al panel como "${cuerpo.usuario.toLowerCase()}".`);
      alTerminar();
    } catch (err) { setError(mensajeDe(err)); }
  }

  return (
    <form className="formulario" onSubmit={guardar}>
      {para && (
        <div className="elegido">
          <i className="bi bi-person-badge" aria-hidden="true" />
          <span><strong>{para.apellido}, {para.nombre}</strong><small className="debajo">{para.medico_id ? 'Ficha de médico' : 'Ficha de empleado'}</small></span>
        </div>
      )}
      <div className="campos">
        <Campo etiqueta="Nombre de usuario (para entrar)" id="u-usuario">
          <input id="u-usuario" className="entrada" value={datos.usuario} onChange={cambiar('usuario')} autoComplete="off"
            autoCapitalize="none" spellCheck={false} maxLength={40} autoFocus={!usuario} placeholder="ej: ldiaz" />
        </Campo>
        {!usuario && (
          <Campo etiqueta="Contraseña inicial (mínimo 8)" id="u-clave">
            <input id="u-clave" className="entrada" value={datos.clave} onChange={cambiar('clave')} autoComplete="new-password" />
          </Campo>
        )}
        <Campo etiqueta="Correo (opcional: también puede entrar con él)" id="u-correo">
          <input id="u-correo" type="email" className="entrada" value={datos.correo} onChange={cambiar('correo')} />
        </Campo>
        <Campo etiqueta="Rol" id="u-rol">
          <select id="u-rol" className="entrada" value={datos.rol} onChange={cambiar('rol')}>
            {para?.medico_id
              ? <option value="medico">Médico: su agenda y sus pacientes</option>
              : <option value="secretaria">Secretaría: turnos y pacientes, sin datos clínicos</option>}
            {!para && <option value="medico">Médico: su agenda y sus pacientes</option>}
            <option value="admin">Administración: todo</option>
          </select>
        </Campo>
        {!para && datos.rol !== 'secretaria' && (
          <Campo etiqueta={datos.rol === 'medico' ? 'Ficha de médico' : 'Si también atiende: ficha de médico'} id="u-medico">
            <select id="u-medico" className="entrada" value={datos.medico_id} onChange={cambiar('medico_id')}>
              <option value="">{datos.rol === 'medico' ? 'Elegí…' : 'No atiende'}</option>
              {(medicos.datos || []).filter((m) => !m.usuario_id || m.usuario_id === usuario?.id)
                .map((m) => <option key={m.id} value={m.id}>{m.titulo} {m.apellido}, {m.nombre}</option>)}
            </select>
          </Campo>
        )}
        {!para && datos.rol !== 'medico' && !datos.medico_id && (
          <Campo etiqueta="Ficha de empleado" id="u-empleado">
            <select id="u-empleado" className="entrada" value={datos.empleado_id} onChange={cambiar('empleado_id')}>
              <option value="">Sin vincular</option>
              {(empleados.datos || []).filter((e) => !e.usuario_id || e.usuario_id === usuario?.id)
                .map((e) => <option key={e.id} value={e.id}>{e.apellido}, {e.nombre} · {e.puesto}</option>)}
            </select>
          </Campo>
        )}
        {usuario && (datos.rol === 'admin'
          ? <p className="apoyo campo-ancho">{usuario.activo ? 'Un administrador siempre puede entrar al panel (para bloquearlo, primero cambiale el rol).' : 'Estaba bloqueado: al hacerlo administrador vuelve a poder entrar al panel.'}</p>
          : <label className="marca-casilla campo-ancho"><input type="checkbox" checked={datos.activo} onChange={cambiar('activo')} />Puede entrar al panel</label>)}
      </div>
      {!para && !usuario && datos.rol === 'secretaria' && empleados.datos && !empleados.datos.some((e) => !e.usuario_id) && (
        <p className="apoyo">Todos los empleados ya tienen usuario. Para una persona nueva, cargala primero en <strong>Empleados</strong> y dale acceso desde ahí.</p>
      )}
      <AvisoError>{error}</AvisoError>
      <div className="botonera"><button className="boton" type="submit" disabled={!datos.usuario || (!usuario && !datos.clave)}><Icono nombre={usuario ? 'check2' : 'person-check'} />{usuario ? 'Guardar cambios' : 'Crear usuario'}</button></div>
    </form>
  );
}
