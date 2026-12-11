// Conexión con el servidor. Las pantallas no usan fetch directo, usan esto:
// api.get('/pacientes'), api.post('/turnos', datos), api.patch(...), etc.

const BASE = '/api';

// error con el código HTTP
export class ErrorDelServidor extends Error {
  estado: number;

  constructor(mensaje: string, estado: number) {
    super(mensaje);
    this.estado = estado;
  }
}

// Avisa cuando la sesión venció
let alVencerLaSesion = () => {};
export const cuandoVenzaLaSesion = (funcion: () => void) => { alVencerLaSesion = funcion; };

// Hace el pedido al servidor y devuelve la respuesta (o tira el error)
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

// Pedidos que cambian datos y todavía no volvieron. Si llega uno idéntico
// (doble clic, Enter dos veces), se espera la respuesta del primero en vez de
// mandarlo otra vez: así no se carga nada repetido.
const enCamino = new Map<string, Promise<unknown>>();

function pedirUnaVez<T>(metodo: string, ruta: string, cuerpo?: unknown): Promise<T> {
  const clave = `${metodo} ${ruta} ${JSON.stringify(cuerpo ?? null)}`;
  const yaEnviado = enCamino.get(clave);
  if (yaEnviado) return yaEnviado as Promise<T>;
  const promesa = pedir<T>(metodo, ruta, cuerpo).finally(() => enCamino.delete(clave));
  enCamino.set(clave, promesa);
  return promesa;
}

export const api = {
  get: <T = any>(ruta: string) => pedir<T>('GET', ruta),
  post: <T = any>(ruta: string, cuerpo: unknown = {}) => pedirUnaVez<T>('POST', ruta, cuerpo),
  put: <T = any>(ruta: string, cuerpo: unknown) => pedirUnaVez<T>('PUT', ruta, cuerpo),
  patch: <T = any>(ruta: string, cuerpo: unknown) => pedirUnaVez<T>('PATCH', ruta, cuerpo),
  delete: <T = any>(ruta: string, cuerpo?: unknown) => pedirUnaVez<T>('DELETE', ruta, cuerpo),
};

// Texto de un error para mostrar
export const mensajeDe = (error: unknown) => (error instanceof Error ? error.message : String(error));
