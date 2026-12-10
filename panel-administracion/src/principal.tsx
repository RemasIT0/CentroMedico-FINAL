// Arranque del panel
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/atkinson-hyperlegible-next/400.css';
import '@fontsource/atkinson-hyperlegible-next/500.css';
import '@fontsource/atkinson-hyperlegible-next/700.css';
import '@fontsource/atkinson-hyperlegible-next/800.css';
import 'bootstrap-icons/font/bootstrap-icons.css';
import 'react-toastify/dist/ReactToastify.css';   // va antes que panel.css para poder pisarlo
import './estilos/panel.css';
import Aplicacion from './Aplicacion';

createRoot(document.getElementById('raiz')!).render(
  <StrictMode>
    <Aplicacion />
  </StrictMode>,
);
