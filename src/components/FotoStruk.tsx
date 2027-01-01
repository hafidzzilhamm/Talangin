import { useEffect, useRef, useState } from 'react'
import { bacaFotoStruk, GagalBaca, type SebabGagal } from '../lib/fotoStruk'
import type { IsiStruk } from '../lib/struk'
import { Pesan } from './Pesan'

const PESAN_GAGAL: Record<SebabGagal, string> = {
  foto: 'Fotonya nggak bisa dibuka. Coba pakai foto lain.',
  unduh: 'Pembaca struknya gagal dimuat. Cek internetmu, lalu coba lagi.',
  baca: 'Struknya gagal dibaca. Coba foto lagi, atau isi manual.',
  kosong: 'Belum ada item yang kebaca. Foto lagi dari atas, terang, dan struknya memenuhi layar.',
}

export function FotoStruk({ onTerbaca }: { onTerbaca: (isi: IsiStruk) => void }) {
  const [tahap, setTahap] = useState<'diam' | 'siap' | 'baca'>('diam')
  const [gagal, setGagal] = useState<SebabGagal | null>(null)
  const input = useRef<HTMLInputElement>(null)
  const pembatal = useRef<AbortController | null>(null)

  useEffect(() => () => pembatal.current?.abort(), [])

  const baca = async (foto: File) => {
    const batal = new AbortController()
    pembatal.current = batal
    setGagal(null)
    setTahap('siap')
    try {
      const isi = await bacaFotoStruk(foto, { onMulaiBaca: () => setTahap('baca'), batal: batal.signal })
      setTahap('diam')
      onTerbaca(isi)
    } catch (galat) {
      setTahap('diam')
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
      {tahap === 'diam' ? (
        <button type="button" className="tombol tombol-kedua gap-2.5" onClick={() => input.current?.click()}>
          <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round">
            <path d="M3 8.5A1.5 1.5 0 0 1 4.5 7H7.5L9 4.5h6L16.5 7h3A1.5 1.5 0 0 1 21 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17.5z" />
            <circle cx="12" cy="12.7" r="3.4" />
          </svg>
          Foto struk
        </button>
      ) : null}
      <div aria-live="polite">
        {tahap !== 'diam' ? (
          <div className="flex min-h-12 items-center justify-between gap-4 nampan rounded-[1.25rem] py-2 pr-2 pl-4">
            <p className="font-semibold">
              {tahap === 'siap' ? 'Nyiapin pembaca struk…' : 'Lagi baca struknya…'}
              {tahap === 'siap' ? (
                <span className="block text-sm font-normal text-redup">
                  Pertama kali perlu unduh sekitar 10&nbsp;MB.
                </span>
              ) : null}
            </p>
            <button type="button" className="tombol-teks" onClick={() => pembatal.current?.abort()}>
              Batal
            </button>
          </div>
        ) : null}
      </div>
      <Pesan>{gagal ? PESAN_GAGAL[gagal] : null}</Pesan>
    </div>
  )
}
