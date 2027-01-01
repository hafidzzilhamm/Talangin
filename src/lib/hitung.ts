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

/** Ketelitian catatan kelebihan: sepersejuta Rupiah, dalam bilangan bulat. */
const MIKRO = 1_000_000n

const jumlahkan = (angka: (number | bigint)[]) => angka.reduce<bigint>((a, b) => a + BigInt(b), 0n)

/**
 * Membagi `total` sesuai `bobot` menjadi bilangan bulat yang jumlahnya persis `total`.
 * Sisa pembulatan diberikan Rp1 per orang, mulai dari pecahan terbesar.
 *
 * `kelebihan` mencatat berapa tiap orang sudah bayar lebih (atau kurang) karena pembulatan
 * sebelumnya, dan diperbarui di tempat. Yang sudah kelebihan digilir ke belakang, supaya sisanya
 * tidak jatuh ke orang yang sama terus. Kalau masih seri, yang lebih dulu di daftar.
 *
 * `bobotTepat` hanya untuk diskon, yaitu subtotal sebelum dibulatkan. `bobot`-nya tetap subtotal
 * bulat supaya diskon seseorang tidak pernah melebihi subtotalnya, dan gilirannya dibalik karena
 * dapat diskon lebih berarti bayar kurang.
 */
export function bagiProporsional(
  total: number,
  bobot: (number | bigint)[],
  kelebihan: bigint[] = bobot.map(() => 0n),
  bobotTepat?: bigint[],
): number[] {
  const jumlahBobot = jumlahkan(bobot)
  if (jumlahBobot === 0n) {
    if (total !== 0) throw new RangeError('Tidak ada bobot untuk membagi total')
    return bobot.map(() => 0)
  }
  const tanda = bobotTepat ? -1n : 1n
  const acuan = bobotTepat ?? bobot
  const jumlahAcuan = jumlahkan(acuan)

  const bagian = bobot.map((b, indeks) => {
    const kali = BigInt(total) * BigInt(b)
    const nilai = kali / jumlahBobot
    const tepat = (BigInt(total) * BigInt(acuan[indeks]!) * MIKRO) / jumlahAcuan
    /** Yang belum kebagian kalau dibulatkan ke bawah. */
    const kurang = tepat - nilai * MIKRO
    return {
      indeks,
      nilai: Number(nilai),
      bulat: kali % jumlahBobot === 0n,
      kurang,
      giliran: kurang - tanda * kelebihan[indeks]!,
    }
  })
  const sisa = total - bagian.reduce((a, b) => a + b.nilai, 0)

  const naik = new Set(
    bagian
      .filter((b) => !b.bulat)
      .toSorted((a, b) => (a.giliran === b.giliran ? a.indeks - b.indeks : a.giliran > b.giliran ? -1 : 1))
      .slice(0, sisa),
  )
  return bagian.map((b) => {
    const tambah = naik.has(b) ? 1 : 0
    kelebihan[b.indeks]! += tanda * (BigInt(tambah) * MIKRO - b.kurang)
    return b.nilai + tambah
  })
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
  /** Kelebihan pembulatan tiap orang, dibawa dari satu baris ke baris berikutnya. */
  const kelebihan = orang.map(() => 0n)
  const itemPerOrang = new Map<string, BagianItem[]>(orang.map((o) => [o.id, []]))

  for (const item of tagihan.item) {
    // Ikuti urutan daftar orang, bukan urutan memilih, supaya sisa pembulatan konsisten.
    const bobot = orang.map((o) => item.porsi[o.id] ?? 0)
    const porsi = bobot.filter((p) => p > 0)
    if (porsi.length === 0) throw new RangeError(`Item "${item.nama}" belum punya peserta`)
    const totalPorsi = porsi.reduce((a, b) => a + b, 0)
    const nilai = bagiProporsional(item.harga * item.jumlah, bobot, kelebihan)
    orang.forEach((o, i) => {
      if (!bobot[i]) return
      itemPerOrang.get(o.id)!.push({
        itemId: item.id,
        nama: item.nama,
        dibagi: porsi.length,
        porsi: bobot[i],
        totalPorsi,
        nilai: nilai[i]!,
      })
    })
  }

  const subtotal = orang.map((o) => itemPerOrang.get(o.id)!.reduce((a, b) => a + b.nilai, 0))
  // Bobotnya subtotal sebelum dibulatkan, supaya Rp1 tadi tidak ikut menambah pajak dan lainnya.
  const tepat = subtotal.map((s, i) => {
    const mikro = BigInt(s) * MIKRO - kelebihan[i]!
    return mikro > 0n ? mikro : 0n
  })
  const diskon = bagiProporsional(total.diskon, subtotal, kelebihan, tepat)
  const service = bagiProporsional(total.service, tepat, kelebihan)
  const pajak = bagiProporsional(total.pajak, tepat, kelebihan)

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
