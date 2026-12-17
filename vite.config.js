import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// base './' so the build works on GitHub Pages under /nr-management/
export default defineConfig({
  base: './',
  plugins: [react()],
})
