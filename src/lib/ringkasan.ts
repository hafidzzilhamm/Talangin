import type { Tagihan } from '../types'
import { formatRupiah } from './format'
import { hitungPembagian, hitungTotal, type BagianOrang } from './hitung'
import { cariPembayar } from './tagihan'

/** Yang perlu transfer dulu, pembayar paling akhir. */
export const urutkanHasil = (bagian: BagianOrang[], pembayarId: string | null) => [
  ...bagian.filter((b) => b.orangId !== pembayarId),
  ...bagian.filter((b) => b.orangId === pembayarId),
]

/** `tebal` memakai *bintang*, format huruf tebal di WhatsApp. */
export function buatRingkasan(tagihan: Tagihan, { tebal = false } = {}): string {
  const b = (teks: string) => (tebal ? `*${teks}*` : teks)
  const pembayar = cariPembayar(tagihan)
  const bagian = urutkanHasil(hitungPembagian(tagihan), tagihan.pembayarId)

  const baris = [
    b('Patungan makan'),
    `Total tagihan: ${formatRupiah(hitungTotal(tagihan).total)}`,
    '',
    ...bagian.map(
      (o) =>
        `- ${o.nama}: ${b(formatRupiah(o.total))}${o.orangId === pembayar?.id ? ' (udah bayar duluan)' : ''}`,
    ),
  ]
  if (pembayar) {
    baris.push('', `Transfer ke ${b(pembayar.nama)}, ya!`)
    if (pembayar.rekening.trim()) baris.push(pembayar.rekening.trim())
  }
  return baris.join('\n')
}

export const tautanWhatsApp = (teks: string) => `https://wa.me/?text=${encodeURIComponent(teks)}`
