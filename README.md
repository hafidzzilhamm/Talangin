# Talangin

Web app buat bagi tagihan makan bareng teman. Tanpa login dan tanpa server: semua data disimpan di browser (localStorage).

## Menjalankan

Butuh Node.js 22.12 atau lebih baru.

```bash
npm install
npm run dev       # buka alamat yang muncul di terminal
npm test          # tes logika perhitungan
npm run build     # cek tipe, lalu build ke folder dist
npm run preview   # coba hasil build
```

## Deploy ke Vercel

Lewat situs:

1. Push repo ini ke GitHub.
2. Di [vercel.com/new](https://vercel.com/new), pilih repo ini.
3. Vercel mengenali Vite otomatis (build `npm run build`, output `dist`). Klik **Deploy**.

Atau lewat terminal: `npx vercel --prod`.

Tidak ada environment variable yang perlu diisi.

## Cara hitung

1. Subtotal - diskon, lalu + service, lalu + pajak (dari nilai setelah diskon dan service).
2. Diskon, service, dan pajak dibagi proporsional sesuai subtotal tiap orang.
3. Tiap baris dibulatkan ke Rupiah utuh. Sisa pembulatan dibagikan Rp1 per orang, mulai dari pecahan terbesar; kalau sama, yang lebih dulu di daftar. Jumlah semua orang selalu sama persis dengan total tagihan.

Logikanya ada di `src/lib/hitung.ts`, terpisah dari tampilan.

## Struktur

```
src/lib/          logika murni, penyimpanan, tema, dan tesnya
src/hooks/        data tagihan
src/components/   tampilan
src/index.css     warna tiap tema dan gaya dasar
```

Menambah tema: tambahkan warnanya di `src/index.css` (terang dan gelap), lalu daftarkan namanya di `src/lib/tema.ts`.
