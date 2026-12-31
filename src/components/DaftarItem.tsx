import { useRef, useState, type ReactNode } from 'react'
import { flushSync } from 'react-dom'
import type { IsiItem } from '../hooks/useTagihan'
import { formatAngka } from '../lib/format'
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
  onGantiPeserta: (itemId: string, orangId: string) => void
  onDraf: (ada: boolean) => void
  /** Tombol foto struk, di bawah judul. */
  foto: ReactNode
  /** Pencocokan dengan total di struk, setelah item terakhir. */
  cocok: ReactNode
}

function keterangan({ harga, jumlah, peserta }: Item) {
  const porsi = jumlah === 1 ? '1 porsi' : `${jumlah} x ${formatAngka(harga)}`
  if (peserta.length < 2) return porsi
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
  onGantiPeserta,
  onDraf,
  foto,
  cocok,
}: Props) {
  /** Id item yang sedang diubah, 'baru' untuk item baru, null kalau form tertutup. */
  const [form, setForm] = useState<string | null>(null)
  const idForm = item.some((i) => i.id === form) ? form : item.length === 0 || form === 'baru' ? 'baru' : null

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
                      {orang.map((o) => {
                        const ikut = i.peserta.includes(o.id)
                        return (
                          <button
                            key={o.id}
                            type="button"
                            aria-pressed={ikut}
                            onClick={() => onGantiPeserta(i.id, o.id)}
                            className="flex w-16 flex-col items-center gap-1 rounded-xl py-1 hover:bg-lapis"
                          >
                            <Piring nama={o.nama} terisi={ikut} />
                            <span translate="no" className="w-full truncate px-0.5 text-center text-xs font-semibold">
                              {o.nama}
                            </span>
                          </button>
                        )
                      })}
                    </div>
                  ) : null}
                  <Pesan>
                    {orang.length === 0
                      ? 'Tambah orangnya dulu di atas, baru pilih siapa yang ikut.'
                      : i.peserta.length === 0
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
