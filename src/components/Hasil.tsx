import { useEffect, useRef, useState } from 'react'
import { cetak } from '../lib/cetak'
import { formatAngka, formatRupiah } from '../lib/format'
import { hitungPembagian, hitungTotal } from '../lib/hitung'
import { buatRingkasan, buatTagih, rincianOrang, tautanWhatsApp, urutkanHasil } from '../lib/ringkasan'
import { statusTagihan } from '../lib/riwayat'
import type { Orang, Tagihan } from '../types'
import { LembarCetak } from './LembarCetak'
import { StrukLunas } from './Logo'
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

  const sudahLunas = status.jenis === 'lunas'
  const tadiLunas = useRef(sudahLunas)
  useEffect(() => {
    // Orang terakhir baru saja ditandai: perlihatkan capnya, yang ada di atas.
    if (sudahLunas && !tadiLunas.current) {
      const halus = !matchMedia('(prefers-reduced-motion: reduce)').matches
      window.scrollTo({ top: 0, behavior: halus ? 'smooth' : 'auto' })
    }
    tadiLunas.current = sudahLunas
  }, [sudahLunas])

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

      <header className="mx-auto max-w-2xl tepi pt-[calc(env(safe-area-inset-top)+0.5rem)] print:hidden">
        <div className="rounded-[2.25rem] bg-aksen px-5.5 pt-2.5 pb-6.5 text-di-aksen shadow-timbul-aksen">
          <nav className="-mx-2 flex justify-between gap-4">
            <a href="#isi" className={TAUTAN}>
              Ubah tagihan
            </a>
            <a href="#riwayat" className={TAUTAN}>
              Riwayat
            </a>
          </nav>
          <div className="mt-2 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <h1 ref={judul} tabIndex={-1} className="text-4xl leading-none break-words outline-none">
                {sudahLunas ? 'Lunas semua!' : `Transfer ke ${pembayar.nama}, ya!`}
              </h1>
              {pembayar.rekening.trim() && !sudahLunas ? (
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
                {sudahLunas ? <span className="sr-only">Semua udah transfer</span> : null}
              </p>
            </div>
            {sudahLunas ? <StrukLunas className="w-24 shrink-0" /> : null}
          </div>
          {status.jenis === 'jalan' && status.lunas > 0 ? (
            <a
              href={tautanWhatsApp(buatTagih(tagihan, { tebal: true, rincian: pakaiRincian }))}
              target="_blank"
              rel="noopener"
              className="tombol tombol-kedua mt-4"
            >
              Tagih yang belum transfer
            </a>
          ) : null}
        </div>
      </header>

      <main className="mx-auto max-w-2xl tepi pb-48 print:hidden">
        <ul>
          {bagian.map((b) => {
            const wajib = b.orangId !== pembayar.id && b.total > 0
            const dicatat = lunas[b.orangId]
            const sudah = wajib && dicatat === b.total
            const rincian = rincianOrang(b, tagihan)
            const buka = terbuka.includes(b.orangId)
            return (
              <li key={b.orangId} className="kartu mt-4 flex gap-3 rounded-[1.875rem] pt-4 pb-2.5">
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
                      <label className="-ml-2 inline-flex min-h-11 cursor-pointer items-center gap-2.5 rounded-lg px-2 font-semibold whitespace-nowrap">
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

      <div className="bilah max-w-2xl print:hidden">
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
          <button type="button" aria-label="Salin ringkasan" className="tombol tombol-kedua px-5" onClick={salinRingkasan}>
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
    </>
  )
}
