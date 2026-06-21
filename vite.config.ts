import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    host: true,   // expõe na rede local (0.0.0.0) para acesso pelo celular
    port: 5174,
    proxy: {
      // Proxy para evitar CORS na chamada à API da Anthropic
      '/api/anthropic': {
        target: 'https://api.anthropic.com',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/anthropic/, ''),
      },
    },
  },
});
