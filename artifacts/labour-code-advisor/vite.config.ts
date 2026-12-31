import path from 'path';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';

// Settings come from the root .env file.
try {
  process.loadEnvFile(path.resolve(import.meta.dirname, '../../.env'));
} catch {
  /* no .env file */
}

const port = Number(process.env.PORT || process.env.WEB_PORT || 5173);
const basePath = process.env.BASE_PATH || '/';
// Vite forwards /api to the API server.
const proxy = { '/api': `http://localhost:${process.env.API_PORT || 8080}` };

export default defineConfig({
  base: basePath,
  plugins: [react(), tailwindcss({ optimize: false })],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, 'src'),
      '@assets': path.resolve(
        import.meta.dirname,
        '..',
        '..',
        'attached_assets',
      ),
    },
    dedupe: ['react', 'react-dom'],
  },
  root: path.resolve(import.meta.dirname),
  build: {
    outDir: path.resolve(import.meta.dirname, 'dist/public'),
    emptyOutDir: true,
  },
  server: {
    port,
    strictPort: true,
    host: '0.0.0.0',
    allowedHosts: true,
    proxy,
    fs: {
      strict: true,
    },
  },
  preview: {
    port,
    proxy,
    host: '0.0.0.0',
    allowedHosts: true,
  },
});
