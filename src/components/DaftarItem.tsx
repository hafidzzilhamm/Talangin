import { useRef, useState, type ReactNode } from 'react'
import { flushSync } from 'react-dom'
import type { IsiItem } from '../hooks/useTagihan'
import { formatAngka } from '../lib/format'
import { jumlahPeserta } from '../lib/tagihan'
import type { Item, Orang } from '../types'
import { FormItem } from './FormItem'
import { Pesan } from './Pesan'
import { Piring } from './Piring'

interface Props {
  item: Item[]
  orang: Orang[]
  onTambah: (isi: IsiItem) => void
  onUbah: (id: string, isi: IsiItem) => void
  onHapus: (item: Item) => void
  onTambahPorsi: (itemId: string, orangId: string) => void
  onKurangiPorsi: (itemId: string, orangId: string) => void
  onSemua: (itemId: string) => void
  onDraf: (ada: boolean) => void
  /** Tombol foto struk, di bawah judul. */
  foto: ReactNode
  /** Pencocokan dengan total di struk, setelah item terakhir. */
  cocok: ReactNode
}

function keterangan({ harga, jumlah, porsi: pembagian }: Item) {
  const porsi = jumlah === 1 ? '1 porsi' : `${jumlah} x ${formatAngka(harga)}`
  const peserta = Object.values(pembagian)
  if (peserta.length < 2) return porsi
  if (peserta.some((p) => p !== peserta[0])) {
    const dipilih = peserta.reduce((a, b) => a + b, 0)
    return dipilih < jumlah
      ? `${porsi}, baru ${dipilih} porsi dipilih. Sisanya ikut dibagi ke mereka.`
      : `${porsi}, dibagi sesuai porsi`
  }
  const total = harga * jumlah
  const kira = total % peserta.length === 0 ? '' : 'sekitar '
  return `${porsi}, dibagi ${peserta.length} jadi ${kira}${formatAngka(Math.floor(total / peserta.length))} per orang`
}

export function DaftarItem({
  item,
  orang,
  onTambah,
  onUbah,
  onHapus,
  onTambahPorsi,
  onKurangiPorsi,
  onSemua,
  onDraf,
  foto,
  cocok,
}: Props) {
  /** Id item yang sedang diubah, 'baru' untuk item baru, null kalau form tertutup. */
  const [form, setForm] = useState<string | null>(null)
  const idForm = item.some((i) => i.id === form) ? form : item.length === 0 || form === 'baru' ? 'baru' : null

  /** Petunjuk porsi cukup sekali, di item pertama yang jumlahnya lebih dari satu. */
  const contohPorsi = orang.length > 1 ? item.find((i) => i.jumlah > 1)?.id : undefined

  const daftar = useRef<HTMLUListElement>(null)

  const buka = (id: string | null) => {
    setForm(id)
    onDraf(false)
  }

  return (
    <section id="item" aria-labelledby="judul-item">
      <h2 id="judul-item" className="mb-4 text-2xl leading-tight">
        Makan apa aja?
      </h2>

      {foto}
      {item.length === 0 ? <p className="mt-3 mb-4 text-sm text-redup">Atau isi satu-satu di bawah.</p> : null}

      {item.length > 0 ? (
        <ul ref={daftar} className="mt-4">
          {item.map((i) => (
            <li key={i.id} id={`item-${i.id}`} className="border-t-2 border-garis py-4">
              {idForm === i.id ? (
                <FormItem
                  awal={{ nama: i.nama, harga: i.harga, jumlah: i.jumlah }}
                  fokus
                  onDraf={onDraf}
                  onSimpan={(isi) => {
                    onUbah(i.id, isi)
                    buka(null)
                  }}
                  onBatal={() => buka(null)}
                  onHapus={() => onHapus(i)}
                />
              ) : (
                <>
                  <div className="flex items-start justify-between gap-4 font-bold">
                    <h3 className="min-w-0 break-words">{i.nama}</h3>
                    <span>{formatAngka(i.harga * i.jumlah)}</span>
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <p className="min-w-0 text-sm text-redup">{keterangan(i)}</p>
                    <button
                      type="button"
                      aria-label={`Ubah ${i.nama}`}
                      className="tombol-teks -mr-2 text-sm"
                      onClick={() => buka(i.id)}
                    >
                      Ubah
                    </button>
                  </div>
                  {orang.length > 0 ? (
                    <div role="group" aria-label={`Yang ikut ${i.nama}`} className="-mx-2 flex flex-wrap gap-y-2">
                      {orang.length > 1 ? (
                        <button
                          type="button"
                          aria-pressed={jumlahPeserta(i) === orang.length}
                          onClick={() => onSemua(i.id)}
                          className="group flex w-16 flex-col items-center gap-1 rounded-xl py-1 text-aksen-teks hover:bg-lapis"
                        >
                          <span
                            aria-hidden="true"
                            className="grid size-12 place-items-center rounded-full border-[2.5px] border-dashed border-current group-aria-pressed:border-solid"
                          >
                            <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M2.5 12.5l4.5 4.500L15.5 8M11.5 16l1 1L21.5 8" />
                            </svg>
                          </span>
                          <span className="text-xs font-semibold">Semua</span>
                        </button>
                      ) : null}
                      {orang.map((o) => {
                        const porsi = i.porsi[o.id] ?? 0
                        const hitungPorsi = i.jumlah > 1 && porsi > 0
                        return (
                          <div key={o.id} className="relative w-16">
                            <button
                              type="button"
                              aria-pressed={porsi > 0}
                              onClick={() => onTambahPorsi(i.id, o.id)}
                              className="flex w-full flex-col items-center gap-1 rounded-xl py-1 hover:bg-lapis"
                            >
                              <Piring nama={o.nama} terisi={porsi > 0} />
                              <span className="w-full px-0.5 text-center text-xs font-semibold">
                                <span translate="no" className="block truncate">
                                  {o.nama}
                                </span>
                                {hitungPorsi ? <span className="block text-redup">{porsi} porsi</span> : null}
                              </span>
                            </button>
                            {hitungPorsi ? (
                              <button
                                type="button"
                                aria-label={`Kurangi porsi ${o.nama}`}
                                onClick={() => onKurangiPorsi(i.id, o.id)}
                                className="group absolute -top-1.5 -right-1 grid size-8 place-items-center rounded-full"
                              >
                                <span
                                  aria-hidden="true"
                                  className="grid size-6 place-items-center rounded-full border-2 border-latar bg-redup text-latar group-hover:bg-tinta"
                                >
                                  <svg viewBox="0 0 12 12" className="size-2.5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                                    <path d="M2 6h8" />
                                  </svg>
                                </span>
                              </button>
                            ) : null}
                          </div>
                        )
                      })}
                    </div>
                  ) : null}
                  {i.id === contohPorsi ? (
                    <p className="mt-1 text-sm text-redup">Ada yang ambil lebih? Ketuk lagi piringnya buat nambah porsi.</p>
                  ) : null}
                  <Pesan>
                    {orang.length === 0
                      ? 'Tambah orangnya dulu di atas, baru pilih siapa yang ikut.'
                      : jumlahPeserta(i) === 0
                        ? 'Belum ada yang ikut item ini. Pilih orangnya dulu.'
                        : null}
                  </Pesan>
                </>
              )}
            </li>
          ))}
        </ul>
      ) : null}

      <div className={item.length > 0 ? 'border-t-2 border-garis pt-4' : ''}>
        {cocok}
        {idForm === 'baru' ? (
          <FormItem
            fokus={item.length > 0}
            onDraf={onDraf}
            onSimpan={(isi) => {
              flushSync(() => {
                onTambah(isi)
                buka(null)
              })
              // Langkah berikutnya: pilih siapa yang ikut item baru ini.
              daftar.current?.querySelector<HTMLElement>('li:last-child [aria-pressed]')?.focus()
            }}
            onBatal={item.length > 0 ? () => buka(null) : undefined}
          />
        ) : (
          <button type="button" className="tombol tombol-garis" onClick={() => buka('baru')}>
            Tambah item
          </button>
        )}
      </div>
    </section>
  )
}
