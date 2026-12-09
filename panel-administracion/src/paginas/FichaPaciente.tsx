/* =====================================================================
   FICHA DEL PACIENTE
   ---------------------------------------------------------------------
   Izquierda: datos personales y sus turnos.
   Derecha: historial clínico (antecedentes y consultas). Solo lo ven el
   admin y el médico; la secretaría ve un aviso en su lugar. Quien decide
   qué datos se envían es el servidor (rutas/pacientes.ts).
   ===================================================================== */
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api, mensajeDe } from '../servicios/api';
import { useUsuario, esAdmin, esRecepcion } from '../sesion/ContextoSesion';
import { useDatos } from '../utilidades/useDatos';
import { dniConPuntos, edad, fechaCorta, fechaHora, hoy } from '../utilidades/formato';
import { Sello, Aviso, AvisoError, Cargando, Vacio, Ventana, Campo, Volver, Icono } from '../componentes/Basicos';
import FormularioPaciente from '../componentes/FormularioPaciente';
import DarTurno from '../componentes/DarTurno';
import Reprogramar from '../componentes/Reprogramar';
import { avisarListo, avisar, confirmar } from '../componentes/Notificaciones';
import type { FormEvent } from 'react';
import type { Antecedente, FichaPaciente as DatosDeLaFicha, Turno } from '../tipos';

const TIPOS: Record<string, string> = { alergia: 'Alergia', enfermedad: 'Enfermedad', cirugia: 'Cirugía', medicacion: 'Medicación', otro: 'Otro' };
const SEXOS: Record<string, string> = { F: 'Femenino', M: 'Masculino', X: 'X' };

export default function FichaPaciente() {
  const { id } = useParams();
  const usuario = useUsuario();
  const navegar = useNavigate();
  const ficha = useDatos<DatosDeLaFicha>(`/pacientes/${id}`);
  const [editando, setEditando] = useState(false);
  const [darTurno, setDarTurno] = useState(false);
  const [reprogramando, setReprogramando] = useState<Turno | null>(null);
  const [error, setError] = useState('');

  if (ficha.cargando) return <main className="pagina"><Cargando /></main>;
  if (ficha.error) return <main className="pagina"><AvisoError>{ficha.error}</AvisoError><p style={{ marginTop: 16 }}><Volver a="/pacientes">Volver a pacientes</Volver></p></main>;
  const p = ficha.datos;
  if (!p) return <main className="pagina"><Cargando /></main>;

  const eliminar = async () => {
    // Con turnos o consultas no se puede (el servidor también lo controla): se explica qué lo frena
    if (p.turnos.length || p.consultas?.length) {
      const porVenir = p.turnos.filter((t) => ['pendiente', 'en_espera'].includes(t.estado) && t.fecha >= hoy()).length;
      const consultas = p.consultas?.length || 0;
      const partes: string[] = [];
      if (p.turnos.length) partes.push(`${p.turnos.length === 1 ? '1 turno' : `${p.turnos.length} turnos`}${porVenir ? ` (${porVenir} por venir)` : ''}`);
      if (consultas) partes.push(consultas === 1 ? '1 consulta registrada' : `${consultas} consultas registradas`);
      await avisar({
        titulo: 'No se puede eliminar',
        mensaje: `${p.apellido}, ${p.nombre} tiene ${partes.join(' y ')}. Su historia tiene que conservarse: solo se eliminan pacientes cargados por error, que nunca tuvieron turnos.`,
      });
      return;
    }
    if (!await confirmar({ titulo: 'Eliminar paciente', mensaje: `¿Eliminar a ${p.apellido}, ${p.nombre}? No tiene turnos ni consultas. No se puede deshacer.`, aceptar: 'Eliminar', peligro: true })) return;
    try {
      await api.delete(`/pacientes/${p.id}`);
      avisarListo(`${p.apellido}, ${p.nombre} fue eliminado.`);
      navegar('/pacientes');
    } catch (e) { setError(mensajeDe(e)); }
  };

  return (
    <main className="pagina">
      <Volver a="/pacientes">Pacientes</Volver>
      <div className="pagina-encabezado">
        <div>
          <h1>{p.apellido}, {p.nombre}</h1>
          <p className="resumen">DNI {dniConPuntos(p.dni)}{edad(p.fecha_nacimiento) !== null ? ` · ${edad(p.fecha_nacimiento)} años` : ''} · {p.obra_social || 'Sin obra social'}</p>
        </div>
        {esRecepcion(usuario) && (
          <div className="acciones">
            <button className="boton" onClick={() => setDarTurno(true)}><i className="bi bi-calendar-plus" aria-hidden="true" /> Dar turno</button>
            <button className="boton boton-borde" onClick={() => setEditando(true)}><Icono nombre="pencil" /> Modificar datos</button>
            {esAdmin(usuario) && <button className="boton boton-peligro" onClick={eliminar}><Icono nombre="trash3" /> Eliminar</button>}
          </div>
        )}
      </div>
      <AvisoError>{error}</AvisoError>

      <div className="ficha">
        <div>
          <section>
            <h2 style={{ marginBottom: 14 }}><Icono nombre="person-vcard" /> Datos personales</h2>
            <dl className="ficha-datos">
              <dt>Fecha de nacimiento</dt><dd>{fechaCorta(p.fecha_nacimiento) || '—'}</dd>
              <dt>Sexo</dt><dd>{(p.sexo && SEXOS[p.sexo]) || '—'}</dd>
              <dt>Teléfono</dt><dd>{p.telefono || '—'}</dd>
              <dt>Correo</dt><dd>{p.correo || '—'}</dd>
              <dt>Dirección</dt><dd>{[p.direccion, p.localidad].filter(Boolean).join(', ') || '—'}</dd>
              <dt>Obra social</dt><dd>{p.obra_social || 'Sin obra social'}{p.numero_afiliado ? ` · N.º ${p.numero_afiliado}` : ''}</dd>
            </dl>
          </section>

          <section className="seccion">
            <h2><Icono nombre="calendar2-week" /> Turnos</h2>
            {!p.turnos.length ? <Vacio icono="calendar">Todavía no tiene turnos.</Vacio> : (
              <div className="tabla-contenedor">
                <table className="tabla">
                  <thead><tr><th>Fecha</th><th>Hora</th><th>Médico</th><th>Estado</th>{esRecepcion(usuario) && <th><span className="oculto-visual">Acciones</span></th>}</tr></thead>
                  <tbody>
                    {p.turnos.map((t) => (
                      <tr key={t.id}>
                        <td className="num">{fechaCorta(t.fecha)}</td><td className="num">{t.hora}</td>
                        <td>{t.medico}<br /><span className="apoyo chico">{t.especialidad}</span></td>
                        <td><Sello estado={t.estado} /></td>
                        {esRecepcion(usuario) && (
                          <td>
                            {(t.estado === 'ausente' || (t.estado === 'pendiente' && t.fecha >= hoy())) && (
                              <button type="button" className="boton boton-texto boton-chico" onClick={() => setReprogramando(t)}>
                                <Icono nombre="calendar2-range" /> {t.estado === 'ausente' ? 'Darle otro día' : 'Reprogramar'}
                              </button>
                            )}
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>

        <div>
          {p.puede_ver_historial
            ? <Historial paciente={p} alCambiar={ficha.recargar} />
            : (
              <section>
                <h2 style={{ marginBottom: 14 }}><Icono nombre="clipboard2-pulse" /> Historial clínico</h2>
                <Aviso icono="shield-lock">Los diagnósticos y antecedentes solo los ven los médicos y administración.</Aviso>
              </section>
            )}
        </div>
      </div>

      <Ventana abierta={editando} titulo="Modificar datos del paciente" alCerrar={() => setEditando(false)}>
        <FormularioPaciente paciente={p} alCancelar={() => setEditando(false)} alGuardar={() => { setEditando(false); ficha.recargar(); }} />
      </Ventana>
      <Ventana abierta={Boolean(reprogramando)} titulo="Reprogramar turno" alCerrar={() => setReprogramando(null)}>
        {reprogramando && <Reprogramar turno={reprogramando} alTerminar={() => { setReprogramando(null); ficha.recargar(); }} />}
      </Ventana>
      <Ventana abierta={darTurno} titulo={`Dar turno a ${p.apellido}, ${p.nombre}`} alCerrar={() => setDarTurno(false)}>
        <DarTurno pacienteInicial={p} alTerminar={() => { setDarTurno(false); ficha.recargar(); }} />
      </Ventana>
    </main>
  );
}

function Historial({ paciente, alCambiar }: { paciente: DatosDeLaFicha; alCambiar: () => void }) {
  const [nuevo, setNuevo] = useState({ tipo: 'alergia', descripcion: '' });
  const [error, setError] = useState('');

  async function agregar(e: FormEvent) {
    e.preventDefault();
    setError('');
    try {
      await api.post(`/pacientes/${paciente.id}/antecedentes`, nuevo);
      setNuevo({ tipo: nuevo.tipo, descripcion: '' });
      avisarListo('Antecedente agregado.');
      alCambiar();
    } catch (err) { setError(mensajeDe(err)); }
  }

  async function quitar(antecedente: Antecedente) {
    if (!await confirmar({ titulo: 'Quitar antecedente', mensaje: `¿Quitar "${antecedente.descripcion}" de los antecedentes?`, aceptar: 'Quitar', peligro: true })) return;
    try {
      await api.delete(`/pacientes/${paciente.id}/antecedentes/${antecedente.id}`);
      avisarListo('Antecedente quitado.');
      alCambiar();
    } catch (err) { setError(mensajeDe(err)); }
  }

  // Consultas cargadas + turnos atendidos SIN consulta (médico que no usa el panel, o
  // "Terminar sin registrar"), todo junto y del más nuevo al más viejo
  const historia = [
    ...paciente.consultas.map((c) => ({ cuando: new Date(c.fecha).getTime(), consulta: c, turno: null })),
    ...paciente.turnos.filter((t) => t.estado === 'atendido' && !t.consulta_id)
      .map((t) => ({ cuando: new Date(`${t.fecha}T${t.hora}:00-03:00`).getTime(), consulta: null, turno: t })),
  ].sort((a, b) => b.cuando - a.cuando) as ({ cuando: number } & ({ consulta: DatosDeLaFicha['consultas'][number]; turno: null } | { consulta: null; turno: Turno }))[];

  return (
    <>
      <section>
        <h2 style={{ marginBottom: 10 }}><Icono nombre="exclamation-diamond" /> Antecedentes</h2>
        {paciente.antecedentes.map((a) => (
          <div key={a.id} className="antecedente">
            <span className="tipo" style={a.tipo === 'alergia' ? { color: 'var(--rojo)' } : undefined}>{TIPOS[a.tipo]}</span>
            <span>{a.descripcion}</span>
            <button className="boton boton-peligro boton-chico" onClick={() => quitar(a)} aria-label={`Quitar ${a.descripcion}`}><i className="bi bi-x-lg" /></button>
          </div>
        ))}
        {!paciente.antecedentes.length && <p className="apoyo">Sin antecedentes cargados.</p>}
        <form className="franja" onSubmit={agregar} style={{ gridTemplateColumns: '180px 1fr auto', marginTop: 8 }}>
          <Campo etiqueta="Tipo" id="a-tipo">
            <select id="a-tipo" className="entrada" value={nuevo.tipo} onChange={(e) => setNuevo({ ...nuevo, tipo: e.target.value })}>
              {Object.entries(TIPOS).map(([valor, texto]) => <option key={valor} value={valor}>{texto}</option>)}
            </select>
          </Campo>
          <Campo etiqueta="Descripción" id="a-desc">
            <input id="a-desc" className="entrada" value={nuevo.descripcion} onChange={(e) => setNuevo({ ...nuevo, descripcion: e.target.value })} placeholder="Ej: penicilina" />
          </Campo>
          <button className="boton boton-borde" type="submit" disabled={!nuevo.descripcion.trim()}><Icono nombre="plus-lg" /> Agregar</button>
        </form>
        <AvisoError>{error}</AvisoError>
      </section>

      <section className="seccion">
        <h2><Icono nombre="clipboard2-pulse" /> Consultas</h2>
        {!historia.length ? <Vacio icono="journal-medical">Todavía no hay consultas registradas.</Vacio>
          : historia.map(({ consulta: c, turno: t }) => t ? (
            <article key={`t${t.id}`} className="consulta sin-registro">
              <header><h3>{fechaCorta(t.fecha)} {t.hora}</h3><span className="apoyo">{t.medico}</span></header>
              <p className="apoyo">
                <Icono nombre="journal-x" /> {t.manejado_por === 'recepcion'
                  ? 'Atendido. Sin registro en el sistema: la consulta se anotó en papel.'
                  : 'Atendido. El médico no cargó la consulta en el sistema.'}
              </p>
            </article>
          ) : (
            <article key={c.id} className="consulta">
              <header><h3>{fechaHora(c.fecha)}</h3><span className="apoyo">{c.medico}</span></header>
              <dl>
                {c.motivo && <><dt>Motivo</dt><dd>{c.motivo}</dd></>}
                {c.diagnostico && <><dt>Diagnóstico</dt><dd>{c.diagnostico}</dd></>}
                {c.indicaciones && <><dt>Indicaciones</dt><dd>{c.indicaciones}</dd></>}
                {c.notas && <><dt>Tus notas</dt><dd>{c.notas} <span className="apoyo">(privadas: solo las ves vos)</span></dd></>}
              </dl>
            </article>
          ))}
      </section>
    </>
  );
}
