# Latar arena

Ubah `assets-src/arenas.py` untuk menyunting arena. Dari direktori utama proyek, jalankan perintah berikut dengan Blender 5.3.1.

```sh
blender --background --python assets-src/arenas.py
```

Skrip membuat ulang dua berkas di `public/models/` dan memeriksa ukuran, jumlah segitiga, serta jumlah material.

- **`arena-dojang.glb`** memuat aula kayu dengan tiang dan balok, jendela kertas berkisi, mezanin bertangga, panji kain, lampion, dan beduk di atas dudukan.
- **`arena-senja.glb`** memuat pelataran bukit saat matahari terbenam, kota beratap susun dengan jendela menyala, jembatan batu melengkung, menara, umbul-umbul, bebatuan, dan semak berdaun merah.

Gim menggambar matras 12 × 12 m serta mengatur kamera dan pencahayaan. Tepi pelataran mulai 7 m dari pusat agar area laga tetap kosong.

## Atlet dan arena Haneul

`gameplay.mp4` menampilkan cuplikan pertandingan di browser pada kecepatan normal. Animasi penghormatan dan tendangan putar ke kepala tersedia sebagai Action terpisah di Blender. Untuk mencoba tendangan ini di game, tekan mundur + I atau ketuk Putar lalu Kepala di ponsel.

Buka `kyorugi.blend` di Blender 5.3.1. Tekan Spasi untuk memutar adegan atau pilih penanda di timeline untuk melihat saat kaki mengenai sasaran. Rig Chung dan Hong mempunyai Action terpisah. Track Kyorugi menyusun demonstrasi di Blender, sedangkan permainan menentukan posisi atlet dari simulasi.

| Frame kontak | Atlet | Gerak |
|---|---|---|
| 48 | Hong | Dollyeo chagi lompat ke badan |
| 132 | Chung | Dollyeo chagi ke kepala |
| 208 | Hong | Dollyeo chagi ke badan |
| 294 | Chung | Dwi chagi |
| 382 | Hong | Dollyeo chagi lompat ke kepala |

`kyorugi.png` adalah render Cycles. `kyorugi-preview.mp4` memperlihatkan kelima variasi dalam game pada setengah kecepatan. Model memakai satuan meter dan animasi 60 fps. Variasi lompat mengikuti durasi, skor, dan jangkauan dollyeo biasa. Pilihan gerakan visual ditentukan oleh jarak saat serangan dimulai.

Untuk membuat ulang berkas Blender dan tiga model GLB dari direktori proyek, jalankan perintah berikut. Simpan perubahan manual pada salinan karena proses ini menimpa hasil sebelumnya.

```sh
blender --background --python-exit-code 1 --python assets-src/kyorugi.py
pnpm test
```

- `athlete.py` membentuk atlet dan perlengkapan. `motion.py` mengatur gerak berdasarkan `src/data/moves.json`.
- `haneul.py` membentuk aula, lampion, beduk, dan matras segi delapan. `mesh.py` menyediakan fungsi geometri bersama.
- `public/models/chung.glb`, `hong.glb`, dan `arena-haneul.glb` dimuat oleh Three.js. Haneul menjadi arena awal. Gunakan `?arena=dojang` atau `?arena=senja` untuk memilih latar lain.

## Ikon tombol dan gambar arena

`icons.mjs` menjiplak siluet atlet dari `hong.glb` dan `chung.glb` menjadi path SVG di `src/ui/poses.ts`. Jalankan lagi setelah bentuk atlet atau gerakannya berubah.

```sh
node assets-src/icons.mjs
```

`public/arenas/` memuat tangkapan layar tiap arena berukuran 640 × 360 untuk pilihan di halaman utama. `public/icon.svg` memakai siluet tendangan kepala. Keduanya dibuat manual, jadi perbarui jika arena atau atlet berubah banyak.
