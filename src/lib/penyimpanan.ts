import type { Item, Orang, Tagihan, Teman } from '../types'
import { batasiPorsi } from './tagihan'
import { cekItem } from './validasi'

// Kuncinya memakai nama lama aplikasi, sengaja tidak diganti supaya data yang sudah tersimpan tetap terbaca.
const KUNCI_TAGIHAN = 'talangin:tagihan:v1'
const KUNCI_RIWAYAT = 'talangin:riwayat:v1'
const KUNCI_TEMAN = 'talangin:teman:v1'

type Mentah = Record<string, unknown>
const objek = (x: unknown): Mentah => (typeof x === 'object' && x !== null ? (x as Mentah) : {})
const daftar = (x: unknown): Mentah[] => (Array.isArray(x) ? x.map(objek) : [])
const teks = (x: unknown) => (typeof x === 'string' ? x : '')
const nomor = (x: unknown) => (typeof x === 'number' && Number.isFinite(x) ? x : 0)


function urai(json: string | null): unknown {
  try {
    return JSON.parse(json ?? 'null')
  } catch {
    return null
  }
}

/** Hanya angka positif milik orang yang dikenal. */
const angkaPerOrang = (x: unknown, idOrang: Set<string>): Record<string, number> =>
  Object.fromEntries(
    Object.entries(objek(x))
      .map(([id, nilai]): [string, number] => [id, Math.round(nomor(nilai))])
      .filter(([id, nilai]) => idOrang.has(id) && nilai > 0),
  )

/** Membuang bagian yang rusak, supaya aplikasi tidak pernah macet. */
function rapikanTagihan(mentah: unknown): Tagihan {
  const data = objek(mentah)

  const orang: Orang[] = daftar(data.orang)
    .map((o) => ({ id: teks(o.id), nama: teks(o.nama), rekening: teks(o.rekening) }))
    .filter((o) => o.id && o.nama)
  const idOrang = new Set(orang.map((o) => o.id))

  const item: Item[] = daftar(data.item)
    .map((i) => ({
      id: teks(i.id),
      nama: teks(i.nama),
      harga: Math.round(nomor(i.harga)),
      jumlah: Math.round(nomor(i.jumlah)),
      // Data lama menyimpan daftar peserta tanpa porsi. Semuanya dianggap satu porsi.
      porsi: angkaPerOrang(
        Array.isArray(i.peserta) ? Object.fromEntries(i.peserta.map((id) => [id, 1])) : i.porsi,
        idOrang,
      ),
    }))
    .filter((i) => i.id && Object.keys(cekItem(i)).length === 0)
    .map(batasiPorsi)

  const diskon = objek(data.diskon)
  const jenis = diskon.jenis === 'persen' ? 'persen' : 'rp'
  const nilai = nomor(diskon.nilai)
  const pembayarId = teks(data.pembayarId)
  return {
    tempat: teks(data.tempat),
    orang,
    item,
    diskon: { jenis, nilai: jenis === 'rp' ? Math.round(nilai) : nilai },
    service: nomor(data.service),
    pajak: nomor(data.pajak),
    pembayarId: idOrang.has(pembayarId) ? pembayarId : null,
    totalStruk: nomor(data.totalStruk) > 0 ? Math.round(nomor(data.totalStruk)) : null,
    lunas: angkaPerOrang(data.lunas, idOrang),
    waktu: Math.max(0, nomor(data.waktu)),
  }
}

export const bacaTagihan = (json: string | null): Tagihan => rapikanTagihan(urai(json))

export const bacaRiwayat = (json: string | null): Tagihan[] =>
  daftar(urai(json))
    .map(rapikanTagihan)
    .filter((t) => t.item.length > 0 && t.waktu > 0)

export const bacaTeman = (json: string | null): Teman[] =>
  daftar(urai(json))
    .map((t) => ({ nama: teks(t.nama), rekening: teks(t.rekening) }))
    .filter((t) => t.nama)

function ambil(kunci: string): string | null {
  try {
    return localStorage.getItem(kunci)
  } catch {
    return null
  }
}

function simpan(kunci: string, isi: unknown) {
  try {
    localStorage.setItem(kunci, JSON.stringify(isi))
  } catch {
    // Penyimpanan penuh atau diblokir: aplikasi tetap jalan, hanya tidak tersimpan.
  }
}

export function muatTagihan(): Tagihan {
  const tagihan = bacaTagihan(ambil(KUNCI_TAGIHAN))
  // Data dari sebelum ada riwayat belum punya waktu.
  return tagihan.item.length > 0 && tagihan.waktu === 0 ? { ...tagihan, waktu: Date.now() } : tagihan
}
export const muatRiwayat = () => bacaRiwayat(ambil(KUNCI_RIWAYAT))
export const muatTeman = () => bacaTeman(ambil(KUNCI_TEMAN))

export const simpanTagihan = (tagihan: Tagihan) => simpan(KUNCI_TAGIHAN, tagihan)
export const simpanRiwayat = (riwayat: Tagihan[]) => simpan(KUNCI_RIWAYAT, riwayat)
export const simpanTeman = (teman: Teman[]) => simpan(KUNCI_TEMAN, teman)
