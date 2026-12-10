// Sonido de los avisos: un "din-don" hecho con Web Audio, sin archivos.
// El navegador no deja sonar hasta el primer clic, por eso hay que destrabarlo.
const CLAVE = 'sonido-avisos';
let contexto: AudioContext | null = null;

// Si el sonido está prendido en esta compu
export const sonidoActivado = () => localStorage.getItem(CLAVE) !== 'no';
// Prende o apaga el sonido
export const activarSonido = (si: boolean) => localStorage.setItem(CLAVE, si ? 'si' : 'no');

// Destraba el audio con el primer clic
export function destrabarSonido() {
  try {
    contexto ??= new AudioContext();
    if (contexto.state === 'suspended') void contexto.resume();
  } catch { /* sin audio, no pasa nada */ }
}

// Toca una nota que se apaga sola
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

// Suena el din-don
export function sonarAviso() {
  if (!sonidoActivado() || !contexto || contexto.state !== 'running') return;
  nota(880, 0, 0.6);
  nota(660, 0.28, 0.9);
}
