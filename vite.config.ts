import { createHash } from 'node:crypto'
import { readdirSync, readFileSync } from 'node:fs'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

/** Menulis sw.js dari src/sw/sw.js, lengkap dengan daftar berkas hasil build. */
function pekerjaLuring(): Plugin {
  return {
    name: 'pekerja-luring',
    apply: 'build',
    generateBundle: {
      order: 'post',
      handler(_, hasil) {
        // Gambar pratinjau hanya diambil aplikasi chat, bukan pengguna.
        const umum = readdirSync('public').filter((n) => n !== 'pratinjau.jpg')
        // Huruf yang tidak dipakai bahasa Indonesia tetap ada, tapi tidak disimpan di awal.
        const jarang = /-(cyrillic|cyrillic-ext|vietnamese)-/
        const nama = Object.keys(hasil).filter((n) => n !== 'index.html')
        const struk = nama.filter((n) => /\.(onnx|wasm)$|struk\.worker/.test(n))
        const berkas = ['./', ...umum, ...nama.filter((n) => !struk.includes(n) && !jarang.test(n))]

        // Nama di assets/ sudah memuat hash isinya. index.html dan isi public/ tidak, jadi dihitung di sini.
        const html = hasil['index.html']
        const hash = createHash('sha256').update(JSON.stringify([berkas, struk]))
        if (html?.type === 'asset') hash.update(html.source)
        for (const n of umum) hash.update(readFileSync(`public/${n}`))

        this.emitFile({
          type: 'asset',
          fileName: 'sw.js',
          source: readFileSync('src/sw/sw.js', 'utf8')
            .replace("'talangin-__VERSI__'", `'talangin-${hash.digest('hex').slice(0, 12)}'`)
            .replace('= __BERKAS__', `= ${JSON.stringify(berkas)}`)
            .replace('= __BERKAS_STRUK__', `= ${JSON.stringify(struk)}`),
        })
      },
    },
  }
}

/**
 * WhatsApp hanya menampilkan gambar pratinjau yang alamatnya lengkap. Di Vercel alamatnya terisi
 * sendiri; di tempat lain, isi variabel SITUS waktu build, misalnya https://contoh.com.
 */
function alamatPratinjau(): Plugin {
  const { SITUS, VERCEL_PROJECT_PRODUCTION_URL: vercel } = process.env
  const situs = SITUS ?? (vercel ? `https://${vercel}` : '')
  return {
    name: 'alamat-pratinjau',
    transformIndexHtml: (html) => html.replace('__SITUS__/pratinjau', `${situs.replace(/\/$/, '')}/pratinjau`),
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), alamatPratinjau(), pekerjaLuring()],
  // Pembaca struk hanya butuh versi WASM, jauh lebih kecil daripada versi lengkap dengan WebGPU.
  resolve: { alias: [{ find: /^onnxruntime-web$/, replacement: 'onnxruntime-web/wasm' }] },
  optimizeDeps: { exclude: ['onnxruntime-web', 'ppu-paddle-ocr'] },
  worker: { format: 'es' },
})
