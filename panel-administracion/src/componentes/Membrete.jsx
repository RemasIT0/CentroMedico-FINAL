/* Barra superior azul (el "membrete"): marca, navegación según el rol y menú del usuario. */
import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { useSesion, esAdmin, esRecepcion, tieneAgenda } from '../sesion/ContextoSesion';
import { ROLES } from '../utilidades/formato';
import { temaActual, cambiarTema } from '../utilidades/tema';

export default function Membrete() {
  const { usuario, salir } = useSesion();
  const [menuAbierto, setMenuAbierto] = useState(false);
  const [tema, setTema] = useState(temaActual);
  const menu = useRef(null);
  const navegacion = useRef(null);
  const { pathname } = useLocation();

  useEffect(() => setMenuAbierto(false), [pathname]);
  // En el celular la navegación se desliza de costado: la sección actual siempre a la vista
  useEffect(() => {
    const nav = navegacion.current; const activa = nav?.querySelector('a.active');
    if (nav && activa && nav.scrollWidth > nav.clientWidth) nav.scrollLeft = activa.offsetLeft - (nav.clientWidth - activa.offsetWidth) / 2;
  }, [pathname]);
  useEffect(() => {
    if (!menuAbierto) return undefined;
    const cerrar = (e) => { if (!menu.current?.contains(e.target) || e.key === 'Escape') setMenuAbierto(false); };
    document.addEventListener('mousedown', cerrar);
    document.addEventListener('keydown', cerrar);
    return () => { document.removeEventListener('mousedown', cerrar); document.removeEventListener('keydown', cerrar); };
  }, [menuAbierto]);

  // Cada rol ve solo las secciones que puede usar
  const secciones = [
    tieneAgenda(usuario) && ['/mi-agenda', 'Mi agenda'],
    esRecepcion(usuario) && ['/turnos', 'Turnos'],
    ['/pacientes', 'Pacientes'],
    esRecepcion(usuario) && ['/medicos', 'Médicos'],
    esAdmin(usuario) && ['/empleados', 'Empleados'],
    esAdmin(usuario) && ['/obras-sociales', 'Obras sociales'],
    esAdmin(usuario) && ['/feriados', 'Feriados'],
    esAdmin(usuario) && ['/usuarios', 'Usuarios'],
  ].filter(Boolean);

  // En el celular el botón muestra solo las iniciales ("GP"); el nombre va dentro del menú
  const iniciales = usuario.nombre.replace(/^(Dra?\.|Lic\.)\s+/i, '').split(/\s+/).filter(Boolean)
    .map((palabra) => palabra[0]).filter((_, i, todas) => i === 0 || i === todas.length - 1).join('').toUpperCase();

  return (
    <header className="membrete">
      <div className="membrete-fila">
        <Link to="/" className="marca">Centro Médico Palacio<span>Administración</span></Link>
        <nav className="navegacion" aria-label="Secciones" ref={navegacion}>
          {secciones.map(([ruta, texto]) => <NavLink key={ruta} to={ruta}>{texto}</NavLink>)}
        </nav>
        <div className="usuario" ref={menu}>
          <button type="button" className="usuario-boton" aria-expanded={menuAbierto} aria-label={`${usuario.nombre}, ${ROLES[usuario.rol]}: menú de la cuenta`} onClick={() => setMenuAbierto(!menuAbierto)}>
            <span className="usuario-datos"><b>{usuario.nombre}</b><small>{ROLES[usuario.rol]}</small></span>
            <span className="usuario-iniciales" aria-hidden="true">{iniciales}</span>
            <i className="bi bi-chevron-down" aria-hidden="true" />
          </button>
          {menuAbierto && (
            <div className="usuario-menu">
              <p className="usuario-menu-quien"><b>{usuario.nombre}</b><small>{ROLES[usuario.rol]}</small></p>
              <Link to="/mi-cuenta"><i className="bi bi-key" aria-hidden="true" /> Cambiar mi contraseña</Link>
              <button type="button" onClick={() => { const nuevo = tema === 'oscuro' ? 'claro' : 'oscuro'; cambiarTema(nuevo); setTema(nuevo); }}>
                <i className={`bi ${tema === 'oscuro' ? 'bi-sun' : 'bi-moon'}`} aria-hidden="true" /> {tema === 'oscuro' ? 'Modo claro' : 'Modo oscuro'}
              </button>
              <a href="/" target="_blank" rel="noopener"><i className="bi bi-globe2" aria-hidden="true" /> Ver la página web</a>
              <button type="button" onClick={salir}><i className="bi bi-box-arrow-right" aria-hidden="true" /> Salir</button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
