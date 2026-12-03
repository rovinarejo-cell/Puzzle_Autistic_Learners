import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
// @ts-expect-error The native Node API module is loaded by Vite on the server.
import { createAccountsApi } from './server/accounts.mjs'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    {
      name: 'puzzle-grove-accounts',
      configureServer(server) {
        server.middlewares.use(createAccountsApi())
      },
      configurePreviewServer(server) {
        server.middlewares.use(createAccountsApi())
      },
    },
  ],
})
