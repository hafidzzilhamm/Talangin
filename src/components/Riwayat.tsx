import { useEffect, useRef } from 'react'
import { formatRupiah, formatWaktu } from '../lib/format'
import { hitungTotal } from '../lib/hitung'
import { statusTagihan } from '../lib/riwayat'
import { biayaValid } from '../lib/validasi'
import type { Tagihan } from '../types'

function KeteranganStatus({ tagihan }: { tagihan: Tagihan }) {
  const status = statusTagihan(tagihan)
  if (status.jenis === 'draf') return <>Belum selesai diisi</>
  if (status.jenis === 'lunas') return <>Lunas</>
  return (
    <span className="rounded-md bg-awas px-1.5 py-0.5 text-di-awas">
      {status.dari - status.lunas} dari {status.dari} orang belum transfer
    </span>
  )
}

interface Props {
  riwayat: Tagihan[]
  onBuka: (tagihan: Tagihan) => void
  onHapus: (tagihan: Tagihan) => void
}

export function Riwayat({ riwayat, onBuka, onHapus }: Props) {
  const judul = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    window.scrollTo(0, 0)
    judul.current?.focus({ preventScroll: true })
  }, [])

  return (
    <main className="mx-auto max-w-2xl tepi pt-[calc(env(safe-area-inset-top)+0.75rem)] pb-12">
      <a href="#isi" className="tombol-teks -ml-2">
        Kembali ke tagihan
      </a>
      <h1 ref={judul} tabIndex={-1} className="mt-3 mb-4 text-[2rem] leading-none outline-none">
        Riwayat
      </h1>

      {riwayat.length === 0 ? (
        <p className="text-redup">Belum ada tagihan. Yang udah kamu isi itemnya bakal muncul di sini.</p>
      ) : (
        <ul>
          {riwayat.map((t) => {
            const siapa = t.orang.map((o) => o.nama).join(', ') || 'Belum ada orangnya'
            const judulTagihan = t.tempat.trim() || siapa
            return (
              <li key={t.waktu} className="kartu mt-4 rounded-[1.875rem] pt-3 pb-2">
                <a
                  href={statusTagihan(t).jenis === 'draf' ? '#isi' : '#hasil'}
                  onClick={() => onBuka(t)}
                  className="-mx-2 block rounded-2xl px-2 py-1 hover:bg-lekuk"
                >
                  <span className="flex items-start justify-between gap-4">
                    <span translate="no" className="line-clamp-2 min-w-0 font-bold break-words">
                      {judulTagihan}
                    </span>
                    <span className="shrink-0 font-judul text-lg leading-snug">
                      {biayaValid(t) ? formatRupiah(hitungTotal(t).total) : null}
                    </span>
                  </span>
                  {judulTagihan === siapa ? null : (
                    <span translate="no" className="mt-0.5 line-clamp-1 text-sm break-all">
                      {siapa}
                    </span>
                  )}
                  <span className="mt-0.5 line-clamp-1 text-sm break-all text-redup">
                    {t.item.map((i) => i.nama).join(', ')}
                  </span>
                </a>
                <div className="flex items-center justify-between gap-4">
                  <p className="min-w-0 text-sm text-redup">
                    <time dateTime={new Date(t.waktu).toISOString()}>{formatWaktu(t.waktu)}</time>
                    <span className="mt-1 block font-semibold">
                      <KeteranganStatus tagihan={t} />
                    </span>
                  </p>
                  <button
                    type="button"
                    aria-label={`Hapus tagihan ${judulTagihan}, ${formatWaktu(t.waktu)}`}
                    className="tombol-teks -mr-2 text-sm"
                    onClick={() => onHapus(t)}
                  >
                    Hapus
                  </button>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </main>
  )
}
