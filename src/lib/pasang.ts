import { useSyncExternalStore } from 'react'

/** Hanya ada di Chrome dan kerabatnya, jadi belum ada di tipe bawaan TypeScript. */
interface AcaraPasang extends Event {
  prompt: () => Promise<{ outcome: 'accepted' | 'dismissed' }>
}

// Acaranya datang sekali tak lama setelah halaman dimuat, jauh sebelum Pengaturan dibuka.
let acara: AcaraPasang | null = null
let baruTerpasang = false
const pendengar = new Set<() => void>()
const kabari = () => pendengar.forEach((f) => f())

/** Sudah dibuka dari ikon di layar utama, bukan dari tab browser. */
export const terpasang = () => matchMedia('(display-mode: standalone)').matches

export function siapkanPasang() {
  addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault()
    acara = e as AcaraPasang
    kabari()
  })
  addEventListener('appinstalled', () => {
    acara = null
    baruTerpasang = true
    kabari()
  })
}

/** Menampilkan jendela pasang dari browser. False kalau browsernya tidak menyediakan. */
export async function tawarkanPasang(): Promise<boolean> {
  if (!acara) return false
  const kini = acara
  // Satu acara hanya bisa dipakai sekali. Kalau ditolak, browser bisa mengirim yang baru.
  acara = null
  await kini.prompt()
  return true
}

const langganan = (f: () => void) => {
  pendengar.add(f)
  return () => void pendengar.delete(f)
}

export const useBaruTerpasang = () => useSyncExternalStore(langganan, () => baruTerpasang)
