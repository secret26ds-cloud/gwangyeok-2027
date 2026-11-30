import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// GitHub Pages 배포 경로(https://secret26ds-cloud.github.io/gwangyeok-2027/)에 맞춘 base.
// 로컬 확인은 `npm run preview` → http://localhost:4173/gwangyeok-2027/
export default defineConfig({
  base: '/gwangyeok-2027/',
  plugins: [react()],
  build: {
    outDir: 'dist',
    sourcemap: false,
    chunkSizeWarningLimit: 1200,
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts', 'src/**/*.test.tsx'],
    environmentMatchGlobs: [['src/__tests__/**', 'jsdom']],
  },
});
