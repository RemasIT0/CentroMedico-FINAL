/* Punto de entrada del panel: carga la tipografía, los íconos, los estilos y la aplicación. */
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/atkinson-hyperlegible-next/400.css';
import '@fontsource/atkinson-hyperlegible-next/500.css';
import '@fontsource/atkinson-hyperlegible-next/700.css';
import '@fontsource/atkinson-hyperlegible-next/800.css';
import 'bootstrap-icons/font/bootstrap-icons.css';
import 'react-toastify/dist/ReactToastify.css';   // avisos de "Listo" (antes del panel, así lo personalizamos)
import './estilos/panel.css';
import Aplicacion from './Aplicacion';

createRoot(document.getElementById('raiz')!).render(
  <StrictMode>
    <Aplicacion />
  </StrictMode>,
);
