import type { Item, Orang, Tagihan } from '../types'

export const tagihanKosong = (): Tagihan => ({
  tempat: '',
  orang: [],
  item: [],
  diskon: { jenis: 'rp', nilai: 0 },
  service: 0,
  pajak: 0,
  pembayarId: null,
  totalStruk: null,
  lunas: {},
  waktu: 0,
})

const tanpa = <T>(isi: Record<string, T>, id: string): Record<string, T> =>
  Object.fromEntries(Object.entries(isi).filter(([kunci]) => kunci !== id))

export const jumlahPeserta = (item: Item) => Object.keys(item.porsi).length

/** Mengatur porsi seseorang. 0 berarti tidak ikut. */
export const aturPorsi = (item: Item, orangId: string, porsi: number): Item => ({
  ...item,
  porsi: porsi > 0 ? { ...item.porsi, [orangId]: porsi } : tanpa(item.porsi, orangId),
})

/** Tiap ketukan menambah satu porsi. Setelah sebanyak jumlah itemnya, kembali tidak ikut. */
export function tambahPorsi(item: Item, orangId: string): Item {
  const porsi = item.porsi[orangId] ?? 0
  return aturPorsi(item, orangId, porsi < item.jumlah ? porsi + 1 : 0)
}

/** Semua orang ikut, dan porsi yang sudah diatur tetap. Kalau semua sudah ikut, dikosongkan. */
export const pilihSemua = (item: Item, orang: Orang[]): Item => ({
  ...item,
  porsi: orang.every((o) => item.porsi[o.id])
    ? {}
    : Object.fromEntries(orang.map((o) => [o.id, item.porsi[o.id] ?? 1])),
})

/** Setelah jumlah item dikurangi, tidak ada yang porsinya melebihi jumlah itu. */
export const batasiPorsi = (item: Item): Item => ({
  ...item,
  porsi: Object.fromEntries(
    Object.entries(item.porsi).map(([id, porsi]) => [id, Math.min(porsi, item.jumlah)]),
  ),
})

/** Item yang diikuti seseorang. */
export const itemMilik = (tagihan: Tagihan, orangId: string) =>
  tagihan.item.filter((item) => item.porsi[orangId])

/** Menghapus orang sekaligus melepasnya dari semua item, pilihan pembayar, dan tanda transfer. */
export function hapusOrang(tagihan: Tagihan, orangId: string): Tagihan {
  return {
    ...tagihan,
    orang: tagihan.orang.filter((o) => o.id !== orangId),
    item: tagihan.item.map((item) => (item.porsi[orangId] ? aturPorsi(item, orangId, 0) : item)),
    pembayarId: tagihan.pembayarId === orangId ? null : tagihan.pembayarId,
    lunas: tanpa(tagihan.lunas, orangId),
  }
}

/** Menandai sudah transfer sebesar `nominal`, atau mencabut tandanya dengan null. */
export const tandaiLunas = (tagihan: Tagihan, orangId: string, nominal: number | null): Tagihan => ({
  ...tagihan,
  lunas:
    nominal === null ? tanpa(tagihan.lunas, orangId) : { ...tagihan.lunas, [orangId]: nominal },
})

/** Item berikutnya yang belum ada pesertanya, mulai setelah `setelah` lalu memutar dari atas. */
export function itemBelumDipilih(item: Item[], setelah?: string): Item | undefined {
  const mulai = item.findIndex((i) => i.id === setelah) + 1
  return [...item.slice(mulai), ...item.slice(0, mulai)].find(
    (i) => i.id !== setelah && jumlahPeserta(i) === 0,
  )
}

export const cariPembayar = (tagihan: Tagihan): Orang | undefined =>
  tagihan.orang.find((o) => o.id === tagihan.pembayarId)
