import { useEffect, useRef, useState } from 'react'
import { formatAngka, formatRupiah } from '../lib/format'
import { gayaGulir } from '../lib/gulir'
import { hitungPembagian, hitungTotal } from '../lib/hitung'
import { buatRingkasan, buatTagih, rincianOrang, tautanWhatsApp, urutkanHasil } from '../lib/ringkasan'
import { statusTagihan } from '../lib/riwayat'
import type { Orang, Tagihan } from '../types'
import { Alat, IKON_RIWAYAT, Kembali } from './Alat'
import { DialogGambar } from './DialogGambar'
import { StrukLunas } from './Logo'
import { Pesan } from './Pesan'
import { Piring } from './Piring'

interface Props {
  tagihan: Tagihan
  pembayar: Orang
  onLunas: (orangId: string, nominal: number | null) => void
}

export function Hasil({ tagihan, pembayar, onLunas }: Props) {
  const [salin, setSalin] = useState<'diam' | 'berhasil' | 'gagal'>('diam')
  const [lihatGambar, setLihatGambar] = useState(false)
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
      window.scrollTo({ top: 0, behavior: gayaGulir() })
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

  const centangRincian = (
    <label className="-ml-2 inline-flex min-h-11 cursor-pointer items-center gap-2.5 rounded-lg px-2 font-semibold">
      <input
        type="checkbox"
        checked={pakaiRincian}
        onChange={(e) => setPakaiRincian(e.target.checked)}
        className="centang"
      />
      Sertakan rincian
    </label>
  )

  return (
    <>
      <header className="mx-auto max-w-2xl tepi pt-[calc(env(safe-area-inset-top)+0.5rem)]">
        <nav className="kartu flex items-center justify-between gap-3 rounded-[1.875rem] py-2.5 pr-2.5 pl-3">
          <Kembali>Ubah tagihan</Kembali>
          <Alat label="Riwayat" href="#riwayat" ikon={IKON_RIWAYAT} />
        </nav>
        <div className="mt-4 rounded-[2.25rem] bg-aksen px-5.5 pt-5 pb-6.5 text-di-aksen shadow-timbul-aksen">
          <div className="flex items-center justify-between gap-3">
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
                {/* inline-block: nama tempatnya pindah baris utuh, tidak terpotong. */}{' '}
                {tempat ? <span className="inline-block">di {tempat}</span> : null}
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

      <main className="mx-auto max-w-2xl tepi pb-48">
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
                      <label className="-ml-2 inline-flex min-h-11 cursor-pointer items-center gap-2.5 rounded-lg px-2 font-semibold whitespace-nowrap max-[359px]:gap-2 max-[359px]:text-sm">
                        <input
                          type="checkbox"
                          checked={sudah}
                          onChange={(e) => onLunas(b.orangId, e.target.checked ? b.total : null)}
                          aria-label={`${b.nama} udah transfer`}
                          className="centang"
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

      <div className="bilah max-w-2xl">
        {centangRincian}
        <div className="mt-1.5 flex items-center gap-2">
          <a
            href={tautanWhatsApp(buatRingkasan(tagihan, { tebal: true, rincian: pakaiRincian }))}
            target="_blank"
            rel="noopener"
            className="tombol tombol-utama flex-1 px-3"
          >
            Kirim ke WhatsApp
          </a>
          <Alat
            label="Gambar"
            namaLengkap="Buat gambar"
            onClick={() => setLihatGambar(true)}
            ikon={
              <>
                <rect x="3.5" y="4" width="17" height="16" rx="3" />
                <circle cx="9" cy="9.5" r="1.6" />
                <path d="M4 17l4.5-4 3.5 3 3.5-3.5 4.5 4" />
              </>
            }
          />
          <Alat
            label={salin === 'berhasil' ? 'Tersalin' : 'Salin'}
            namaLengkap="Salin ringkasan"
            onClick={salinRingkasan}
            ikon={
              salin === 'berhasil' ? (
                <path d="M5 12.5l4.5 4.5L19 7.5" />
              ) : (
                <>
                  <rect x="8.5" y="8.5" width="12" height="12" rx="2.5" />
                  <path d="M15.5 5.5V5A1.5 1.5 0 0 0 14 3.5H5A1.5 1.5 0 0 0 3.5 5v9A1.5 1.5 0 0 0 5 15.5h.5" />
                </>
              )
            }
          />
        </div>
        <p role="status" className="sr-only">
          {salin === 'berhasil' ? 'Ringkasan tersalin' : ''}
        </p>
        <Pesan>
          {salin === 'gagal' ? 'Belum tersalin. Izinkan akses papan klip di browser, lalu coba lagi.' : null}
        </Pesan>
      </div>

      {lihatGambar ? (
        <DialogGambar
          tagihan={tagihan}
          pembayar={pembayar}
          rincian={pakaiRincian}
          onTutup={() => setLihatGambar(false)}
        >
          {centangRincian}
        </DialogGambar>
      ) : null}
    </>
  )
}
