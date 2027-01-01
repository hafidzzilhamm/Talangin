import type { Orang, Tagihan } from '../types'
import { SOBEKAN, STRUK } from './bentukLogo'
import { formatAngka, formatRupiah, formatWaktu } from './format'
import { hitungPembagian, hitungTotal } from './hitung'
import { statusTagihan } from './riwayat'
import { keteranganOrang, rincianOrang, urutkanHasil } from './ringkasan'

/** Semua ukuran di bawah dalam satuan ini, lalu diperbesar supaya tajam di layar HP. */
const LEBAR = 360
const SKALA = 3
/** Batas aman luas kanvas di Safari iPhone. */
const PIKSEL_MAKS = 16_000_000

const TEPI = 16
const ISI = LEBAR - TEPI * 2
const JARAK = 12

const JUDUL = '"Fredoka Variable", sans-serif'
const TEKS = '"Nunito Variable", sans-serif'

type Kanvas = CanvasRenderingContext2D

/** Memotong teks jadi beberapa baris. Kata yang lebih lebar dari barisnya dipotong per huruf. */
export function potongBaris(teks: string, lebar: number, ukur: (teks: string) => number): string[] {
  return teks.split('\n').flatMap((paragraf) => {
    const baris: string[] = []
    let kini = ''
    for (const kata of paragraf.split(/[ \t]+/).filter(Boolean)) {
      const sambung = kini ? `${kini} ${kata}` : kata
      if (ukur(sambung) <= lebar) {
        kini = sambung
        continue
      }
      if (kini) baris.push(kini)
      kini = ''
      for (const huruf of Array.from(kata)) {
        if (kini && ukur(kini + huruf) > lebar) {
          baris.push(kini)
          kini = ''
        }
        kini += huruf
      }
    }
    if (kini) baris.push(kini)
    return baris
  })
}

export function namaBerkas({ tempat }: Pick<Tagihan, 'tempat'>): string {
  const nama = tempat
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
  return `talangin-${nama || 'tagihan'}.png`
}

/** Warna tema yang sedang terpasang, termasuk mode gelapnya. */
function bacaWarna() {
  const gaya = getComputedStyle(document.documentElement)
  const w = (nama: string) => gaya.getPropertyValue(`--${nama}`).trim()
  const bayang = w('bayang')
  return {
    latar: w('latar'),
    lapis: w('lapis'),
    lekuk: w('lekuk'),
    garis: w('lekuk-dalam'),
    tinta: w('tinta'),
    redup: w('redup'),
    aksen: w('aksen'),
    aksenTeks: w('aksen-teks'),
    diAksen: w('di-aksen'),
    awas: w('awas'),
    diAwas: w('di-awas'),
    sobekan: w('sobekan'),
    kilap: w('kilap'),
    kilapAksen: w('kilap-aksen'),
    /** `tembus` dari 0 sampai 1. */
    bayang: (tembus: number) =>
      bayang +
      Math.round(tembus * 255)
        .toString(16)
        .padStart(2, '0'),
  }
}

interface Bayangan {
  y: number
  kabur: number
  warna: string
}

/** Bentuk tanah liat: satu bayangan jatuh, dan bayangan di dalam tepinya. Sama seperti di index.css. */
function tanah(g: Kanvas, bentuk: Path2D, isi: string, dalam: Bayangan[], jatuh?: Bayangan) {
  // Bayangan kanvas tidak ikut skala, jadi dikalikan sendiri.
  const skala = Math.hypot(g.getTransform().a, g.getTransform().b)
  const pasang = ({ y, kabur, warna }: Bayangan) => {
    g.shadowColor = warna
    g.shadowOffsetY = y * skala
    g.shadowBlur = kabur * skala
  }

  g.save()
  if (jatuh) pasang(jatuh)
  g.fillStyle = isi
  g.fill(bentuk)
  g.restore()

  const luar = new Path2D()
  luar.rect(-2000, -2000, 4000 + LEBAR, 40_000)
  luar.addPath(bentuk)
  for (const b of dalam) {
    g.save()
    g.clip(bentuk)
    pasang(b)
    g.fillStyle = '#000'
    g.fill(luar, 'evenodd')
    g.restore()
  }
}

function kotak(x: number, y: number, lebar: number, tinggi: number, sudut: number) {
  const p = new Path2D()
  p.roundRect(x, y, lebar, tinggi, sudut)
  return p
}

function bulat(x: number, y: number, jari: number) {
  const p = new Path2D()
  p.arc(x, y, jari, 0, Math.PI * 2)
  return p
}

interface Tulis {
  huruf: string
  warna: string
  tinggi: number
  rata?: CanvasTextAlign
}

function tulis(g: Kanvas, baris: string[], x: number, y: number, { huruf, warna, tinggi, rata = 'left' }: Tulis) {
  g.font = huruf
  g.fillStyle = warna
  g.textAlign = rata
  g.textBaseline = 'middle'
  baris.forEach((b, i) => g.fillText(b, x, y + tinggi * (i + 0.5)))
}

/** Bagian gambar yang tingginya sudah diketahui sebelum dilukis. */
interface Blok {
  tinggi: number
  lukis: (y: number) => void
}

function susunBlok(g: Kanvas, tagihan: Tagihan, pembayar: Orang, rincian: boolean): Blok[] {
  const w = bacaWarna()
  const potong = (teks: string, lebar: number, huruf: string) => {
    g.font = huruf
    return potongBaris(teks, lebar, (t) => g.measureText(t).width)
  }
  const dalamLogo = [
    { y: -3, kabur: 4, warna: 'rgb(0 0 0 / 0.28)' },
    { y: 3, kabur: 4, warna: 'rgb(255 255 255 / 0.6)' },
  ]
  const logo = (x: number, y: number, ukuran: number, lukis: () => void) => {
    g.save()
    g.translate(x, y)
    g.scale(ukuran / 68, ukuran / 68)
    g.translate(2, 0)
    lukis()
    g.restore()
  }

  const kepala: Blok = {
    tinggi: 38,
    lukis: (y) => {
      logo(TEPI + 4, y, 36, () => {
        const jatuh = { y: 4, kabur: 6, warna: w.bayang(0.35) }
        tanah(g, new Path2D(STRUK), w.aksenTeks, dalamLogo, jatuh)
        g.translate(2, 0)
        g.translate(32, 50)
        g.rotate((-5 * Math.PI) / 180)
        g.translate(-32, -50)
        tanah(g, new Path2D(SOBEKAN), w.sobekan, dalamLogo, jatuh)
      })
      tulis(g, ['Talangin'], TEPI + 48, y, { huruf: `700 22px ${JUDUL}`, warna: w.tinta, tinggi: 38 })
      if (tagihan.waktu > 0)
        tulis(g, [formatWaktu(tagihan.waktu)], LEBAR - TEPI - 4, y, {
          huruf: `600 12.5px ${TEKS}`,
          warna: w.redup,
          tinggi: 38,
          rata: 'right',
        })
    },
  }

  const lunas = statusTagihan(tagihan).jenis === 'lunas'
  const lebarJudul = ISI - 40 - (lunas ? 100 : 0)
  const hurufTeks = `700 15.5px ${TEKS}`
  // Spasi tak terputus, supaya "ya!" tidak jatuh sendirian di baris terakhir.
  const teksJudul = lunas ? 'Lunas semua!' : `Transfer ke ${pembayar.nama},\u00a0ya!`
  // Dikecilkan sedikit kalau dengan begitu cukup satu baris.
  const hurufJudul = [32, 29]
    .map((ukuran) => `700 ${ukuran}px ${JUDUL}`)
    .toSorted((a, b) => potong(teksJudul, lebarJudul, a).length - potong(teksJudul, lebarJudul, b).length)[0]!
  const judul = potong(teksJudul, lebarJudul, hurufJudul)
  const rekening = lunas ? [] : potong(pembayar.rekening.trim(), lebarJudul, `800 17px ${TEKS}`)
  const tempat = tagihan.tempat.trim()
  const teksTotal = `Total tagihan ${formatRupiah(hitungTotal(tagihan).total)}`
  let total = potong(tempat ? `${teksTotal} di ${tempat}` : teksTotal, lebarJudul, hurufTeks)
  if (total.length > 1) total = potong(`${teksTotal}\ndi ${tempat}`, lebarJudul, hurufTeks)
  const tinggiRekening = rekening.length > 0 ? rekening.length * 23 + 8 : 0
  const utama: Blok = {
    tinggi: 40 + judul.length * 35 + tinggiRekening + 8 + total.length * 21,
    lukis: (y) => {
      const tinggi = utama.tinggi
      tanah(
        g,
        kotak(TEPI, y, ISI, tinggi, 32),
        w.aksen,
        [
          { y: -6, kabur: 10, warna: 'rgb(0 0 0 / 0.2)' },
          { y: 5, kabur: 8, warna: w.kilapAksen },
        ],
        { y: 10, kabur: 18, warna: w.bayang(0.3) },
      )
      const x = TEPI + 20
      let yy = y + 20
      tulis(g, judul, x, yy, { huruf: hurufJudul, warna: w.diAksen, tinggi: 35 })
      yy += judul.length * 35 + 8
      if (rekening.length > 0) {
        tulis(g, rekening, x, yy, { huruf: `800 17px ${TEKS}`, warna: w.diAksen, tinggi: 23 })
        yy += tinggiRekening
      }
      tulis(g, total, x, yy, { huruf: hurufTeks, warna: w.diAksen, tinggi: 21 })
      if (lunas)
        logo(LEBAR - TEPI - 112, y + tinggi / 2 - 46, 92, () => {
          const jatuh = { y: 6, kabur: 8, warna: 'rgb(0 0 0 / 0.3)' }
          const utuh = new Path2D(STRUK)
          utuh.addPath(new Path2D(SOBEKAN), new DOMMatrix([1, 0, 0, 1, 0, -7.2]))
          tanah(g, utuh, w.diAksen, [], jatuh)
          g.translate(32, 35.5)
          g.rotate((-13 * Math.PI) / 180)
          tanah(g, kotak(-31, -10.5, 62, 21, 6), w.awas, dalamLogo, jatuh)
          tulis(g, ['LUNAS'], 0, -10, { huruf: `700 16px ${JUDUL}`, warna: w.diAwas, tinggi: 21, rata: 'center' })
        })
    },
  }

  const orang = urutkanHasil(hitungPembagian(tagihan), pembayar.id).map((b): Blok => {
    const wajib = b.orangId !== pembayar.id && b.total > 0
    const keterangan = keteranganOrang(b, tagihan) ?? (b.total > 0 ? null : 'nggak perlu bayar')
    const sudah = wajib && keterangan !== null
    const uang = formatRupiah(b.total)
    const hurufUang = `700 23px ${JUDUL}`
    const hurufNama = `800 17px ${TEKS}`
    const hurufRinci = `600 14px ${TEKS}`
    g.font = hurufUang
    const nama = potong(b.nama, ISI - 32 - 54 - 12 - g.measureText(uang).width, hurufNama)
    const baris = rincian
      ? rincianOrang(b, tagihan).map((i) => ({
          label: potong(i.label, ISI - 32 - 80, hurufRinci),
          nilai: formatAngka(i.nilai),
        }))
      : []
    const tinggiNama = nama.length * 22 + (keterangan ? 18 : 0)
    const tinggiKepala = Math.max(42, tinggiNama)
    const tinggiRinci = baris.reduce((a, r) => a + r.label.length * 20, 0)
    const tinggi = 28 + tinggiKepala + (baris.length > 0 ? 20 + tinggiRinci : 0)
    return {
      tinggi,
      lukis: (y) => {
        tanah(
          g,
          kotak(TEPI, y, ISI, tinggi, 28),
          w.lapis,
          [
            { y: -6, kabur: 11, warna: w.bayang(0.15) },
            { y: 5, kabur: 7, warna: w.kilap },
          ],
          { y: 8, kabur: 16, warna: w.bayang(0.2) },
        )
        const [px, py] = [TEPI + 16 + 21, y + 14 + 21]
        if (wajib && !sudah)
          tanah(
            g,
            bulat(px, py, 21),
            w.aksen,
            [
              { y: -4, kabur: 7, warna: 'rgb(0 0 0 / 0.18)' },
              { y: 3, kabur: 5, warna: w.kilapAksen },
            ],
            { y: 5, kabur: 9, warna: w.bayang(0.35) },
          )
        else
          tanah(g, bulat(px, py, 21), w.lekuk, [
            { y: 5, kabur: 9, warna: w.bayang(0.34) },
            { y: -3, kabur: 5, warna: w.kilap },
          ])
        tulis(g, [Array.from(b.nama).slice(0, 2).join('')], px, py - 20, {
          huruf: `600 17px ${JUDUL}`,
          warna: wajib && !sudah ? w.diAksen : w.tinta,
          tinggi: 42,
          rata: 'center',
        })

        const x = TEPI + 16 + 54
        const kanan = LEBAR - TEPI - 16
        const atas = y + 14 + (tinggiKepala - tinggiNama) / 2
        tulis(g, nama, x, atas, { huruf: hurufNama, warna: w.tinta, tinggi: 22 })
        if (keterangan)
          tulis(g, [keterangan[0]!.toUpperCase() + keterangan.slice(1)], x, atas + nama.length * 22, {
            huruf: `600 13.5px ${TEKS}`,
            warna: w.redup,
            tinggi: 18,
          })
        tulis(g, [uang], kanan, y + 14, {
          huruf: hurufUang,
          warna: sudah ? w.redup : w.tinta,
          tinggi: 42,
          rata: 'right',
        })

        if (baris.length === 0) return
        let yy = y + 14 + tinggiKepala + 10
        g.fillStyle = w.garis
        g.fill(kotak(TEPI + 16, yy, ISI - 32, 2, 1))
        yy += 10
        for (const r of baris) {
          tulis(g, r.label, TEPI + 16, yy, { huruf: hurufRinci, warna: w.redup, tinggi: 20 })
          tulis(g, [r.nilai], kanan, yy, { huruf: hurufRinci, warna: w.tinta, tinggi: 20, rata: 'right' })
          yy += r.label.length * 20
        }
      },
    }
  })

  return [kepala, utama, ...orang]
}

/** Gambar tagihan dengan gaya dan tema yang sama seperti di layar. */
export async function buatGambar(tagihan: Tagihan, pembayar: Orang, rincian: boolean): Promise<Blob> {
  // Kanvas tidak menunggu font seperti halaman biasa.
  const contoh = tagihan.orang.map((o) => o.nama).join('') + 'Rp0'
  await Promise.all(
    [`600 16px ${JUDUL}`, `700 16px ${JUDUL}`, `600 16px ${TEKS}`, `800 16px ${TEKS}`].map((f) =>
      document.fonts.load(f, contoh),
    ),
  )

  const kanvas = document.createElement('canvas')
  const g = kanvas.getContext('2d')!
  const blok = susunBlok(g, tagihan, pembayar, rincian)
  const tinggi = blok.reduce((a, b) => a + b.tinggi + JARAK, TEPI * 2 - JARAK + 8)

  const skala = Math.min(SKALA, Math.sqrt(PIKSEL_MAKS / (LEBAR * tinggi)))
  kanvas.width = Math.round(LEBAR * skala)
  kanvas.height = Math.round(tinggi * skala)
  g.scale(skala, skala)
  g.fillStyle = bacaWarna().latar
  g.fillRect(0, 0, LEBAR, tinggi)
  let y = TEPI
  for (const b of blok) {
    b.lukis(y)
    y += b.tinggi + JARAK
  }

  return new Promise((selesai, gagal) =>
    kanvas.toBlob((hasil) => (hasil ? selesai(hasil) : gagal(new Error('Gambar gagal dibuat'))), 'image/png'),
  )
}
