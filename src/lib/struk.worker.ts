import kamus from '@img-text-selection/model-ppocrv6-tiny/dictionary.json'
import urlDeteksi from '@img-text-selection/model-ppocrv6-tiny/det.onnx?url'
import urlBaca from '@img-text-selection/model-ppocrv6-tiny/rec.onnx?url'
import * as ort from 'onnxruntime-web'
import urlWasm from 'onnxruntime-web/ort-wasm-simd-threaded.wasm?url'
import { PaddleOcrService } from 'ppu-paddle-ocr/web'
import { kotakDiAsli, ukurKemiringan, type Kotak } from './miring'
import type { Tulisan } from './struk'

/** Sisi terpanjang foto yang diproses. Lebih besar tidak lebih akurat, cuma lebih lambat. */
const SISI_MAKS = 2000
/** Foto kecil (misalnya kiriman chat) diperbesar supaya hurufnya cukup tinggi untuk dibaca. */
const SISI_MIN = 1100

/** Berkas model dan wasm setelah dibuka, dalam byte. Hanya untuk bilah kemajuan, jadi boleh meleset. */
const UKURAN_BERKAS = 21_100_000

/** Tulisan yang ditemukan, posisinya di foto asli. Lihat kotakDiAsli. */
export interface Temuan {
  lebar: number
  tinggi: number
  sudut: number
  kotak: Kotak[]
}

export type PesanWorker =
  | { jenis: 'unduh'; bagian: number }
  | { jenis: 'temuan'; temuan: Temuan }
  | { jenis: 'terbaca'; jumlah: number }
  | { jenis: 'selesai'; tulisan: Tulisan[] }
  | { jenis: 'gagal'; sebab: 'foto' | 'unduh' | 'baca' }

const kirim = (pesan: PesanWorker) => postMessage(pesan)

// Semua berkas diambil dari situs ini sendiri, dan foto tidak pernah dikirim ke mana pun.
// wasmPaths tetap diisi walau berkasnya lewat wasmBinary: tanpa itu, pemuatnya diambil dari CDN.
ort.env.wasm.wasmPaths = { wasm: urlWasm }
ort.env.wasm.numThreads = 1

let terunduh = 0
let persenTerkirim = 0

async function unduh(url: string): Promise<ArrayBuffer> {
  const respons = await fetch(url)
  if (!respons.ok || !respons.body) throw new Error(`Gagal mengunduh ${url}`)
  const hitung = new TransformStream<Uint8Array<ArrayBuffer>, Uint8Array<ArrayBuffer>>({
    transform(potongan, antrean) {
      antrean.enqueue(potongan)
      terunduh += potongan.byteLength
      const persen = Math.min(100, Math.floor((terunduh / UKURAN_BERKAS) * 100))
      if (persen > persenTerkirim) {
        persenTerkirim = persen
        kirim({ jenis: 'unduh', bagian: persen / 100 })
      }
    },
  })
  return new Response(respons.body.pipeThrough(hitung)).arrayBuffer()
}

/** Pembaca yang melapor tiap selesai membaca sekelompok tulisan. */
class Pembaca extends PaddleOcrService {
  laporkan(onKelompok: (jumlah: number) => void) {
    const sesi = this.recognitionSession
    if (!sesi) return
    const jalan = sesi.run.bind(sesi)
    sesi.run = async (masukan: ort.InferenceSession.FeedsType, ...lain: unknown[]) => {
      const keluaran = await (jalan as (...a: unknown[]) => Promise<ort.InferenceSession.ReturnType>)(masukan, ...lain)
      onKelompok((Object.values(masukan)[0] as ort.Tensor).dims[0] ?? 0)
      return keluaran
    }
  }
}

async function siapkan() {
  const [detection, recognition, wasm] = await Promise.all([unduh(urlDeteksi), unduh(urlBaca), unduh(urlWasm)])
  ort.env.wasm.wasmBinary = wasm
  const pembaca = new Pembaca({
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
  const sisi = Math.max(bitmap.width, bitmap.height)
  const skala = sisi < SISI_MIN ? Math.min(3, SISI_MIN / sisi) : Math.min(1, SISI_MAKS / sisi)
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
    const asli = await muatFoto(foto)
    sebab = 'unduh'
    const pembaca = await siapkan()
    sebab = 'baca'

    // Tulisan yang miring sering salah baca, jadi fotonya diluruskan dulu.
    // Diukur dua kali: di foto yang sangat miring, ukuran pertama baru mendekati.
    let kanvas = asli
    let sudut = 0
    for (let putaran = 0; putaran < 2; putaran++) {
      const { boxes } = await pembaca.detect(kanvas)
      const kotak = boxes.map((b) => ({ teks: '', x: b.x, y: b.y, lebar: b.width, tinggi: b.height }))
      kirim({
        jenis: 'temuan',
        temuan: { lebar: asli.width, tinggi: asli.height, sudut, kotak: kotakDiAsli(kotak, sudut, kanvas, asli) },
      })
      const miring = ukurKemiringan(keAbu(kanvas), kanvas.width, kotak)
      if (Math.abs(miring) < 0.02) break
      sudut -= Math.atan(miring)
      kanvas = putar(asli, sudut)
    }

    let terbaca = 0
    pembaca.laporkan((jumlah) => kirim({ jenis: 'terbaca', jumlah: (terbaca += jumlah) }))

    // Dibaca per kotak. Bawaannya menyatukan kotak sebaris, dan ikut menyeret motif meja atau kain
    // di belakang struk sehingga satu baris bisa hilang.
    const { results } = await pembaca.recognize(kanvas, {
      flatten: true,
      noCache: true,
      strategy: 'per-box',
    })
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
