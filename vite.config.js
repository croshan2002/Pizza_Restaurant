import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'node:path'

export default defineConfig(({ isSsrBuild }) => ({
  plugins: [react()],
  // two pages: the scroll story is the home page (/), the pizza site is /order/
  build: isSsrBuild
    ? {}
    : {
        rollupOptions: {
          input: {
            story: resolve(import.meta.dirname, 'index.html'),
            order: resolve(import.meta.dirname, 'order/index.html'),
          },
        },
      },
}))
