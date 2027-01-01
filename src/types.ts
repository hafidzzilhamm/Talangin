export interface Orang {
  id: string
  nama: string
  /** Info rekening atau e-wallet, hanya dipakai kalau orang ini yang membayar. */
  rekening: string
}

export interface Item {
  id: string
  nama: string
  harga: number
  jumlah: number
  /** Porsi tiap orang yang ikut, dari 1 sampai `jumlah`. Yang tidak ikut tidak ada di sini. */
  porsi: Record<string, number>
}

export interface Diskon {
  jenis: 'rp' | 'persen'
  nilai: number
}

/** Orang yang pernah ikut, supaya tidak perlu diketik ulang. */
export type Teman = Pick<Orang, 'nama' | 'rekening'>

export interface Tagihan {
  /** Nama tempat makan, boleh kosong. */
  tempat: string
  orang: Orang[]
  item: Item[]
  diskon: Diskon
  /** Dalam persen, misalnya 5 atau 5.5. */
  service: number
  /** Dalam persen, misalnya 10 atau 11. */
  pajak: number
  pembayarId: string | null
  /** Total yang tertulis di foto struk, untuk dicocokkan. Null kalau diisi manual. */
  totalStruk: number | null
  /** Nominal yang sudah ditransfer tiap orang, dicatat saat ditandai. */
  lunas: Record<string, number>
  /** Kapan item pertama dicatat, sekaligus penanda tagihan di riwayat. 0 kalau belum ada item. */
  waktu: number
}
