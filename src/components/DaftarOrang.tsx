import { useRef, useState, type FormEvent } from 'react'
import { flushSync } from 'react-dom'
import { cekNama, rapikanNama } from '../lib/validasi'
import type { Orang } from '../types'
import { Pesan } from './Pesan'
import { Piring } from './Piring'

interface Props {
  orang: Orang[]
  onTambah: (nama: string) => void
  onHapus: (orang: Orang) => void
  /** Ada nama yang sudah diketik tapi belum ditambahkan. */
  onDraf: (ada: boolean) => void
}

export function DaftarOrang({ orang, onTambah, onHapus, onDraf }: Props) {
  const [terbuka, setTerbuka] = useState(false)
  const [nama, setNama] = useState('')
  const [salah, setSalah] = useState<string | null>(null)
  const input = useRef<HTMLInputElement>(null)
  const tampilForm = terbuka || orang.length === 0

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
    <section id="orang" aria-labelledby="judul-orang">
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
                className="group flex w-full flex-col items-center gap-1 rounded-xl"
              >
                <span className="relative">
                  <Piring nama={o.nama} besar />
                  <span
                    aria-hidden="true"
                    className="absolute -top-1 -right-2 grid size-6 place-items-center rounded-full border-2 border-latar bg-redup text-latar group-hover:bg-tinta"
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
                className="group flex w-full flex-col items-center gap-1 rounded-xl text-aksen-teks"
              >
                <span
                  aria-hidden="true"
                  className="grid size-14 place-items-center rounded-full border-[2.5px] border-dashed border-current font-judul text-2xl group-hover:bg-lapis"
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
            <button type="submit" className="tombol tombol-garis shrink-0">
              Tambah
            </button>
          </div>
          <Pesan id="salah-nama-orang">{salah}</Pesan>
        </form>
      ) : null}
    </section>
  )
}
