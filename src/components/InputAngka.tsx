import { useLayoutEffect, useRef, useState, type ComponentProps } from 'react'
import { bacaAngka, bacaPersen, formatAngka, formatPersen } from '../lib/format'

type Props = Omit<ComponentProps<'input'>, 'value' | 'onChange' | 'type' | 'inputMode' | 'ref'>

const jumlahDigit = (teks: string) => teks.replace(/\D/g, '').length

/** Bilangan bulat dengan titik ribuan otomatis. Posisi kursor tetap saat titiknya bergeser. */
export function InputAngka({
  nilai,
  onUbah,
  className = '',
  ...sisa
}: Props & { nilai: number | null; onUbah: (nilai: number | null) => void }) {
  const ref = useRef<HTMLInputElement>(null)
  const digitKanan = useRef<number | null>(null)
  const [, gambarUlang] = useState(0)

  useLayoutEffect(() => {
    const input = ref.current
    if (digitKanan.current === null || !input) return
    let posisi = input.value.length
    while (posisi > 0 && jumlahDigit(input.value.slice(posisi)) < digitKanan.current) posisi--
    digitKanan.current = null
    input.setSelectionRange(posisi, posisi)
  })

  return (
    <input
      {...sisa}
      ref={ref}
      type="text"
      inputMode="numeric"
      autoComplete="off"
      className={`bidang ${className}`}
      value={nilai === null ? '' : formatAngka(nilai)}
      onChange={(e) => {
        const { value, selectionStart } = e.target
        digitKanan.current = jumlahDigit(value.slice(selectionStart ?? value.length))
        onUbah(bacaAngka(value))
        // Nilai bisa tetap sama (misalnya cuma menghapus titik), kursor tetap perlu dirapikan.
        gambarUlang((n) => n + 1)
      }}
    />
  )
}

/** Persen dengan koma desimal. Teks yang sedang diketik (misalnya "5,") dibiarkan apa adanya. */
export function InputPersen({
  nilai,
  onUbah,
  className = '',
  ...sisa
}: Props & { nilai: number; onUbah: (nilai: number) => void }) {
  const [teks, setTeks] = useState(nilai === 0 ? '' : formatPersen(nilai))
  // Kalau nilainya diubah dari luar (misalnya "Mulai baru"), ikuti nilai yang baru.
  const tampil = bacaPersen(teks) === nilai ? teks : nilai === 0 ? '' : formatPersen(nilai)

  return (
    <input
      {...sisa}
      type="text"
      inputMode="decimal"
      autoComplete="off"
      className={`bidang ${className}`}
      value={tampil}
      onChange={(e) => {
        const bersih = /^[-−]?\d{0,6}(?:[.,]\d{0,2})?/.exec(e.target.value.trim())?.[0] ?? ''
        setTeks(bersih)
        onUbah(bacaPersen(bersih))
      }}
    />
  )
}
