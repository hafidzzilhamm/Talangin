const KUNCI_TEMA = 'talangin:tema'

/** Warnanya ada di index.css, dengan id yang sama di data-tema. */
export const DAFTAR_TEMA = [
  { id: 'safir', nama: 'Safir' },
  { id: 'rubi', nama: 'Rubi' },
  { id: 'zamrud', nama: 'Zamrud' },
  { id: 'amber', nama: 'Amber' },
  { id: 'topaz', nama: 'Topaz' },
] as const

export type IdTema = (typeof DAFTAR_TEMA)[number]['id']

export function muatTema(): IdTema {
  try {
    const simpan = localStorage.getItem(KUNCI_TEMA)
    return DAFTAR_TEMA.find((t) => t.id === simpan)?.id ?? 'safir'
  } catch {
    return 'safir'
  }
}

/** Samakan warna bilah browser dengan latar halaman. */
export function samakanWarnaBrowser() {
  const latar = getComputedStyle(document.documentElement).getPropertyValue('--latar').trim()
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', latar)
}

export function pasangTema(id: IdTema) {
  document.documentElement.dataset.tema = id
  samakanWarnaBrowser()
}

export function simpanTema(id: IdTema) {
  try {
    localStorage.setItem(KUNCI_TEMA, id)
  } catch {
    // Penyimpanan diblokir: tema tetap terpasang sampai halaman ditutup.
  }
}
