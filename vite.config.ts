import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath } from 'node:url'

const entry = (path: string) => fileURLToPath(new URL(path, import.meta.url))

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    rollupOptions: {
      input: {
        corporate: entry('./index.html'),
        socialPublisher: entry('./social-publisher/index.html'),
        socialPublisherApply: entry('./social-publisher/apply/index.html'),
        socialPublisherLogin: entry('./social-publisher/login/index.html'),
        socialPublisherWorkspace: entry('./social-publisher/workspace/index.html'),
        socialPublisherAdmin: entry('./social-publisher/admin/index.html'),
      },
    },
  },
})
