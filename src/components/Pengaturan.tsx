import { useState } from 'react'
import { DAFTAR_TEMA, muatTema, pasangTema, simpanTema } from '../lib/tema'
import { terpasang } from '../lib/luring'
import type { Teman } from '../types'
import { Dialog } from './Dialog'
import { TemanTersimpan } from './TemanTersimpan'

interface Props {
  teman: Teman[]
  onLupakan: (nama: string) => void
  onTutup: () => void
}

export function Pengaturan({ teman, onLupakan, onTutup }: Props) {
  const [tema, setTema] = useState(muatTema)

  return (
    <Dialog judul="Pengaturan" onTutup={onTutup}>
      <fieldset className="mt-4">
        <legend className="font-bold">Tema warna</legend>
        <p className="mt-1 text-sm text-redup">Mode terang atau gelap ngikutin setelan perangkatmu.</p>
        <div className="mt-3 grid gap-2">
          {DAFTAR_TEMA.map(({ id, nama }) => (
            <label
              key={id}
              className="flex min-h-14 cursor-pointer items-center gap-3 rounded-[1.375rem] px-3.5 shadow-timbul-kecil has-checked:bg-lekuk has-checked:shadow-cekung has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-aksen-teks"
            >
              <input
                type="radio"
                name="tema"
                value={id}
                checked={tema === id}
                onChange={() => {
                  setTema(id)
                  pasangTema(id)
                  simpanTema(id)
                }}
                className="size-5 accent-aksen-teks outline-none"
              />
              <span className="flex-1 font-semibold">{nama}</span>
              <span
                data-tema={id}
                aria-hidden="true"
                className="flex items-center gap-1.5 rounded-full border-2 border-garis bg-latar p-1.5"
              >
                <span className="size-5 rounded-full bg-aksen" />
                <span className="size-5 rounded-full bg-tinta" />
                <span className="size-5 rounded-full bg-awas" />
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      {terpasang() ? null : (
        <section className="mt-6">
          <h3 className="font-bold">Pasang di layar utama</h3>
          <p className="mt-1 text-sm text-redup">
            Bisa dibuka tanpa internet, dan riwayatnya nggak gampang kehapus browser.
          </p>
          <ul className="mt-2 grid gap-1 text-sm">
            <li>
              <b>Android:</b> di Chrome, buka menu titik tiga, lalu pilih Tambahkan ke layar utama.
            </li>
            <li>
              <b>iPhone:</b> di Safari, ketuk tombol Bagikan, lalu pilih Tambah ke Layar Utama. Riwayat yang sudah ada di
              Safari nggak ikut pindah.
            </li>
          </ul>
        </section>
      )}
      <TemanTersimpan teman={teman} onLupakan={onLupakan} />
      <button type="button" className="tombol tombol-utama mt-5 w-full" onClick={onTutup}>
        Selesai
      </button>
    </Dialog>
  )
}
