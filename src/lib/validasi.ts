import type { Diskon, Orang, Tagihan } from '../types'
import { hitungSubtotal } from './hitung'
import { cariPembayar, jumlahPeserta } from './tagihan'

export const HARGA_MAKS = 100_000_000
export const JUMLAH_MAKS = 999
export const NAMA_ITEM_MAKS = 80
export const TEMPAT_MAKS = 60

export const rapikanNama = (nama: string) => nama.trim().replace(/\s+/g, ' ')

export function cekNama(nama: string, orang: Orang[]): string | null {
  const rapi = rapikanNama(nama)
  if (rapi === '') return 'Isi namanya dulu.'
  const kecil = rapi.toLocaleLowerCase('id')
  if (orang.some((o) => o.nama.toLocaleLowerCase('id') === kecil))
    return `${rapi} udah ada. Pakai nama lain, misalnya ${rapi} 2.`
  return null
}

export interface DrafItem {
  nama: string
  harga: number | null
  jumlah: number | null
}

export type SalahItem = Partial<Record<keyof DrafItem, string>>

export function cekItem({ nama, harga, jumlah }: DrafItem): SalahItem {
  const salah: SalahItem = {}
  if (rapikanNama(nama) === '') salah.nama = 'Isi nama itemnya dulu.'

  if (harga === null) salah.harga = 'Isi harganya dulu.'
  else if (harga < 0) salah.harga = 'Harga nggak boleh minus.'
  else if (harga > HARGA_MAKS) salah.harga = 'Harga maksimal Rp100.000.000.'

  if (jumlah === null || jumlah < 1) salah.jumlah = 'Jumlah minimal 1.'
  else if (jumlah > JUMLAH_MAKS) salah.jumlah = `Jumlah maksimal ${JUMLAH_MAKS}.`

  return salah
}

export function cekPersen(nilai: number, label: string): string | null {
  if (nilai < 0) return `${label} nggak boleh minus.`
  if (nilai > 100) return `${label} maksimal 100%.`
  return null
}

export function cekDiskon(diskon: Diskon, subtotal: number): string | null {
  if (diskon.jenis === 'persen') return cekPersen(diskon.nilai, 'Diskon')
  if (diskon.nilai < 0) return 'Diskon nggak boleh minus.'
  if (diskon.nilai > subtotal) return 'Diskon melebihi subtotal. Kecilin nilainya.'
  return null
}

/** Biaya sudah masuk akal, jadi total tagihan aman dihitung. */
export const biayaValid = (tagihan: Tagihan) =>
  cekDiskon(tagihan.diskon, hitungSubtotal(tagihan)) === null &&
  cekPersen(tagihan.service, 'Service') === null &&
  cekPersen(tagihan.pajak, 'Pajak') === null

export interface Masalah {
  /** Id elemen di halaman yang perlu dibereskan. */
  target: string
  pesan: string
}

/** Hal yang harus dibereskan sebelum hasil boleh tampil, urut dari atas halaman. */
export function cekSiap(tagihan: Tagihan): Masalah[] {
  const masalah: Masalah[] = []
  const tambah = (target: string, pesan: string | null) => {
    if (pesan) masalah.push({ target, pesan })
  }

  if (tagihan.orang.length === 0) tambah('orang', 'Tambah dulu siapa yang ikut makan.')
  if (tagihan.item.length === 0) tambah('item', 'Tambah dulu makanan atau minumannya.')
  for (const item of tagihan.item)
    if (jumlahPeserta(item) === 0) tambah(`item-${item.id}`, `Pilih siapa yang ikut ${item.nama}.`)
  tambah('diskon', cekDiskon(tagihan.diskon, hitungSubtotal(tagihan)))
  tambah('service', cekPersen(tagihan.service, 'Service'))
  tambah('pajak', cekPersen(tagihan.pajak, 'Pajak'))
  if (tagihan.orang.length > 0 && !cariPembayar(tagihan))
    tambah('pembayar', 'Pilih siapa yang bayar duluan.')

  return masalah
}
