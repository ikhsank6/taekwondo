# Arah desain Kyorugi

Gaya: **siaran pertandingan di atas matras**. Adegan 3D selalu menjadi latar, dan antarmuka hanya menumpang di tepinya. Gambar lebih dulu, teks hanya jika gambar tidak cukup. Dial: ENERGY 3 / RHYTHM 2 / MOTION 2.

## Motif

Dua bentuk, keduanya dari matras segi delapan.

- **Segi delapan** berarti bisa ditekan. Dipakai semua tombol berikon dan titik ronde.
- **Pelat bersudut potong** memuat informasi: papan skor, panggilan wasit, tombol Main, dan gambar arena.

## Ikon

Ikon gerakan adalah siluet Hong yang dijiplak dari model 3D pada saat tendangan mengenai sasaran, jadi gambar di tombol sama dengan gerakan yang keluar. Badan mengikuti warna teks, pelindung memakai warna sudut, dan arah gerak digambar oranye. Skrip pembuatnya `assets-src/icons.mjs`.

Setiap tombol berikon tetap punya nama untuk pembaca layar.

## Warna

| Nama | Nilai | Dipakai untuk |
|---|---|---|
| Tinta | `#0b1020` | Dasar pelat, dan teks di atas warna terang |
| Batu | `#2a3350` | Tombol sekunder di atas tinta |
| Putih | `#ffffff` | Teks, siluet, pilihan yang sedang aktif |
| Merah | `#c31f1f`, terang `#ff4b43` | Sudut pemain |
| Biru | `#1457d9`, terang `#5b93ff` | Sudut lawan |
| Oranye | `#f9a03f` | Garis tepi matras: tanda arah, Putar aktif, stamina rendah, 5 detik terakhir |

Warna terang dipakai di atas tinta, warna dasar di bawah teks putih. Semua pasangan teks minimal 4,5:1.

## Huruf

Barlow Condensed tegak, 600 dan 700. Bentuknya sempit, jadi angka skor bisa besar di layar ponsel.

## Layar

- **Intro**, sekitar 3 detik: kedua atlet memberi hormat, Hong menendang, logo muncul saat tendangan kena. Ketukan atau tombol apa pun melewatinya.
- **Home**: Hong dari dekat di kanan, logo dan Main di kiri, tiga gambar arena di bawahnya. Memilih arena langsung mengganti latar.
- **Laga**: papan skor di tengah atas dengan jam dan tiga titik ronde, stamina di kedua sisinya. Poin muncul di sisi yang mendapatkannya sebagai ikon teknik dan nilai. Aba-aba wasit tetap berupa teks di tengah.
- **Kontrol ponsel**: stik dan bertahan di kiri, tendangan di kanan. Kepala di atas Badan seperti letak sasarannya. Saat Putar aktif, kedua tombol tendangan berganti gambar menjadi tendangan putar.
- **Kontrol desktop**: ikon yang sama dengan tombol keyboard di bawahnya.
- **Nama tombol** hanya ditulis sampai laga pertama selesai.
- **Jeda dan hasil**: satu tombol utama di tengah, sisanya sebaris di bawahnya.
- **Cara main**: pilih gambar gerakan, lalu Hong dan Chung memperagakannya.

## Ukuran

Tombol laga minimal 64 px, tombol kecil 48 px, jarak minimal 8 px. Laga di ponsel hanya mendatar. Home dan Cara main juga bisa dipakai tegak.

## Gerak

Hanya untuk kejadian: pindah layar, tombol ditekan, poin masuk, stamina terkuras. Tidak ada animasi antarmuka yang berulang. Saat perangkat meminta gerak dikurangi, semuanya mati dan intro dilewati.
