import type { Tulisan } from './struk'

export type Kotak = Omit<Tulisan, 'teks'>

interface Ukuran {
  width: number
  height: number
}

/** Sekitar 35 derajat. Lebih dari itu, tulisan di fotonya memang tidak dibaca. */
const MIRING_MAKS = 0.7
const LANGKAH = 0.01

/**
 * Mengukur kemiringan tulisan di foto (turun per piksel ke kanan, 0 berarti lurus).
 * Untuk tiap potongan tulisan yang cukup lebar, dicoba beberapa kemiringan dan diambil yang membuat
 * tintanya paling mengumpul di baris yang sama. Hasil akhirnya median dari semua potongan.
 */
export function ukurKemiringan(
  abu: ArrayLike<number>,
  lebarFoto: number,
  tulisan: Tulisan[],
): number {
  const tinggiFoto = abu.length / lebarFoto
  const suara: { miring: number; bobot: number }[] = []

  for (const t of tulisan) {
    const x0 = Math.max(0, Math.floor(t.x))
    const y0 = Math.max(0, Math.floor(t.y))
    const x1 = Math.min(lebarFoto, Math.ceil(t.x + t.lebar))
    const y1 = Math.min(tinggiFoto, Math.ceil(t.y + t.tinggi))
    const [lebar, tinggi] = [x1 - x0, y1 - y0]
    // Kotak tulisan miring ikut meninggi, jadi batas lebarnya longgar.
    if (tinggi < 8 || lebar < tinggi * 1.3) continue

    let jumlah = 0
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) jumlah += abu[y * lebarFoto + x]!
    const rata = jumlah / (lebar * tinggi)

    const geserMaks = Math.ceil((lebar * MIRING_MAKS) / 2) + 1
    let terbaik = { nilai: 0, miring: 0 }
    for (let miring = -MIRING_MAKS; miring <= MIRING_MAKS + 1e-9; miring += LANGKAH) {
      const kumpul = new Float64Array(tinggi + geserMaks * 2 + 1)
      for (let x = 0; x < lebar; x++) {
        const geser = Math.round(miring * (x - lebar / 2)) - geserMaks
        for (let y = 0; y < tinggi; y++) {
          const tinta = rata - abu[(y0 + y) * lebarFoto + x0 + x]!
          if (tinta > 0) kumpul[y - geser]! += tinta
        }
      }
      let nilai = 0
      for (const k of kumpul) nilai += k * k
      if (nilai > terbaik.nilai) terbaik = { nilai, miring }
    }
    suara.push({ miring: terbaik.miring, bobot: lebar })
  }

  suara.sort((a, b) => a.miring - b.miring)
  let sisa = suara.reduce((a, s) => a + s.bobot, 0) / 2
  for (const s of suara) {
    sisa -= s.bobot
    if (sisa <= 0) return s.miring
  }
  return 0
}

/**
 * Memindahkan kotak dari foto yang sudah diputar ke posisinya di foto asli. Kotaknya dikembalikan
 * tegak; untuk menempel di tulisannya, putar sebesar -sudut pada titik tengahnya.
 */
export function kotakDiAsli(kotak: Kotak[], sudut: number, putaran: Ukuran, asli: Ukuran): Kotak[] {
  const [sin, cos] = [Math.sin(sudut), Math.cos(sudut)]
  return kotak.map(({ x, y, lebar, tinggi }) => {
    const dx = x + lebar / 2 - putaran.width / 2
    const dy = y + tinggi / 2 - putaran.height / 2
    return {
      x: asli.width / 2 + dx * cos + dy * sin - lebar / 2,
      y: asli.height / 2 - dx * sin + dy * cos - tinggi / 2,
      lebar,
      tinggi,
    }
  })
}
