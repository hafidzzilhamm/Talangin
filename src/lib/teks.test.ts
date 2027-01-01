import { describe, expect, it } from 'vitest'
import { contohBrief, item, orang } from './contoh'
import { bacaAngka, bacaPersen, formatAngka, formatPersen, formatRupiah } from './format'
import { hitungPembagian } from './hitung'
import { bacaTagihan } from './penyimpanan'
import { buatRingkasan, buatTagih, labelItem, rincianOrang, tautanWhatsApp } from './ringkasan'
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

  it('dengan rincian dan nama tempat', () => {
    const teks = buatRingkasan(
      contohBrief({ tempat: ' Warung Bu Tini ', diskon: { jenis: 'rp', nilai: 10_000 } }),
      { rincian: true },
    )
    expect(teks).toBe(
      [
        'Patungan makan di Warung Bu Tini',
        'Total tagihan: Rp103.950',
        '',
        '- Budi: Rp57.172',
        '   Ayam bakar: 40.000',
        '   Es teh pitcher (dibagi 2): 15.000',
        '   Diskon: -5.500',
        '   Service 5%: 2.475',
        '   Pajak 10%: 5.197',
        '',
        '- Andi: Rp46.778 (udah bayar duluan)',
        '   Nasi goreng: 30.000',
        '   Es teh pitcher (dibagi 2): 15.000',
        '   Diskon: -4.500',
        '   Service 5%: 2.025',
        '   Pajak 10%: 4.253',
        '',
        'Transfer ke Andi, ya!',
        'BCA 1234567890 a.n. Andi',
      ].join('\n'),
    )
  })

  it('jumlah rincian sama dengan total orangnya', () => {
    const tagihan = contohBrief({ diskon: { jenis: 'persen', nilai: 12.5 }, pajak: 11 })
    for (const o of hitungPembagian(tagihan))
      expect(rincianOrang(o, tagihan).reduce((a, i) => a + i.nilai, 0)).toBe(o.total)
  })

  it('menandai yang udah transfer, kecuali nominalnya sudah berubah', () => {
    expect(buatRingkasan(contohBrief({ lunas: { budi: 63_525 } }))).toContain('Rp63.525 (udah transfer)')
    expect(buatRingkasan(contohBrief({ lunas: { budi: 60_000 } }))).not.toContain('udah transfer')
  })

  it('pesan tagih hanya berisi yang belum transfer, termasuk yang tandanya gugur', () => {
    const tiga = contohBrief({
      tempat: 'Warung Bu Tini',
      orang: [...contohBrief().orang, orang('Cici'), orang('Dewi')],
      item: [item('Soto', 20_000, ['andi', 'budi', 'cici'], 3)],
      service: 0,
      pajak: 0,
      lunas: { budi: 20_000, cici: 15_000 },
    })
    expect(buatTagih(tiga, { tebal: true })).toBe(
      [
        '*Belum transfer buat makan di Warung Bu Tini*',
        '',
        '- Cici: *Rp20.000*',
        '',
        'Transfer ke *Andi*, ya!',
        'BCA 1234567890 a.n. Andi',
      ].join('\n'),
    )
    expect(buatTagih({ ...tiga, tempat: '' }, { rincian: true })).toContain(
      'Belum transfer buat makan\n\n- Cici: Rp20.000\n   Soto (dibagi 3): 20.000\n',
    )
  })

  it('rincian menyediakan nama item tanpa keterangan pembagian, untuk gambar', () => {
    const tagihan = contohBrief({ item: [item('Es teh', 5_000, ['andi', 'budi'], 2)] })
    const [es] = rincianOrang(hitungPembagian(tagihan)[0]!, tagihan)
    expect(es).toMatchObject({ label: 'Es teh (dibagi 2)', nama: 'Es teh', nilai: 5_000 })
  })

  it('label item menyebut porsi hanya kalau tidak sama rata', () => {
    const dasar = { itemId: 'x', nama: 'Es teh', nilai: 0 }
    expect(labelItem({ ...dasar, dibagi: 1, porsi: 4, totalPorsi: 4 })).toBe('Es teh')
    expect(labelItem({ ...dasar, dibagi: 2, porsi: 2, totalPorsi: 4 })).toBe('Es teh (dibagi 2)')
    expect(labelItem({ ...dasar, dibagi: 3, porsi: 2, totalPorsi: 4 })).toBe('Es teh (2 dari 4 porsi)')
  })

  it('tautan WhatsApp aman untuk karakter khusus', () => {
    const teks = 'Nasi & teh #1\n50%'
    const url = new URL(tautanWhatsApp(teks))
    expect(url.origin + url.pathname).toBe('https://wa.me/')
    expect(url.searchParams.get('text')).toBe(teks)
  })
})

describe('bacaTagihan', () => {
  it('data lama dengan daftar peserta, tanpa porsi dan lunas, tetap terbaca', () => {
    const { orang, item, service, pajak, pembayarId } = contohBrief()
    const lama = {
      orang,
      item: item.map(({ porsi, ...i }) => ({ ...i, peserta: Object.keys(porsi) })),
      service,
      pajak,
      pembayarId,
    }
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
    data.item[1]!.porsi = { budi: 5, hantu: 1 }
    data.lunas = { budi: 40_000, hantu: 1 }
    const hasil = bacaTagihan(JSON.stringify(data))
    expect(hasil.item.map((i) => i.porsi)).toEqual([{ budi: 1 }, { andi: 1, budi: 1 }])
    expect(hasil.lunas).toEqual({ budi: 40_000 })
    expect(hasil.pembayarId).toBeNull()
  })
})
