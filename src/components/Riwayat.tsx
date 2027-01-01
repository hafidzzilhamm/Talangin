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
    <span className="rounded-md bg-awas px-1.5 py-0.5 text-di-awas inline-block">
      {status.dari - status.lunas} dari {status.dari} orang belum transfer
    </span>
  )
}

/** Piring kosong dengan garpu dan sendok. */
function MejaKosong() {
  return (
    <div aria-hidden="true" className="flex items-center gap-4">
      <svg viewBox="0 0 24 96" className="logo h-24 fill-(--sobekan)">
        <path d="M2 4a2.5 2.5 0 0 1 5 0v17h2.5V4a2.5 2.5 0 0 1 5 0v17H17V4a2.5 2.5 0 0 1 5 0v22c0 6-2.5 9-6 10.5V90a4 4 0 0 1-8 0V36.5C4.5 35 2 32 2 26z" />
      </svg>
      <div className="grid size-32 place-items-center rounded-full bg-lapis shadow-timbul">
        <div className="size-22 rounded-full bg-lekuk shadow-cekung" />
      </div>
      <svg viewBox="0 0 24 96" className="logo h-24 fill-(--sobekan)">
        <path d="M12 1.5c6 0 10 6.5 10 15 0 8-2.5 13-6 15.5V90a4 4 0 0 1-8 0V32c-3.5-2.5-6-7.5-6-15.5 0-8.5 4-15 10-15z" />
      </svg>
    </div>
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
      <header className="kartu flex items-center gap-3.5 rounded-[1.875rem] py-3 pl-3">
        <a
          href="#isi"
          aria-label="Kembali ke tagihan"
          className="grid size-11 shrink-0 place-items-center rounded-full bg-lapis text-aksen-kuat shadow-timbul-kecil active:scale-95 active:shadow-cekung"
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
            <path d="M14.5 5.5L8 12l6.5 6.5" />
          </svg>
        </a>
        <h1 ref={judul} tabIndex={-1} className="text-[1.75rem] leading-none outline-none">
          Riwayat
        </h1>
      </header>

      {riwayat.length === 0 ? (
        <section className="kartu mt-4 flex flex-col items-center py-10 text-center">
          <MejaKosong />
          <h2 className="mt-6 text-2xl leading-tight">Belum ada tagihan</h2>
          <p className="mt-1 max-w-[17rem] text-redup">Yang udah kamu isi itemnya bakal tersimpan di sini.</p>
          <a href="#isi" className="tombol tombol-utama mt-5">
            Isi tagihan
          </a>
        </section>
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
