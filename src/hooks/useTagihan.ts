import { useEffect, useState } from 'react'
import {
  muatRiwayat,
  muatTagihan,
  muatTeman,
  simpanRiwayat,
  simpanTagihan,
  simpanTeman,
} from '../lib/penyimpanan'
import { arsipkan, cariTeman, ingatTeman } from '../lib/riwayat'
import type { IsiStruk } from '../lib/struk'
import {
  aturPorsi,
  batasiPorsi,
  hapusOrang,
  pilihSemua,
  tagihanKosong,
  tambahPorsi,
  tandaiLunas,
} from '../lib/tagihan'
import type { Item, Tagihan, Teman } from '../types'

// crypto.randomUUID tidak ada di halaman http biasa, misalnya saat dites dari HP lewat IP lokal.
const idBaru = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8)

export type IsiItem = Pick<Item, 'nama' | 'harga' | 'jumlah'>

interface Data {
  /** Tagihan yang sedang dibuka. Tidak ada di `riwayat` sampai diganti tagihan lain. */
  tagihan: Tagihan
  riwayat: Tagihan[]
  teman: Teman[]
}

/** Menyimpan tagihan yang sedang dibuka, lalu menggantinya. */
const gantiTagihan = ({ tagihan, riwayat, teman }: Data, baru: Tagihan): Data => ({
  tagihan: baru,
  riwayat: arsipkan(riwayat, tagihan).filter((t) => t.waktu !== baru.waktu),
  teman: ingatTeman(teman, tagihan.orang),
})

export function useTagihan() {
  const [data, setData] = useState<Data>(() => ({
    tagihan: muatTagihan(),
    riwayat: muatRiwayat(),
    teman: muatTeman(),
  }))
  const { tagihan, riwayat, teman } = data

  // Riwayat dulu: kalau terputus di tengah, tagihan lama tersimpan dobel, bukan hilang.
  useEffect(() => simpanRiwayat(riwayat), [riwayat])
  useEffect(() => simpanTeman(teman), [teman])
  useEffect(() => simpanTagihan(tagihan), [tagihan])

  const setTagihan = (ubah: (t: Tagihan) => Tagihan) =>
    setData((d) => ({ ...d, tagihan: ubah(d.tagihan) }))
  const ubahItem = (id: string, ubah: (item: Item) => Item) =>
    setTagihan((t) => ({ ...t, item: t.item.map((i) => (i.id === id ? ubah(i) : i)) }))

  return {
    tagihan,
    teman,
    /** Semua tagihan yang sudah punya item, termasuk yang sedang dibuka. */
    riwayat: arsipkan(riwayat, tagihan),
    /** Untuk selain daftar orang dan item. */
    ubah: (perubahan: Partial<Omit<Tagihan, 'orang' | 'item'>>) =>
      setTagihan((t) => ({ ...t, ...perubahan })),
    tambahOrang: (nama: string) =>
      setTagihan((t) => ({
        ...t,
        orang: [...t.orang, { id: idBaru(), nama, rekening: cariTeman(teman, nama)?.rekening ?? '' }],
      })),
    hapusOrang: (id: string) => setTagihan((t) => hapusOrang(t, id)),
    ubahRekening: (id: string, rekening: string) =>
      setTagihan((t) => ({
        ...t,
        orang: t.orang.map((o) => (o.id === id ? { ...o, rekening } : o)),
      })),
    /** Mengembalikan id item barunya. */
    tambahItem: (isi: IsiItem): string => {
      const baru: Item = { id: idBaru(), ...isi, porsi: {} }
      setTagihan((t) => ({ ...t, waktu: t.waktu || Date.now(), item: [...t.item, baru] }))
      return baru.id
    },
    ubahItem: (id: string, isi: IsiItem) => ubahItem(id, (i) => batasiPorsi({ ...i, ...isi })),
    hapusItem: (id: string) =>
      setTagihan((t) => ({ ...t, item: t.item.filter((i) => i.id !== id) })),
    tambahPorsi: (id: string, orangId: string) => ubahItem(id, (i) => tambahPorsi(i, orangId)),
    kurangiPorsi: (id: string, orangId: string) =>
      ubahItem(id, (i) => aturPorsi(i, orangId, (i.porsi[orangId] ?? 0) - 1)),
    pilihSemua: (id: string) =>
      setTagihan((t) => ({
        ...t,
        item: t.item.map((i) => (i.id === id ? pilihSemua(i, t.orang) : i)),
      })),
    /** Mengganti item dan biaya dengan isi struk, lalu mengembalikan id item pertamanya. */
    isiDariStruk: ({ item, diskon, service, pajak, total }: IsiStruk): string | null => {
      const baru: Item[] = item.map((i) => ({ ...i, id: idBaru(), porsi: {} }))
      setTagihan((t) => ({
        ...t,
        waktu: t.waktu || Date.now(),
        item: baru,
        diskon: { jenis: 'rp', nilai: diskon },
        service,
        pajak,
        totalStruk: total,
      }))
      return baru[0]?.id ?? null
    },
    tandaiLunas: (orangId: string, nominal: number | null) =>
      setTagihan((t) => tandaiLunas(t, orangId, nominal)),
    ingatTeman: () => setData((d) => ({ ...d, teman: ingatTeman(d.teman, d.tagihan.orang) })),
    lupakanTeman: (nama: string) =>
      setData((d) => ({ ...d, teman: d.teman.filter((t) => t.nama !== nama) })),
    mulaiBaru: () => setData((d) => gantiTagihan(d, tagihanKosong())),
    bukaRiwayat: (dibuka: Tagihan) =>
      setData((d) => (dibuka.waktu === d.tagihan.waktu ? d : gantiTagihan(d, dibuka))),
    hapusRiwayat: (waktu: number) =>
      setData((d) => ({
        ...d,
        riwayat: d.riwayat.filter((t) => t.waktu !== waktu),
        tagihan: d.tagihan.waktu === waktu ? tagihanKosong() : d.tagihan,
      })),
  }
}
