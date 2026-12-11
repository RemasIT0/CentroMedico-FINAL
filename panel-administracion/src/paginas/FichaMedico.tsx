// Ficha del médico: datos, horarios, ausencias, indicaciones y acceso al panel
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api, mensajeDe } from '../servicios/api';
import { useUsuario, esAdmin } from '../sesion/ContextoSesion';
import { useDatos } from '../utilidades/useDatos';
import { DIAS, fechaCorta, horarioEnTexto, hoy } from '../utilidades/formato';
import { AvisoError, Cargando, Campo, Vacio, Volver, Icono } from '../componentes/Basicos';
import { avisarListo, confirmar } from '../componentes/Notificaciones';
import { FotoMedico } from './Medicos';
import TurnosAfectados from '../componentes/TurnosAfectados';
import AccesoAlPanel from '../componentes/AccesoAlPanel';
import type { FormEvent, InputHTMLAttributes } from 'react';
import type { Ausencia, CambioDeCampo, Especialidad, FichaMedico as DatosDeLaFicha, Horario, TurnoAfectado } from '../tipos';

// Pantalla de la ficha del médico
export default function FichaMedico() {
  const { id } = useParams();
  const usuario = useUsuario();
  const esNuevo = id === 'nuevo';
  const ficha = useDatos<DatosDeLaFicha>(esNuevo ? null : `/medicos/${id}`);

  if (ficha.cargando) return <main className="pagina"><Cargando /></main>;
  if (ficha.error) return <main className="pagina"><AvisoError>{ficha.error}</AvisoError></main>;
  const m = ficha.datos; // null si es nuevo
  const admin = esAdmin(usuario);

  return (
    <main className="pagina">
      <Volver a="/medicos">Médicos</Volver>
      <div className="pagina-encabezado">
        {m && <FotoMedico medico={m} grande />}
        <div>
          <h1>{!m ? 'Médico nuevo' : `${m.titulo} ${m.apellido}, ${m.nombre}`}</h1>
          {m && <p className="resumen">{m.especialidades.map((e) => e.nombre).join(', ')} · {horarioEnTexto(m.horarios)}</p>}
          {m && admin && (
            <p className="resumen"><AccesoAlPanel acceso={m.acceso ?? null} persona={{ nombre: m.nombre, apellido: m.apellido, medico_id: m.id }} alCambiar={ficha.recargar} /></p>
          )}
        </div>
      </div>

      {admin && <section><h2 style={{ marginBottom: 14 }}><Icono nombre="person-vcard" /> Datos</h2><DatosMedico key={id} medico={m} alGuardar={ficha.recargar} /></section>}

      {m && (
        <div className="ficha seccion">
          <section>
            <h2><Icono nombre="clock" /> Horarios de atención</h2>
            <p className="apoyo" style={{ marginBottom: 12 }}>Con estos horarios y la duración del turno ({m.duracion_turno_min} min) se arman los cupos que se ofrecen en la web y en recepción.</p>
            <DuracionReal medico={m} />
            {admin ? <EditorHorarios medico={m} alGuardar={ficha.recargar} /> : <p>{horarioEnTexto(m.horarios)}</p>}
          </section>
          <section>
            <h2><Icono nombre="calendar-x" /> Ausencias y vacaciones</h2>
            <p className="apoyo" style={{ marginBottom: 12 }}>En estas fechas no se ofrecen cupos.</p>
            <Ausencias medico={m} alCambiar={ficha.recargar} />
          </section>
          {admin && (
            <section className="campo-ancho">
              <h2 style={{ marginBottom: 12 }}><Icono nombre="chat-square-text" /> Indicaciones para los pacientes</h2>
              <Indicaciones medico={m} />
            </section>
          )}
        </div>
      )}
    </main>
  );
}

// "Gastón Palacio" -> "gaston-palacio"
const codigoDesde = (texto: string) => texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

// datos del formulario
type DatosFormulario = {
  titulo: string; nombre: string; apellido: string; codigo: string; dni: string; matricula: string;
  telefono: string; correo: string; foto: string; nota_publica: string; indicaciones: string;
  duracion_turno_min: number | string; turnos_online: boolean; activo: boolean; maneja_recepcion: boolean; especialidad_ids: number[];
};
type CampoDeTexto = Exclude<keyof DatosFormulario, 'turnos_online' | 'activo' | 'maneja_recepcion' | 'especialidad_ids'>;

// Formulario de datos del médico
function DatosMedico({ medico, alGuardar }: { medico: DatosDeLaFicha | null; alGuardar: () => void }) {
  const navegar = useNavigate();
  const especialidades = useDatos<Especialidad[]>('/especialidades');
  const [datos, setDatos] = useState<DatosFormulario>(() => ({
    titulo: medico?.titulo || 'Dr.', nombre: medico?.nombre || '', apellido: medico?.apellido || '',
    codigo: medico?.codigo || '', dni: medico?.dni || '', matricula: medico?.matricula || '',
    telefono: medico?.telefono || '', correo: medico?.correo || '', foto: medico?.foto || '',
    nota_publica: medico?.nota_publica || '', indicaciones: medico?.indicaciones || '',
    duracion_turno_min: medico?.duracion_turno_min || 30,
    turnos_online: medico ? medico.turnos_online : true, activo: medico ? medico.activo : true,
    maneja_recepcion: medico?.maneja_recepcion ?? false,
    especialidad_ids: medico?.especialidades.map((e) => e.id) || [],
  }));
  const [error, setError] = useState('');
  const [guardando, setGuardando] = useState(false);
  const cambiar = (campo: string) => (e: CambioDeCampo) => {
    const valor = (e.target as HTMLInputElement).type === 'checkbox' ? e.target.checked : e.target.value;
    const nuevo: DatosFormulario = { ...datos, [campo]: valor };
    // si es nuevo, el código se arma solo
    if (!medico && (campo === 'nombre' || campo === 'apellido')) nuevo.codigo = codigoDesde(`${nuevo.nombre.split(' ')[0]} ${nuevo.apellido}`);
    setDatos(nuevo);
  };
  // Marca o desmarca una especialidad
  const alternarEspecialidad = (eid: number) => setDatos({
    ...datos,
    especialidad_ids: datos.especialidad_ids.includes(eid) ? datos.especialidad_ids.filter((x) => x !== eid) : [...datos.especialidad_ids, eid],
  });

  // Guarda los datos del médico
  async function guardar(e: FormEvent) {
    e.preventDefault();
    if (guardando) return;
    setGuardando(true);
    setError('');
    try {
      if (medico) {
        await api.put(`/medicos/${medico.id}`, datos);
        avisarListo('Datos del médico guardados.');
        alGuardar();
      } else {
        const { id } = await api.post<{ id: number }>('/medicos', datos);
        avisarListo('Médico creado. Ahora cargá sus horarios.');
        navegar(`/medicos/${id}`);
      }
    } catch (err) { setError(mensajeDe(err)); }
    setGuardando(false);
  }

  const texto = (campo: CampoDeTexto, etiqueta: string, extra: InputHTMLAttributes<HTMLInputElement> = {}) => (
    <Campo etiqueta={etiqueta} id={`m-${campo}`}><input id={`m-${campo}`} className="entrada" value={datos[campo]} onChange={cambiar(campo)} {...extra} /></Campo>
  );

  return (
    <form className="formulario" onSubmit={guardar}>
      <div className="campos">
        <Campo etiqueta="Título" id="m-titulo">
          <select id="m-titulo" className="entrada" value={datos.titulo} onChange={cambiar('titulo')}><option>Dr.</option><option>Dra.</option><option>Lic.</option></select>
        </Campo>
        {texto('nombre', 'Nombre', { required: true })}
        {texto('apellido', 'Apellido', { required: true })}
        {texto('matricula', 'Matrícula')}
        {texto('dni', 'DNI', { inputMode: 'numeric' })}
        {texto('telefono', 'Teléfono', { inputMode: 'tel' })}
        {texto('correo', 'Correo', { type: 'email' })}
        {texto('duracion_turno_min', 'Duración del turno (minutos)', { type: 'number', min: 5, max: 240, step: 5 })}
        {texto('codigo', 'Código para la web')}
        {texto('foto', 'Foto (ruta en la web)', { placeholder: 'img/apellido.jpeg' })}
        {texto('nota_publica', 'Nota en la web', { placeholder: 'Ej: Todas las obras sociales' })}
        <div className="campo campo-ancho">
          <span className="etiqueta">Especialidades</span>
          <div className="casillas">
            {(especialidades.datos || []).map((e) => (
              <label key={e.id} className="marca-casilla"><input type="checkbox" checked={datos.especialidad_ids.includes(e.id)} onChange={() => alternarEspecialidad(e.id)} />{e.nombre}</label>
            ))}
          </div>
        </div>
        <div className="campo campo-ancho casillas">
          <label className="marca-casilla"><input type="checkbox" checked={datos.turnos_online} onChange={cambiar('turnos_online')} />Se pueden sacar turnos por la web</label>
          <label className="marca-casilla"><input type="checkbox" checked={datos.activo} onChange={cambiar('activo')} />Activo (atiende en el centro)</label>
          <label className="marca-casilla"><input type="checkbox" checked={datos.maneja_recepcion} onChange={cambiar('maneja_recepcion')} />No usa el panel: recepción le hace pasar los pacientes y marca cuando salen</label>
        </div>
      </div>
      <AvisoError>{error}</AvisoError>
      <div className="botonera"><button className="boton" type="submit" disabled={guardando}><Icono nombre="check2" /> {guardando ? 'Guardando…' : medico ? 'Guardar datos' : 'Crear médico'}</button></div>
    </form>
  );
}

// Editor de franjas horarias
function EditorHorarios({ medico, alGuardar }: { medico: DatosDeLaFicha; alGuardar: () => void }) {
  const [franjas, setFranjas] = useState<Horario[]>(medico.horarios.map((h) => ({ ...h })));
  const [error, setError] = useState('');
  const [guardando, setGuardando] = useState(false);
  const cambiar = (i: number, campo: keyof Horario, valor: string) => setFranjas(franjas.map((f, j) => (j === i ? { ...f, [campo]: campo === 'dia_semana' ? Number(valor) : valor } : f)));

  // Guarda los horarios
  async function guardar() {
    if (guardando) return;
    setGuardando(true);
    setError('');
    try {
      await api.put(`/medicos/${medico.id}/horarios`, { horarios: franjas });
      avisarListo('Horarios guardados. Los cupos nuevos ya se ofrecen.');
      alGuardar();
    } catch (e) { setError(mensajeDe(e)); }
    setGuardando(false);
  }

  return (
    <div className="formulario">
      {franjas.map((f, i) => (
        <div key={i} className="franja">
          <Campo etiqueta="Día" id={`h-dia-${i}`}>
            <select id={`h-dia-${i}`} className="entrada" value={f.dia_semana} onChange={(e) => cambiar(i, 'dia_semana', e.target.value)}>
              {[1, 2, 3, 4, 5, 6, 0].map((d) => <option key={d} value={d}>{DIAS[d]}</option>)}
            </select>
          </Campo>
          <Campo etiqueta="Desde" id={`h-ini-${i}`}><input id={`h-ini-${i}`} type="time" className="entrada" value={f.hora_inicio} onChange={(e) => cambiar(i, 'hora_inicio', e.target.value)} /></Campo>
          <Campo etiqueta="Hasta" id={`h-fin-${i}`}><input id={`h-fin-${i}`} type="time" className="entrada" value={f.hora_fin} onChange={(e) => cambiar(i, 'hora_fin', e.target.value)} /></Campo>
          <button type="button" className="boton boton-peligro" onClick={() => setFranjas(franjas.filter((_, j) => j !== i))} aria-label="Quitar franja"><i className="bi bi-trash3" /></button>
        </div>
      ))}
      {!franjas.length && <Vacio icono="clock">Sin horarios: no se ofrecen cupos.</Vacio>}
      <AvisoError>{error}</AvisoError>
      <div className="botonera">
        <button type="button" className="boton boton-borde" onClick={() => setFranjas([...franjas, { dia_semana: 1, hora_inicio: '16:00', hora_fin: '20:30' }])}><i className="bi bi-plus-lg" aria-hidden="true" /> Agregar franja</button>
        <button type="button" className="boton" onClick={guardar} disabled={guardando}><Icono nombre="check2" /> {guardando ? 'Guardando…' : 'Guardar horarios'}</button>
      </div>
    </div>
  );
}

// Vacaciones y licencias
function Ausencias({ medico, alCambiar }: { medico: DatosDeLaFicha; alCambiar: () => void }) {
  const [nueva, setNueva] = useState({ fecha_desde: hoy(), fecha_hasta: hoy(), motivo: '' });
  const [error, setError] = useState('');
  const [afectados, setAfectados] = useState<TurnoAfectado[]>([]);
  const [guardando, setGuardando] = useState(false);

  // Carga una ausencia
  async function agregar(e: FormEvent) {
    e.preventDefault();
    if (guardando) return;
    setGuardando(true);
    setError('');
    try {
      const { turnos_afectados: afectados } = await api.post<{ turnos_afectados: TurnoAfectado[] }>(`/medicos/${medico.id}/ausencias`, nueva);
      setNueva({ fecha_desde: hoy(), fecha_hasta: hoy(), motivo: '' });
      setAfectados(afectados);
      avisarListo('Ausencia cargada. Esos días no se ofrecen cupos.');
      alCambiar();
    } catch (err) { setError(mensajeDe(err)); }
    setGuardando(false);
  }
  // Borra una ausencia
  async function quitar(a: Ausencia) {
    if (!await confirmar({ titulo: 'Quitar ausencia', mensaje: '¿Quitar esta ausencia? Esos días se vuelven a ofrecer cupos.', aceptar: 'Quitar', peligro: true })) return;
    try { await api.delete(`/medicos/${medico.id}/ausencias/${a.id}`); avisarListo('Ausencia quitada.'); alCambiar(); } catch (err) { setError(mensajeDe(err)); }
  }

  return (
    <div className="formulario">
      {medico.ausencias.map((a) => (
        <div key={a.id} className="antecedente">
          <span className="tipo">{a.fecha_desde === a.fecha_hasta ? fechaCorta(a.fecha_desde) : `${fechaCorta(a.fecha_desde)} al ${fechaCorta(a.fecha_hasta)}`}</span>
          <span>{a.motivo || 'Sin motivo'}</span>
          <button className="boton boton-peligro boton-chico" onClick={() => quitar(a)} aria-label="Quitar ausencia"><i className="bi bi-x-lg" /></button>
        </div>
      ))}
      {!medico.ausencias.length && <p className="apoyo">No hay ausencias cargadas.</p>}
      <form className="franja" onSubmit={agregar}>
        <Campo etiqueta="Desde" id="au-desde"><input id="au-desde" type="date" className="entrada" value={nueva.fecha_desde} onChange={(e) => setNueva({ ...nueva, fecha_desde: e.target.value })} /></Campo>
        <Campo etiqueta="Hasta" id="au-hasta"><input id="au-hasta" type="date" className="entrada" value={nueva.fecha_hasta} onChange={(e) => setNueva({ ...nueva, fecha_hasta: e.target.value })} /></Campo>
        <Campo etiqueta="Motivo" id="au-motivo"><input id="au-motivo" className="entrada" value={nueva.motivo} onChange={(e) => setNueva({ ...nueva, motivo: e.target.value })} placeholder="Vacaciones" /></Campo>
        <button className="boton boton-borde" type="submit" disabled={guardando}><Icono nombre="plus-lg" /> Agregar</button>
      </form>
      <AvisoError>{error}</AvisoError>
      <TurnosAfectados turnos={afectados} alCerrar={() => setAfectados([])} />
    </div>
  );
}

// Indicaciones para los pacientes
export function Indicaciones({ medico }: { medico: { id: number; indicaciones: string | null } }) {
  const [texto, setTexto] = useState(medico.indicaciones || '');
  const [estado, setEstado] = useState('');
  // Guarda las indicaciones
  async function guardar() {
    setEstado('');
    try { await api.put(`/medicos/${medico.id}/indicaciones`, { indicaciones: texto }); setEstado(''); avisarListo('Indicaciones guardadas.'); } catch (e) { setEstado(mensajeDe(e)); }
  }
  return (
    <div className="formulario" style={{ maxWidth: 760 }}>
      <Campo etiqueta="Lo que ve el paciente al confirmar su turno por la web" id="indicaciones">
        <textarea id="indicaciones" className="entrada" value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Ej: Traer estudios anteriores." />
      </Campo>
      <AvisoError>{estado}</AvisoError>
      <div className="botonera"><button className="boton" onClick={guardar}><Icono nombre="check2" /> Guardar indicaciones</button></div>
    </div>
  );
}

// Cuánto duran de verdad sus consultas (últimos 60 días)
function DuracionReal({ medico }: { medico: DatosDeLaFicha }) {
  const real = medico.duracion_real;
  if (!real?.consultas || real.promedio_min === null) return null;
  const diferencia = real.promedio_min - medico.duracion_turno_min;
  const pocas = real.consultas < 10;
  return (
    <p className={`duracion-real${!pocas && Math.abs(diferencia) >= 5 ? ' a-revisar' : ''}`}>
      <i className="bi bi-stopwatch" aria-hidden="true" /> En los últimos 60 días sus consultas duraron <strong>{real.promedio_min} min</strong> en promedio
      ({real.consultas} {real.consultas === 1 ? 'consulta' : 'consultas'}; el turno es de {medico.duracion_turno_min} min).
      {pocas ? ' Todavía son pocas para sacar conclusiones.'
        : diferencia >= 5 ? ' Suele pasarse del turno: conviene subir la duración para que no se acumule atraso.'
          : diferencia <= -5 ? ' Suele terminar antes: se podría bajar la duración y ofrecer más cupos.'
            : ' Coincide con la duración del turno.'}
    </p>
  );
}

