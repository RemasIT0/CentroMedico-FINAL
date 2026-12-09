// Entrada de la página de turnos (especialidadesturnos.html).
// Primero trae del servidor los médicos y sus horarios; después muestra el asistente.
import { createRoot } from 'react-dom/client';
import './estilos';
import Turnos from './turnos/Turnos';
import { cargarMedicos } from './datos/medicos';
import { CENTRO } from './datos/sitio';

const raiz = createRoot(document.getElementById('root')!);

cargarMedicos()
  .then(() => raiz.render(<Turnos />))
  .catch(() => raiz.render(
    <main className="contenedor py-20 text-center">
      <h1 className="text-2xl font-bold text-azul mb-3">No pudimos cargar los turnos</h1>
      <p className="text-gris mb-6">Revisá tu conexión e intentá de nuevo en unos minutos, o pedí tu turno por teléfono al {CENTRO.telefono}.</p>
      <button type="button" onClick={() => window.location.reload()} className="rounded-xl bg-azul px-6 py-3 font-semibold text-white">Reintentar</button>
    </main>,
  ));
