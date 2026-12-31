import { hitungSubtotal } from './hitung'
import { HARGA_MAKS, JUMLAH_MAKS, NAMA_ITEM_MAKS } from './validasi'

/** Satu potongan tulisan yang ditemukan di foto, posisinya dalam piksel. */
export interface Tulisan {
  teks: string
  x: number
  y: number
  lebar: number
  tinggi: number
}

export interface ItemStruk {
  nama: string
  harga: number
  jumlah: number
}

export interface IsiStruk {
  item: ItemStruk[]
  /** Dalam Rupiah. */
  diskon: number
  /** Dalam persen, seperti di tagihan. */
  service: number
  pajak: number
  /** Total yang tertulis di struk, untuk dicocokkan. */
  total: number | null
}

/**
 * Menyusun potongan tulisan menjadi baris struk, dari atas ke bawah dan kiri ke kanan.
 * Foto miring membuat harga di kanan tidak sejajar dengan namanya di kiri, dan kemiringannya bisa
 * berubah dari atas ke bawah. Jadi dicari dulu kemiringan yang paling banyak menyejajarkan tulisan.
 */
export function susunBaris(tulisan: Tulisan[]): string[] {
  const isi = tulisan.filter((t) => /[\p{L}\d]/u.test(t.teks))
  if (isi.length === 0) return []

  const tinggi = isi.map((t) => t.tinggi).toSorted((a, b) => a - b)[Math.floor(isi.length / 2)]!
  const xs = isi.map((t) => t.x + t.lebar / 2)
  const ys = isi.map((t) => t.y + t.tinggi / 2)
  const tengahX = (Math.min(...xs) + Math.max(...xs)) / 2
  const atas = Math.min(...ys)
  const rentang = Math.max(...ys) - atas || 1
  const luruskan = (i: number, miringAtas: number, miringBawah: number) => {
    const posisi = (ys[i]! - atas) / rentang
    return ys[i]! - (miringAtas + (miringBawah - miringAtas) * posisi) * (xs[i]! - tengahX)
  }

  // Hanya pasangan bersebelahan (tidak bertumpuk) yang bisa sebaris.
  const pasangan: [number, number][] = []
  for (let i = 0; i < isi.length; i++)
    for (let j = i + 1; j < isi.length; j++) {
      const [a, b] = [isi[i]!, isi[j]!]
      const terpisah = a.x + a.lebar <= b.x + tinggi / 2 || b.x + b.lebar <= a.x + tinggi / 2
      if (terpisah && Math.abs(ys[i]! - ys[j]!) < tinggi * 4) pasangan.push([i, j])
    }

  let terbaik = { nilai: -Infinity, atas: 0, bawah: 0 }
  for (let a = -12; a <= 12; a++)
    for (let b = -12; b <= 12; b++) {
      if (Math.abs(a - b) > 8) continue
      const [miringAtas, miringBawah] = [a / 100, b / 100]
      let nilai = -(Math.abs(a) + Math.abs(b)) * 0.01 * Math.sqrt(isi.length)
      for (const [i, j] of pasangan) {
        const beda =
          (luruskan(i, miringAtas, miringBawah) - luruskan(j, miringAtas, miringBawah)) / tinggi
        nilai += Math.exp(-beda * beda * 16)
      }
      if (nilai > terbaik.nilai) terbaik = { nilai, atas: miringAtas, bawah: miringBawah }
    }

  const urut = isi
    .map((t, i) => ({ t, y: luruskan(i, terbaik.atas, terbaik.bawah) }))
    .toSorted((a, b) => a.y - b.y)
  const baris: { y: number; isi: Tulisan[] }[] = []
  for (const { t, y } of urut) {
    const akhir = baris.at(-1)
    if (akhir && y - akhir.y < tinggi * 0.5) {
      akhir.isi.push(t)
      akhir.y += (y - akhir.y) / akhir.isi.length
    } else baris.push({ y, isi: [t] })
  }
  return baris.map((b) =>
    b.isi
      .toSorted((p, q) => p.x - q.x)
      .map((t) => t.teks.trim())
      .join(' '),
  )
}

/** Merapikan salah baca yang umum pada angka: "Rp68. 000", "Rρ39.000", "1O.000". */
const rapikanBaris = (baris: string) =>
  baris
    .replace(/[×хχ]/g, 'x')
    .replace(/R[pρP]\.?\s*[lI|](?=\d)/g, 'Rp1')
    .replace(/R[pρP]\.?(?=\s*[\dOo])/g, 'Rp')
    .replace(/(?<=\d[.,]?)[lI|](?=[\d.,])/g, '1')
    .replace(/(?<=\d[.,]?)[Oo](?=[\dOo.,]|\b)/g, '0')
    .replace(/(\d)\s*([.,])\s*(\d{3})(?!\d)/g, '$1$2$3')
    .replace(/\s+/g, ' ')
    .trim()

/** "Ch1cken" -> "Chicken", "Ro11" -> "Roll", "0cha" -> "Ocha". Angka yang berdiri sendiri dibiarkan. */
function rapikanKata(kata: string): string {
  if ((kata.match(/\p{L}/gu)?.length ?? 0) < 2 || !/[01]/.test(kata) || /[2-9]/.test(kata)) return kata
  const besar = !/\p{Ll}/u.test(kata)
  return kata
    .replace(/^0/, 'O')
    .replace(/0/g, besar ? 'O' : 'o')
    .replace(/1(?=1*\p{L})/gu, besar ? 'I' : 'i')
    .replace(/1/g, besar ? 'L' : 'l')
}

const rapikanNamaItem = (nama: string) =>
  nama
    .replace(/^[\s\-–—*.:;,#=+|]+|[\s\-–—*.:;,#=+|@]+$/g, '')
    .split(' ')
    .map(rapikanKata)
    .join(' ')
    .slice(0, NAMA_ITEM_MAKS)
    .trim()

interface Uang {
  nilai: number
  minus: boolean
  /** Ditulis dengan "Rp" atau pemisah ribuan, jadi bukan kode pos atau nomor nota. */
  jelas: boolean
  awal: number
  akhir: number
}

/** Semua nominal di satu baris. Tanpa "Rp" atau pemisah ribuan, angka pendek dianggap jumlah. */
function cariUang(baris: string): Uang[] {
  const pola =
    /(?<![\d.,/#-])(-\s*)?(\()?\s*(-\s*)?(Rp|IDR)?\s*(-\s*)?(\d{1,3}(?:[.,]\d{3})+|\d+)(?:[.,]\d{2})?(?![\d/:%])\)?(-)?/gi
  const hasil: Uang[] = []
  for (const cocok of baris.matchAll(pola)) {
    const angka = cocok[6]!
    const nilai = Number(angka.replace(/\D/g, ''))
    const jelas = cocok[4] !== undefined || /[.,]/.test(angka)
    // "C3089700" itu nomor nota, tapi "x15000" tetap harga.
    const sebelum = baris[cocok.index + cocok[0].indexOf(angka) - 1] ?? ''
    const polos = /^[1-9]\d{3,6}$/.test(angka) && !/[a-wyz]/i.test(sebelum)
    if ((!jelas && !polos) || nilai > HARGA_MAKS) continue
    // "1.129.00": digit terakhirnya hilang. Desimal tidak pernah memakai pemisah yang sama.
    if (/[.,]\d{3}([.,])\d{2}\)?-?$/.test(cocok[0]) && /([.,])\d{3}\1\d{2}\)?-?$/.test(cocok[0])) continue
    hasil.push({
      nilai,
      minus: [1, 2, 3, 5, 7].some((i) => cocok[i] !== undefined),
      jelas,
      awal: cocok.index,
      akhir: cocok.index + cocok[0].length,
    })
  }
  return hasil
}

/** Kop dan keterangan struk. Semua yang terbaca sebelum baris seperti ini bukan item. */
const KEPALA =
  /npwp|telp|phone|\b(tlp|tel|hp|wa|kasir|cashier|waiter|server|table|meja|pax|order|nota|invoice|struk|receipt|trx|tgl|tanggal|date|jam|time|jl|jln|jalan|counter|member|customer|kassa|trans)\b|^no\s*[.:#]|\d{1,2}[-/.]\d{1,2}[-/.]\d{2,4}|\d{1,2}:\d{2}/iu
/** "Sales Type : Normal" atau "Note: pedas": bukan item, tapi bisa muncul di tengah daftar. */
const KETERANGAN = /^[\p{L}\d ]{2,16}\s?:\s*(?!.*\d[.,]\d{3}\b)\S/u
const SUBTOTAL = /sub\s*-?\s*tot|\b(total|jumlah)\s+(item|qty|pesanan|menu)/i
/** Termasuk salah baca seperti "Tatal" dan "TotalBill". */
const KATA_TOTAL = /\bt[oa]t[ao][li]/i
const TOTAL = /\bt[oa]t[ao][li]|^(jumlah|tagihan|amount|balance)\b/i
const SERVICE = /\bserv|\bs\.?c\b|layanan/i
const PAJAK = /\b(ppn|p[b8]\s*[1li]|pbjt|pajak|tax|vat)\b/i
const DISKON = /\b(dis[ck]|diskon|voucher|vcr|potongan|hemat)/i
const PROMO = /\bpromo/i
/** "Amount Paid" adalah uang yang dibayarkan, bukan total tagihan. */
const DIBAYAR = /\b(paid|tender(ed)?)\b/i
const JUMLAH_ITEM = /^\d+\s*(items?|menu|pcs)\.?$/i
const PEMBULATAN = /round|pembulatan/i
const BAYAR =
  /\b(tunai|cash|kembali(an)?|change|bayar|debit|kredit|credit|card|kartu|edc|qris|gopay|ovo|dana|shopeepay|linkaja|bca|bri|bni|mandiri|visa|master(card)?)\b/i
/** Dibayar pas, tanpa kembalian, jadi nominalnya sama dengan total. */
const NONTUNAI = /\b(debit|kredit|credit|qris|gopay|ovo|dana|shopeepay|linkaja)\b/i
/** Kata di baris rincian seperti "2 PCS @ 25.000", bukan nama item. */
const SATUAN = /\b(x|rp|idr|pcs?|pc|pax|porsi|qty|ea|each|bh|buah)\b|@/gi

/** Mengambil jumlah dari teks di luar harga: "2 Nasi", "2x Nasi", "Nasi x2", "Nasi 2". */
function pisahJumlah(teks: string, bolehDiAkhir: boolean): { nama: string; jumlah: number | null } {
  const rapi = teks.replace(/^[l|I](?=\s*x?\s+\p{Lu})/u, '1').trim()
  const depan = /^(\d{1,2})\s*(?:x\s*|(?:pcs?|porsi)?\s+)([\p{L}0].*)$/iu.exec(rapi)
  if (depan && Number(depan[1]) > 0) return { nama: depan[2]!, jumlah: Number(depan[1]) }
  const belakang =
    /^(.+?)\s*(?:x\s*(\d{1,3})|\s(\d{1,3})\s*(?:x|pcs?|porsi)?)\s*@?$/i.exec(rapi)
  const angka = Number(belakang?.[2] ?? (bolehDiAkhir ? belakang?.[3] : 0) ?? 0)
  if (belakang && angka > 0) return { nama: belakang[1]!, jumlah: angka }
  return { nama: rapi, jumlah: null }
}

const adaNama = (teks: string, minimal = 3) =>
  (teks.replace(SATUAN, ' ').match(/\p{L}/gu)?.length ?? 0) >= minimal

/**
 * Persen di struk dipakai kalau cocok dengan nominalnya, atau kalau nominalnya jauh meleset karena
 * salah baca. Selain itu dihitung dari nominal, misalnya kasir yang memajaki sebelum service.
 */
function jadiPersen(nominal: number, dasar: number, tertulis: number | null): number {
  if (nominal === 0 || dasar <= 0) return 0
  if (tertulis !== null) {
    const seharusnya = (dasar * tertulis) / 100
    const meleset = nominal < seharusnya * 0.7 || nominal > seharusnya * 1.3
    if (meleset || Math.abs(seharusnya - nominal) <= 2) return tertulis
  }
  const persen = Math.round((nominal / dasar) * 10_000) / 100
  const bulat = Math.round(persen * 2) / 2
  return Math.abs((dasar * bulat) / 100 - nominal) <= 2 ? bulat : persen
}

/** Menebak isi struk dari barisnya. Hasilnya tetap perlu dicek pengguna. */
export function bacaStruk(barisMentah: string[]): IsiStruk {
  const item: ItemStruk[] = []
  let diskon = 0
  const service = { nominal: 0, persen: null as number | null }
  const pajak = { nominal: 0, persen: null as number | null }
  let total: number | null = null
  /** Cadangan kalau baris totalnya tidak terbaca. */
  let nontunai: number | null = null
  const dibayar: number[] = []
  /** Item yang harganya cuma angka polos, mungkin sebenarnya bagian dari kop. */
  const meragukan = new Set<ItemStruk>()
  let sudahSubtotal = false
  let sudahKepala = false
  let sudahDibayar = false
  /** Baris tanpa harga sejak harga terakhir: nama item berikutnya, atau lanjutan item sebelumnya. */
  let menunggu: string[] = []
  /** Item terakhir namanya sebaris dengan harganya, jadi baris sesudahnya adalah lanjutannya. */
  let bisaDilanjut = false

  const lanjutkanNama = () => {
    const terakhir = item.at(-1)
    if (terakhir && bisaDilanjut && menunggu.length > 0)
      terakhir.nama = [terakhir.nama, ...menunggu.map((m) => rapikanNamaItem(pisahJumlah(m, false).nama))]
        .join(', ')
        .slice(0, NAMA_ITEM_MAKS)
        .trim()
    menunggu = []
  }

  const tambahItem = (nama: string, jumlah: number, nilai: number, jelas: boolean) => {
    const rapi = rapikanNamaItem(nama)
    if (rapi === '' || nilai <= 0) return
    // Kalau tidak habis dibagi, jumlahnya mungkin salah baca. Pakai total barisnya saja.
    const utuh = jumlah >= 1 && jumlah <= JUMLAH_MAKS && nilai % jumlah === 0
    const baru = { nama: rapi, harga: utuh ? nilai / jumlah : nilai, jumlah: utuh ? jumlah : 1 }
    item.push(baru)
    if (!jelas) meragukan.add(baru)
  }

  for (const mentah of barisMentah) {
    const baris = rapikanBaris(mentah)
    const uang = cariUang(baris)
    const akhir = uang.at(-1)
    const label = akhir ? baris.slice(0, uang[0]!.awal).trim() : baris
    /** Dipakai untuk mengenali jenis baris, supaya "T0TAL" tetap terbaca sebagai total. */
    const kunci = label.split(' ').map(rapikanKata).join(' ')
    const persen = /(\d{1,2}(?:[.,]\d{1,2})?)\s*%/.exec(baris)?.[1]?.replace(',', '.')

    const dikenal = [SUBTOTAL, TOTAL, DISKON, PROMO].some((pola) => pola.test(kunci))
    const kepala = KEPALA.test(baris)
    if ((kepala || KETERANGAN.test(baris)) && !dikenal && !akhir?.minus) {
      // Kode pos atau nomor nota di kop bisa terbaca seperti harga.
      if (kepala && !sudahSubtotal && item.length <= 2 && item.every((i) => meragukan.has(i)))
        item.length = 0
      // Setelah ada item, baris seperti "Note: pedas" cuma keterangan.
      if (item.length === 0) menunggu = []
      sudahKepala = true
      continue
    }
    if (!akhir) {
      // "Total" yang harganya tidak terbaca tetap menandai akhir daftar item.
      if (SUBTOTAL.test(kunci) || KATA_TOTAL.test(kunci)) {
        lanjutkanNama()
        sudahSubtotal = true
      } else if (!sudahSubtotal && !JUMLAH_ITEM.test(baris) && adaNama(baris, 2)) menunggu.push(baris)
      continue
    }

    // Selain baris rincian ("2 x 28.000"), baris berharga menutup lanjutan nama item sebelumnya.
    if (adaNama(label)) lanjutkanNama()

    if (SUBTOTAL.test(kunci)) {
      sudahSubtotal = true
    } else if (sudahSubtotal && DIBAYAR.test(kunci)) {
      sudahDibayar = true
      dibayar.push(akhir.nilai)
    } else if (TOTAL.test(kunci)) {
      sudahSubtotal = true
      if (!sudahDibayar && akhir.nilai > 0) total = akhir.nilai
    } else if (PEMBULATAN.test(kunci)) {
      // Selisihnya kelihatan saat total dicocokkan.
    } else if (PAJAK.test(kunci)) {
      pajak.nominal += akhir.nilai
      pajak.persen = persen ? Number(persen) : null
    } else if (SERVICE.test(kunci)) {
      service.nominal += akhir.nilai
      service.persen = persen ? Number(persen) : null
    } else if (DISKON.test(kunci) || akhir.minus || (PROMO.test(kunci) && sudahSubtotal)) {
      diskon += akhir.nilai
    } else if (!sudahSubtotal && !BAYAR.test(kunci)) {
      const satuan = uang.length > 1 ? uang.at(-2)!.nilai : null
      const antara = uang.length > 1 ? baris.slice(uang[0]!.akhir, akhir.awal) : ''
      if (item.length >= 3 && akhir.nilai === hitungSubtotal({ item })) {
        // Persis sama dengan jumlah semua item: ini total yang labelnya salah baca.
        sudahSubtotal = true
        total = akhir.nilai
      } else if (adaNama(label)) {
        const { nama, jumlah } = pisahJumlah(label, satuan !== null)
        const dariHarga = satuan && akhir.nilai % satuan === 0 ? akhir.nilai / satuan : null
        // "2  22.000  44.006": selisih sekecil itu berarti satu digit di total barisnya salah baca.
        const seharusnya = (satuan ?? 0) * (jumlah ?? 0)
        const salahDigit = Math.abs(seharusnya - akhir.nilai) < akhir.nilai / 100
        tambahItem(nama, dariHarga ?? jumlah ?? 1, salahDigit ? seharusnya : akhir.nilai, akhir.jelas)
        bisaDilanjut = true
      } else {
        // Baris rincian: "2 x 28.000  56.000", "28.000 x 2  56.000", atau cuma "2 x 28.000".
        const jumlah = Number(/\d{1,3}/.exec(label)?.[0] ?? /\d{1,3}/.exec(antara)?.[0] ?? 1) || 1
        const nilai = satuan === null ? akhir.nilai * jumlah : akhir.nilai
        const terakhir = item.at(-1)
        // Di awal daftar, hanya baris tepat di atasnya yang pasti nama, kecuali kopnya sudah lewat.
        const nama = (sudahKepala || item.length > 0 ? menunggu.slice(-3) : menunggu.slice(-1)).join(' ')
        if (nama) {
          const benar = satuan && akhir.nilai % satuan === 0 ? akhir.nilai / satuan : jumlah
          tambahItem(nama, benar, nilai, akhir.jelas)
          bisaDilanjut = false
        } else if (terakhir?.jumlah === 1 && jumlah > 1 && terakhir.harga === nilai) {
          terakhir.harga = nilai / jumlah
          terakhir.jumlah = jumlah
        }
      }
    } else if (BAYAR.test(kunci)) {
      sudahDibayar = sudahSubtotal
      if (NONTUNAI.test(kunci)) nontunai = akhir.nilai
      else dibayar.push(akhir.nilai)
    }
    menunggu = []
  }
  lanjutkanNama()

  const subtotal = hitungSubtotal({ item })
  const dipotong = Math.min(diskon, subtotal)
  const dasar = subtotal - dipotong
  // Uang tunai biasanya lebih dari total, jadi hanya dipakai kalau pas dengan hitungannya.
  const hitungan = dasar + service.nominal + pajak.nominal
  const uangPas = dibayar.find((nilai) => Math.abs(nilai - hitungan) <= 100)
  return {
    item,
    diskon: dipotong,
    service: jadiPersen(service.nominal, dasar, service.persen),
    pajak: jadiPersen(pajak.nominal, dasar + service.nominal, pajak.persen),
    total: total ?? nontunai ?? uangPas ?? null,
  }
}
