import { useEffect, useRef, useState } from 'react'
import { bacaFotoStruk, GagalBaca, type Kemajuan, type SebabGagal } from '../lib/fotoStruk'
import type { IsiStruk } from '../lib/struk'
import { Pesan } from './Pesan'
import { PindaiStruk } from './PindaiStruk'

/** Jeda setelah selesai, supaya stabilonya sempat kelihatan penuh. */
const JEDA_SELESAI = 450

interface Proses {
  foto: Blob
  kemajuan: Kemajuan
  selesai: boolean
}

const PESAN_GAGAL: Record<SebabGagal, string> = {
  foto: 'Fotonya nggak bisa dibuka. Coba pakai foto lain.',
  unduh: 'Pembaca struknya gagal dimuat. Cek internetmu, lalu coba lagi.',
  baca: 'Struknya gagal dibaca. Coba foto lagi, atau isi manual.',
  kosong: 'Belum ada item yang kebaca. Foto lagi dari atas, terang, dan struknya memenuhi layar.',
}

const GARIS = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2.2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const

export function FotoStruk({ onTerbaca }: { onTerbaca: (isi: IsiStruk) => void }) {
  const [proses, setProses] = useState<Proses | null>(null)
  const [gagal, setGagal] = useState<SebabGagal | null>(null)
  const input = useRef<HTMLInputElement>(null)
  const pembatal = useRef<AbortController | null>(null)

  useEffect(() => () => pembatal.current?.abort(), [])

  // Tanpa capture, Android versi baru langsung membuka galeri dan tidak menawarkan kamera.
  const ambil = (dariKamera: boolean) => {
    const el = input.current
    if (!el) return
    if (dariKamera) el.setAttribute('capture', 'environment')
    else el.removeAttribute('capture')
    el.click()
  }

  const baca = async (foto: File) => {
    const batal = new AbortController()
    pembatal.current = batal
    setGagal(null)
    setProses({ foto, kemajuan: { tahap: 'siap', bagian: 0 }, selesai: false })
    try {
      const isi = await bacaFotoStruk(foto, {
        onMaju: (kemajuan) => setProses({ foto, kemajuan, selesai: false }),
        batal: batal.signal,
      })
      setProses((p) => p && { ...p, selesai: true })
      await new Promise((lanjut) => setTimeout(lanjut, JEDA_SELESAI))
      batal.signal.throwIfAborted()
      setProses(null)
      onTerbaca(isi)
    } catch (galat) {
      setProses(null)
      if (!batal.signal.aborted) setGagal(galat instanceof GagalBaca ? galat.sebab : 'baca')
    }
  }

  return (
    <div>
      <input
        ref={input}
        hidden
        type="file"
        accept="image/*"
        aria-label="Foto struk"
        onChange={(e) => {
          const foto = e.target.files?.[0]
          e.target.value = ''
          if (foto) void baca(foto)
        }}
      />
      {proses ? (
        <PindaiStruk {...proses} onBatal={() => pembatal.current?.abort()} />
      ) : (
        <div className="flex flex-wrap gap-2.5">
          <button type="button" className="tombol tombol-kedua grow gap-2 px-4 pointer-fine:grow-0" onClick={() => ambil(true)}>
            <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" {...GARIS}>
              <path d="M3 8.5A1.5 1.5 0 0 1 4.5 7H7.5L9 4.5h6L16.5 7h3A1.5 1.5 0 0 1 21 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17.5z" />
              <circle cx="12" cy="12.7" r="3.4" />
            </svg>
            Foto struk
          </button>
          {/* Di komputer kedua tombol sama-sama membuka pemilih file, jadi cukup satu. */}
          <button
            type="button"
            className="tombol tombol-kedua grow gap-2 px-4 pointer-fine:hidden"
            onClick={() => ambil(false)}
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" {...GARIS}>
              <rect x="3.5" y="4.5" width="17" height="15" rx="2.5" />
              <path d="M4 16.5l4.5-4.5 3.5 3.5 3-3 5 4.5" />
              <circle cx="15.3" cy="8.9" r="1.1" />
            </svg>
            Dari galeri
          </button>
        </div>
      )}
      <Pesan>{gagal ? PESAN_GAGAL[gagal] : null}</Pesan>
    </div>
  )
}
