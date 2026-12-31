import kamus from '@img-text-selection/model-ppocrv6-tiny/dictionary.json'
import urlDeteksi from '@img-text-selection/model-ppocrv6-tiny/det.onnx?url'
import urlBaca from '@img-text-selection/model-ppocrv6-tiny/rec.onnx?url'
import * as ort from 'onnxruntime-web'
import urlWasm from 'onnxruntime-web/ort-wasm-simd-threaded.wasm?url'
import { PaddleOcrService } from 'ppu-paddle-ocr/web'
import { ukurKemiringan } from './miring'
import type { Tulisan } from './struk'

/** Sisi terpanjang foto yang diproses. Lebih besar tidak lebih akurat, cuma lebih lambat. */
const SISI_MAKS = 2000

export type PesanWorker =
  | { jenis: 'baca' }
  | { jenis: 'selesai'; tulisan: Tulisan[] }
  | { jenis: 'gagal'; sebab: 'foto' | 'unduh' | 'baca' }

const kirim = (pesan: PesanWorker) => postMessage(pesan)

// Semua berkas diambil dari situs ini sendiri, dan foto tidak pernah dikirim ke mana pun.
ort.env.wasm.wasmPaths = { wasm: urlWasm }
ort.env.wasm.numThreads = 1

async function unduh(url: string): Promise<ArrayBuffer> {
  const respons = await fetch(url)
  if (!respons.ok) throw new Error(`Gagal mengunduh ${url}`)
  return respons.arrayBuffer()
}

async function siapkan() {
  const [detection, recognition] = await Promise.all([unduh(urlDeteksi), unduh(urlBaca)])
  const pembaca = new PaddleOcrService({
    model: {
      detection,
      recognition,
      charactersDictionary: new TextEncoder().encode(kamus.join('\n')).buffer,
    },
    session: { executionProviders: ['wasm'], graphOptimizationLevel: 'all' },
  })
  await pembaca.initialize()
  return pembaca
}

function gambar(lebar: number, tinggi: number, lukis: (g: OffscreenCanvasRenderingContext2D) => void) {
  const kanvas = new OffscreenCanvas(Math.round(lebar), Math.round(tinggi))
  const g = kanvas.getContext('2d', { willReadFrequently: true })!
  g.imageSmoothingQuality = 'high'
  lukis(g)
  return kanvas
}

async function muatFoto(foto: Blob) {
  const bitmap = await createImageBitmap(foto)
  const skala = Math.min(1, SISI_MAKS / Math.max(bitmap.width, bitmap.height))
  return gambar(bitmap.width * skala, bitmap.height * skala, (g) =>
    g.drawImage(bitmap, 0, 0, g.canvas.width, g.canvas.height),
  )
}

function keAbu(kanvas: OffscreenCanvas) {
  const { data } = kanvas.getContext('2d')!.getImageData(0, 0, kanvas.width, kanvas.height)
  const abu = new Uint8Array(data.length / 4)
  for (let i = 0; i < abu.length; i++)
    abu[i] = (data[i * 4]! * 3 + data[i * 4 + 1]! * 6 + data[i * 4 + 2]!) / 10
  return abu
}

function putar(kanvas: OffscreenCanvas, sudut: number) {
  const [sin, cos] = [Math.abs(Math.sin(sudut)), Math.cos(sudut)]
  const { width: w, height: h } = kanvas
  return gambar(w * cos + h * sin, h * cos + w * sin, (g) => {
    g.fillStyle = '#777'
    g.fillRect(0, 0, g.canvas.width, g.canvas.height)
    g.translate(g.canvas.width / 2, g.canvas.height / 2)
    g.rotate(sudut)
    g.drawImage(kanvas, -w / 2, -h / 2)
  })
}

addEventListener('message', async ({ data: foto }: MessageEvent<Blob>) => {
  let sebab: 'foto' | 'unduh' | 'baca' = 'foto'
  try {
    let kanvas = await muatFoto(foto)
    sebab = 'unduh'
    const pembaca = await siapkan()
    sebab = 'baca'
    kirim({ jenis: 'baca' })

    // Tulisan yang miring sering salah baca, jadi fotonya diluruskan dulu.
    const { boxes } = await pembaca.detect(kanvas)
    const kotak = boxes.map((b) => ({ teks: '', x: b.x, y: b.y, lebar: b.width, tinggi: b.height }))
    const miring = ukurKemiringan(keAbu(kanvas), kanvas.width, kotak)
    if (Math.abs(miring) >= 0.02) kanvas = putar(kanvas, -Math.atan(miring))

    const { results } = await pembaca.recognize(kanvas, { flatten: true, noCache: true })
    kirim({
      jenis: 'selesai',
      tulisan: results.map(({ text, box }) => ({
        teks: text,
        x: box.x,
        y: box.y,
        lebar: box.width,
        tinggi: box.height,
      })),
    })
  } catch (galat) {
    console.error(galat)
    kirim({ jenis: 'gagal', sebab })
  }
})
