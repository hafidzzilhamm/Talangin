import { describe, expect, it } from 'vitest'
import { contohBrief } from './contoh'
import { bacaAngka, bacaPersen, formatAngka, formatPersen, formatRupiah } from './format'
import { bacaTagihan } from './penyimpanan'
import { buatRingkasan, tautanWhatsApp } from './ringkasan'
import { tagihanKosong } from './tagihan'

describe('format', () => {
  it('menulis Rupiah dan persen gaya Indonesia', () => {
    expect(formatAngka(25_000)).toBe('25.000')
    expect(formatRupiah(1_250_000)).toBe('Rp1.250.000')
    expect(formatRupiah(-500)).toBe('-Rp500')
    expect(formatPersen(5.5)).toBe('5,5')
  })

  it.each([
    ['25.000', 25_000],
    ['Rp 25.000,00', 25_000],
    ['25,000', 25_000],
    ['007', 7],
    ['0', 0],
    ['-5.000', -5_000],
    ['', null],
    ['abc', null],
  ])('bacaAngka(%j) = %j', (teks, hasil) => {
    expect(bacaAngka(teks)).toBe(hasil)
  })

  it.each([
    ['5,5', 5.5],
    ['5.25', 5.25],
    ['10%', 10],
    ['5,', 5],
    [',5', 0.5],
    ['-3', -3],
    ['', 0],
  ])('bacaPersen(%j) = %j', (teks, hasil) => {
    expect(bacaPersen(teks)).toBe(hasil)
  })
})

describe('ringkasan', () => {
  it('berisi total per orang, siapa yang dibayar, dan rekening', () => {
    expect(buatRingkasan(contohBrief(), { tebal: true })).toBe(
      [
        '*Patungan makan*',
        'Total tagihan: Rp115.500',
        '',
        '- Budi: *Rp63.525*',
        '- Andi: *Rp51.975* (udah bayar duluan)',
        '',
        'Transfer ke *Andi*, ya!',
        'BCA 1234567890 a.n. Andi',
      ].join('\n'),
    )
  })

  it('versi salin tanpa bintang, dan tanpa baris rekening kalau kosong', () => {
    const teks = buatRingkasan(contohBrief({ pembayarId: 'budi' }))
    expect(teks).not.toContain('*')
    expect(teks.endsWith('Transfer ke Budi, ya!')).toBe(true)
  })

  it('tautan WhatsApp aman untuk karakter khusus', () => {
    const teks = 'Nasi & teh #1\n50%'
    const url = new URL(tautanWhatsApp(teks))
    expect(url.origin + url.pathname).toBe('https://wa.me/')
    expect(url.searchParams.get('text')).toBe(teks)
  })
})

describe('bacaTagihan', () => {
  it('data lama tanpa totalStruk tetap terbaca', () => {
    const { totalStruk: _, ...lama } = contohBrief()
    expect(bacaTagihan(JSON.stringify(lama))).toEqual(contohBrief())
  })

  it('bolak-balik tanpa berubah', () => {
    expect(bacaTagihan(JSON.stringify(contohBrief()))).toEqual(contohBrief())
  })

  it.each([null, '', 'rusak{', '[]', '42', '{"orang":5,"item":[null]}'])(
    'data rusak %j jadi tagihan kosong',
    (json) => {
      expect(bacaTagihan(json)).toEqual(tagihanKosong())
    },
  )

  it('membuang item tidak valid dan peserta yang tidak dikenal', () => {
    const data = contohBrief({ pembayarId: 'hantu' })
    data.item[0]!.harga = -1
    data.item[1]!.peserta = ['budi', 'hantu']
    const hasil = bacaTagihan(JSON.stringify(data))
    expect(hasil.item.map((i) => i.peserta)).toEqual([['budi'], ['andi', 'budi']])
    expect(hasil.pembayarId).toBeNull()
  })
})
