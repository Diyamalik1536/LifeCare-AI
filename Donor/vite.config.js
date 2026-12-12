import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ command }) => ({
  plugins: [react()],

  base: command === 'build' ? '/donor/' : '/',

  server: {
    host: true,
    port: 5176,
    strictPort: true,
    open: true,
  },
}))