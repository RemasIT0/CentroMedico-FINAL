/* =====================================================================
   DAR UN TURNO (recepción)
   ---------------------------------------------------------------------
   Tres pasos en una sola ventana:
     1. Paciente: se busca por DNI o apellido, o se carga uno nuevo.
     2. Médico (y especialidad, si atiende más de una).
     3. Fecha y cupo: se muestran SOLO los cupos libres, calculados por
        el servidor a partir de los horarios del médico.
   ===================================================================== */
import { useEffect, useState } from 'react';
import { api } from '../servicios/api';
import { useDatos } from '../utilidades/useDatos';
import { hoy, dniConPuntos, fechaLarga, fechaCorta } from '../utilidades/formato';
import { AvisoError, Aviso, Campo, Cargando } from './Basicos';
import { avisarListo } from './Notificaciones';

export default function DarTurno({ fechaInicial = hoy(), pacienteInicial = null, alTerminar }) {
  const [paciente, setPaciente] = useState(pacienteInicial);
  const [medicoId, setMedicoId] = useState('');
  const [especialidadId, setEspecialidadId] = useState('');
  const [fecha, setFecha] = useState(fechaInicial < hoy() ? hoy() : fechaInicial);
  const [hora, setHora] = useState('');
  const [error, setError] = useState('');
  const [guardando, setGuardando] = useState(false);

  const medicos = useDatos('/medicos');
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
        paciente_id: paciente.id, medico_id: Number(medicoId),
        especialidad_id: especialidadId ? Number(especialidadId) : null, fecha, hora,
      });
      avisarListo(`Turno guardado: ${fechaCorta(fecha)} a las ${hora}.`);
      alTerminar(true);
    } catch (e) {
      setError(e.message);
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
            {medico?.especialidades.length > 1 && (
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
          <button type="button" className="boton" onClick={confirmar} disabled={guardando || (medico.especialidades.length > 1 && !especialidadId)}>
            {guardando ? 'Guardando…' : `Dar turno: ${fechaLarga(fecha)} a las ${hora}`}
          </button>
        </div>
      )}
    </div>
  );
}

// Día + cupos libres de un médico (lo usan "Dar turno" y "Reprogramar").
// Los cupos los calcula el servidor: horarios, feriados, ausencias y turnos ya dados.
export function ElegirDiaYHora({ id, medicoId, fecha, alCambiarFecha, hora, alElegirHora, recargar = 0 }) {
  const cupos = useDatos(medicoId && fecha ? `/turnos/cupos?medico_id=${medicoId}&fecha=${fecha}` : null);
  const { recargar: pedirDeNuevo } = cupos;
  useEffect(() => { if (recargar) pedirDeNuevo(); }, [recargar, pedirDeNuevo]);
  const libres = cupos.datos?.libres || [];

  return (
    <>
      <div className="campos" style={{ marginBottom: 14 }}>
        <Campo etiqueta="Día" id={id}>
          <input id={id} type="date" className="entrada" min={hoy()} value={fecha} onChange={(e) => alCambiarFecha(e.target.value)} />
        </Campo>
      </div>
      {cupos.cargando && <Cargando texto="Buscando cupos libres…" />}
      <AvisoError>{cupos.error}</AvisoError>
      {cupos.datos && (libres.length
        ? (
          <div className="cupos" role="group" aria-label="Cupos libres">
            {libres.map((h) => (
              <button type="button" key={h} className="cupo" aria-pressed={hora === h} onClick={() => alElegirHora(h)}>{h}</button>
            ))}
          </div>
        )
        : <Aviso icono={cupos.datos.feriado ? 'calendar2-heart' : 'calendar-x'}>{cupos.datos.motivo || 'No quedan cupos libres ese día.'}</Aviso>)}
    </>
  );
}

// Buscar un paciente existente o cargar uno nuevo en el momento
function ElegirPaciente({ alElegir }) {
  const [texto, setTexto] = useState('');
  const [nuevo, setNuevo] = useState(false);
  const busqueda = texto.trim().length >= 2 ? `/pacientes?buscar=${encodeURIComponent(texto.trim())}` : null;
  const resultados = useDatos(busqueda);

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
function PacienteRapido({ dniInicial, alGuardar, alCancelar }) {
  const [datos, setDatos] = useState({ dni: dniInicial, nombre: '', apellido: '', telefono: '', obra_social_id: '' });
  const [error, setError] = useState('');
  const obras = useDatos('/obras-sociales');
  const cambiar = (campo) => (e) => setDatos({ ...datos, [campo]: e.target.value });

  async function guardar(e) {
    e.preventDefault();
    setError('');
    try {
      const { id } = await api.post('/pacientes', datos);
      avisarListo('Paciente cargado.');
      alGuardar({ id, ...datos });
    } catch (err) { setError(err.message); }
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
        <button className="boton" type="submit">Guardar paciente</button>
        <button className="boton boton-texto" type="button" onClick={alCancelar}>Volver a buscar</button>
      </div>
    </form>
  );
}
