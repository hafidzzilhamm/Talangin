/** Gulir halus, kecuali kalau pengguna meminta animasi dikurangi. */
export const gayaGulir = (): ScrollBehavior =>
  matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
