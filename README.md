# Talangin

Web app buat bagi tagihan makan bareng teman. Tanpa login dan tanpa server: semua data disimpan di browser (localStorage), dan foto struk dibaca langsung di perangkat.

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

## Foto struk

Tombol **Foto struk** mengisi item, diskon, service, dan pajak dari foto. Fotonya tidak pernah dikirim ke mana pun.

- Pembacanya [PP-OCRv6 tiny](https://github.com/PaddlePaddle/PaddleOCR) (Apache-2.0) lewat `ppu-paddle-ocr` dan `onnxruntime-web`, jalan di Web Worker. Berkasnya sekitar 10 MB dan baru diunduh saat tombolnya dipakai.
- Alurnya: luruskan foto (`miring.ts`), baca tulisan (`struk.worker.ts`), susun jadi baris lalu kenali isinya (`struk.ts`).
- Hasilnya bisa salah, jadi totalnya dicocokkan dengan total di struk. Kalau beda, muncul peringatan.
- Foto miring sampai sekitar 35 derajat diluruskan otomatis. Struk tulisan tangan dan foto yang terbalik atau menyamping belum didukung.

## Struktur

```
src/lib/          perhitungan, pembaca struk, penyimpanan, tema, dan tesnya
src/hooks/        data tagihan
src/components/   tampilan
src/index.css     warna tiap tema dan gaya dasar
```

Menambah tema: tambahkan warnanya di `src/index.css` (terang dan gelap), lalu daftarkan namanya di `src/lib/tema.ts`.
