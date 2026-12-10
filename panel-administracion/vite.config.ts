import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// El panel va en /administracion. En desarrollo /api se manda al servidor (puerto 3000)
export default defineConfig({
  plugins: [react()],
  base: '/administracion/',
  server: {
    port: 5174,
    // api y fotos de los médicos
    proxy: { '/api': 'http://localhost:3000', '/img': 'http://localhost:3000' },
  },
});
