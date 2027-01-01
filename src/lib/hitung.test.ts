import { describe, expect, it } from 'vitest'
import type { Tagihan } from '../types'
import { contohBrief, item, orang } from './contoh'
import { bagiProporsional, hitungPembagian, hitungTotal, persenDari } from './hitung'

const jumlahkan = (angka: number[]) => angka.reduce((a, b) => a + b, 0)

/** Jumlah semua orang harus sama persis dengan tagihan, per komponen maupun totalnya. */
function pastikanPas(tagihan: Tagihan) {
  const total = hitungTotal(tagihan)
  const bagian = hitungPembagian(tagihan)
  for (const kunci of ['subtotal', 'diskon', 'service', 'pajak', 'total'] as const)
    expect(jumlahkan(bagian.map((b) => b[kunci]))).toBe(total[kunci])
  for (const b of bagian) {
    expect(jumlahkan(b.item.map((i) => i.nilai))).toBe(b.subtotal)
    expect(b.total).toBeGreaterThanOrEqual(0)
    expect(Number.isInteger(b.total)).toBe(true)
  }
}

describe('contoh dari brief', () => {
  it('Andi 51.975, Budi 63.525, total 115.500', () => {
    const bagian = hitungPembagian(contohBrief())
    expect(bagian.map((b) => [b.nama, b.total])).toEqual([
      ['Andi', 51_975],
      ['Budi', 63_525],
    ])
    expect(hitungTotal(contohBrief()).total).toBe(115_500)
  })

  it('rincian Budi lengkap', () => {
    expect(hitungPembagian(contohBrief())[1]).toMatchObject({
      item: [
        { nama: 'Ayam bakar', dibagi: 1, porsi: 1, totalPorsi: 1, nilai: 40_000 },
        { nama: 'Es teh pitcher', dibagi: 2, porsi: 1, totalPorsi: 2, nilai: 15_000 },
      ],
      subtotal: 55_000,
      diskon: 0,
      service: 2_750,
      pajak: 5_775,
    })
  })
})

describe('urutan perhitungan', () => {
  it('diskon dulu, lalu service, lalu pajak dari nilai setelah keduanya', () => {
    const tagihan = contohBrief({ diskon: { jenis: 'rp', nilai: 20_000 } })
    expect(hitungTotal(tagihan)).toEqual({
      subtotal: 100_000,
      diskon: 20_000,
      service: 4_000,
      pajak: 8_400,
      total: 92_400,
    })
  })

  it('diskon persen dihitung dari subtotal', () => {
    const tagihan = contohBrief({ diskon: { jenis: 'persen', nilai: 12.5 } })
    expect(hitungTotal(tagihan).diskon).toBe(12_500)
  })

  it('diskon dibagi proporsional sesuai subtotal orang', () => {
    const tagihan = contohBrief({ diskon: { jenis: 'rp', nilai: 10_000 } })
    expect(hitungPembagian(tagihan).map((b) => b.diskon)).toEqual([4_500, 5_500])
  })

  it('harga dikali jumlah', () => {
    const tagihan = contohBrief({ item: [item('Sate', 2_500, ['andi'], 10)] })
    expect(hitungTotal(tagihan).subtotal).toBe(25_000)
  })
})

describe('porsi beda-beda', () => {
  const tiga = [orang('Andi'), orang('Budi'), orang('Cici')]
  const teh = item('Es teh', 8_000, ['andi', 'budi', 'cici'], 4)

  it('4 es teh, Andi minum 2: bayarnya dua kali yang lain', () => {
    const tagihan = contohBrief({
      orang: tiga,
      item: [{ ...teh, porsi: { ...teh.porsi, andi: 2 } }],
      service: 0,
      pajak: 0,
    })
    expect(hitungPembagian(tagihan).map((b) => b.total)).toEqual([16_000, 8_000, 8_000])
    pastikanPas(tagihan)
  })

  it('porsi yang belum kebagi ikut dibagi, jadi totalnya tetap pas', () => {
    const tagihan = contohBrief({
      orang: tiga,
      item: [{ ...teh, porsi: { andi: 2, budi: 1 } }],
      service: 0,
      pajak: 0,
    })
    expect(hitungPembagian(tagihan).map((b) => b.total)).toEqual([21_333, 10_667, 0])
    pastikanPas(tagihan)
  })
})

describe('pembulatan', () => {
  it('10.000 dibagi tiga: sisa ke yang lebih dulu di daftar', () => {
    expect(bagiProporsional(10_000, [1, 1, 1])).toEqual([3_334, 3_333, 3_333])
  })

  it('sisa ke pecahan terbesar dulu', () => {
    // 10 * 1/8 = 1,25; 10 * 7/8 = 8,75
    expect(bagiProporsional(10, [1, 7])).toEqual([1, 9])
  })

  it('tidak bergantung pada urutan memilih peserta', () => {
    const tiga = [orang('Andi'), orang('Budi'), orang('Sari')]
    const a = contohBrief({ orang: tiga, item: [item('Pizza', 10_000, ['andi', 'budi', 'sari'])] })
    const b = contohBrief({ orang: tiga, item: [item('Pizza', 10_000, ['sari', 'budi', 'andi'])] })
    expect(hitungPembagian(a)).toEqual(hitungPembagian(b))
  })

  it('persen desimal tidak kena galat pecahan biner', () => {
    expect(persenDari(1_000, 5.55)).toBe(56) // 55,5 dibulatkan ke atas
    expect(persenDari(100, 1.15)).toBe(1)
    expect(persenDari(99_999_999_900, 11)).toBe(10_999_999_989)
  })

  it('sisanya digilir, jadi yang makannya sama bayarnya beda paling banyak Rp1', () => {
    for (let n = 2; n <= 14; n++) {
      const semua = Array.from({ length: n }, (_, i) => orang(`O${i}`))
      const ids = semua.map((o) => o.id)
      for (let banyak = 1; banyak <= 25; banyak++) {
        const daftar = Array.from({ length: banyak }, (_, i) => item(`I${i}`, 9_973 + i * 1_337, ids, 1 + (i % 3)))
        for (const nilai of [0, 7_777]) {
          const tagihan = contohBrief({
            orang: semua,
            item: daftar,
            diskon: { jenis: 'rp', nilai },
            service: 7.5,
            pajak: 11,
          })
          pastikanPas(tagihan)
          const total = hitungPembagian(tagihan).map((b) => b.total)
          expect(Math.max(...total) - Math.min(...total)).toBeLessThanOrEqual(1)
        }
      }
    }
  })

  it('diskon hampir 100% tidak membuat siapa pun bayar di bawah nol', () => {
    const semua = Array.from({ length: 7 }, (_, i) => orang(`O${i}`))
    const ids = semua.map((o) => o.id)
    for (let harga = 1; harga <= 40; harga++) {
      const daftar = [item('A', harga, ids), item('B', 3, ids.slice(0, 2)), item('C', harga, ids.slice(3))]
      const subtotal = harga * 2 + 3
      for (let sisa = 0; sisa <= 3; sisa++) {
        pastikanPas(
          contohBrief({ orang: semua, item: daftar, diskon: { jenis: 'rp', nilai: subtotal - sisa } }),
        )
      }
    }
  })

  it('yang bagiannya bulat atau nol tidak pernah kena sisa', () => {
    expect(bagiProporsional(10, [0, 1, 2], [-5_000_000n, 0n, 0n])).toEqual([0, 3, 7])
  })

  it('selalu pas untuk 500 tagihan acak', () => {
    let benih = 42
    const acak = (maks: number) => {
      benih = (benih * 1_103_515_245 + 12_345) % 2_147_483_648
      return Math.floor((benih / 2_147_483_648) * maks)
    }
    for (let n = 0; n < 500; n++) {
      const daftarOrang = Array.from({ length: 1 + acak(9) }, (_, i) => orang(`O${i}`))
      const daftarItem = Array.from({ length: 1 + acak(12) }, (_, i) => {
        const peserta = daftarOrang.filter(() => acak(2) === 1).map((o) => o.id)
        const isi = item(`I${i}`, acak(150_000), peserta.length ? peserta : ['o0'], 1 + acak(5))
        for (const id of Object.keys(isi.porsi)) isi.porsi[id] = 1 + acak(isi.jumlah)
        return isi
      })
      const dasar = contohBrief({
        orang: daftarOrang,
        item: daftarItem,
        service: acak(1_100) / 100,
        pajak: acak(1_200) / 100,
      })
      const subtotal = hitungTotal(dasar).subtotal
      pastikanPas(dasar)
      pastikanPas({ ...dasar, diskon: { jenis: 'rp', nilai: acak(subtotal + 1) } })
      pastikanPas({ ...dasar, diskon: { jenis: 'persen', nilai: acak(10_001) / 100 } })
    }
  })
})

describe('batas', () => {
  it('diskon 100% membuat semua orang bayar 0', () => {
    const tagihan = contohBrief({ diskon: { jenis: 'persen', nilai: 100 } })
    expect(hitungPembagian(tagihan).map((b) => b.total)).toEqual([0, 0])
  })

  it('semua item gratis', () => {
    pastikanPas(contohBrief({ item: [item('Air putih', 0, ['andi', 'budi'])] }))
  })

  it('orang tanpa item bayar 0', () => {
    const tagihan = contohBrief({ orang: [orang('Andi'), orang('Budi'), orang('Sari')] })
    expect(hitungPembagian(tagihan)[2]).toMatchObject({ nama: 'Sari', item: [], total: 0 })
    pastikanPas(tagihan)
  })

  it('menolak item tanpa peserta', () => {
    const tagihan = contohBrief({ item: [item('Tahu', 5_000, [])] })
    expect(() => hitungPembagian(tagihan)).toThrow(RangeError)
  })

  it('menolak diskon melebihi subtotal', () => {
    const tagihan = contohBrief({ diskon: { jenis: 'rp', nilai: 100_001 } })
    expect(() => hitungTotal(tagihan)).toThrow(RangeError)
  })
})
