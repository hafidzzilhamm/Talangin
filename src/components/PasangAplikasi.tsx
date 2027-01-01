import { useState } from 'react'
import { tawarkanPasang, terpasang, useBaruTerpasang } from '../lib/pasang'
import { Logo } from './Logo'

/** Ajakan memasang di layar utama. Tidak tampil kalau sudah dibuka dari ikonnya. */
export function PasangAplikasi() {
  const baruTerpasang = useBaruTerpasang()
  const [langkah, setLangkah] = useState(false)

  if (terpasang()) return null

  return (
    <section className="nampan mt-4 rounded-[1.75rem] p-4">
      <div className="flex items-center gap-3.5">
        <span className="grid size-14 shrink-0 place-items-center rounded-[1.125rem] bg-lapis shadow-timbul-kecil">
          <Logo className="size-9" />
        </span>
        <div className="min-w-0">
          <h3 className="font-bold">{baruTerpasang ? 'Tombokin udah kepasang' : 'Pasang Tombokin di HP'}</h3>
          <p className="text-sm text-redup">
            {baruTerpasang
              ? 'Buka dari ikonnya di layar utama.'
              : 'Bisa dibuka tanpa internet, dan riwayatnya nggak gampang kehapus.'}
          </p>
        </div>
      </div>
      {baruTerpasang ? null : (
        <button
          type="button"
          className="tombol tombol-utama mt-3.5 w-full"
          onClick={async () => setLangkah(!(await tawarkanPasang()))}
        >
          Pasang aplikasi
        </button>
      )}
      <div aria-live="polite">
        {langkah && !baruTerpasang ? (
          <div className="mt-3.5 text-sm">
            <p>Di browser ini pasangnya lewat menu:</p>
            <ul className="mt-1.5 grid gap-1.5">
              <li>
                <b>Android:</b> di Chrome, buka menu titik tiga, lalu pilih Tambahkan ke layar utama.
              </li>
              <li>
                <b>iPhone:</b> di Safari, ketuk tombol Bagikan, lalu pilih Tambah ke Layar Utama. Riwayat yang sudah ada
                di Safari nggak ikut pindah.
              </li>
            </ul>
          </div>
        ) : null}
      </div>
    </section>
  )
}
