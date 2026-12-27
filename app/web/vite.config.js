import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// GitHub Pages hosts this repository under /daily-health-sf/.
// Other hosts (Vercel, local development) use the domain root.
export default defineConfig({
  plugins: [react()],
  base: process.env.GITHUB_PAGES === 'true' ? '/daily-health-sf/' : '/',
});
