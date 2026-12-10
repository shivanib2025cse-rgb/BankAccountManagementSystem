import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Builds the MagicBento widget into ../web/bento so the Java server can serve it directly.
export default defineConfig({
  plugins: [react()],
  build: {
    outDir: '../web/bento',
    emptyOutDir: true,
    rollupOptions: {
      input: 'src/main.jsx',
      output: {
        entryFileNames: 'bento.js',
        assetFileNames: 'bento[extname]'
      }
    }
  }
});
