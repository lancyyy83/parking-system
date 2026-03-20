import path from "path"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"
import tailwindcss from "@tailwindcss/vite" 

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  server: {
    host: '0.0.0.0', // <--- This lets you see the site from your laptop browser
    port: 5176,      // Make sure this port is open in your VM/Cloud firewall
    proxy: {
      "/api": {
        // Change 'localhost' to '127.0.0.1' or the VM's internal IP
        target: "http://127.0.0.1:5006", 
        changeOrigin: true,
      },
    },
  },
})