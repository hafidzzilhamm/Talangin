import { describe, expect, it } from 'vitest'
import { namaBerkas, potongBaris } from './gambarTagihan'
import { kotakDiAsli } from './miring'

describe('potongBaris', () => {
  const potong = (teks: string) => potongBaris(teks, 10, (t) => Array.from(t).length)

  it('memotong di antara kata dan menjaga ganti baris', () => {
    expect(potong('Nasi goreng kampung')).toEqual(['Nasi', 'goreng', 'kampung'])
    expect(potong('BCA 123\na.n. Andi')).toEqual(['BCA 123', 'a.n. Andi'])
  })

  it('memotong kata yang kepanjangan per huruf, tanpa merusak emoji', () => {
    expect(potong('ab Kepitingsausss')).toEqual(['ab', 'Kepitingsa', 'usss'])
    expect(potong('😀'.repeat(12))).toEqual(['😀'.repeat(10), '😀😀'])
  })

  it('teks kosong tidak makan tempat', () => {
    expect(potong('  ')).toEqual([])
  })
})

it('namaBerkas aman dipakai di semua perangkat', () => {
  expect(namaBerkas({ tempat: ' Crêpe "Bu Tini" / 2 ' })).toBe('talangin-crepe-bu-tini-2.png')
  expect(namaBerkas({ tempat: '🍜' })).toBe('talangin-tagihan.png')
})

it('kotakDiAsli mengembalikan kotak dari foto yang diputar', () => {
  const kotak = { x: 40, y: 10, lebar: 20, tinggi: 10 }
  const ukuran = { width: 100, height: 200 }
  expect(kotakDiAsli([kotak], 0, ukuran, ukuran)).toEqual([kotak])

  // Diputar 90 derajat searah jarum jam: yang di tengah atas asalnya dari tengah kiri.
  const [k] = kotakDiAsli([{ x: 90, y: 0, lebar: 20, tinggi: 10 }], Math.PI / 2, { width: 200, height: 100 }, ukuran)
  expect(k!.x + k!.lebar / 2).toBeCloseTo(5)
  expect(k!.y + k!.tinggi / 2).toBeCloseTo(100)
})
