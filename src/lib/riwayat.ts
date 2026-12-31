import type { Orang, Tagihan, Teman } from '../types'
import { hitungPembagian } from './hitung'
import { cekSiap } from './validasi'

export const RIWAYAT_MAKS = 200
export const TEMAN_MAKS = 50

/** Menyimpan tagihan ke riwayat, terbaru di atas. Tagihan tanpa item tidak perlu diingat. */
export function arsipkan(riwayat: Tagihan[], tagihan: Tagihan): Tagihan[] {
  if (tagihan.item.length === 0) return riwayat
  return [tagihan, ...riwayat.filter((t) => t.waktu !== tagihan.waktu)]
    .toSorted((a, b) => b.waktu - a.waktu)
    .slice(0, RIWAYAT_MAKS)
}

export type Status =
  | { jenis: 'draf' }
  | { jenis: 'jalan'; lunas: number; dari: number; kurang: number }
  | { jenis: 'lunas' }

/**
 * Sudah sejauh mana tagihan dibayar ke yang nalangin.
 * Tanda transfer hanya berlaku kalau nominalnya masih sama dengan tagihannya sekarang.
 */
export function statusTagihan(tagihan: Tagihan): Status {
  if (cekSiap(tagihan).length > 0) return { jenis: 'draf' }
  const wajib = hitungPembagian(tagihan).filter((b) => b.orangId !== tagihan.pembayarId && b.total > 0)
  const belum = wajib.filter((b) => tagihan.lunas[b.orangId] !== b.total)
  if (belum.length === 0) return { jenis: 'lunas' }
  return {
    jenis: 'jalan',
    lunas: wajib.length - belum.length,
    dari: wajib.length,
    kurang: belum.reduce((a, b) => a + b.total, 0),
  }
}

const sama = (a: string, b: string) => a.toLocaleLowerCase('id') === b.toLocaleLowerCase('id')

export const cariTeman = (teman: Teman[], nama: string) => teman.find((t) => sama(t.nama, nama))

/** Mengingat orang di tagihan, yang terbaru di depan. Rekening lama tetap kalau yang baru kosong. */
export function ingatTeman(teman: Teman[], orang: Orang[]): Teman[] {
  const baru = orang.map(({ nama, rekening }) => ({
    nama,
    rekening: rekening.trim() ? rekening : (cariTeman(teman, nama)?.rekening ?? ''),
  }))
  return [...baru, ...teman.filter((t) => !cariTeman(baru, t.nama))].slice(0, TEMAN_MAKS)
}
