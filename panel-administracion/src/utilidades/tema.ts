/* =====================================================================
   MODO CLARO / OSCURO
   ---------------------------------------------------------------------
   El tema elegido se guarda en esta computadora (localStorage). Si nunca
   se eligió, se usa el del sistema (Windows o el celular).
   El primer tema se aplica en index.html, antes de que cargue la página,
   para que no parpadee en blanco al abrir.
   ===================================================================== */
const CLAVE = 'tema-panel';

export type Tema = 'claro' | 'oscuro';

export function temaActual(): Tema {
  return document.documentElement.dataset.tema === 'oscuro' ? 'oscuro' : 'claro';
}

export function cambiarTema(tema: Tema) {
  document.documentElement.dataset.tema = tema;
  localStorage.setItem(CLAVE, tema);
  // Color de la barra del navegador en el celular
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', tema === 'oscuro' ? '#121314' : '#0B2F6B');
}
