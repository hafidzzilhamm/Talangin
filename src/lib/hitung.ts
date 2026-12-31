import type { Diskon, Item, Tagihan } from '../types'

export interface TotalTagihan {
  subtotal: number
  diskon: number
  service: number
  pajak: number
  total: number
}

export interface BagianItem {
  itemId: string
  nama: string
  /** Dibagi ke berapa orang. */
  dibagi: number
  /** Porsi orang ini, dan porsi semua peserta. */
  porsi: number
  totalPorsi: number
  nilai: number
}

export interface BagianOrang extends TotalTagihan {
  orangId: string
  nama: string
  item: BagianItem[]
}

/** Persentase dari sebuah nilai Rupiah, dibulatkan ke Rupiah terdekat. */
export function persenDari(nilai: number, persen: number): number {
  // BigInt supaya hasilnya tidak terganggu galat desimal (misalnya 5,5%).
  const perSepuluhRibu = BigInt(Math.round(persen * 100))
  return Number((BigInt(nilai) * perSepuluhRibu + 5000n) / 10000n)
}

/**
 * Membagi `total` sesuai `bobot` menjadi bilangan bulat yang jumlahnya persis `total`.
 * Sisa pembulatan diberikan Rp1 per orang, mulai dari pecahan terbesar.
 * Kalau pecahannya sama, yang lebih dulu di daftar mendapat giliran.
 */
export function bagiProporsional(total: number, bobot: number[]): number[] {
  const jumlahBobot = bobot.reduce((a, b) => a + BigInt(b), 0n)
  if (jumlahBobot === 0n) {
    if (total !== 0) throw new RangeError('Tidak ada bobot untuk membagi total')
    return bobot.map(() => 0)
  }

  const bagian = bobot.map((b, indeks) => {
    const kali = BigInt(total) * BigInt(b)
    return { indeks, nilai: Number(kali / jumlahBobot), pecahan: kali % jumlahBobot }
  })
  const sisa = total - bagian.reduce((a, b) => a + b.nilai, 0)

  bagian
    .toSorted((a, b) =>
      a.pecahan === b.pecahan ? a.indeks - b.indeks : a.pecahan > b.pecahan ? -1 : 1,
    )
    .slice(0, sisa)
    .forEach((b) => (b.nilai += 1))

  return bagian.map((b) => b.nilai)
}

export function hitungSubtotal(tagihan: { item: Pick<Item, 'harga' | 'jumlah'>[] }): number {
  return tagihan.item.reduce((a, item) => a + item.harga * item.jumlah, 0)
}

export function hitungDiskon(diskon: Diskon, subtotal: number): number {
  const nilai = diskon.jenis === 'rp' ? diskon.nilai : persenDari(subtotal, diskon.nilai)
  if (nilai < 0 || nilai > subtotal) throw new RangeError('Diskon di luar batas')
  return nilai
}

/** Subtotal - diskon, lalu + service, lalu + pajak dari nilai setelah diskon dan service. */
export function hitungTotal(tagihan: Tagihan): TotalTagihan {
  const subtotal = hitungSubtotal(tagihan)
  const diskon = hitungDiskon(tagihan.diskon, subtotal)
  const service = persenDari(subtotal - diskon, tagihan.service)
  const pajak = persenDari(subtotal - diskon + service, tagihan.pajak)
  return { subtotal, diskon, service, pajak, total: subtotal - diskon + service + pajak }
}

/**
 * Rincian per orang, urut sesuai daftar orang.
 * Tiap komponen dibagi terpisah, jadi jumlah semua orang selalu persis sama dengan tagihan.
 */
export function hitungPembagian(tagihan: Tagihan): BagianOrang[] {
  const { orang } = tagihan
  const total = hitungTotal(tagihan)
  const itemPerOrang = new Map<string, BagianItem[]>(orang.map((o) => [o.id, []]))

  for (const item of tagihan.item) {
    // Ikuti urutan daftar orang, bukan urutan memilih, supaya sisa pembulatan konsisten.
    const peserta = orang.filter((o) => item.porsi[o.id])
    if (peserta.length === 0) throw new RangeError(`Item "${item.nama}" belum punya peserta`)
    const porsi = peserta.map((o) => item.porsi[o.id]!)
    const totalPorsi = porsi.reduce((a, b) => a + b, 0)
    const nilai = bagiProporsional(item.harga * item.jumlah, porsi)
    peserta.forEach((o, i) =>
      itemPerOrang.get(o.id)!.push({
        itemId: item.id,
        nama: item.nama,
        dibagi: peserta.length,
        porsi: porsi[i]!,
        totalPorsi,
        nilai: nilai[i]!,
      }),
    )
  }

  const subtotal = orang.map((o) => itemPerOrang.get(o.id)!.reduce((a, b) => a + b.nilai, 0))
  const diskon = bagiProporsional(total.diskon, subtotal)
  const service = bagiProporsional(total.service, subtotal)
  const pajak = bagiProporsional(total.pajak, subtotal)

  return orang.map((o, i) => ({
    orangId: o.id,
    nama: o.nama,
    item: itemPerOrang.get(o.id)!,
    subtotal: subtotal[i]!,
    diskon: diskon[i]!,
    service: service[i]!,
    pajak: pajak[i]!,
    total: subtotal[i]! - diskon[i]! + service[i]! + pajak[i]!,
  }))
}
