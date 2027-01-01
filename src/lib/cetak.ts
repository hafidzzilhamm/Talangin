/**
 * Membuka jendela cetak. Sebagian browser di dalam aplikasi (WhatsApp, Instagram) mengabaikan
 * print() tanpa galat, jadi `onGagal` dipanggil kalau cetaknya tidak kunjung dimulai.
 */
export function cetak(onGagal: () => void) {
  const mulai = () => clearTimeout(jeda)
  const jeda = setTimeout(() => {
    window.removeEventListener('beforeprint', mulai)
    onGagal()
  }, 1500)
  window.addEventListener('beforeprint', mulai, { once: true })
  window.print()
}
