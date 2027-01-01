import { useEffect, useState, type ReactNode } from 'react'
import { buatGambar, namaBerkas } from '../lib/gambarTagihan'
import type { Orang, Tagihan } from '../types'
import { Dialog } from './Dialog'
import { Pesan } from './Pesan'

const PESAN_GAGAL = {
  buat: 'Gambarnya gagal dibuat. Tutup, lalu coba lagi.',
  bagi: 'Belum bisa dibagikan dari sini. Simpan gambarnya, lalu kirim dari galeri.',
}

interface Props {
  tagihan: Tagihan
  pembayar: Orang
  rincian: boolean
  /** Pilihan rincian, sama dengan yang di halaman hasil. */
  children: ReactNode
  onTutup: () => void
}

interface Hasil {
  berkas: File
  url: string
}

export function DialogGambar({ tagihan, pembayar, rincian, children, onTutup }: Props) {
  const [hasil, setHasil] = useState<Hasil | null>(null)
  const [gagal, setGagal] = useState<keyof typeof PESAN_GAGAL | null>(null)

  useEffect(() => {
    let batal = false
    let url = ''
    buatGambar(tagihan, pembayar, rincian).then(
      (gambar) => {
        if (batal) return
        url = URL.createObjectURL(gambar)
        setHasil({ berkas: new File([gambar], namaBerkas(tagihan), { type: 'image/png' }), url })
      },
      () => {
        if (!batal) setGagal('buat')
      },
    )
    return () => {
      batal = true
      URL.revokeObjectURL(url)
    }
  }, [tagihan, pembayar, rincian])

  const bisaBagi = hasil !== null && navigator.canShare?.({ files: [hasil.berkas] })

  const bagikan = async () => {
    if (!hasil) return
    setGagal(null)
    try {
      await navigator.share({ files: [hasil.berkas] })
    } catch (galat) {
      // AbortError: pengguna menutup menu bagikannya sendiri.
      if (!(galat instanceof DOMException && galat.name === 'AbortError')) setGagal('bagi')
    }
  }

  return (
    <Dialog judul="Gambar tagihan" onTutup={onTutup}>
      <div className="mt-3 grid h-[48dvh] place-items-center overflow-y-auto overscroll-contain nampan rounded-[1.5rem] p-3">
        {hasil ? (
          <img
            src={hasil.url}
            alt={`Tagihan ${tagihan.tempat.trim() || 'patungan makan'}, transfer ke ${pembayar.nama}`}
            className="w-full max-w-72 rounded-[1.125rem]"
          />
        ) : (
          <p className="text-redup">{gagal === 'buat' ? '' : 'Bikin gambarnya…'}</p>
        )}
      </div>
      <div className="mt-2">{children}</div>
      {hasil ? (
        <div className="mt-2 flex gap-2.5">
          {bisaBagi ? (
            <button type="button" className="tombol tombol-utama flex-1" onClick={bagikan}>
              Bagikan
            </button>
          ) : null}
          <a
            href={hasil.url}
            download={hasil.berkas.name}
            className={`tombol flex-1 ${bisaBagi ? 'tombol-kedua' : 'tombol-utama'}`}
          >
            Simpan
          </a>
        </div>
      ) : null}
      <Pesan>{gagal ? PESAN_GAGAL[gagal] : null}</Pesan>
      <div className="mt-2 flex items-center justify-between gap-3">
        <p className="text-sm text-redup">Nggak tersimpan? Tekan lama gambarnya.</p>
        <button type="button" className="tombol-teks -mr-2" onClick={onTutup}>
          Tutup
        </button>
      </div>
    </Dialog>
  )
}
