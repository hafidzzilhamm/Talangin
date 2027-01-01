<div align="center">

<img src="public/favicon.svg" width="88" alt="Logo Tombokin: struk yang disobek">

# Tombokin

Aplikasi web untuk membagi tagihan makan bareng teman, akurat sampai ke Rupiah terakhir.
Gratis dan tanpa daftar.

**[Buka aplikasinya: tombokin.vercel.app](https://tombokin.vercel.app)**

<img src="docs/tampilan.jpg" width="760" alt="Tiga layar Tombokin: daftar makanan, hasil pembagian, dan tema gelap">

</div>

## Cara pakai

1. Masukkan nama yang ikut makan.
2. Foto struknya, atau ketik makanannya sendiri.
3. Pilih siapa makan apa.
4. Kirim hasilnya ke WhatsApp, sebagai teks atau gambar.

## Fitur

- **Baca struk dari foto.** Item, diskon, service, dan pajak terisi otomatis.
- **Bagi dengan adil.** Diskon, service, dan pajak dibagi sesuai yang dimakan, dan satu item bisa dibagi tidak rata.
- **Tagih yang belum transfer.** Tandai yang sudah, lalu kirim pengingat yang isinya hanya sisanya.
- **Simpan riwayat.** Tagihan lama, nama teman, dan rekening tidak perlu diketik lagi.
- **Pasang di HP.** Jalan seperti aplikasi biasa, termasuk tanpa internet.
- **Ganti warna.** Ada lima tema, masing-masing punya mode terang dan gelap.

## Privasi

Tidak ada akun dan tidak ada server. Semua data tersimpan di browser masing-masing, dan foto struk dibaca langsung di perangkat tanpa dikirim ke mana pun.

## Pengembangan

Dibuat dengan React, TypeScript, Vite, dan Tailwind CSS. Butuh Node.js 22.12 atau lebih baru.

```bash
git clone https://github.com/hafidzzilhamm/Tombokin.git
cd Tombokin
npm install
npm run dev       # buka alamat yang muncul di terminal
npm test          # tes logika perhitungan
npm run build     # cek tipe, lalu build ke folder dist
npm run preview   # coba hasil build
```

### Struktur

```
src/lib/          perhitungan, pembaca struk, penyimpanan, tema, dan tesnya
src/hooks/        data tagihan
src/components/   tampilan
src/index.css     warna tiap tema dan gaya dasar
```

Cara hitung, pembaca struk, penyimpanan, dan catatan gaya dijelaskan di [catatan teknis](docs/teknis.md).

### Deploy

Repo ini terhubung ke Vercel, jadi perubahan di `main` langsung tayang. Untuk salinanmu sendiri, pilih repo-nya di [vercel.com/new](https://vercel.com/new) lalu klik **Deploy**; Vite dikenali otomatis.

Tidak ada environment variable yang perlu diisi. Alamat gambar pratinjau link (`public/pratinjau.jpg`) terisi sendiri dari Vercel; di tempat lain, isi `SITUS=https://alamatmu` waktu build.

## Lisensi

[MIT](LICENSE) © 2027 Ahmad Hafidz Ilham
