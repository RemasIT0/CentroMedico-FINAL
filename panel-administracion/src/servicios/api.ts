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

// Error con el código HTTP que respondió el servidor (401, 403, 404, 409...)
export class ErrorDelServidor extends Error {
  estado: number;

  constructor(mensaje: string, estado: number) {
    super(mensaje);
    this.estado = estado;
  }
}

// Las pantallas se pueden suscribir para enterarse de que la sesión venció
let alVencerLaSesion = () => {};
export const cuandoVenzaLaSesion = (funcion: () => void) => { alVencerLaSesion = funcion; };

// <T> es la forma de lo que responde el servidor. Ej: api.get<Turno[]>('/turnos')
async function pedir<T>(metodo: string, ruta: string, cuerpo?: unknown): Promise<T> {
  let respuesta: Response;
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
  throw new ErrorDelServidor(datos?.error || 'Ocurrió un error. Intentá de nuevo.', respuesta.status);
}

// Si no se indica <T>, la respuesta queda como "any" (se puede usar libremente)
export const api = {
  get: <T = any>(ruta: string) => pedir<T>('GET', ruta),
  post: <T = any>(ruta: string, cuerpo: unknown = {}) => pedir<T>('POST', ruta, cuerpo),
  put: <T = any>(ruta: string, cuerpo: unknown) => pedir<T>('PUT', ruta, cuerpo),
  patch: <T = any>(ruta: string, cuerpo: unknown) => pedir<T>('PATCH', ruta, cuerpo),
  delete: <T = any>(ruta: string) => pedir<T>('DELETE', ruta),
};

// Mensaje de un error atrapado con try/catch, para mostrarlo en pantalla
export const mensajeDe = (error: unknown) => (error instanceof Error ? error.message : String(error));
