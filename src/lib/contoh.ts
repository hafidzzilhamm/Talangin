import type { Item, Orang, Tagihan } from '../types'
import { tagihanKosong } from './tagihan'

/** Pembuat data untuk tes. */
export const orang = (nama: string, rekening = ''): Orang => ({
  id: nama.toLowerCase(),
  nama,
  rekening,
})

export const item = (nama: string, harga: number, peserta: string[], jumlah = 1): Item => ({
  id: nama.toLowerCase().replaceAll(' ', '-'),
  nama,
  harga,
  jumlah,
  porsi: Object.fromEntries(peserta.map((id) => [id, 1])),
})

export const contohBrief = (ubah: Partial<Tagihan> = {}): Tagihan => ({
  ...tagihanKosong(),
  orang: [orang('Andi', 'BCA 1234567890 a.n. Andi'), orang('Budi')],
  item: [
    item('Nasi goreng', 30_000, ['andi']),
    item('Ayam bakar', 40_000, ['budi']),
    item('Es teh pitcher', 30_000, ['andi', 'budi']),
  ],
  service: 5,
  pajak: 10,
  pembayarId: 'andi',
  ...ubah,
})
