import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// El panel se publica en /administracion (lo sirve el servidor una vez compilado).
// En desarrollo (npm run dev) los pedidos a /api se reenvían al servidor en el puerto 3000.
export default defineConfig({
  plugins: [react()],
  base: '/administracion/',
  server: {
    port: 5174,
    // /api: el servidor. /img: las fotos de los médicos (las sirve el servidor)
    proxy: { '/api': 'http://localhost:3000', '/img': 'http://localhost:3000' },
  },
});
