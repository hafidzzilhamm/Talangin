import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // Pembaca struk hanya butuh versi WASM, jauh lebih kecil daripada versi lengkap dengan WebGPU.
  resolve: { alias: [{ find: /^onnxruntime-web$/, replacement: 'onnxruntime-web/wasm' }] },
  optimizeDeps: { exclude: ['onnxruntime-web', 'ppu-paddle-ocr'] },
  worker: { format: 'es' },
})
