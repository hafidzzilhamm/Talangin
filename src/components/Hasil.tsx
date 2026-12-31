import { useEffect, useRef, useState } from 'react'
import { formatAngka, formatPersen, formatRupiah } from '../lib/format'
import { hitungPembagian, hitungTotal } from '../lib/hitung'
import { buatRingkasan, tautanWhatsApp, urutkanHasil } from '../lib/ringkasan'
import type { Orang, Tagihan } from '../types'
import { Pesan } from './Pesan'
import { Piring } from './Piring'

function Baris({ label, nilai }: { label: string; nilai: number }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="min-w-0 break-words">{label}</dt>
      <dd>{formatAngka(nilai)}</dd>
    </div>
  )
}

export function Hasil({ tagihan, pembayar }: { tagihan: Tagihan; pembayar: Orang }) {
  const [salin, setSalin] = useState<'diam' | 'berhasil' | 'gagal'>('diam')
  const judul = useRef<HTMLHeadingElement>(null)
  const bagian = urutkanHasil(hitungPembagian(tagihan), pembayar.id)
  const { diskon, service, pajak } = tagihan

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
      await navigator.clipboard.writeText(buatRingkasan(tagihan))
      setSalin('berhasil')
    } catch {
      setSalin('gagal')
    }
  }

  return (
    <>
      <header className="bg-aksen pt-[env(safe-area-inset-top)] text-di-aksen">
        <div className="mx-auto max-w-2xl tepi pt-3 pb-7">
          <a
            href="#isi"
            className="-ml-2 inline-flex min-h-11 items-center rounded-lg px-2 font-bold underline-offset-4 outline-current hover:underline"
          >
            Ubah tagihan
          </a>
          <h1 ref={judul} tabIndex={-1} className="mt-3 text-[2.625rem] leading-none break-words outline-none">
            Transfer ke {pembayar.nama}, ya!
          </h1>
          {pembayar.rekening.trim() ? (
            <p translate="no" className="mt-3 font-semibold break-words whitespace-pre-line">
              {pembayar.rekening.trim()}
            </p>
          ) : null}
          <p className="mt-3 font-semibold">Total tagihan {formatRupiah(hitungTotal(tagihan).total)}</p>
        </div>
      </header>

      <main className="mx-auto max-w-2xl tepi pt-2 pb-52 sm:pb-36">
        <ul>
          {bagian.map((b) => (
            <li key={b.orangId} className="border-garis py-5 not-first:border-t-2">
              <div className="flex items-center gap-3">
                <Piring nama={b.nama} terisi={b.orangId !== pembayar.id} />
                <div className="min-w-0 flex-1">
                  <h2 translate="no" className="font-sans text-lg leading-snug font-bold break-words">
                    {b.nama}
                  </h2>
                  {b.orangId === pembayar.id ? <p className="text-sm text-redup">Udah bayar duluan</p> : null}
                </div>
                <p className="font-judul text-[1.75rem] leading-none">{formatRupiah(b.total)}</p>
              </div>
              {b.item.length > 0 ? (
                <dl className="mt-3 grid grid-cols-1 gap-1 text-redup">
                  {b.item.map((i) => (
                    <Baris
                      key={i.itemId}
                      label={i.dibagi > 1 ? `${i.nama} (dibagi ${i.dibagi})` : i.nama}
                      nilai={i.nilai}
                    />
                  ))}
                  {diskon.nilai > 0 ? (
                    <Baris
                      label={diskon.jenis === 'persen' ? `Diskon ${formatPersen(diskon.nilai)}%` : 'Diskon'}
                      nilai={-b.diskon}
                    />
                  ) : null}
                  {service > 0 ? <Baris label={`Service ${formatPersen(service)}%`} nilai={b.service} /> : null}
                  {pajak > 0 ? <Baris label={`Pajak ${formatPersen(pajak)}%`} nilai={b.pajak} /> : null}
                </dl>
              ) : (
                <p className="mt-2 text-redup">Nggak ikut item apa pun.</p>
              )}
            </li>
          ))}
        </ul>
      </main>

      <div className="fixed inset-x-0 bottom-0 border-t-2 border-garis bg-lapis">
        <div className="mx-auto max-w-2xl tepi pt-3.5 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <div className="grid gap-2.5 sm:grid-cols-2">
            <a
              href={tautanWhatsApp(buatRingkasan(tagihan, { tebal: true }))}
              target="_blank"
              rel="noopener"
              className="tombol tombol-utama"
            >
              Kirim ke WhatsApp
            </a>
            <button type="button" className="tombol tombol-garis" onClick={salinRingkasan}>
              <span aria-live="polite">{salin === 'berhasil' ? 'Ringkasan tersalin' : 'Salin ringkasan'}</span>
            </button>
          </div>
          <Pesan>
            {salin === 'gagal' ? 'Belum tersalin. Izinkan akses papan klip di browser, lalu coba lagi.' : null}
          </Pesan>
        </div>
      </div>
    </>
  )
}
