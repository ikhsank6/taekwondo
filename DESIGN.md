# Arah desain Kyorugi

Gaya: **siaran pertandingan di atas matras**. Adegan 3D selalu menjadi latar, dan antarmuka hanya menumpang di tepinya. Gambar lebih dulu, teks hanya jika gambar tidak cukup. Dial: ENERGY 3 / RHYTHM 2 / MOTION 2.

## Motif

Dua bentuk, keduanya dari matras segi delapan.

- **Segi delapan** berarti bisa ditekan. Dipakai semua tombol berikon dan titik ronde.
- **Medali** adalah segi delapan dengan bingkai terang, untuk potret dan tombol laga saja. Potret dirender dari model game oleh `assets-src/portraits.py`.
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

## Logo

Satu ide: **huruf K menendang**. Kaki tumpunya di tanah, kaki satunya menyapu di atas WONDO dan naik di ujungnya seperti sudut atap hanok. Hanya K yang merah, karena K adalah Hong. Semua huruf, termasuk 겨루기 dan KYORUGI di atas TAE, digambar sendiri dengan goresan bersudut potong yang sama di `src/ui/Wordmark.vue`. Tanpa font kuas, cap, bayangan, atau gradasi.

## Layar

- **Intro**, sekitar 3 detik: kedua atlet memberi hormat, Hong menendang, logo muncul saat tendangan kena. Ketukan atau tombol apa pun melewatinya.
- **Home**: Hong dari dekat di kanan, logo dan Main di kiri, lalu tiga tingkat lawan dan tiga gambar arena di bawahnya. Tiap tingkat memakai sabuk: putih untuk Mudah, biru untuk Sedang, hitam untuk Sulit. Memilih arena langsung mengganti latar.
- **Laga**: potret atlet di kedua sudut atas dengan stamina keluar dari potretnya, papan skor di tengah dengan jam dan tiga titik ronde, jeda di pojok kanan. Poin muncul di bawah potret yang mendapatkannya sebagai ikon teknik dan nilai. Aba-aba wasit tetap berupa teks di tengah. Tepi atas dan bawah meredup supaya HUD terbaca.
- **Kontrol ponsel**: jempol kiri hanya bergerak, dengan empat panah lepas yang menyala oranye saat didorong. Tombol Badan paling besar di sudut kanan, dan Putar, Kepala, Tangkis, Balas melengkung mengitarinya. Saat Putar aktif, kedua tombol tendangan berganti gambar menjadi tendangan putar.
- **Kontrol desktop**: ikon yang sama dengan tombol keyboard di bawahnya.
- **Jejak tendangan**: pita sewarna sudut atlet yang mengikuti telapak kaki dari angkatan sampai kontak (`src/render/kickTrail.ts`). Pada dwi huryeo pita berlanjut mengikuti sapuan setelah kontak.
- **Benturan**: warna dan ukuran menunjukkan hasilnya (`src/render/effects.ts`). Skor paling besar dan oranye, makin besar untuk tendangan putar. Sentuhan tanpa poin kecil dan krem. Tangkisan biru es.
- **Udara arena**: kelopak di Haneul, debu cahaya di Dojang, daun gugur di Senja (`src/render/drift.ts`).
- **Nama tombol** hanya ditulis sampai laga pertama selesai.
- **Jeda dan hasil**: satu tombol utama di tengah, sisanya sebaris di bawahnya.
- **Suara**: tombol di Home, Jeda, dan hasil. Pilihannya diingat. Semua yang terdengar juga terlihat di layar.
- **Cara main**: pilih gambar gerakan, lalu Hong dan Chung memperagakannya.

## Ukuran

Tombol laga minimal 64 px, tombol kecil 48 px, jarak minimal 8 px. Laga di ponsel hanya mendatar. Home dan Cara main juga bisa dipakai tegak.

## Gerak

Hanya untuk kejadian: pindah layar, tombol ditekan, poin masuk, stamina terkuras. Tidak ada animasi antarmuka yang berulang. Yang terus bergerak hanya udara di arena. Saat perangkat meminta gerak dikurangi, semuanya mati dan intro dilewati.
