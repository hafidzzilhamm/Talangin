/** Lama logo diam setelah animasinya selesai, supaya sempat terbaca. */
const JEDA = 450

/** Menutup layar pembuka di index.html setelah animasinya selesai, atau begitu diketuk. */
export async function tutupPembuka() {
  const layar = document.getElementById('pembuka')
  if (!layar) return
  const animasi = layar.getAnimations({ subtree: true }).map((a) => a.finished)
  const diketuk = new Promise((lanjut) => layar.addEventListener('pointerdown', lanjut, { once: true }))
  const selesai = Promise.allSettled(animasi).then(() => new Promise((lanjut) => setTimeout(lanjut, JEDA)))
  await Promise.race([diketuk, selesai])

  layar.classList.add('selesai')
  // Bukan transitionend: event itu tidak ada kalau pengguna mematikan animasi.
  setTimeout(() => layar.remove(), 250)
}
