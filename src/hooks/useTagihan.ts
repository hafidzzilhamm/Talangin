import { useEffect, useState } from 'react'
import { muatTagihan, simpanTagihan } from '../lib/penyimpanan'
import { hapusOrang, tagihanKosong } from '../lib/tagihan'
import type { Item, Tagihan } from '../types'

// crypto.randomUUID tidak ada di halaman http biasa, misalnya saat dites dari HP lewat IP lokal.
const idBaru = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8)

export type IsiItem = Pick<Item, 'nama' | 'harga' | 'jumlah'>

export function useTagihan() {
  const [tagihan, setTagihan] = useState(muatTagihan)

  useEffect(() => simpanTagihan(tagihan), [tagihan])

  const ubahItem = (id: string, ubah: (item: Item) => Item) =>
    setTagihan((t) => ({ ...t, item: t.item.map((i) => (i.id === id ? ubah(i) : i)) }))

  return {
    tagihan,
    /** Untuk diskon, service, pajak, dan pembayar. */
    ubah: (perubahan: Partial<Omit<Tagihan, 'orang' | 'item'>>) =>
      setTagihan((t) => ({ ...t, ...perubahan })),
    tambahOrang: (nama: string) =>
      setTagihan((t) => ({ ...t, orang: [...t.orang, { id: idBaru(), nama, rekening: '' }] })),
    hapusOrang: (id: string) => setTagihan((t) => hapusOrang(t, id)),
    ubahRekening: (id: string, rekening: string) =>
      setTagihan((t) => ({
        ...t,
        orang: t.orang.map((o) => (o.id === id ? { ...o, rekening } : o)),
      })),
    tambahItem: (isi: IsiItem) =>
      setTagihan((t) => ({ ...t, item: [...t.item, { id: idBaru(), ...isi, peserta: [] }] })),
    ubahItem: (id: string, isi: IsiItem) => ubahItem(id, (i) => ({ ...i, ...isi })),
    hapusItem: (id: string) =>
      setTagihan((t) => ({ ...t, item: t.item.filter((i) => i.id !== id) })),
    gantiPeserta: (id: string, orangId: string) =>
      ubahItem(id, (i) => ({
        ...i,
        peserta: i.peserta.includes(orangId)
          ? i.peserta.filter((p) => p !== orangId)
          : [...i.peserta, orangId],
      })),
    mulaiBaru: () => setTagihan(tagihanKosong()),
  }
}
