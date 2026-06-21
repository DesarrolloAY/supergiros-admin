import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  optimizeDeps: {
    include: [
      "src/Protos/Transaction_pb.js",
      "src/Protos/Customer_pb.js",
      "src/Protos/Common_pb.js"
    ]
  },
  build: {
    commonjsOptions: {
      include: [/node_modules/, /src\/Protos/]
    }
  }
})