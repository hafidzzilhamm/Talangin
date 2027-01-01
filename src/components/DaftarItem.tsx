import { useRef, useState, type ReactNode } from 'react'
import { flushSync } from 'react-dom'
import type { IsiItem } from '../hooks/useTagihan'
import { formatAngka } from '../lib/format'
import { itemBelumDipilih, jumlahPeserta } from '../lib/tagihan'
import type { Item, Orang } from '../types'
import { FormItem } from './FormItem'
import { Pesan } from './Pesan'
import { Piring } from './Piring'

interface Props {
  item: Item[]
  orang: Orang[]
  /** Id item yang pilihannya terbuka. Yang lain diringkas jadi satu baris. */
  terbuka: string | null
  onBuka: (id: string | null) => void
  /** "Lihat hasil" sudah dicoba, jadi yang belum dipilih perlu ditandai. */
  peringatkan: boolean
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

/** Siapa yang ikut, untuk item yang sedang tertutup. */
function PesertaRingkas({ item, orang }: { item: Item; orang: Orang[] }) {
  const ikut = orang.filter((o) => item.porsi[o.id])
  if (ikut.length === 0) return <span className="shrink-0 text-sm text-aksen-kuat">Belum dipilih</span>
  if (ikut.length === orang.length && orang.length > 1)
    return <span className="shrink-0 text-sm font-semibold text-redup">Semua</span>

  // Paling banyak tiga tempat, supaya nama itemnya tetap muat.
  const tampil = ikut.length > 3 ? ikut.slice(0, 2) : ikut
  return (
    <span className="flex shrink-0 items-center">
      {tampil.map((o) => (
        <span key={o.id} className="relative -ml-0.5 rounded-full ring-2 ring-lapis first-of-type:ml-0">
          <Piring nama={o.nama} terisi ukuran="kecil" />
        </span>
      ))}
      {ikut.length > tampil.length ? (
        <span aria-hidden="true" className="ml-1 text-sm text-redup">
          +{ikut.length - tampil.length}
        </span>
      ) : null}
      <span className="sr-only">{ikut.map((o) => o.nama).join(', ')}</span>
    </span>
  )
}

export function DaftarItem({
  item,
  orang,
  terbuka,
  onBuka,
  peringatkan,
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

  const daftar = useRef<HTMLUListElement>(null)

  const berikutnya = terbuka === null ? undefined : itemBelumDipilih(item, terbuka)

  const buka = (id: string | null) => {
    setForm(id)
    onDraf(false)
  }

  /**
   * Membuka item lain menutup yang sekarang, sehingga isi halaman bergeser. Halamannya digulir
   * supaya item yang baru dibuka muncul di `tinggi`, tepat di bawah jari.
   */
  const pindah = (id: string | null, diketuk: string, tinggi: number) => {
    flushSync(() => onBuka(id))
    const judul = document.getElementById(`judul-${id ?? diketuk}`)
    if (!judul) return
    window.scrollBy(0, judul.getBoundingClientRect().top - tinggi)
    judul.focus({ preventScroll: true })
  }

  return (
    <section id="item" className="kartu" aria-labelledby="judul-item">
      <h2 id="judul-item" className="mb-4 text-2xl leading-tight">
        Makan apa aja?
      </h2>

      {foto}
      {item.length === 0 ? <p className="mt-3 mb-4 text-sm text-redup">Atau isi satu-satu di bawah.</p> : null}

      {item.length > 0 ? (
        <ul ref={daftar} className="-mx-1.5 mt-4 [overflow-anchor:none]">
          {item.map((i) => (
            <li key={i.id} id={`item-${i.id}`} className={`rounded-[1.625rem] px-[0.5625rem] ${
                idForm === i.id ? 'py-4' : i.id === terbuka ? 'nampan my-1.5' : ''
              }`}>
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
                  <h3>
                    <button
                      id={`judul-${i.id}`}
                      type="button"
                      aria-expanded={i.id === terbuka}
                      onClick={(e) =>
                        pindah(
                          i.id === terbuka ? null : i.id,
                          i.id,
                          e.currentTarget.getBoundingClientRect().top,
                        )
                      }
                      className="group flex min-h-13 w-full items-center gap-3 rounded-lg py-2 text-left font-bold outline-offset-0"
                    >
                      <span className={`min-w-0 flex-1 break-words ${i.id === terbuka ? '' : 'line-clamp-2'}`}>
                        {i.nama}
                      </span>
                      {i.id === terbuka ? null : <PesertaRingkas item={i} orang={orang} />}
                      <span className="shrink-0">{formatAngka(i.harga * i.jumlah)}</span>
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 12 12"
                        className="-ml-1 size-3 shrink-0 text-redup transition-[rotate] group-aria-expanded:rotate-180"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M2 4l4 4 4-4" />
                      </svg>
                    </button>
                  </h3>
                  {i.id === terbuka ? (
                    <div className="pb-4">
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
                              className="group flex w-16 flex-col items-center gap-1 rounded-xl py-1 text-aksen-kuat"
                            >
                              <span
                                aria-hidden="true"
                                className="grid size-12 place-items-center rounded-full bg-lapis shadow-timbul-kecil group-aria-pressed:bg-lekuk group-aria-pressed:shadow-cekung"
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
                                  className="flex w-full flex-col items-center gap-1 rounded-2xl py-1"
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
                                      className="grid size-6 place-items-center rounded-full bg-redup text-lapis shadow-[0_3px_5px_-1px_var(--bayang)] group-hover:bg-tinta"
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
                      {orang.length === 0 ? (
                        <p className="text-sm text-redup">Tambah orangnya dulu di atas, baru pilih siapa yang ikut.</p>
                      ) : null}
                      {i.jumlah > 1 && orang.length > 1 ? (
                        <p className="mt-1 text-sm text-redup">Ada yang ambil lebih? Ketuk lagi piringnya buat nambah porsi.</p>
                      ) : null}
                      <Pesan>
                        {peringatkan && orang.length > 0 && jumlahPeserta(i) === 0
                          ? 'Belum ada yang ikut item ini. Pilih orangnya dulu.'
                          : null}
                      </Pesan>
                      {berikutnya && jumlahPeserta(i) > 0 ? (
                        <button
                          type="button"
                          className="tombol tombol-kedua mt-3"
                          onClick={() =>
                            pindah(
                              berikutnya.id,
                              i.id,
                              document.getElementById(`judul-${i.id}`)!.getBoundingClientRect().top,
                            )
                          }
                        >
                          Item berikutnya
                        </button>
                      ) : null}
                    </div>
                  ) : null}
                </>
              )}
            </li>
          ))}
        </ul>
      ) : null}

      <div className={item.length > 0 ? 'pt-4' : ''}>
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
          <button type="button" className="tombol tombol-kedua" onClick={() => buka('baru')}>
            Tambah item
          </button>
        )}
      </div>
    </section>
  )
}
