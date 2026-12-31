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
  /** Id orang yang ikut item ini. */
  peserta: string[]
}

export interface Diskon {
  jenis: 'rp' | 'persen'
  nilai: number
}

export interface Tagihan {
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
}
