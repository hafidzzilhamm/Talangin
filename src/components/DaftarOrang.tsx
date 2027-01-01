import { useRef, useState, type FormEvent } from 'react'
import { flushSync } from 'react-dom'
import { cekNama, rapikanNama } from '../lib/validasi'
import type { Orang, Teman } from '../types'
import { Pesan } from './Pesan'
import { Piring } from './Piring'

interface Props {
  orang: Orang[]
  /** Yang pernah ikut, untuk ditawarkan lagi. */
  teman: Teman[]
  onTambah: (nama: string) => void
  onHapus: (orang: Orang) => void
  /** Ada nama yang sudah diketik tapi belum ditambahkan. */
  onDraf: (ada: boolean) => void
}

export function DaftarOrang({ orang, teman, onTambah, onHapus, onDraf }: Props) {
  const [terbuka, setTerbuka] = useState(false)
  const [nama, setNama] = useState('')
  const [salah, setSalah] = useState<string | null>(null)
  const input = useRef<HTMLInputElement>(null)
  const tampilForm = terbuka || orang.length === 0

  const dicari = rapikanNama(nama).toLocaleLowerCase('id')
  const tawaran = teman
    .filter((t) => cekNama(t.nama, orang) === null && t.nama.toLocaleLowerCase('id').includes(dicari))
    .slice(0, 12)

  const gantiNama = (baru: string) => {
    setNama(baru)
    setSalah(null)
    onDraf(baru.trim() !== '')
  }

  const tambah = (e: FormEvent) => {
    e.preventDefault()
    const pesan = cekNama(nama, orang)
    setSalah(pesan)
    input.current?.focus()
    if (pesan) return
    onTambah(rapikanNama(nama))
    gantiNama('')
    setTerbuka(true)
  }

  return (
    <section id="orang" className="kartu" aria-labelledby="judul-orang">
      <h2 id="judul-orang" className="text-2xl leading-tight">
        Siapa aja yang ikut makan?
      </h2>

      {orang.length > 0 ? (
        <ul className="-mx-2.5 mt-4 flex flex-wrap gap-x-1 gap-y-3">
          {orang.map((o) => (
            <li key={o.id} className="w-19">
              <button
                type="button"
                aria-label={`Hapus ${o.nama}`}
                onClick={() => onHapus(o)}
                className="group flex w-full flex-col items-center gap-1 rounded-2xl"
              >
                <span className="relative">
                  <Piring nama={o.nama} ukuran="besar" />
                  <span
                    aria-hidden="true"
                    className="absolute -top-1 -right-2 grid size-6 place-items-center rounded-full bg-redup text-lapis shadow-[0_3px_5px_-1px_var(--bayang)] group-hover:bg-tinta"
                  >
                    <svg viewBox="0 0 12 12" className="size-2.5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                      <path d="M2 2l8 8M10 2l-8 8" />
                    </svg>
                  </span>
                </span>
                <span translate="no" className="w-full truncate text-center text-sm font-semibold">
                  {o.nama}
                </span>
              </button>
            </li>
          ))}
          {tampilForm ? null : (
            <li className="w-19">
              <button
                type="button"
                onClick={() => {
                  // Langsung digambar supaya fokusnya masih dianggap ketukan pengguna (keyboard iOS).
                  flushSync(() => setTerbuka(true))
                  input.current?.focus()
                }}
                className="group flex w-full flex-col items-center gap-1 rounded-2xl text-aksen-kuat"
              >
                <span
                  aria-hidden="true"
                  className="grid size-14 place-items-center rounded-full bg-lapis font-judul text-2xl shadow-timbul-kecil group-active:shadow-cekung"
                >
                  +
                </span>
                <span className="text-sm font-semibold">Tambah</span>
              </button>
            </li>
          )}
        </ul>
      ) : null}

      {tampilForm ? (
        <form onSubmit={tambah} noValidate className="mt-4">
          <label htmlFor="nama-orang" className="font-semibold">
            Nama
          </label>
          <div className="mt-1 flex gap-2">
            <input
              ref={input}
              id="nama-orang"
              name="nama-orang"
              type="text"
              autoComplete="off"
              autoCapitalize="words"
              spellCheck={false}
              enterKeyHint="done"
              maxLength={30}
              placeholder="Misalnya Andi…"
              value={nama}
              onChange={(e) => gantiNama(e.target.value)}
              aria-invalid={salah !== null}
              aria-describedby="salah-nama-orang"
              className="bidang"
            />
            <button type="submit" className="tombol tombol-kedua shrink-0">
              Tambah
            </button>
          </div>
          <Pesan id="salah-nama-orang">{salah}</Pesan>
          {tawaran.length > 0 ? (
            <div role="group" aria-label="Teman yang pernah ikut" className="mt-3 flex flex-wrap gap-2">
              {tawaran.map((t) => (
                <button
                  key={t.nama}
                  type="button"
                  translate="no"
                  aria-label={`Tambah ${t.nama}`}
                  onClick={() => {
                    onTambah(t.nama)
                    gantiNama('')
                    setTerbuka(true)
                  }}
                  className="flex min-h-11 max-w-full items-center gap-1.5 rounded-full bg-lapis px-4 font-semibold shadow-timbul-kecil active:shadow-cekung"
                >
                  <span aria-hidden="true" className="text-aksen-kuat">
                    +
                  </span>
                  <span className="truncate">{t.nama}</span>
                </button>
              ))}
            </div>
          ) : null}
        </form>
      ) : null}
    </section>
  )
}
