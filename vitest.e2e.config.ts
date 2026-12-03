import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./tests/e2e/setup.ts'],
    include: ['tests/e2e/**/*.e2e.{ts,tsx}'],
    testTimeout: 15000,
    hookTimeout: 15000,
  },
});
