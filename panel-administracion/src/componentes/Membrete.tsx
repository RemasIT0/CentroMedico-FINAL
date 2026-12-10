// Barra de arriba: marca, menú según el rol y menú del usuario
import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { useSesion, useUsuario, esAdmin, esRecepcion, tieneAgenda } from '../sesion/ContextoSesion';
import { ROLES } from '../utilidades/formato';
import { temaActual, cambiarTema } from '../utilidades/tema';

// la web pública (en desarrollo está en el 5175)
const PAGINA_WEB = import.meta.env.VITE_URL_PAGINA_WEB
  || (import.meta.env.DEV ? `${window.location.protocol}//${window.location.hostname}:5175/` : '/');

// Barra de arriba del panel
export default function Membrete() {
  const { salir } = useSesion();
  const usuario = useUsuario();
  const [menuAbierto, setMenuAbierto] = useState(false);
  const [tema, setTema] = useState(temaActual);
  const menu = useRef<HTMLDivElement>(null);
  const navegacion = useRef<HTMLElement>(null);
  const { pathname } = useLocation();

  useEffect(() => setMenuAbierto(false), [pathname]);
  // en el celu, que se vea la sección actual
  useEffect(() => {
    const nav = navegacion.current; const activa = nav?.querySelector<HTMLElement>('a.active');
    if (nav && activa && nav.scrollWidth > nav.clientWidth) nav.scrollLeft = activa.offsetLeft - (nav.clientWidth - activa.offsetWidth) / 2;
  }, [pathname]);
  useEffect(() => {
    if (!menuAbierto) return undefined;
    // Cierra el menú al tocar afuera o con Esc
    const cerrar = (e: MouseEvent | KeyboardEvent) => {
      if (!menu.current?.contains(e.target as Node) || (e instanceof KeyboardEvent && e.key === 'Escape')) setMenuAbierto(false);
    };
    document.addEventListener('mousedown', cerrar);
    document.addEventListener('keydown', cerrar);
    return () => { document.removeEventListener('mousedown', cerrar); document.removeEventListener('keydown', cerrar); };
  }, [menuAbierto]);

  // secciones según el rol
  const secciones = ([
    tieneAgenda(usuario) && ['/mi-agenda', 'Mi agenda', 'journal-medical'],
    esRecepcion(usuario) && ['/turnos', 'Turnos', 'calendar2-week'],
    ['/pacientes', 'Pacientes', 'people'],
    esRecepcion(usuario) && ['/medicos', 'Médicos', 'person-badge'],
    esAdmin(usuario) && ['/empleados', 'Empleados', 'person-vcard'],
    esAdmin(usuario) && ['/obras-sociales', 'Obras sociales', 'shield-plus'],
    esAdmin(usuario) && ['/feriados', 'Feriados', 'calendar2-heart'],
    esAdmin(usuario) && ['/usuarios', 'Usuarios', 'person-lock'],
  ] as const).filter((s) => s !== false);

  // en el celu solo las iniciales
  const iniciales = usuario.nombre.replace(/^(Dra?\.|Lic\.)\s+/i, '').split(/\s+/).filter(Boolean)
    .map((palabra) => palabra[0]).filter((_, i, todas) => i === 0 || i === todas.length - 1).join('').toUpperCase();

  return (
    <header className="membrete">
      <div className="membrete-fila">
        <Link to="/" className="marca">Centro Médico Palacio<span>Administración</span></Link>
        <nav className="navegacion" aria-label="Secciones" ref={navegacion}>
          {secciones.map(([ruta, texto, icono]) => <NavLink key={ruta} to={ruta}><i className={`bi bi-${icono}`} aria-hidden="true" />{texto}</NavLink>)}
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
              <a href={PAGINA_WEB} target="_blank" rel="noopener"><i className="bi bi-globe2" aria-hidden="true" /> Ver la página web</a>
              <button type="button" onClick={salir}><i className="bi bi-box-arrow-right" aria-hidden="true" /> Salir</button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
