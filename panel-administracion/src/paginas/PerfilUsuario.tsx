/* =====================================================================
   PERFIL DE UN USUARIO (solo admin)
   ---------------------------------------------------------------------
   Sus datos, cuándo entró por última vez y el historial de lo que hizo,
   agrupado por día y con la hora de cada acción. Se puede filtrar por
   tipo de acción (turnos, pacientes, entradas al panel...).
   ===================================================================== */
import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { useDatos } from '../utilidades/useDatos';
import { ROLES } from '../utilidades/formato';
import { describirMovimiento, iconoMovimiento, diaDe, horaDe, nombreDelDia, haceCuanto } from '../utilidades/actividad';
import { AvisoError, Cargando, Vacio, Ventana, Volver, Icono } from '../componentes/Basicos';
import { FormularioUsuario } from './Usuarios';
import type { Actividad, UsuarioDelPanel } from '../tipos';

// Filtros del historial: [valor, texto, qué movimientos entran]
const FILTROS: [valor: string, texto: string, entra: (a: Actividad) => boolean][] = [
  ['todo', 'Todo', () => true],
  ['turnos', 'Turnos y consultas', (a) => a.tabla === 'turnos' || a.tabla === 'consultas'],
  ['pacientes', 'Pacientes', (a) => a.tabla === 'pacientes' || a.tabla === 'antecedentes'],
  ['otros', 'Médicos y ajustes', (a) => !['turnos', 'consultas', 'pacientes', 'antecedentes'].includes(a.tabla) && a.accion !== 'ingresar'],
  ['ingresos', 'Entradas al panel', (a) => a.accion === 'ingresar'],
];

export default function PerfilUsuario() {
  const { id } = useParams();
  const usuarios = useDatos<UsuarioDelPanel[]>('/usuarios');
  const actividad = useDatos<Actividad[]>(`/usuarios/${id}/actividad`, { cadaSegundos: 30 });
  const [filtro, setFiltro] = useState('todo');
  const [editando, setEditando] = useState(false);

  const u = (usuarios.datos || []).find((x) => String(x.id) === id);
  if (usuarios.cargando) return <main className="pagina"><Cargando /></main>;
  if (!u) return <main className="pagina"><AvisoError>{usuarios.error || 'Ese usuario no existe.'}</AvisoError></main>;

  const pasa = (FILTROS.find(([valor]) => valor === filtro) ?? FILTROS[0])[2];
  const movimientos = (actividad.datos || []).filter(pasa);
  // Agrupados por día, en el orden en que llegan (lo más nuevo primero)
  const porDia: { dia: string; items: Actividad[] }[] = [];
  for (const a of movimientos) {
    const dia = diaDe(a.fecha);
    const ultimo = porDia.at(-1);
    if (ultimo?.dia === dia) ultimo.items.push(a);
    else porDia.push({ dia, items: [a] });
  }

  return (
    <main className="pagina">
      <Volver a="/usuarios">Usuarios</Volver>
      <div className="pagina-encabezado">
        <div>
          <h1>{u.nombre}</h1>
          <p className="resumen">
            Entra como <b>{u.usuario}</b>{u.correo ? ` · ${u.correo}` : ''} · {ROLES[u.rol]} · {u.activo ? 'Puede entrar' : 'Bloqueado'} · {u.ultima_conexion ? `Última conexión ${haceCuanto(u.ultima_conexion)}` : 'Nunca entró'}
          </p>
        </div>
        <div className="acciones"><button className="boton boton-borde" onClick={() => setEditando(true)}><Icono nombre="pencil" /> Modificar usuario</button></div>
      </div>

      <section>
        <h2 style={{ marginBottom: 12 }}><Icono nombre="clock-history" /> Historial</h2>
        <div className="filtros" role="group" aria-label="Tipo de acción">
          {FILTROS.map(([valor, texto]) => (
            <button key={valor} type="button" className="filtro" aria-pressed={filtro === valor} onClick={() => setFiltro(valor)}>{texto}</button>
          ))}
        </div>
        <AvisoError>{actividad.error}</AvisoError>
        {actividad.cargando ? <Cargando /> : !porDia.length ? (
          <Vacio icono="clock-history">{filtro === 'todo' ? 'Este usuario todavía no hizo nada en el panel.' : 'No hay acciones de este tipo.'}</Vacio>
        ) : (
          <div className="historial">
            {porDia.map(({ dia, items }) => (
              <section key={dia} className="historial-dia">
                <h3>{nombreDelDia(dia)} <span className="apoyo">· {items.length} {items.length === 1 ? 'acción' : 'acciones'}</span></h3>
                <ol>
                  {items.map((a) => (
                    <li key={a.id} className={`historial-item${a.accion === 'ingresar' ? ' es-ingreso' : ''}${a.accion === 'eliminar' ? ' es-borrado' : ''}`}>
                      <span className="hora">{horaDe(a.fecha)}</span>
                      <i className={`bi bi-${iconoMovimiento(a)}`} aria-hidden="true" />
                      <span>{describirMovimiento(a)}</span>
                    </li>
                  ))}
                </ol>
              </section>
            ))}
            {(actividad.datos || []).length >= 300 && <p className="apoyo chico">Se muestran las últimas 300 acciones.</p>}
          </div>
        )}
      </section>

      <Ventana abierta={editando} titulo="Modificar usuario" alCerrar={() => setEditando(false)}>
        {editando && <FormularioUsuario usuario={u} alTerminar={() => { setEditando(false); usuarios.recargar(); }} />}
      </Ventana>
    </main>
  );
}
