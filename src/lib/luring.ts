import { terpasang } from './pasang'

/** Menyiapkan Tombokin supaya bisa dibuka tanpa internet. Kalau browser menolak, aplikasinya tetap jalan biasa. */
export async function siapkanLuring() {
  if (!import.meta.env.PROD) return
  try {
    await navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`)
    // Minta supaya riwayat tidak ikut dihapus saat memori HP penuh.
    if (terpasang()) await navigator.storage.persist()
  } catch {
    // Diblokir, misalnya di dalam bingkai situs lain atau mode privat.
  }
}
