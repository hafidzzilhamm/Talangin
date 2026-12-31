import { bacaStruk, susunBaris, type IsiStruk } from './struk'
import type { PesanWorker } from './struk.worker'

export type SebabGagal = 'foto' | 'unduh' | 'baca' | 'kosong'

export class GagalBaca extends Error {
  readonly sebab: SebabGagal
  constructor(sebab: SebabGagal) {
    super(`Gagal membaca struk: ${sebab}`)
    this.sebab = sebab
  }
}

/**
 * Membaca foto struk di perangkat pengguna. Worker-nya dibuat per foto lalu dimatikan, supaya
 * memorinya langsung bebas; berkas modelnya tetap tersimpan di cache browser.
 */
export function bacaFotoStruk(
  foto: Blob,
  { onMulaiBaca, batal }: { onMulaiBaca: () => void; batal: AbortSignal },
): Promise<IsiStruk> {
  return new Promise<IsiStruk>((selesai, gagal) => {
    const worker = new Worker(new URL('./struk.worker.ts', import.meta.url), { type: 'module' })
    const tutup = () => worker.terminate()

    batal.addEventListener('abort', () => {
      tutup()
      gagal(batal.reason)
    })
    worker.onerror = () => {
      tutup()
      gagal(new GagalBaca('unduh'))
    }
    worker.onmessage = ({ data }: MessageEvent<PesanWorker>) => {
      if (data.jenis === 'baca') return onMulaiBaca()
      tutup()
      if (data.jenis === 'gagal') return gagal(new GagalBaca(data.sebab))
      const isi = bacaStruk(susunBaris(data.tulisan))
      if (isi.item.length === 0) gagal(new GagalBaca('kosong'))
      else selesai(isi)
    }
    worker.postMessage(foto)
  })
}
