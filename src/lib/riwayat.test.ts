import { describe, expect, it } from 'vitest'
import { contohBrief, item, orang } from './contoh'
import { bacaRiwayat, bacaTeman } from './penyimpanan'
import { arsipkan, ingatTeman, RIWAYAT_MAKS, statusTagihan, TEMAN_MAKS } from './riwayat'
import { aturPorsi, batasiPorsi, itemBelumDipilih, pilihSemua, tagihanKosong, tambahPorsi } from './tagihan'

describe('porsi', () => {
  const teh = item('Es teh', 8_000, [], 3)
  const [andi, budi] = [orang('Andi'), orang('Budi')]

  it('ketukan menambah porsi, lalu kembali tidak ikut', () => {
    let i = teh
    const urut = [1, 2, 3, undefined, 1].map((harapan) => {
      i = tambahPorsi(i, 'andi')
      return i.porsi.andi === harapan
    })
    expect(urut).not.toContain(false)
  })

  it('item satuan cukup ikut atau tidak', () => {
    const satu = tambahPorsi({ ...teh, jumlah: 1 }, 'andi')
    expect(satu.porsi).toEqual({ andi: 1 })
    expect(tambahPorsi(satu, 'andi').porsi).toEqual({})
  })

  it('"Semua" mempertahankan porsi yang sudah diatur, ketukan kedua mengosongkan', () => {
    const semua = pilihSemua(aturPorsi(teh, 'andi', 2), [andi, budi])
    expect(semua.porsi).toEqual({ andi: 2, budi: 1 })
    expect(pilihSemua(semua, [andi, budi]).porsi).toEqual({})
  })

  it('jumlah item dikurangi, porsinya ikut turun', () => {
    expect(batasiPorsi({ ...teh, jumlah: 1, porsi: { andi: 3, budi: 1 } }).porsi).toEqual({ andi: 1, budi: 1 })
  })
})

it('itemBelumDipilih mencari ke bawah dulu, lalu memutar dari atas', () => {
  const daftar = [item('A', 1, []), item('B', 1, ['andi']), item('C', 1, []), item('D', 1, ['andi'])]
  const cari = (setelah?: string) => itemBelumDipilih(daftar, setelah)?.id
  expect([cari(), cari('a'), cari('b'), cari('d'), cari('c')]).toEqual(['a', 'c', 'c', 'a', 'a'])
  expect(itemBelumDipilih([item('A', 1, [])], 'a')).toBeUndefined()
})

describe('arsipkan', () => {
  it('terbaru di atas, tidak dobel, dan melewati tagihan tanpa item', () => {
    const lama = contohBrief({ waktu: 1 })
    const baru = contohBrief({ waktu: 2 })
    expect(arsipkan(arsipkan([], baru), lama)).toEqual([baru, lama])
    const diubah = contohBrief({ waktu: 1, pajak: 11 })
    expect(arsipkan([baru, lama], diubah)).toEqual([baru, diubah])
    expect(arsipkan([lama], tagihanKosong())).toEqual([lama])
  })

  it('jumlahnya dibatasi, yang paling lama dibuang', () => {
    const penuh = Array.from({ length: RIWAYAT_MAKS }, (_, i) => contohBrief({ waktu: RIWAYAT_MAKS - i }))
    const hasil = arsipkan(penuh, contohBrief({ waktu: 999 }))
    expect(hasil).toHaveLength(RIWAYAT_MAKS)
    expect([hasil[0]!.waktu, hasil.at(-1)!.waktu]).toEqual([999, 2])
  })
})

describe('statusTagihan', () => {
  it('belum lengkap berarti draf', () => {
    expect(statusTagihan(contohBrief({ pembayarId: null }))).toEqual({ jenis: 'draf' })
  })

  it('menghitung yang belum transfer', () => {
    expect(statusTagihan(contohBrief())).toEqual({ jenis: 'jalan', lunas: 0, dari: 1, kurang: 63_525 })
    expect(statusTagihan(contohBrief({ lunas: { budi: 63_525 } }))).toEqual({ jenis: 'lunas' })
  })

  it('tanda transfer gugur kalau tagihannya berubah', () => {
    expect(statusTagihan(contohBrief({ lunas: { budi: 63_525 }, pajak: 11 }))).toMatchObject({ jenis: 'jalan', lunas: 0 })
  })

  it('yang bagiannya Rp0 tidak ditagih', () => {
    const tagihan = contohBrief({ item: [item('Nasi', 10_000, ['andi'])] })
    expect(statusTagihan(tagihan)).toEqual({ jenis: 'lunas' })
  })
})

describe('ingatTeman', () => {
  it('terbaru di depan, tidak dobel, dan rekening lama tidak hilang', () => {
    const teman = [
      { nama: 'Sari', rekening: '' },
      { nama: 'budi', rekening: 'DANA 0812' },
    ]
    expect(ingatTeman(teman, [orang('Andi', 'BCA 1'), orang('Budi')])).toEqual([
      { nama: 'Andi', rekening: 'BCA 1' },
      { nama: 'Budi', rekening: 'DANA 0812' },
      { nama: 'Sari', rekening: '' },
    ])
  })

  it('jumlahnya dibatasi', () => {
    const banyak = Array.from({ length: 60 }, (_, i) => orang(`O${i}`))
    expect(ingatTeman([], banyak)).toHaveLength(TEMAN_MAKS)
  })
})

describe('data tersimpan', () => {
  it('riwayat bolak-balik tanpa berubah, yang rusak dibuang', () => {
    const tagihan = contohBrief({ waktu: 5, tempat: 'Warung', lunas: { budi: 63_525 } })
    expect(bacaRiwayat(JSON.stringify([tagihan, null, { waktu: 3 }, contohBrief()]))).toEqual([tagihan])
  })

  it.each([null, 'rusak{', '{}', '42'])('%j jadi kosong', (json) => {
    expect(bacaRiwayat(json)).toEqual([])
    expect(bacaTeman(json)).toEqual([])
  })
})
