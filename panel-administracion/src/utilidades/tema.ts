// Modo claro / oscuro. Se guarda en la compu; si no se eligió, usa el del sistema.
const CLAVE = 'tema-panel';

export type Tema = 'claro' | 'oscuro';

// Tema que está puesto
export function temaActual(): Tema {
  return document.documentElement.dataset.tema === 'oscuro' ? 'oscuro' : 'claro';
}

// Cambia el tema y lo guarda
export function cambiarTema(tema: Tema) {
  document.documentElement.dataset.tema = tema;
  localStorage.setItem(CLAVE, tema);
  // color de la barra en el celu
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', tema === 'oscuro' ? '#121314' : '#0B2F6B');
}
