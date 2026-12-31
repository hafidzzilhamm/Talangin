const angka = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 })
const persen = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2, useGrouping: false })

/** 25000 -> "25.000" */
export const formatAngka = (nilai: number) => angka.format(nilai)

/** 25000 -> "Rp25.000" */
export const formatRupiah = (nilai: number) =>
  nilai < 0 ? `-Rp${angka.format(-nilai)}` : `Rp${angka.format(nilai)}`

/** 5.5 -> "5,5" */
export const formatPersen = (nilai: number) => persen.format(nilai)

/** Membaca ketikan atau tempelan seperti "25.000", "Rp 25.000,00", atau "-5000". */
export function bacaAngka(teks: string): number | null {
  const tanpaDesimal = teks.trim().replace(/,\d{1,2}$/, '')
  const digit = tanpaDesimal.replace(/\D/g, '').slice(0, 15)
  if (digit === '') return null
  const nilai = Number(digit)
  return nilai !== 0 && /^\D*[-−]/.test(tanpaDesimal) ? -nilai : nilai
}

/** Membaca persen dengan koma atau titik desimal, maksimal dua angka di belakang koma. */
export function bacaPersen(teks: string): number {
  const cocok = /^\s*([-−]?)(\d{0,6})(?:[.,](\d{0,2}))?/.exec(teks)
  if (!cocok) return 0
  const nilai = Number(`${cocok[2] || '0'}.${cocok[3] || '0'}`)
  return nilai !== 0 && cocok[1] ? -nilai : nilai
}

const tanggal = new Intl.DateTimeFormat('id-ID', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
})

/** "Sab, 31 Jan 2026, 19.42" */
export const formatWaktu = (waktu: number) => tanggal.format(waktu)
