import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // IMPORTANT: change this to the name of your GitHub repository
  base: '/freelance-sim/', // <--- CHANGE THIS TO YOUR REPO NAME
})
