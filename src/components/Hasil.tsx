import { useEffect, useRef, useState } from 'react'
import { cetak } from '../lib/cetak'
import { formatAngka, formatRupiah } from '../lib/format'
import { hitungPembagian, hitungTotal } from '../lib/hitung'
import { buatRingkasan, rincianOrang, tautanWhatsApp, urutkanHasil } from '../lib/ringkasan'
import { statusTagihan } from '../lib/riwayat'
import type { Orang, Tagihan } from '../types'
import { LembarCetak } from './LembarCetak'
import { Pesan } from './Pesan'
import { Piring } from './Piring'

const TAUTAN =
  'inline-flex min-h-11 items-center rounded-lg px-2 font-bold underline-offset-4 outline-current hover:underline'

interface Props {
  tagihan: Tagihan
  pembayar: Orang
  onLunas: (orangId: string, nominal: number | null) => void
}

export function Hasil({ tagihan, pembayar, onLunas }: Props) {
  const [salin, setSalin] = useState<'diam' | 'berhasil' | 'gagal'>('diam')
  const [gagalCetak, setGagalCetak] = useState(false)
  /** Id orang yang rinciannya dibuka. */
  const [terbuka, setTerbuka] = useState<string[]>([])
  const [pakaiRincian, setPakaiRincian] = useState(false)
  const judul = useRef<HTMLHeadingElement>(null)
  const bagian = urutkanHasil(hitungPembagian(tagihan), pembayar.id)
  const { lunas } = tagihan
  const tempat = tagihan.tempat.trim()
  const status = statusTagihan(tagihan)

  useEffect(() => {
    window.scrollTo(0, 0)
    judul.current?.focus({ preventScroll: true })
  }, [])

  useEffect(() => {
    if (salin !== 'berhasil') return
    const jeda = setTimeout(() => setSalin('diam'), 2500)
    return () => clearTimeout(jeda)
  }, [salin])

  const salinRingkasan = async () => {
    try {
      await navigator.clipboard.writeText(buatRingkasan(tagihan, { rincian: pakaiRincian }))
      setSalin('berhasil')
    } catch {
      setSalin('gagal')
    }
  }

  return (
    <>
      <LembarCetak tagihan={tagihan} pembayar={pembayar} bagian={bagian} rincian={pakaiRincian} />

      <header className="bg-aksen print:hidden pt-[env(safe-area-inset-top)] text-di-aksen">
        <div className="mx-auto max-w-2xl tepi pt-2 pb-5">
          <nav className="-mx-2 flex justify-between gap-4">
            <a href="#isi" className={TAUTAN}>
              Ubah tagihan
            </a>
            <a href="#riwayat" className={TAUTAN}>
              Riwayat
            </a>
          </nav>
          <h1 ref={judul} tabIndex={-1} className="mt-2 text-[2rem] leading-none break-words outline-none">
            {status.jenis === 'lunas' ? 'Lunas semua!' : `Transfer ke ${pembayar.nama}, ya!`}
          </h1>
          {pembayar.rekening.trim() ? (
            <p translate="no" className="mt-2 font-semibold break-words whitespace-pre-line">
              {pembayar.rekening.trim()}
            </p>
          ) : null}
          <p className="mt-2 font-semibold break-words">
            Total tagihan {formatRupiah(hitungTotal(tagihan).total)}
            {tempat ? ` di ${tempat}` : ''}
          </p>
          <p aria-live="polite" className="font-semibold empty:hidden">
            {status.jenis === 'jalan' && status.lunas > 0
              ? `${status.lunas} dari ${status.dari} orang udah transfer, kurang ${formatRupiah(status.kurang)}`
              : null}
          </p>
        </div>
      </header>

      <main className="mx-auto max-w-2xl tepi pt-1 pb-44 print:hidden">
        <ul>
          {bagian.map((b) => {
            const wajib = b.orangId !== pembayar.id && b.total > 0
            const dicatat = lunas[b.orangId]
            const sudah = wajib && dicatat === b.total
            const rincian = rincianOrang(b, tagihan)
            const buka = terbuka.includes(b.orangId)
            return (
              <li key={b.orangId} className="flex gap-3 border-garis pt-3.5 pb-1.5 not-first:border-t-2">
                <Piring nama={b.nama} terisi={wajib && !sudah} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                    <h2 translate="no" className="min-w-0 font-sans text-lg leading-snug font-bold break-words">
                      {b.nama}
                    </h2>
                    <p className={`ml-auto shrink-0 font-judul text-2xl leading-none ${sudah ? 'text-redup' : ''}`}>
                      {formatRupiah(b.total)}
                    </p>
                  </div>
                  <div className="flex min-h-11 items-center justify-between gap-3">
                    {wajib ? (
                      <label className="-ml-2 inline-flex min-h-11 cursor-pointer items-center gap-2.5 rounded-lg px-2 font-semibold hover:bg-lapis">
                        <input
                          type="checkbox"
                          checked={sudah}
                          onChange={(e) => onLunas(b.orangId, e.target.checked ? b.total : null)}
                          aria-label={`${b.nama} udah transfer`}
                          className="size-5 accent-aksen-teks"
                        />
                        Udah transfer
                      </label>
                    ) : (
                      <p className="text-sm text-redup">
                        {b.orangId === pembayar.id ? 'Udah bayar duluan' : 'Nggak perlu bayar'}
                      </p>
                    )}
                    {rincian.length > 0 ? (
                      <button
                        type="button"
                        aria-expanded={buka}
                        aria-label={`Rincian ${b.nama}`}
                        className="tombol-teks -mr-2 text-sm whitespace-nowrap"
                        onClick={() =>
                          setTerbuka(buka ? terbuka.filter((id) => id !== b.orangId) : [...terbuka, b.orangId])
                        }
                      >
                        {buka ? 'Tutup' : 'Rincian'}
                      </button>
                    ) : null}
                  </div>
                  {wajib && dicatat !== undefined && !sudah ? (
                    <p className="mb-2 text-sm text-redup">
                      Tadinya ditandai {formatRupiah(dicatat)}, tapi tagihannya udah berubah.
                    </p>
                  ) : null}
                  {buka ? (
                    <dl className="mb-3 grid grid-cols-1 gap-1 text-redup">
                      {rincian.map((i) => (
                        <div key={i.id} className="flex justify-between gap-4">
                          <dt className="min-w-0 break-words">{i.label}</dt>
                          <dd>{formatAngka(i.nilai)}</dd>
                        </div>
                      ))}
                    </dl>
                  ) : null}
                </div>
              </li>
            )
          })}
        </ul>
      </main>

      <div className="fixed inset-x-0 bottom-0 border-t-2 border-garis bg-lapis print:hidden">
        <div className="mx-auto max-w-2xl tepi pt-1.5 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <div className="flex items-center justify-between gap-4">
            <label className="-ml-2 inline-flex min-h-11 cursor-pointer items-center gap-2.5 rounded-lg px-2 font-semibold">
              <input
                type="checkbox"
                checked={pakaiRincian}
                onChange={(e) => setPakaiRincian(e.target.checked)}
                className="size-5 accent-aksen-teks"
              />
              Sertakan rincian
            </label>
            <button
              type="button"
              className="tombol-teks -mr-2"
              onClick={() => {
                setGagalCetak(false)
                cetak(() => setGagalCetak(true))
              }}
            >
              Cetak
            </button>
          </div>
          <div className="mt-1 flex gap-2.5">
            <a
              href={tautanWhatsApp(buatRingkasan(tagihan, { tebal: true, rincian: pakaiRincian }))}
              target="_blank"
              rel="noopener"
              className="tombol tombol-utama flex-1 px-3"
            >
              Kirim ke WhatsApp
            </a>
            <button type="button" aria-label="Salin ringkasan" className="tombol tombol-garis px-5" onClick={salinRingkasan}>
              {salin === 'berhasil' ? 'Tersalin' : 'Salin'}
            </button>
          </div>
          <p role="status" className="sr-only">
            {salin === 'berhasil' ? 'Ringkasan tersalin' : ''}
          </p>
          <Pesan>
            {salin === 'gagal' ? 'Belum tersalin. Izinkan akses papan klip di browser, lalu coba lagi.' : null}
          </Pesan>
          <Pesan>
            {gagalCetak ? 'Cetak nggak bisa dibuka di sini. Buka Talangin di Chrome atau Safari, lalu coba lagi.' : null}
          </Pesan>
        </div>
      </div>
    </>
  )
}
