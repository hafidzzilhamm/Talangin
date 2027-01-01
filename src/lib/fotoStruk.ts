import { bacaStruk, susunBaris, type IsiStruk } from './struk'
import type { PesanWorker, Temuan } from './struk.worker'

export type SebabGagal = 'foto' | 'unduh' | 'baca' | 'kosong'

export type Kemajuan =
  /** Menyiapkan pembacanya. `bagian` dari 0 sampai 1. */
  | { tahap: 'siap'; bagian: number }
  /** Membaca fotonya. `terbaca` adalah jumlah tulisan yang sudah selesai. */
  | { tahap: 'baca'; temuan: Temuan; terbaca: number }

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
  { onMaju, batal }: { onMaju: (kemajuan: Kemajuan) => void; batal: AbortSignal },
): Promise<IsiStruk> {
  return new Promise<IsiStruk>((selesai, gagal) => {
    const worker = new Worker(new URL('./struk.worker.ts', import.meta.url), { type: 'module' })
    let temuan: Temuan | null = null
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
      if (data.jenis === 'unduh') return onMaju({ tahap: 'siap', bagian: data.bagian })
      if (data.jenis === 'temuan') {
        temuan = data.temuan
        return onMaju({ tahap: 'baca', temuan, terbaca: 0 })
      }
      if (data.jenis === 'terbaca') {
        if (temuan) onMaju({ tahap: 'baca', temuan, terbaca: Math.min(data.jumlah, temuan.kotak.length) })
        return
      }
      tutup()
      if (data.jenis === 'gagal') return gagal(new GagalBaca(data.sebab))
      const isi = bacaStruk(susunBaris(data.tulisan))
      if (isi.item.length === 0) gagal(new GagalBaca('kosong'))
      else selesai(isi)
    }
    worker.postMessage(foto)
  })
}
