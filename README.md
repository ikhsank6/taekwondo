# Kyorugi

Game duel taekwondo kyorugi di browser, untuk ponsel dan desktop. Kamu bermain sebagai Hong (merah), mulai dari kiri melawan Chung (biru). Skor dijumlahkan selama tiga ronde yang makin panjang: 30 detik, 1 menit, lalu 1 menit 30 detik. Atlet kembali ke posisi awal dengan stamina penuh pada awal ronde.

Game ini murni hiburan. Tidak berafiliasi dengan, dan tidak didukung oleh, World Taekwondo, Kukkiwon, atau PBTI.

## Kontrol

| Aksi | Keyboard | Ponsel (posisi mendatar) |
|---|---|---|
| Gerak | `W` `A` `S` `D` atau panah | Panah kiri |
| Tendang badan | `K` | Badan |
| Tendang kepala | `I` atau `L` | Kepala |
| Putar ke badan (4 poin) | `Spasi` + `K` | Putar, lalu Badan |
| Putar ke kepala (5 poin) | Mundur + `I` atau `Spasi` + `I` | Putar, lalu Kepala |
| Tangkis | Tahan `U` atau `Shift` | Tahan Tangkis |
| Tangkisan aktif | Tahan `U` + atas untuk kepala atau bawah untuk badan | Geser Tangkis ke atas atau bawah |
| Balas otomatis | Tahan `J` sesaat sebelum kontak | Tahan Balas sesaat sebelum kontak |
| Bongkar tangkisan | Mundur + `K` | Tahan panah menjauhi lawan lalu tekan Badan |
| Jeda | `Esc` | Tombol di kanan atas, atau otomatis saat pindah aplikasi |

Tangkisan aktif yang sesuai sasaran membuat lawan terhenti dan memulihkan stamina. Jika lawan bertahan, gunakan kombinasi mundur dan tendangan badan untuk bertukar posisi. Arah mundur mengikuti letak lawan. Saat stamina habis, kamu masih bisa bergerak sambil menunggu stamina pulih ke 25%.

Tombol tanda tanya di halaman utama dan di layar jeda membuka Cara main. Pilih satu gerakan, lalu kedua atlet memperagakannya.

Nama di bawah tombol hanya tampil sampai kamu menyelesaikan satu laga. Setelah itu tombol hanya memakai gambar.

## Tingkat lawan

Pilih Mudah, Sedang, atau Sulit di halaman utama. Pilihan terakhir diingat di browser. Tenaga dan aturan lawan sama di semua tingkat. Yang berbeda hanya kecepatan bereaksi, jeda antarserangan, dan ketepatan mengambil jarak serta keputusan. Di tingkat Sulit, lawan juga memakai Balas.

## Arena

Pilih Haneul, Dojang, atau Senja di halaman utama. Pilihan terakhir diingat di browser. Alamat dengan `?arena=dojang` atau `?arena=senja` langsung membuka arena itu.

## Menjalankan

Butuh Node 24 dan Bun 1.3.

```bash
bun install
bun run dev
```

## Menguji

```bash
bun run test
bun run build
```

Tambahkan `?debug` di alamat untuk melihat fps, jarak, dan fase gerakan.

## Dokumen

- [Rancangan game (PRD)](docs/PRD.md)
- [Arah desain](DESIGN.md)
- [Berkas sumber model, arena, dan ikon](assets-src/README.md)
- [Lembar uji main tahap 0](docs/playtests/stage-0.md)
