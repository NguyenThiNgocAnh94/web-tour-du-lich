import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { createAdminApiMiddleware } from './server/adminApiMiddleware.ts'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    {
      name: 'admin-api-auth-middleware',
      configureServer(server) {
        server.middlewares.use(createAdminApiMiddleware())
      },
      configurePreviewServer(server) {
        server.middlewares.use(createAdminApiMiddleware())
      },
    },
  ],
})
