import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  optimizeDeps: {
    // Esto es lo que soluciona el "does not provide an export":
    // Forzamos a Vite a procesar estos archivos y convertirlos a formato compatible
    include: [
      'src/Protos/Transaction_pb.js',
      'src/Protos/Customer_pb.js',
      'src/Protos/Common_pb.js'
    ]
  },
  build: {
    commonjsOptions: {
      include: [/node_modules/, /src\/Protos/]
    }
  }
})