import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (/node_modules[\\/](ethers|@noble|@scure)/.test(id)) return 'signing'
          if (id.includes('node_modules/gsap')) return 'motion'
        },
      },
    },
  },
})
