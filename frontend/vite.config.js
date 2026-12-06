import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // Lets the dev server be opened through a Cloudflare quick tunnel
    // (used to test Paddle checkout and webhooks).
    allowedHosts: ['.trycloudflare.com'],
    // Same-origin API: with VITE_API_URL=/api/v1 the browser only talks to the
    // page's own address, so the httpOnly login cookie stays first-party
    // (it would be dropped between two different tunnel hostnames).
    proxy: {
      '/api': { target: 'http://localhost:5000' },
    },
  },
})
