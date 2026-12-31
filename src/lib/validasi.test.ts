import { describe, expect, it } from 'vitest'
import { contohBrief, item, orang } from './contoh'
import { hapusOrang, itemMilik, tagihanKosong } from './tagihan'
import { cekDiskon, cekItem, cekNama, cekPersen, cekSiap } from './validasi'

describe('cekItem', () => {
  const benar = { nama: 'Soto', harga: 20_000, jumlah: 1 }

  it('menerima item wajar dan item gratis', () => {
    expect(cekItem(benar)).toEqual({})
    expect(cekItem({ ...benar, harga: 0 })).toEqual({})
  })

  it.each([
    ['harga', { ...benar, harga: -1 }],
    ['harga', { ...benar, harga: null }],
    ['jumlah', { ...benar, jumlah: 0 }],
    ['jumlah', { ...benar, jumlah: -2 }],
    ['jumlah', { ...benar, jumlah: null }],
    ['nama', { ...benar, nama: '  ' }],
  ])('menolak %s yang salah', (bidang, draf) => {
    expect(Object.keys(cekItem(draf))).toEqual([bidang])
  })
})

describe('cekDiskon', () => {
  it('menolak yang melebihi subtotal, menerima yang pas', () => {
    expect(cekDiskon({ jenis: 'rp', nilai: 50_001 }, 50_000)).toMatch(/melebihi/)
    expect(cekDiskon({ jenis: 'rp', nilai: 50_000 }, 50_000)).toBeNull()
    expect(cekDiskon({ jenis: 'persen', nilai: 100.01 }, 50_000)).toMatch(/100%/)
    expect(cekDiskon({ jenis: 'persen', nilai: 100 }, 50_000)).toBeNull()
  })

  it('menolak nilai minus', () => {
    expect(cekDiskon({ jenis: 'rp', nilai: -1 }, 50_000)).toMatch(/minus/)
    expect(cekPersen(-1, 'Pajak')).toMatch(/minus/)
  })
})

it('cekNama menolak nama kosong dan kembar tanpa peduli huruf besar', () => {
  expect(cekNama(' ', [])).not.toBeNull()
  expect(cekNama(' andi ', [orang('Andi')])).not.toBeNull()
  expect(cekNama('Sari', [orang('Andi')])).toBeNull()
})

describe('cekSiap', () => {
  it('tagihan lengkap siap ditampilkan', () => {
    expect(cekSiap(contohBrief())).toEqual([])
  })

  it('tagihan kosong belum siap', () => {
    expect(cekSiap(tagihanKosong()).map((m) => m.target)).toEqual(['orang', 'item'])
  })

  it('item tanpa peserta menahan hasil', () => {
    const tagihan = contohBrief({ item: [item('Tahu isi', 3_000, [])] })
    expect(cekSiap(tagihan).map((m) => m.target)).toEqual(['item-tahu-isi'])
  })

  it('pembayar wajib dipilih', () => {
    expect(cekSiap(contohBrief({ pembayarId: null })).map((m) => m.target)).toEqual(['pembayar'])
  })
})

describe('hapusOrang', () => {
  it('melepas orang dari item dan pilihan pembayar', () => {
    const sebelum = contohBrief()
    expect(itemMilik(sebelum, 'andi')).toHaveLength(2)

    const sesudah = hapusOrang(sebelum, 'andi')
    expect(sesudah.orang.map((o) => o.nama)).toEqual(['Budi'])
    expect(sesudah.item.map((i) => i.porsi)).toEqual([{}, { budi: 1 }, { budi: 1 }])
    expect(sesudah.pembayarId).toBeNull()
    expect(cekSiap(sesudah).map((m) => m.target)).toEqual(['item-nasi-goreng', 'pembayar'])
  })
})
