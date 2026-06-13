import { defineConfig } from 'vite';
import { resolve } from 'path';

export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        cazadorBurbujas: resolve(__dirname, 'projects/cazador-burbujas/index.html')
      }
    }
  }
});
