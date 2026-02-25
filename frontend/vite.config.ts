import path from 'path';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { '@': path.resolve(__dirname, './src') },
  },
  server: {
    port: 5173,
    host: true,
    strictPort: true,
    proxy: {
      '/stream': { target: 'http://localhost:4242', changeOrigin: true },
      '/events': { target: 'http://localhost:4242', changeOrigin: true },
      '/api':    { target: 'http://localhost:4242', changeOrigin: true },
    },
  },
  build: {
    outDir: '../public',
    emptyOutDir: true,
  },
});
