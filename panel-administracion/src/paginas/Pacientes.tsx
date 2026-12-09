/* =====================================================================
   PACIENTES: buscador y alta de pacientes.
   El médico solo encuentra a sus pacientes (lo controla el servidor).
   ===================================================================== */
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useUsuario, esRecepcion } from '../sesion/ContextoSesion';
import { useDatos } from '../utilidades/useDatos';
import { dniConPuntos, edad } from '../utilidades/formato';
import { AvisoError, Cargando, Vacio, Ventana } from '../componentes/Basicos';
import FormularioPaciente from '../componentes/FormularioPaciente';
import type { PacienteResumen } from '../tipos';

export default function Pacientes() {
  const usuario = useUsuario();
  const navegar = useNavigate();
  const [texto, setTexto] = useState('');
  const [buscado, setBuscado] = useState('');
  const [nuevo, setNuevo] = useState(false);

  // Espera a que se deje de escribir para buscar (no pide en cada tecla)
  useEffect(() => {
    const espera = setTimeout(() => setBuscado(texto.trim()), 300);
    return () => clearTimeout(espera);
  }, [texto]);

  const resultados = useDatos<PacienteResumen[]>(`/pacientes?buscar=${encodeURIComponent(buscado)}`);
  const lista = resultados.datos || [];

  return (
    <main className="pagina">
      <div className="pagina-encabezado">
        <div>
          <h1>Pacientes</h1>
          <p className="resumen">{usuario.rol === 'medico' ? 'Tus pacientes: los que tienen o tuvieron turno con vos.' : 'Buscá por DNI, nombre o apellido.'}</p>
        </div>
        {esRecepcion(usuario) && (
          <div className="acciones"><button className="boton" onClick={() => setNuevo(true)}><i className="bi bi-person-plus" aria-hidden="true" /> Paciente nuevo</button></div>
        )}
      </div>

      <div className="buscador" style={{ marginBottom: 24 }}>
        <i className="bi bi-search" aria-hidden="true" />
        <label className="oculto-visual" htmlFor="buscar-paciente">Buscar paciente</label>
        <input id="buscar-paciente" className="entrada" placeholder="DNI, nombre o apellido" value={texto} onChange={(e) => setTexto(e.target.value)} autoFocus />
      </div>

      <AvisoError>{resultados.error}</AvisoError>
      {resultados.cargando ? <Cargando /> : !lista.length ? (
        <Vacio icono="person-x">{buscado ? `No hay pacientes con “${buscado}”.` : 'Todavía no hay pacientes cargados.'}</Vacio>
      ) : (
        <div className="tabla-contenedor">
          <table className="tabla">
            <thead><tr><th>Apellido y nombre</th><th>DNI</th><th>Edad</th><th>Teléfono</th><th>Obra social</th></tr></thead>
            <tbody>
              {lista.map((p) => (
                <tr key={p.id} className="fila-enlace" onClick={() => navegar(`/pacientes/${p.id}`)}>
                  <td><a href={`/administracion/pacientes/${p.id}`} onClick={(e) => { e.preventDefault(); navegar(`/pacientes/${p.id}`); }}><strong>{p.apellido}, {p.nombre}</strong></a></td>
                  <td className="num">{dniConPuntos(p.dni)}</td>
                  <td>{edad(p.fecha_nacimiento) ?? '—'}</td>
                  <td>{p.telefono || '—'}</td>
                  <td>{p.obra_social || 'Sin obra social'}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {lista.length === 50 && <p className="apoyo chico" style={{ marginTop: 10 }}>Se muestran los primeros 50. Escribí más letras para afinar la búsqueda.</p>}
        </div>
      )}

      <Ventana abierta={nuevo} titulo="Paciente nuevo" alCerrar={() => setNuevo(false)}>
        <FormularioPaciente alCancelar={() => setNuevo(false)} alGuardar={(id) => navegar(`/pacientes/${id}`)} />
      </Ventana>
    </main>
  );
}
