import { describe, expect, it } from 'vitest'
import { ukurKemiringan } from './miring'
import { bacaStruk, susunBaris, type Tulisan } from './struk'

const ringkas = (baris: string) => {
  const hasil = bacaStruk(baris.trim().split('\n'))
  return { ...hasil, item: hasil.item.map((i) => `${i.jumlah} ${i.nama} @${i.harga}`) }
}

describe('bacaStruk mengenali berbagai bentuk struk', () => {
  it('jumlah di depan, dengan service dan PB1', () => {
    expect(
      ringkas(`
RM SEDERHANA RASA
Jl. Merdeka No. 12, Bandung
Telp 022-7201234
No: 00123 12/11/2026 19:42
Kasir: Dewi Meja: 7
2 Nasi Goreng Spesial 70.000
1 Ayam Bakar Madu 42.000
3 Es Teh Manis 24.000
Sub Total 136.000
Service Charge 5% 6.800
PB1 10% 14.280
T0TAL 157.080
Tunai 200.000
Kembali 42.920`),
    ).toEqual({
      item: ['2 Nasi Goreng Spesial @35000', '1 Ayam Bakar Madu @42000', '3 Es Teh Manis @8000'],
      diskon: 0,
      service: 5,
      pajak: 10,
      total: 157_080,
    })
  })

  it('nama dan rincian di baris terpisah, dengan diskon', () => {
    expect(
      ringkas(`
Kopi Senja
Mie Goreng Jawa
2 x Rp 28.000 Rp 56.000
Es Kopi Susu
3 x Rp 24.000 Rp 72.000
Subtotal Rp 128.000
Diskon 10% -Rp 12.800
Pajak Resto 10% Rp 11.520
Total Rp 126.720
QRIS Rp 126.720`),
    ).toEqual({
      item: ['2 Mie Goreng Jawa @28000', '3 Es Kopi Susu @24000'],
      diskon: 12_800,
      service: 0,
      pajak: 10,
      total: 126_720,
    })
  })

  it('kolom jumlah, harga satuan, dan total', () => {
    expect(
      ringkas(`
ITEM QTY HARGA JUMLAH
GEPREK 0RI 2 22,000 44,000
TAHU CRISPY 1 12,500 12,500
TOTAL ITEM 3 56,500
PPN 11% 6,215
GRAND TOTAL 62,715
CASH 100,000`),
    ).toEqual({
      item: ['2 GEPREK ORI @22000', '1 TAHU CRISPY @12500'],
      diskon: 0,
      service: 0,
      pajak: 11,
      total: 62_715,
    })
  })

  it('jumlah di belakang nama, dan rincian "2 PCS @"', () => {
    expect(ringkas('Pecel Lele x2 Rp36.000\nTempe Goreng ×4 Rp8.000\nTotal Rp44.000').item).toEqual([
      '2 Pecel Lele @18000',
      '4 Tempe Goreng @2000',
    ])
    expect(ringkas('Bakso Urat\n2 PCS @ 25.000 50.000\nTotal Bayar 50.000').item).toEqual([
      '2 Bakso Urat @25000',
    ])
  })
})

describe('bacaStruk tahan salah baca', () => {
  it('memperbaiki angka dan huruf yang tertukar', () => {
    expect(ringkas('1x Salmon Ro11 Rp68. 000\n2xCh1cken Katsu Rρ110.000\n0cha Rpl2.000').item).toEqual([
      '1 Salmon Roll @68000',
      '2 Chicken Katsu @55000',
      '1 Ocha @12000',
    ])
  })

  it('total yang labelnya rusak tidak jadi item', () => {
    const hasil = ringkas('Soto 20.000\nSate 30.000\nEs Teh 5.000\nXqwzl 55.000\nBayar 60.000')
    expect(hasil.item).toHaveLength(3)
    expect(hasil.total).toBe(55_000)
  })

  it('jumlah yang tidak masuk akal diabaikan, total barisnya tetap', () => {
    expect(ringkas('3 Nasi Uduk 10.000').item).toEqual(['1 Nasi Uduk @10000'])
  })

  it('persen tertulis dipakai kalau nominalnya salah baca', () => {
    expect(ringkas('Soto 100.000\nSubtotal 100.000\nPPN 11% Rp75\nTotal 111.000').pajak).toBe(11)
  })

  it('pajak yang dihitung kasir sebelum service tetap sesuai nominal', () => {
    const hasil = ringkas('Soto 100.000\nService 5% 5.000\nPajak 10% 10.000\nTotal 115.000')
    expect(hasil).toMatchObject({ service: 5, pajak: 9.52 })
  })

  it('kop, tanggal, dan nomor bukan item', () => {
    expect(ringkas('NPWP 01.234.567.8-901.000\n12-11-2026 13:05\nTelp 022 7201234').item).toEqual([])
    expect(bacaStruk([])).toEqual({ item: [], diskon: 0, service: 0, pajak: 0, total: null })
  })
})

/** Hasil baca asli dari foto miring: harga di kanan bergeser sampai satu baris ke bawah. */
const FOTO_MIRING: [string, number, number, number, number][] = [
  ['SUSHI & CO', 461, 266, 184, 35],
  ['6rand Indonesia Lt. 3', 356, 299, 375, 45],
  ['Table 12', 241, 334, 148, 35],
  ['Pax 4', 506, 343, 100, 32],
  ['1x Salmon Ro11', 240, 408, 243, 38],
  ['2x Ch1cken Katsu Don', 233, 440, 355, 51],
  ['Rp68. 000', 708, 426, 153, 33],
  ['Rp110.000', 689, 465, 171, 34],
  ['No onion', 283, 483, 151, 35],
  ['4x 0cha Dingin', 233, 516, 248, 45],
  ['1x Gy02a (5 pcs)', 230, 553, 283, 50],
  ['Rp48. 000', 705, 543, 154, 32],
  ['Rρ39.000', 704, 581, 152, 33],
  ['Subtotal a items', 226, 625, 287, 51],
  ['Promo Member', 226, 663, 217, 46],
  ['Rp265.000', 679, 656, 177, 35],
  ['Service 6x', 226, 699, 185, 45],
  ['(Rp25.000)', 664, 694, 191, 40],
  ['Tax 11%', 228, 739, 131, 35],
  ['Rp14.400', 696, 735, 158, 35],
  ['Rounding', 220, 773, 155, 46],
  ['Rp27.984', 696, 773, 158, 38],
  ['Total 8111', 220, 808, 183, 50],
  ['Rp16', 763, 816, 90, 34],
  ['BCA Deb1t', 213, 846, 175, 47],
  ['Rp282.400', 676, 850, 175, 39],
  ['Rp282.400', 673, 889, 177, 40],
]

it('susunBaris menyejajarkan nama dan harga di foto miring', () => {
  const baris = susunBaris(
    FOTO_MIRING.map(([teks, x, y, lebar, tinggi]) => ({ teks, x, y, lebar, tinggi })),
  )
  expect(bacaStruk(baris)).toMatchObject({
    item: [
      { nama: 'Salmon Roll', harga: 68_000, jumlah: 1 },
      { nama: 'Chicken Katsu Don', harga: 55_000, jumlah: 2 },
      { nama: 'Ocha Dingin', harga: 12_000, jumlah: 4 },
      { harga: 39_000, jumlah: 1 },
    ],
    diskon: 25_000,
    pajak: 11,
    total: 282_400,
  })
})

describe('ukurKemiringan', () => {
  /** Dua baris garis putus-putus gelap di kertas terang, dengan kemiringan tertentu. */
  const kertas = (miring: number) => {
    const [lebar, tinggi] = [400, 200]
    const abu = new Uint8Array(lebar * tinggi).fill(230)
    const kotak: Tulisan[] = [70, 120].map((tengah) => {
      for (let x = 40; x < 360; x++)
        if (x % 12 < 8)
          for (let t = -6; t <= 6; t++)
            abu[Math.round(tengah + miring * (x - 200)) * lebar + t * lebar + x] = 40
      const luas = 10 + Math.abs(miring) * 160
      return { teks: '', x: 36, y: tengah - luas, lebar: 328, tinggi: luas * 2 }
    })
    return ukurKemiringan(abu, lebar, kotak)
  }

  it.each([0, 0.05, -0.08, 0.15])('menemukan kemiringan %d', (miring) => {
    expect(kertas(miring)).toBeCloseTo(miring, 1)
    expect(Math.abs(kertas(miring) - miring)).toBeLessThanOrEqual(0.02)
  })

  it('0 kalau tidak ada tulisan', () => {
    expect(ukurKemiringan(new Uint8Array(100), 10, [])).toBe(0)
  })
})
