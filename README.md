# Tombokin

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

Tidak ada environment variable yang perlu diisi. Alamat gambar pratinjau link (`public/pratinjau.jpg`) terisi sendiri dari Vercel; di tempat lain, isi `SITUS=https://alamatmu` waktu build.

## Cara hitung

1. Subtotal - diskon, lalu + service, lalu + pajak (dari nilai setelah diskon dan service).
2. Diskon, service, dan pajak dibagi proporsional sesuai subtotal tiap orang.
3. Tiap baris dibulatkan ke Rupiah utuh. Sisa pembulatan dibagikan Rp1 per orang, mulai dari pecahan terbesar. Yang sudah kelebihan di baris sebelumnya digilir ke belakang, jadi orang yang makannya sama bayarnya beda paling banyak Rp1. Jumlah semua orang selalu sama persis dengan total tagihan.

Logikanya ada di `src/lib/hitung.ts`, terpisah dari tampilan.

Satu item bisa dibagi tidak rata. Porsi tiap orang jadi bobot pembagiannya, misalnya 2, 1, 1 untuk 4 es teh.

## Riwayat dan teman

Semuanya di localStorage browser, jadi tidak pindah ke perangkat lain dan hilang kalau data browser dihapus.

- Nama tempat makan (opsional) jadi judul tagihan di riwayat dan ikut di pesan WhatsApp.
- Tagihan yang sudah punya item masuk riwayat saat diganti tagihan lain (paling banyak 200).
- Nama dan rekening diingat setelah dipakai (paling banyak 50), dan bisa dihapus di Pengaturan.
- Setelah ada yang transfer, **Tagih yang belum transfer** di halaman hasil menyiapkan pesan WhatsApp yang isinya hanya sisanya.
- Tanda "Udah transfer" menyimpan nominalnya. Kalau tagihannya berubah, tandanya gugur.

## Layar utama dan tanpa internet

- Tombol **Pasang aplikasi** ada di Pengaturan. Di browser yang tidak bisa memunculkan jendela pasang (misalnya Safari), tombolnya menampilkan langkahnya.
- Ikon dan nama aplikasinya di `public/manifest.webmanifest`.
- `src/sw/sw.js` menyimpan berkas aplikasi, dengan daftar yang diisi otomatis waktu build. Halamannya tetap diambil dari internet dulu, jadi versi baru langsung kepakai.
- Pembaca struk baru tersimpan setelah **Foto struk** dipakai sekali saat ada internet.

## Gambar tagihan

Tombol **Buat gambar** di halaman hasil membuat PNG dengan gaya dan tema yang sedang dipakai, buat dibagikan atau disimpan. Dilukis di kanvas oleh `src/lib/gambarTagihan.ts`, jadi kalau bayangan di `src/index.css` diubah, yang di sana ikut disesuaikan. Rinciannya ikut kalau **Sertakan rincian** dicentang.

## Foto struk

Tombol **Foto struk** (kamera) dan **Dari galeri** mengisi item, diskon, service, dan pajak dari foto. Fotonya tidak pernah dikirim ke mana pun.

- Pembacanya [PP-OCRv6 tiny](https://github.com/PaddlePaddle/PaddleOCR) (Apache-2.0) lewat `ppu-paddle-ocr` dan `onnxruntime-web`, jalan di Web Worker. Berkasnya sekitar 10 MB dan baru diunduh saat tombolnya dipakai.
- Selama dibaca, bilah persen dan stabilo di fotonya mengikuti kemajuan aslinya dari worker.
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

Logo digambar di tiga tempat dengan bentuk yang sama: `src/lib/bentukLogo.ts`, `public/favicon.svg`, dan layar pembuka di `index.html`.

Gayanya tanah liat (claymorphism): yang bisa diketuk memakai bayangan `timbul`, wadahnya memakai `cekung`. Keduanya didefinisikan di `src/index.css` dan ikut warna tema. Font: Fredoka dan Nunito.

Menambah tema: tambahkan warnanya di `src/index.css` (terang dan gelap), lalu daftarkan namanya di `src/lib/tema.ts`.
