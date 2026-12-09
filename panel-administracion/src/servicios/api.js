/* =====================================================================
   CONEXIÓN DEL PANEL CON EL SERVIDOR
   ---------------------------------------------------------------------
   ÚNICO archivo del panel que habla con el servidor. Las pantallas usan:

     const pacientes = await api.get('/pacientes?buscar=perez');
     await api.post('/turnos', { paciente_id: 3, ... });
     await api.put('/pacientes/3', datos);
     await api.patch('/turnos/8/estado', { estado: 'en_espera' });
     await api.delete('/empleados/2');

   - El panel NUNCA se conecta directo a la base de datos: le pide todo
     al servidor (carpeta "servidor"), que controla los permisos.
   - La sesión viaja sola en una cookie segura (no hay que mandar nada).
   - Si el servidor responde con error, se lanza un Error con el mensaje
     que mandó el servidor, listo para mostrar en pantalla.
   - Si la sesión venció (401), se avisa al resto del panel para volver
     a la pantalla de ingreso.
   ===================================================================== */

const BASE = '/api';

// Las pantallas se pueden suscribir para enterarse de que la sesión venció
let alVencerLaSesion = () => {};
export const cuandoVenzaLaSesion = (funcion) => { alVencerLaSesion = funcion; };

async function pedir(metodo, ruta, cuerpo) {
  let respuesta;
  try {
    respuesta = await fetch(BASE + ruta, {
      method: metodo,
      credentials: 'same-origin',
      headers: cuerpo ? { 'Content-Type': 'application/json' } : undefined,
      body: cuerpo ? JSON.stringify(cuerpo) : undefined,
    });
  } catch {
    throw new Error('No hay conexión con el servidor. Revisá internet e intentá de nuevo.');
  }

  const datos = await respuesta.json().catch(() => null);
  if (respuesta.ok) return datos;

  if (respuesta.status === 401 && !ruta.startsWith('/sesion/ingresar')) alVencerLaSesion();
  const error = new Error(datos?.error || 'Ocurrió un error. Intentá de nuevo.');
  error.estado = respuesta.status;
  throw error;
}

export const api = {
  get: (ruta) => pedir('GET', ruta),
  post: (ruta, cuerpo = {}) => pedir('POST', ruta, cuerpo),
  put: (ruta, cuerpo) => pedir('PUT', ruta, cuerpo),
  patch: (ruta, cuerpo) => pedir('PATCH', ruta, cuerpo),
  delete: (ruta) => pedir('DELETE', ruta),
};
