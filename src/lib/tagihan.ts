import type { Orang, Tagihan } from '../types'

export const tagihanKosong = (): Tagihan => ({
  orang: [],
  item: [],
  diskon: { jenis: 'rp', nilai: 0 },
  service: 0,
  pajak: 0,
  pembayarId: null,
  totalStruk: null,
})

/** Item yang diikuti seseorang. */
export const itemMilik = (tagihan: Tagihan, orangId: string) =>
  tagihan.item.filter((item) => item.peserta.includes(orangId))

/** Menghapus orang sekaligus melepasnya dari semua item dan dari pilihan pembayar. */
export function hapusOrang(tagihan: Tagihan, orangId: string): Tagihan {
  return {
    ...tagihan,
    orang: tagihan.orang.filter((o) => o.id !== orangId),
    item: tagihan.item.map((item) =>
      item.peserta.includes(orangId)
        ? { ...item, peserta: item.peserta.filter((id) => id !== orangId) }
        : item,
    ),
    pembayarId: tagihan.pembayarId === orangId ? null : tagihan.pembayarId,
  }
}

export const cariPembayar = (tagihan: Tagihan): Orang | undefined =>
  tagihan.orang.find((o) => o.id === tagihan.pembayarId)
