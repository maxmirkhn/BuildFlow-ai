import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // 5173 is used by another project, so BuildFlow runs on 5180.
    // strictPort: fail loudly instead of silently jumping to a random port.
    port: 5180,
    strictPort: true,
    // Any request starting with /api is forwarded to the Express server.
    // The browser only talks to 5180, so cookies work without CORS issues.
    proxy: {
      '/api': 'http://localhost:5000',
    },
  },
})
