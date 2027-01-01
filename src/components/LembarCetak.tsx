import { formatAngka, formatRupiah, formatWaktu } from '../lib/format'
import { hitungTotal, type BagianOrang } from '../lib/hitung'
import { keteranganOrang, rincianOrang } from '../lib/ringkasan'
import type { Orang, Tagihan } from '../types'
import { Logo } from './Logo'

interface Props {
  tagihan: Tagihan
  pembayar: Orang
  bagian: BagianOrang[]
  rincian: boolean
}

/** Hanya muncul di kertas atau PDF. Dengan rincian, isinya mengalir jadi beberapa kolom kalau kertasnya lebar. */
export function LembarCetak({ tagihan, pembayar, bagian, rincian }: Props) {
  const tempat = tagihan.tempat.trim()
  const rekening = pembayar.rekening.trim()
  return (
    <article
      className={`mx-auto hidden text-[10pt] leading-snug text-black tabular-nums print:block ${rincian ? '' : 'max-w-[95mm]'}`}
    >
      <header className="text-center">
        <p translate="no" className="flex items-center justify-center gap-1.5 font-judul text-[13pt]">
          <Logo className="size-6" />
          Talangin
        </p>
        <h1 className="mt-3 text-[19pt] leading-tight break-words">{tempat || 'Patungan makan'}</h1>
        {tagihan.waktu > 0 ? <p className="mt-1">{formatWaktu(tagihan.waktu)}</p> : null}
      </header>

      <p className="mt-4 flex items-baseline justify-between gap-4 border-y-2 border-dashed border-black py-2 font-bold">
        Total tagihan
        <span className="font-judul text-[15pt] font-normal">{formatRupiah(hitungTotal(tagihan).total)}</span>
      </p>

      <ul className={`mt-1 ${rincian ? 'columns-[72mm] gap-x-[10mm]' : ''}`}>
        {bagian.map((b) => {
          const keterangan = keteranganOrang(b, tagihan)
          return (
            <li key={b.orangId} className="break-inside-avoid py-2">
              <h2 className="flex items-baseline justify-between gap-4 font-sans text-[11pt] font-bold">
                <span className="min-w-0 break-words">
                  <span translate="no">{b.nama}</span>
                  {keterangan ? <span className="text-[9pt] font-normal"> ({keterangan})</span> : null}
                </span>
                <span className="shrink-0">{formatRupiah(b.total)}</span>
              </h2>
              {rincian ? (
                <dl className="mt-0.5 text-[9pt]">
                  {rincianOrang(b, tagihan).map((i) => (
                    <div key={i.id} className="flex justify-between gap-4">
                      <dt className="min-w-0 break-words">{i.label}</dt>
                      <dd>{formatAngka(i.nilai)}</dd>
                    </div>
                  ))}
                </dl>
              ) : null}
            </li>
          )
        })}
      </ul>

      <footer className="mt-1 break-inside-avoid border-t-2 border-dashed border-black pt-3 text-center">
        <p className="font-judul text-[13pt] break-words">Transfer ke {pembayar.nama}, ya!</p>
        {rekening ? (
          <p translate="no" className="mt-1 font-semibold break-words whitespace-pre-line">
            {rekening}
          </p>
        ) : null}
      </footer>
    </article>
  )
}
