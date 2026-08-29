import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// En local (dev y builds de prueba) se usa la raíz '/'.
// En GitHub Pages se define BASE_PATH=/padel-app/ al compilar.
export default defineConfig(() => ({
  plugins: [react()],
  base: process.env.BASE_PATH ? process.env.BASE_PATH : '/',
}))
