import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
// Dev: the browser talks only to this server; /api and /uploads are forwarded to the backend (no CORS setup needed).
const backend = process.env.BACKEND_URL ?? 'http://localhost:4000'
export default defineConfig({
  plugins: [react()],
  server: { port: 5173, strictPort: true, proxy: { '/api': backend, '/uploads': backend } },
  preview: { port: 5173, proxy: { '/api': backend, '/uploads': backend } },
})
