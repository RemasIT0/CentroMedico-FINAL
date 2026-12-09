/* =====================================================================
   MÉDICOS: los médicos del centro como fichas con foto.
   ---------------------------------------------------------------------
   Se filtran por nombre, especialidad, día que atienden y estado.
   Cada ficha entera es un enlace a la ficha completa del médico.
   ===================================================================== */
import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useUsuario, esAdmin } from '../sesion/ContextoSesion';
import { useDatos } from '../utilidades/useDatos';
import { DIAS, horarioEnTexto } from '../utilidades/formato';
import { AvisoError, Cargando, Vacio } from '../componentes/Basicos';
import type { Medico } from '../tipos';

// Sin acentos y en minúscula, para que "gaston" encuentre "Gastón"
const normalizar = (texto: string) => texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const DIAS_FILTRO = [1, 2, 3, 4, 5, 6];   // lunes a sábado
const ESTADOS_FILTRO = [['activos', 'Activos'], ['inactivos', 'Inactivos'], ['todos', 'Todos']];

export default function Medicos() {
  const usuario = useUsuario();
  const navegar = useNavigate();
  const medicos = useDatos<Medico[]>('/medicos');
  const lista = medicos.datos || [];

  const [texto, setTexto] = useState('');
  const [especialidad, setEspecialidad] = useState('');
  const [dia, setDia] = useState('');
  const [estado, setEstado] = useState('activos');

  // Especialidades que tiene al menos un médico, para el selector
  const especialidades = useMemo(() => {
    const todas = new Map(lista.flatMap((m) => m.especialidades.map((e) => [e.id, e.nombre])));
    return [...todas].sort((a, b) => a[1].localeCompare(b[1]));
  }, [lista]);

  const visibles = lista.filter((m) =>
    (estado === 'todos' || (estado === 'activos') === m.activo)
    && (!texto || normalizar(`${m.nombre} ${m.apellido} ${m.matricula || ''}`).includes(normalizar(texto)))
    && (!especialidad || m.especialidades.some((e) => String(e.id) === especialidad))
    && (!dia || m.horarios.some((h) => String(h.dia_semana) === dia)));

  const hayFiltros = texto || especialidad || dia || estado !== 'activos';
  const limpiar = () => { setTexto(''); setEspecialidad(''); setDia(''); setEstado('activos'); };

  return (
    <main className="pagina">
      <div className="pagina-encabezado">
        <div>
          <h1>Médicos</h1>
          <p className="resumen">{lista.filter((m) => m.activo).length} activos. Los horarios definen los cupos de turnos.</p>
        </div>
        {esAdmin(usuario) && <div className="acciones"><button className="boton" onClick={() => navegar('/medicos/nuevo')}><i className="bi bi-plus-lg" aria-hidden="true" /> Médico nuevo</button></div>}
      </div>

      <div className="filtros-medicos">
        <div className="buscador">
          <i className="bi bi-search" aria-hidden="true" />
          <label className="oculto-visual" htmlFor="buscar-medico">Buscar médico</label>
          <input id="buscar-medico" className="entrada" type="search" placeholder="Buscar por nombre o matrícula"
            value={texto} onChange={(e) => setTexto(e.target.value)} />
        </div>
        <label className="oculto-visual" htmlFor="filtro-especialidad">Especialidad</label>
        <select id="filtro-especialidad" className="entrada" value={especialidad} onChange={(e) => setEspecialidad(e.target.value)}>
          <option value="">Todas las especialidades</option>
          {especialidades.map(([id, nombre]) => <option key={id} value={id}>{nombre}</option>)}
        </select>
        <label className="oculto-visual" htmlFor="filtro-dia">Día que atiende</label>
        <select id="filtro-dia" className="entrada" value={dia} onChange={(e) => setDia(e.target.value)}>
          <option value="">Cualquier día</option>
          {DIAS_FILTRO.map((d) => <option key={d} value={d}>Atiende los {DIAS[d].toLowerCase()}</option>)}
        </select>
        <div className="filtros" role="group" aria-label="Estado">
          {ESTADOS_FILTRO.map(([valor, nombre]) => (
            <button key={valor} type="button" className="filtro" aria-pressed={estado === valor} onClick={() => setEstado(valor)}>{nombre}</button>
          ))}
        </div>
      </div>

      <AvisoError>{medicos.error}</AvisoError>
      {medicos.cargando ? <Cargando /> : !visibles.length ? (
        <Vacio icono="person-x">
          {lista.length ? 'Ningún médico coincide con esos filtros.' : 'No hay médicos cargados.'}
          {hayFiltros && <><br /><button type="button" className="boton boton-texto" onClick={limpiar}>Quitar filtros</button></>}
        </Vacio>
      ) : (
        <>
          <p className="apoyo chico conteo">{visibles.length === lista.length ? `${lista.length} médicos` : `${visibles.length} de ${lista.length} médicos`}</p>
          <ul className="fichas-medicos">
            {visibles.map((m) => <li key={m.id}><FichaChica medico={m} /></li>)}
          </ul>
        </>
      )}
    </main>
  );
}

// Miniperfil: foto, nombre, especialidad y cuándo atiende. Toda la ficha es el enlace.
function FichaChica({ medico: m }: { medico: Medico }) {
  return (
    <Link to={`/medicos/${m.id}`} className={`ficha-medico${m.activo ? '' : ' inactiva'}`}>
      <FotoMedico medico={m} />
      <div className="ficha-medico-datos">
        <h2>{m.titulo} {m.nombre} {m.apellido}</h2>
        <p className="ficha-medico-especialidad">{m.especialidades.map((e) => e.nombre).join(' · ') || 'Sin especialidad'}</p>
        <p className="ficha-medico-horario"><i className="bi bi-clock" aria-hidden="true" /> {horarioEnTexto(m.horarios)}</p>
        <p className="ficha-medico-pie">
          <span>Turnos de {m.duracion_turno_min} min</span>
          {!m.activo ? <span className="etiqueta-estado">Inactivo</span>
            : !m.turnos_online && <span className="etiqueta-estado">No da turnos por la web</span>}
          <span className="ver-ficha">Ver ficha <i className="bi bi-arrow-right" aria-hidden="true" /></span>
        </p>
      </div>
    </Link>
  );
}

// Foto del médico; si no tiene (o no carga), sus iniciales
// Sirve con lo mínimo: nombre, apellido y foto (de la lista o de la ficha)
type ConFoto = { nombre: string; apellido: string; foto: string | null };

export function FotoMedico({ medico, grande = false }: { medico: ConFoto; grande?: boolean }) {
  const [fallo, setFallo] = useState(false);
  const clase = `foto-medico${grande ? ' foto-medico-grande' : ''}`;
  if (!medico.foto || fallo) {
    return <span className={`${clase} sin-foto`} aria-hidden="true">{medico.nombre[0]}{medico.apellido[0]}</span>;
  }
  return <img className={clase} src={`/${medico.foto.replace(/^\//, '')}`} alt="" loading="lazy" onError={() => setFallo(true)} />;
}
