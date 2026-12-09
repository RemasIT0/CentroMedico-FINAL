/* =====================================================================
   SONIDO DE LOS AVISOS
   ---------------------------------------------------------------------
   Un "din-don" corto que genera el propio navegador (Web Audio API):
   no hay archivos de audio que descargar.

   Los navegadores no dejan sonar nada hasta que la persona hizo clic o
   tocó una tecla en la página, así que el audio se "destraba" con la
   primera interacción (ver destrabarSonido, se llama en Aplicacion.tsx).

   Se puede silenciar: la preferencia se guarda en este navegador
   (localStorage), así que cada computadora de recepción elige.
   ===================================================================== */
const CLAVE = 'sonido-avisos';
let contexto: AudioContext | null = null;

export const sonidoActivado = () => localStorage.getItem(CLAVE) !== 'no';
export const activarSonido = (si: boolean) => localStorage.setItem(CLAVE, si ? 'si' : 'no');

// Se llama con el primer clic o tecla: a partir de ahí el navegador deja sonar
export function destrabarSonido() {
  try {
    contexto ??= new AudioContext();
    if (contexto.state === 'suspended') void contexto.resume();
  } catch { /* navegador sin audio: los avisos igual se ven */ }
}

// Una nota suave que se apaga sola
function nota(frecuencia: number, empieza: number, dura: number) {
  if (!contexto) return;
  const oscilador = contexto.createOscillator();
  const volumen = contexto.createGain();
  oscilador.type = 'sine';
  oscilador.frequency.value = frecuencia;
  const t = contexto.currentTime + empieza;
  volumen.gain.setValueAtTime(0.0001, t);
  volumen.gain.exponentialRampToValueAtTime(0.25, t + 0.02);
  volumen.gain.exponentialRampToValueAtTime(0.0001, t + dura);
  oscilador.connect(volumen).connect(contexto.destination);
  oscilador.start(t);
  oscilador.stop(t + dura);
}

// "Din-don": dos notas, la segunda más grave
export function sonarAviso() {
  if (!sonidoActivado() || !contexto || contexto.state !== 'running') return;
  nota(880, 0, 0.6);
  nota(660, 0.28, 0.9);
}
