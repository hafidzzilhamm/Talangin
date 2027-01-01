/*
 * Service worker: membuat Tombokin bisa dibuka tanpa internet.
 * `__VERSI__`, `__BERKAS__`, dan `__BERKAS_STRUK__` diisi waktu build oleh vite.config.ts.
 */
const CACHE = 'tombokin-__VERSI__'
const CACHE_STRUK = 'tombokin-struk'
/** Disimpan begitu halaman pertama kali dibuka. */
const BERKAS = __BERKAS__
/** Pembaca struk, belasan MB. Baru disimpan setelah Foto struk dipakai. */
const BERKAS_STRUK = __BERKAS_STRUK__

const alamat = (daftar) => daftar.map((berkas) => new URL(berkas, self.registration.scope).href)

self.addEventListener('install', (e) => {
  // Langsung aktif. Halaman yang memicu pembaruan ini sudah memakai versi baru dari internet.
  self.skipWaiting()
  e.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(alamat(BERKAS).map((url) => new Request(url, { cache: 'reload' })))),
  )
})

self.addEventListener('activate', (e) => {
  e.waitUntil(
    (async () => {
      for (const nama of await caches.keys())
        if (nama.startsWith('tombokin-') && nama !== CACHE && nama !== CACHE_STRUK) await caches.delete(nama)
      const struk = await caches.open(CACHE_STRUK)
      const dipakai = alamat(BERKAS_STRUK)
      for (const { url } of await struk.keys()) if (!dipakai.includes(url)) await struk.delete(url)
      await self.clients.claim()
    })(),
  )
})

/** Versi terbaru dari internet. Kalau gagal atau lebih dari 3 detik, pakai yang tersimpan. */
async function halaman(permintaan) {
  const tersimpan = await caches.match(self.registration.scope, { cacheName: CACHE })
  const internet = fetch(permintaan)
  if (!tersimpan) return internet
  const lambat = new Promise((lanjut) => setTimeout(lanjut, 3000, tersimpan))
  return Promise.race([internet.then((r) => (r.ok ? r : tersimpan)).catch(() => tersimpan), lambat])
}

async function berkas(permintaan, url) {
  const tersimpan = await caches.match(url, { ignoreVary: true })
  if (tersimpan) return tersimpan
  const respons = await fetch(permintaan)
  if (respons.ok && alamat(BERKAS_STRUK).includes(url)) {
    const salinan = respons.clone()
    // Gagal menyimpan (misalnya memori penuh) tidak boleh menggagalkan bacanya.
    caches
      .open(CACHE_STRUK)
      .then((cache) => cache.put(url, salinan))
      .catch(() => {})
  }
  return respons
}

self.addEventListener('fetch', (e) => {
  const { request } = e
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return
  e.respondWith(request.mode === 'navigate' ? halaman(request) : berkas(request, request.url))
})
