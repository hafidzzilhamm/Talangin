import type { Tagihan } from '../types'
import { formatAngka, formatPersen, formatRupiah } from './format'
import { hitungPembagian, hitungTotal, type BagianItem, type BagianOrang } from './hitung'
import { daftarTransfer } from './riwayat'
import { cariPembayar } from './tagihan'

/** Yang perlu transfer dulu, pembayar paling akhir. */
export const urutkanHasil = (bagian: BagianOrang[], pembayarId: string | null) => [
  ...bagian.filter((b) => b.orangId !== pembayarId),
  ...bagian.filter((b) => b.orangId === pembayarId),
]

/** "Es teh (2 dari 4 porsi)", atau "Es teh (dibagi 4)" kalau porsinya sama rata. */
export function labelItem({ nama, dibagi, porsi, totalPorsi }: BagianItem): string {
  if (dibagi === 1) return nama
  return porsi * dibagi === totalPorsi ? `${nama} (dibagi ${dibagi})` : `${nama} (${porsi} dari ${totalPorsi} porsi)`
}

export interface BarisRincian {
  /** Unik di satu orang. */
  id: string
  label: string
  /** Label tanpa keterangan pembagiannya. */
  nama: string
  nilai: number
}

/** Item lalu biaya tambahan seseorang. Jumlah semua barisnya sama dengan total orang itu. */
export function rincianOrang(
  bagian: BagianOrang,
  { diskon, service, pajak }: Pick<Tagihan, 'diskon' | 'service' | 'pajak'>,
): BarisRincian[] {
  if (bagian.item.length === 0) return []
  const biaya = (id: string, label: string, nilai: number) => ({ id, label, nama: label, nilai })
  const labelDiskon = diskon.jenis === 'persen' ? `Diskon ${formatPersen(diskon.nilai)}%` : 'Diskon'
  return [
    ...bagian.item.map((i) => ({ id: i.itemId, label: labelItem(i), nama: i.nama, nilai: i.nilai })),
    ...(diskon.nilai > 0 ? [biaya('diskon', labelDiskon, -bagian.diskon)] : []),
    ...(service > 0 ? [biaya('service', `Service ${formatPersen(service)}%`, bagian.service)] : []),
    ...(pajak > 0 ? [biaya('pajak', `Pajak ${formatPersen(pajak)}%`, bagian.pajak)] : []),
  ]
}

export function keteranganOrang({ orangId, total }: BagianOrang, { pembayarId, lunas }: Tagihan): string | null {
  if (orangId === pembayarId) return 'udah bayar duluan'
  return total > 0 && lunas[orangId] === total ? 'udah transfer' : null
}

interface PilihanPesan {
  /** Memakai *bintang*, format huruf tebal di WhatsApp. */
  tebal?: boolean
  /** Menambahkan item dan biaya di bawah tiap nama. */
  rincian?: boolean
}

function susunPesan(
  tagihan: Tagihan,
  pembuka: string[],
  bagian: BagianOrang[],
  { tebal = false, rincian = false }: PilihanPesan,
): string {
  const b = (teks: string) => (tebal ? `*${teks}*` : teks)
  const pembayar = cariPembayar(tagihan)
  const [judul = '', ...lanjutan] = pembuka

  const baris = [
    b(judul),
    ...lanjutan,
    '',
    ...bagian.flatMap((o, urutan) => {
      const status = keteranganOrang(o, tagihan)
      const kepala = `- ${o.nama}: ${b(formatRupiah(o.total))}${status ? ` (${status})` : ''}`
      if (!rincian) return [kepala]
      const isi = rincianOrang(o, tagihan).map((i) => `   ${i.label}: ${formatAngka(i.nilai)}`)
      return urutan < bagian.length - 1 ? [kepala, ...isi, ''] : [kepala, ...isi]
    }),
  ]
  if (pembayar) {
    baris.push('', `Transfer ke ${b(pembayar.nama)}, ya!`)
    if (pembayar.rekening.trim()) baris.push(pembayar.rekening.trim())
  }
  return baris.join('\n')
}

const diTempat = ({ tempat }: Tagihan) => (tempat.trim() ? ` di ${tempat.trim()}` : '')

/** Pesan untuk semua orang. */
export function buatRingkasan(tagihan: Tagihan, pilihan: PilihanPesan = {}): string {
  const bagian = urutkanHasil(hitungPembagian(tagihan), tagihan.pembayarId)
  const pembuka = [
    `Patungan makan${diTempat(tagihan)}`,
    `Total tagihan: ${formatRupiah(hitungTotal(tagihan).total)}`,
  ]
  return susunPesan(tagihan, pembuka, bagian, pilihan)
}

/** Pesan pengingat, isinya hanya yang belum transfer. */
export const buatTagih = (tagihan: Tagihan, pilihan: PilihanPesan = {}): string =>
  susunPesan(tagihan, [`Belum transfer buat makan${diTempat(tagihan)}`], daftarTransfer(tagihan).belum, pilihan)

export const tautanWhatsApp = (teks: string) => `https://wa.me/?text=${encodeURIComponent(teks)}`
