import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'node:path'

export default defineConfig(({ isSsrBuild }) => ({
  plugins: [react()],
  // the client build has two pages: the site and the scroll story
  build: isSsrBuild
    ? {}
    : {
        rollupOptions: {
          input: {
            main: resolve(import.meta.dirname, 'index.html'),
            story: resolve(import.meta.dirname, 'story.html'),
          },
        },
      },
}))
