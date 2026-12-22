# Arah desain Kyorugi

Gaya: **arcade duel**, dengan tata letak HUD dan tombol transparan mengikuti gambar referensi game taekwondo dari pemilik. Dial: ENERGY 3 / RHYTHM 2 / MOTION 2.

## Motif

Satu sudut miring 12°, mengikuti garis kaki saat menendang. Sudut ini dipakai di bar stamina, papan skor, panggilan poin, dan pita menu. Sisi kanan HUD dicerminkan, sehingga kedua sudut mengapit jam. Kontrol sentuh sengaja bulat dan transparan, supaya terpisah dari informasi dan tidak menutupi laga.

## Warna

| Nama | Nilai | Dipakai untuk |
|---|---|---|
| Tinta | `#0b1020` | Dasar panel dan teks di atas warna terang |
| Putih | `#ffffff` | Jam, teks, ikon dan garis tepi tombol |
| Merah | `#c31f1f` | Sudut pemain |
| Biru | `#1457d9` | Sudut lawan |
| Oranye | `#f28c28` | Hanya hal yang mendesak atau aksi utama: stamina rendah, 5 detik terakhir, Putar aktif, tombol utama menu |

## Huruf

Barlow Condensed. Bentuknya sempit, jadi angka skor bisa besar di layar ponsel. Tampilan memakai 700 italic karena kemiringannya sejalan dengan motif. Teks panduan memakai 600 tegak agar nyaman dibaca.

## Tata letak

- Bar stamina tipis selebar layar, nama di ujung luar, skor mengapit jam. Panggilan poin tepat di bawah jam dan condong ke sisi yang mendapat poin. Kepala atlet tidak tertutup.
- Ponsel: bertahan di kiri atas stik, tendangan di kanan. Kepala di atas Badan seperti letak sasarannya, dan Putar di sampingnya karena selalu ditekan sebelum salah satunya.
- Desktop: petunjuk tombol di dua sudut bawah, tengah matras kosong.
- Jeda, panduan, jeda ronde, dan hasil laga memakai pita miring melintang. Pita hasil berwarna sudut pemenang.

## Gerak

Hanya untuk kejadian: poin masuk, skor berubah, stamina terkuras, pita muncul. Tidak ada animasi berulang, dan semuanya mati saat perangkat meminta gerak dikurangi.
