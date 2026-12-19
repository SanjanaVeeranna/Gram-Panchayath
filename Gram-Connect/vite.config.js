import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Dev server is started through server.js (SSR + /api proxy), not `vite` directly.
export default defineConfig({ plugins: [react()] });
