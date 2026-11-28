import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  root: import.meta.dirname,
  test: {
    root: import.meta.dirname,
    globals: true,
    environment: 'jsdom',
    setupFiles: [path.resolve(import.meta.dirname, 'src/test/setup.js')],
    include: ['src/**/*.{test,spec}.{js,jsx}'],
    cache: false,
  },
});
