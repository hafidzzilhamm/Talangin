import type { Item, Orang, Tagihan } from '../types'
import { tagihanKosong } from './tagihan'
import { cekItem } from './validasi'

const KUNCI_TAGIHAN = 'talangin:tagihan:v1'

type Mentah = Record<string, unknown>
const objek = (x: unknown): Mentah => (typeof x === 'object' && x !== null ? (x as Mentah) : {})
const daftar = (x: unknown): Mentah[] => (Array.isArray(x) ? x.map(objek) : [])
const teks = (x: unknown) => (typeof x === 'string' ? x : '')
const nomor = (x: unknown) => (typeof x === 'number' && Number.isFinite(x) ? x : 0)

/** Membaca data tersimpan dan membuang bagian yang rusak, supaya aplikasi tidak pernah macet. */
export function bacaTagihan(json: string | null): Tagihan {
  let data: Mentah
  try {
    data = objek(JSON.parse(json ?? 'null'))
  } catch {
    return tagihanKosong()
  }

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
      peserta: Array.isArray(i.peserta) ? i.peserta.filter((id) => idOrang.has(id)) : [],
    }))
    .filter((i) => i.id && Object.keys(cekItem(i)).length === 0)

  const diskon = objek(data.diskon)
  const jenis = diskon.jenis === 'persen' ? 'persen' : 'rp'
  const nilai = nomor(diskon.nilai)
  const pembayarId = teks(data.pembayarId)
  return {
    orang,
    item,
    diskon: { jenis, nilai: jenis === 'rp' ? Math.round(nilai) : nilai },
    service: nomor(data.service),
    pajak: nomor(data.pajak),
    pembayarId: idOrang.has(pembayarId) ? pembayarId : null,
    totalStruk: nomor(data.totalStruk) > 0 ? Math.round(nomor(data.totalStruk)) : null,
  }
}

export function muatTagihan(): Tagihan {
  try {
    return bacaTagihan(localStorage.getItem(KUNCI_TAGIHAN))
  } catch {
    return tagihanKosong()
  }
}

export function simpanTagihan(tagihan: Tagihan) {
  try {
    localStorage.setItem(KUNCI_TAGIHAN, JSON.stringify(tagihan))
  } catch {
    // Penyimpanan penuh atau diblokir: aplikasi tetap jalan, hanya tidak tersimpan.
  }
}
