/* =====================================================================
   DAR UN TURNO (recepción)
   ---------------------------------------------------------------------
   Tres pasos en una sola ventana:
     1. Paciente: se busca por DNI o apellido, o se carga uno nuevo.
     2. Médico (y especialidad, si atiende más de una).
     3. Día y cupo: se muestran SOLO los días que tienen cupos libres y,
        al elegir uno, sus horarios libres (los calcula el servidor a
        partir de los horarios del médico, feriados y ausencias).
   ===================================================================== */
import { useEffect, useState } from 'react';
import { api, mensajeDe } from '../servicios/api';
import { useDatos } from '../utilidades/useDatos';
import { hoy, dniConPuntos, fechaLarga, fechaCorta } from '../utilidades/formato';
import { AvisoError, Aviso, Campo, Cargando, Icono } from './Basicos';
import { avisarListo } from './Notificaciones';
import type { FormEvent } from 'react';
import type { CambioDeCampo, CuposDelDia, DiaConCupo, Medico, ObraSocial, PacienteResumen } from '../tipos';

// El paciente elegido para el turno (de la búsqueda, recién cargado o el de su ficha)
type PacienteElegido = { id: number; dni: string; nombre: string; apellido: string };

type Props = { fechaInicial?: string; pacienteInicial?: PacienteElegido | null; alTerminar: (dioTurno: boolean) => void };

export default function DarTurno({ fechaInicial = hoy(), pacienteInicial = null, alTerminar }: Props) {
  const [paciente, setPaciente] = useState<PacienteElegido | null>(pacienteInicial);
  const [medicoId, setMedicoId] = useState('');
  const [especialidadId, setEspecialidadId] = useState('');
  const [fecha, setFecha] = useState(fechaInicial < hoy() ? hoy() : fechaInicial);
  const [hora, setHora] = useState('');
  const [error, setError] = useState('');
  const [guardando, setGuardando] = useState(false);

  const medicos = useDatos<Medico[]>('/medicos');
  const activos = (medicos.datos || []).filter((m) => m.activo);
  const medico = activos.find((m) => String(m.id) === medicoId);
  const [recargarCupos, setRecargarCupos] = useState(0);

  useEffect(() => setHora(''), [medicoId, fecha]);
  useEffect(() => setEspecialidadId(medico?.especialidades.length === 1 ? String(medico.especialidades[0].id) : ''), [medico]);

  async function confirmar() {
    setGuardando(true);
    setError('');
    try {
      await api.post('/turnos', {
        paciente_id: paciente!.id, medico_id: Number(medicoId),
        especialidad_id: especialidadId ? Number(especialidadId) : null, fecha, hora,
      });
      avisarListo(`Turno guardado: ${fechaCorta(fecha)} a las ${hora}.`);
      alTerminar(true);
    } catch (e) {
      setError(mensajeDe(e));
      setGuardando(false);
      setRecargarCupos((n) => n + 1); // por si otro tomó ese cupo mientras tanto
    }
  }

  return (
    <div className="formulario">
      <section className="paso">
        <h3>1. Paciente</h3>
        {paciente
          ? (
            <div className="elegido">
              <i className="bi bi-person-check" aria-hidden="true" />
              <span><strong>{paciente.apellido}, {paciente.nombre}</strong> · DNI {dniConPuntos(paciente.dni)}</span>
              {!pacienteInicial && <button type="button" className="boton boton-texto boton-chico" onClick={() => setPaciente(null)}>Cambiar</button>}
            </div>
          )
          : <ElegirPaciente alElegir={setPaciente} />}
      </section>

      {paciente && (
        <section className="paso">
          <h3>2. Médico</h3>
          <div className="campos">
            <Campo etiqueta="Médico" id="dt-medico" ancho>
              <select id="dt-medico" className="entrada" value={medicoId} onChange={(e) => setMedicoId(e.target.value)}>
                <option value="">Elegí un médico…</option>
                {activos.map((m) => (
                  <option key={m.id} value={m.id}>{m.titulo} {m.apellido}, {m.nombre} — {m.especialidades.map((e) => e.nombre).join(', ')}</option>
                ))}
              </select>
            </Campo>
            {medico && medico.especialidades.length > 1 && (
              <Campo etiqueta="Especialidad" id="dt-especialidad">
                <select id="dt-especialidad" className="entrada" value={especialidadId} onChange={(e) => setEspecialidadId(e.target.value)}>
                  <option value="">Elegí…</option>
                  {medico.especialidades.map((e) => <option key={e.id} value={e.id}>{e.nombre}</option>)}
                </select>
              </Campo>
            )}
          </div>
        </section>
      )}

      {medico && (
        <section className="paso">
          <h3>3. Día y horario</h3>
          <ElegirDiaYHora id="dt-fecha" medicoId={medicoId} fecha={fecha} alCambiarFecha={setFecha} hora={hora} alElegirHora={setHora} recargar={recargarCupos} />
        </section>
      )}

      <AvisoError>{error}</AvisoError>
      {hora && (
        <div className="botonera">
          <button type="button" className="boton" onClick={confirmar} disabled={guardando || (medico !== undefined && medico.especialidades.length > 1 && !especialidadId)}>
            <Icono nombre="calendar-check" /> {guardando ? 'Guardando…' : `Dar turno: ${fechaLarga(fecha)} a las ${hora}`}
          </button>
        </div>
      )}
    </div>
  );
}

// Día + cupos libres de un médico (lo usan "Dar turno" y "Reprogramar").
// En lugar de un calendario, se muestran directamente los DÍAS QUE TIENEN CUPOS
// libres (próximos 60 días), con cuántos quedan; al elegir uno aparecen sus horarios.
// Todo lo calcula el servidor: horarios, feriados, ausencias y turnos ya dados.
type PropsDiaYHora = {
  id: string;
  medicoId: string;
  fecha: string;
  alCambiarFecha: (fecha: string) => void;
  hora: string;
  alElegirHora: (hora: string) => void;
  recargar?: number; // al cambiar, vuelve a pedir los cupos (por si otro tomó uno)
};

const DIAS_A_LA_VISTA = 12; // el resto, con "Ver más días"
const diaSemana = (fecha: string) => new Date(`${fecha}T12:00:00Z`).toLocaleDateString('es-AR', { weekday: 'short', timeZone: 'UTC' }).replace('.', '');
const mesCorto = (fecha: string) => new Date(`${fecha}T12:00:00Z`).toLocaleDateString('es-AR', { month: 'short', timeZone: 'UTC' }).replace('.', '');

export function ElegirDiaYHora({ id, medicoId, fecha, alCambiarFecha, hora, alElegirHora, recargar = 0 }: PropsDiaYHora) {
  const dias = useDatos<DiaConCupo[]>(medicoId ? `/turnos/dias-libres?medico_id=${medicoId}` : null);
  const lista = dias.datos || [];
  const fechaConCupo = lista.some((d) => d.fecha === fecha);
  const cupos = useDatos<CuposDelDia>(medicoId && fechaConCupo ? `/turnos/cupos?medico_id=${medicoId}&fecha=${fecha}` : null);
  const [verTodos, setVerTodos] = useState(false);
  const { recargar: pedirDias } = dias;
  const { recargar: pedirCupos } = cupos;
  useEffect(() => { if (recargar) { pedirDias(); pedirCupos(); } }, [recargar, pedirDias, pedirCupos]);

  // Si el día que venía elegido no tiene cupos (o se cambió de médico), se pasa al primero que sí tiene
  useEffect(() => {
    if (dias.datos?.length && !dias.datos.some((d) => d.fecha === fecha)) alCambiarFecha(dias.datos[0].fecha);
  }, [dias.datos, fecha, alCambiarFecha]);

  // El día elegido siempre queda a la vista, aunque esté más adelante
  const posicion = lista.findIndex((d) => d.fecha === fecha);
  const visibles = verTodos ? lista : lista.slice(0, Math.max(DIAS_A_LA_VISTA, posicion + 1));
  const libres = cupos.datos?.libres || [];

  if (dias.cargando) return <Cargando texto="Buscando días con cupos libres…" />;
  if (dias.error) return <AvisoError>{dias.error}</AvisoError>;
  if (!lista.length) {
    return <Aviso icono="calendar-x">Este médico no tiene cupos libres en los próximos 60 días. Revisá sus horarios y ausencias en su ficha.</Aviso>;
  }

  return (
    <>
      <p className="apoyo chico" id={`${id}-ayuda`}>Días con cupos libres · {lista.length} {lista.length === 1 ? 'día' : 'días'} en los próximos 60</p>
      <div className="dias-libres" role="group" aria-labelledby={`${id}-ayuda`} id={id}>
        {visibles.map((d) => (
          <button type="button" key={d.fecha} className="dia-libre" data-fecha={d.fecha} aria-pressed={d.fecha === fecha} onClick={() => alCambiarFecha(d.fecha)}
            aria-label={`${fechaLarga(d.fecha)}: ${d.libres} ${d.libres === 1 ? 'cupo libre' : 'cupos libres'}, desde las ${d.primero}`}>
            <span className="dia-libre-semana">{d.fecha === hoy() ? 'hoy' : diaSemana(d.fecha)}</span>
            <span className="dia-libre-numero">{Number(d.fecha.slice(8))}</span>
            <span className="dia-libre-mes">{mesCorto(d.fecha)}</span>
            <small>{d.libres} {d.libres === 1 ? 'libre' : 'libres'}</small>
          </button>
        ))}
      </div>
      {lista.length > visibles.length || verTodos
        ? <button type="button" className="boton boton-texto boton-chico" onClick={() => setVerTodos(!verTodos)}>
            <Icono nombre={verTodos ? 'chevron-up' : 'chevron-down'} /> {verTodos ? 'Ver menos días' : `Ver más días (${lista.length - visibles.length})`}
          </button>
        : null}

      {fechaConCupo && (
        <div className="horarios-del-dia">
          <h4>{fechaLarga(fecha)}</h4>
          {cupos.cargando && <Cargando texto="Buscando horarios…" />}
          <AvisoError>{cupos.error}</AvisoError>
          {cupos.datos && (libres.length
            ? (
              <div className="cupos" role="group" aria-label={`Horarios libres del ${fechaLarga(fecha).toLowerCase()}`}>
                {libres.map((h) => (
                  <button type="button" key={h} className="cupo" aria-pressed={hora === h} onClick={() => alElegirHora(h)}>{h}</button>
                ))}
              </div>
            )
            : <Aviso icono="calendar-x">{cupos.datos.motivo || 'No quedan cupos libres ese día.'}</Aviso>)}
        </div>
      )}
    </>
  );
}

// Buscar un paciente existente o cargar uno nuevo en el momento
function ElegirPaciente({ alElegir }: { alElegir: (paciente: PacienteElegido) => void }) {
  const [texto, setTexto] = useState('');
  const [nuevo, setNuevo] = useState(false);
  const busqueda = texto.trim().length >= 2 ? `/pacientes?buscar=${encodeURIComponent(texto.trim())}` : null;
  const resultados = useDatos<PacienteResumen[]>(busqueda);

  if (nuevo) return <PacienteRapido dniInicial={/^\d+$/.test(texto) ? texto : ''} alGuardar={alElegir} alCancelar={() => setNuevo(false)} />;

  return (
    <div>
      <div className="botonera">
        <div className="buscador">
          <i className="bi bi-search" aria-hidden="true" />
          <label className="oculto-visual" htmlFor="dt-buscar">Buscar paciente</label>
          <input id="dt-buscar" className="entrada" placeholder="DNI o apellido" value={texto} onChange={(e) => setTexto(e.target.value)} autoFocus />
        </div>
        <button type="button" className="boton boton-borde" onClick={() => setNuevo(true)}><i className="bi bi-person-plus" aria-hidden="true" /> Paciente nuevo</button>
      </div>
      {busqueda && resultados.datos && (
        resultados.datos.length
          ? (
            <div className="resultados">
              {resultados.datos.slice(0, 8).map((p) => (
                <button type="button" key={p.id} onClick={() => alElegir(p)}>
                  <strong>{p.apellido}, {p.nombre}</strong> · DNI {dniConPuntos(p.dni)} <span className="apoyo">· {p.obra_social || 'Sin obra social'}</span>
                </button>
              ))}
            </div>
          )
          : <p className="apoyo" style={{ marginTop: 10 }}>No hay pacientes con “{texto}”. Cargalo como paciente nuevo.</p>
      )}
    </div>
  );
}

// Lo mínimo para dar el turno; el resto de los datos se completa en su ficha
function PacienteRapido({ dniInicial, alGuardar, alCancelar }: { dniInicial: string; alGuardar: (paciente: PacienteElegido) => void; alCancelar: () => void }) {
  const [datos, setDatos] = useState({ dni: dniInicial, nombre: '', apellido: '', telefono: '', obra_social_id: '' });
  const [error, setError] = useState('');
  const obras = useDatos<ObraSocial[]>('/obras-sociales');
  const cambiar = (campo: string) => (e: CambioDeCampo) => setDatos({ ...datos, [campo]: e.target.value });

  async function guardar(e: FormEvent) {
    e.preventDefault();
    setError('');
    try {
      const { id } = await api.post<{ id: number }>('/pacientes', datos);
      avisarListo('Paciente cargado.');
      alGuardar({ id, ...datos });
    } catch (err) { setError(mensajeDe(err)); }
  }

  return (
    <form className="formulario" onSubmit={guardar}>
      <div className="campos">
        <Campo etiqueta="DNI" id="pr-dni"><input id="pr-dni" className="entrada" inputMode="numeric" value={datos.dni} onChange={cambiar('dni')} autoFocus /></Campo>
        <Campo etiqueta="Apellido" id="pr-apellido"><input id="pr-apellido" className="entrada" value={datos.apellido} onChange={cambiar('apellido')} /></Campo>
        <Campo etiqueta="Nombre" id="pr-nombre"><input id="pr-nombre" className="entrada" value={datos.nombre} onChange={cambiar('nombre')} /></Campo>
        <Campo etiqueta="Teléfono" id="pr-telefono"><input id="pr-telefono" className="entrada" inputMode="tel" value={datos.telefono} onChange={cambiar('telefono')} /></Campo>
        <Campo etiqueta="Obra social" id="pr-obra">
          <select id="pr-obra" className="entrada" value={datos.obra_social_id} onChange={cambiar('obra_social_id')}>
            <option value="">Sin obra social / no sabe</option>
            {(obras.datos || []).filter((o) => o.activa).map((o) => <option key={o.id} value={o.id}>{o.nombre}</option>)}
          </select>
        </Campo>
      </div>
      <AvisoError>{error}</AvisoError>
      <div className="botonera">
        <button className="boton" type="submit"><Icono nombre="check2" /> Guardar paciente</button>
        <button className="boton boton-texto" type="button" onClick={alCancelar}>Volver a buscar</button>
      </div>
    </form>
  );
}
