# PRD: Game 3D Taekwondo Kyorugi

| | |
|---|---|
| Status | Disetujui, 22 Desember 2026 |
| Tanggal | 22 Desember 2026 |
| Teknologi | Blender, Three.js, Vue |
| Platform rilis pertama | Browser di ponsel dan desktop |
| Hosting | GitHub Pages (`github.io`), tanpa server dan tanpa database |
| Pembuat aset 3D | AI, lewat skrip Python di Blender |
| Acuan aturan | World Taekwondo (WT) Competition Rules & Interpretation, berlaku 1 November 2026 |

Penanda yang dipakai di dokumen ini:

- **[WT x.y]**: berasal dari pasal aturan WT, tidak boleh diubah tanpa alasan.
- **[Desain]**: keputusan desain game dari penulis PRD, boleh diubah.
- **[Cek]**: belum pasti, perlu diperiksa (lihat bagian 14).

---

## 1. Ringkasan

Game hiburan untuk penggemar taekwondo: pertarungan 3D satu lawan satu di browser, di ponsel maupun desktop, yang mensimulasikan kyorugi (sparring taekwondo) dengan aturan pertandingan yang berlaku sekarang. Pemain menang lewat jarak, waktu, dan pilihan teknik, bukan dengan menghabiskan nyawa lawan.

Pembeda dari game pertarungan biasa:

1. **Skor, bukan HP.** Poin hanya sah jika teknik legal mengenai area sah dengan tenaga cukup.
2. **Pelanggaran punya harga.** Keluar garis, jatuh, memegang, dan pasif memberi poin ke lawan.
3. **Aturan 2026.** Tendangan berputar ke kepala bernilai 6, selisih 15 poin mengakhiri ronde, dan pelanggaran tertentu di 10 detik terakhir memberi lawan 2 poin.

**Pembanding:** [Taekwondo Grand Prix](https://store.steampowered.com/app/462590?l=english) (Hello There Games, Steam, 9 Oktober 2018) memakai motion capture dan aturan resmi WT pada masanya. Game itu harus diinstal, dan terbit jauh sebelum perubahan aturan 2026. Peluang kita: langsung main di browser ponsel atau desktop, aturan terbaru, dan berbahasa Indonesia.

## 2. Tujuan dan batasan

### Tujuan

- Pemain baru bisa menyelesaikan satu pertandingan tanpa membaca manual.
- Satu pertandingan selesai dalam sekitar 5 menit, nyaman dimainkan di ponsel.
- Penggemar taekwondo mengenali teknik, aba-aba wasit, dan alur pertandingannya sebagai benar.
- Aturan dapat diperbarui lewat data. Aturan WT berganti tiga kali selama 2026 (Januari, Juni, November), jadi ini kebutuhan nyata.

### Di luar cakupan

- Poomsae (jurus) dan kyukpa (pemecahan benda).
- Pertandingan beregu, para taekwondo, dan aturan ITF.
- Main online, akun, papan peringkat global, dan sinkronisasi antar perangkat. Semuanya butuh server, sedangkan game ini berjalan sepenuhnya di browser.
- Alat latihan dojang, materi ujian sabuk, atau pelatihan wasit. Game ini murni hiburan.

### Yang harus dihindari

- Terasa seperti game tinju atau MMA dengan kostum dobok.
- Darah, cedera grafis, atau KO sebagai tujuan utama.
- Statistik sabuk yang membuat mode dua pemain tidak adil.

### Pemain sasaran

Penggemar taekwondo yang ingin hiburan, usia 12 tahun ke atas. Sebagian pernah berlatih, sebagian hanya menonton pertandingan. Mereka ingin duel yang seru dan teknik yang terlihat benar, bukan pelajaran.

Bila akurasi dan keseruan bertabrakan, **nilai poin dan pelanggaran tetap mengikuti WT**, sedangkan tempo, durasi, efek, dan jumlah jeda mengikuti keseruan.

---

## 3. Aturan pertandingan

### 3.1 Format

Game memakai sistem **best of 3**: pemenang adalah yang pertama merebut dua ronde.

| Aturan | Nilai | Sumber |
|---|---|---|
| Durasi ronde | 2 menit, 3 ronde | WT 7.1.2 |
| Istirahat | 1 menit (bisa dilewati di game) | WT 7.1.2 |
| Durasi alternatif | 1 menit atau 1 menit 30 detik × 3 ronde | WT 7.2 |
| Golden round | Tidak ada pada best of 3 | WT 7.1.2 |
| Selisih poin | 15 poin langsung mengakhiri ronde | WT 16, penjelasan 8 |
| Batas pelanggaran | 5 gam-jeom dalam satu ronde: lawan memenangi ronde | WT 14.7.1 |

Catatan: aturan selisih 15 poin tidak dipakai di semifinal dan final senior sesuai ketentuan turnamen. Mode turnamen game mengikuti pengecualian ini.

Durasi bawaan game adalah **1 menit per ronde** agar cocok untuk sesi singkat, dengan pilihan 2 menit sebagai "Durasi resmi". **[Desain]**

### 3.2 Nilai poin [WT 12.3]

| Teknik sah | Badan | Kepala |
|---|---:|---:|
| Pukulan | 1 | Dilarang |
| Tendangan | 2 | 3 |
| Tendangan berputar | 4 | 6 |
| Gam-jeom lawan | 1 | |
| Gam-jeom tertentu di 10 detik terakhir | 2 | |

> **Jebakan istilah.** Dalam aturan WT, "turning kick" berarti tendangan dengan **putaran tubuh** (teks Korea: 회전 발차기), seperti dwi chagi. Ini **bukan** dollyeo chagi, walaupun dollyeo chagi juga sering diterjemahkan "turning kick". Dollyeo chagi biasa tetap bernilai 2 atau 3.

Dwi chagi hanya dihitung sebagai tendangan berputar bila kepala dan bahu ikut berputar [WT 12, penjelasan 1]. Animasinya wajib memperlihatkan hal ini.

### 3.3 Syarat poin sah

Semua syarat harus terpenuhi:

1. Teknik legal: pukulan lurus dengan buku jari, atau kaki **di bawah mata kaki** [WT 11.1].
2. Mengenai area sah: bagian berwarna pelindung badan, atau seluruh kepala di atas garis bawah pelindung kepala [WT 12.1]. Tulang belakang bukan sasaran sah [WT 11.2.1].
3. Tenaga melewati ambang sensor [WT 12.2].
4. Tidak didahului pelanggaran. Jika ada, poin dibatalkan dan gam-jeom diberikan [WT 12.5].

Sentuhan sah yang tenaganya kurang dicatat sebagai **hit tanpa poin**. Catatan ini dipakai untuk menentukan pemenang saat seri.

### 3.4 Gam-jeom (pelanggaran) [WT 14]

| Pelanggaran | Deteksi di game | Tahap |
|---|---|---|
| Keluar garis batas | Sebagian kaki yang menapak melewati garis | MVP |
| Jatuh | Bagian tubuh selain telapak kaki menyentuh matras | MVP |
| Menghindar atau mengulur waktu | Lihat 3.5 | MVP |
| Mendorong secara ilegal | Lihat 5.3 | MVP |
| Menendang di bawah pinggang | Kontak serangan pada area kaki | MVP |
| Menyerang setelah "Kal-yeo" | Serangan dimulai setelah aba-aba dan mengenai lawan | MVP |
| Menyerang lawan yang jatuh | Kontak saat lawan berstatus jatuh | MVP |
| Mengangkat kaki untuk menahan atau mengganggu | Kaki terangkat lebih dari 3 detik, atau 4 tendangan ke udara | MVP |
| Memukul kepala dengan tangan | Pukulan tidak bisa diarahkan ke kepala | Tidak perlu |
| Memegang lawan | Saat posisi clinch | v1 |
| Serangan ilegal saat clinch | Sisi atau telapak kaki ke badan, atau belakang kepala | v1 |
| Serangan lutut atau menanduk | Tidak tersedia sebagai aksi | Tidak perlu |

Aturan pengecualian yang wajib ada:

- Tidak ada gam-jeom bila pemain keluar garis atau jatuh karena pelanggaran lawan. Lawanlah yang dihukum.
- Tidak ada gam-jeom bila kedua pemain jatuh karena tabrakan tak sengaja.
- Tidak ada gam-jeom bila pemain jatuh setelah mencetak poin dengan tendangan berputar.
- Di 10 detik terakhir tiap ronde, **keluar garis, jatuh, dan lari/menghindar** memberi lawan 2 poin tetapi tetap tercatat sebagai satu gam-jeom [WT 12.3.5.1].

### 3.5 Pasif

1. Kedua pemain tidak menyerang selama 3 detik: wasit memberi aba-aba **"Gong-gyeok"**.
2. Tiga detik berikutnya tetap tanpa aksi: keduanya kena gam-jeom.
3. Jika salah satu mundur dari posisinya dalam 3 detik itu, hanya ia yang kena.

### 3.6 Ronde seri [WT 15.5]

Diperiksa berurutan sampai ada pemenang:

1. Poin terbanyak dari tendangan berputar.
2. Yang pertama mencetak poin lewat sensor, tanpa menghitung poin gam-jeom.
3. Jika tidak ada poin lewat sensor: hit tanpa poin terbanyak.
4. Yang pertama mencatat hit di sensor.
5. Keputusan wasit. Di game: jumlah serangan yang dilancarkan, lalu acak dengan seed tetap jika masih sama. **[Desain]**

### 3.7 Knockdown [WT 17–18]

Terjadi bila serangan sah yang mencetak poin membuat lawan jatuh atau tidak mampu melanjutkan. Wasit menyebut "Kal-yeo", waktu berhenti, lalu menghitung per detik.

- Pemain yang bangkit tetap dihitung sampai delapan ("Yeo-dul"), lalu "Kye-sok".
- Tidak sanggup melanjutkan pada hitungan delapan: lawan menang RSC (wasit menghentikan pertandingan).

Knockdown dibuat jarang dan hanya dari serangan ke kepala dengan tenaga tinggi. **[Desain]**

### 3.8 Alur dan aba-aba wasit [WT 10]

| Urutan | Aba-aba | Adegan |
|---|---|---|
| 1 | Chung, Hong | Kedua atlet masuk, pelindung kepala diapit di lengan kiri |
| 2 | Cha-ryeot, Kyeong-rye | Sikap siap, lalu hormat |
| 3 | | Memakai pelindung kepala |
| 4 | Joon-bi, Shi-jak | Ronde dimulai |
| 5 | Kal-yeo / Kye-sok | Berhenti / lanjut, waktu ikut berhenti / jalan |
| 6 | Keu-man | Ronde selesai, pemenang ronde diumumkan |
| 7 | Cha-ryeot, Kyeong-rye | Hormat penutup |
| 8 | Chung Seung / Hong Seung | Biru menang / Merah menang |

Pembukaan penuh hanya diputar di ronde pertama dan bisa dilewati.

### 3.9 Tinjauan video (IVR)

Tidak ada di MVP karena sistem deteksi game tidak salah lihat. Tayangan ulang tersedia sebagai fitur sinematik di v1.

## 4. Arena

### 4.1 Ukuran [WT 3]

Satu unit Three.js sama dengan satu meter.

| Bagian | Ukuran |
|---|---|
| Area laga | Segi delapan, 8 m antar sisi berhadapan, sisi sekitar 3,3 m |
| Alert Area | Pita selebar 60 cm di sisi **dalam** garis batas, berwarna beda, tanpa garis atau selotip |
| Area aman | Mengelilingi area laga |
| Luas total | Persegi 10 × 10 m sampai 12 × 12 m, game memakai 12 × 12 m |
| Panggung (opsional) | Tinggi 0,6–1 m, kemiringan tepi di bawah 30° |

```text
                 Garis luar 3 (12 m)
      +--------------------------------------+
      |              area aman 2 m           |
      |          ________________            |
      |        /  Alert 60 cm    \           |
      |      /   ______________    \         |
      |     |   |     WASIT    |    |        |
      |     |   |       x      |    |        |
      |     |   |  BIRU  MERAH |    |        |
      |     |   |    o    o    |    |        |
      |      \   \____________/    /         |
      |        \ ________________/           |
      |                                      |
      +--------------------------------------+
                 Garis luar 1
          meja operasional / KAMERA UTAMA
```

Kontak dengan Alert Area **bukan** pelanggaran. Pelanggaran terjadi saat kaki melewati garis batas di sisi luarnya.

### 4.2 Posisi

| Peran | Posisi awal |
|---|---|
| Atlet | Masing-masing 1 m dari titik tengah, sejajar garis luar 1 |
| Wasit tengah | 1,5 m dari titik tengah ke arah garis luar 3 |
| Juri sudut | Minimal 2 m di luar garis batas |
| Pelatih | Minimal 2 m dari garis luar, di sisi atletnya |

Dilihat dari meja operasional, biru di kiri dan merah di kanan, sedangkan wasit di belakang kedua atlet. Posisi kamera ini cocok untuk game karena wasit tidak menutupi aksi. Setelah pertandingan mulai, wasit bergerak mengikuti atlet dan tidak boleh berada di antara mereka dan kamera.

### 4.3 Warna matras

Diagram resmi menampilkan dua gaya: matras puzzle (laga merah, alert kuning, luar biru) dan matras gulung (biru tua dengan alert oranye). MVP memakai **biru tua dan oranye** karena pelindung merah atlet kurang kontras di atas matras merah. **[Desain]**

### 4.4 Daftar arena

| Arena | Tahap |
|---|---|
| Gelanggang turnamen: penonton, papan skor, lampu sorot | MVP |
| Dojang latihan: cermin, samsak, dinding kayu | v1 |
| GOR daerah di Indonesia | v1 |

## 5. Teknik

### 5.1 Tendangan dan pukulan

Satuan waktu adalah *tick*, 60 tick per detik. Angka waktu, jarak, dan stamina adalah titik awal untuk uji main, bukan data biomekanik. **[Desain]**

| ID | Teknik | Sasaran | Poin | Awal / aktif / pulih | Jarak | Stamina | Peran |
|---|---|---|---:|---|---|---:|---|
| `jireugi` | Momtong jireugi (pukulan lurus) | Badan | 1 | 8 / 3 / 14 | Dekat | 4 | Membalas jarak dekat |
| `dollyeo_body` | Dollyeo chagi badan | Badan | 2 | 12 / 4 / 18 | Sedang | 7 | Serangan utama |
| `cut` | Cut kick (kaki depan) | Badan | 2 | 9 / 5 / 16 | Sedang | 6 | Menahan lawan maju |
| `narae` | Narae chagi (tendangan ganda) | Badan | 2 + 2 | 14 / 4+4 / 24 | Sedang | 13 | Mengejar |
| `dollyeo_head` | Dollyeo chagi kepala | Kepala | 3 | 16 / 4 / 22 | Sedang | 10 | Menghukum tangan turun |
| `naeryeo` | Naeryeo chagi (tendangan cangkul) | Kepala | 3 | 18 / 5 / 22 | Dekat–sedang | 11 | Melewati tangkisan rendah |
| `huryeo` | Huryeo chagi (kait) | Kepala | 3 | 17 / 4 / 23 | Sedang | 11 | Arah serangan tak terduga |
| `dwi` | Dwi chagi (belakang) | Badan | 4 | 18 / 4 / 28 | Sedang–jauh | 14 | Membalas lawan yang masuk |
| `dolgae` | Dolgae chagi (putaran 360°) | Badan | 4 | 24 / 5 / 30 | Jauh | 17 | Mengejar lawan mundur |
| `dwi_huryeo` | Dwi huryeo chagi (kait berputar) | Kepala | 6 | 26 / 4 / 36 | Sedang | 20 | Risiko dan hasil tertinggi |

Prinsip keseimbangan: makin tinggi poinnya, makin mudah dibaca dan makin besar celah saat meleset. Tendangan berputar yang meleset memberi lawan waktu untuk membalas dengan `dollyeo_body`.

Ejaan nama Korea mengikuti romanisasi yang umum ditemukan. Nama akhir di layar perlu diperiksa praktisi. **[Cek]**

### 5.2 Pertahanan dan gerak

| Aksi | Efek |
|---|---|
| Langkah maju, mundur, samping | Mengatur jarak, inti permainan |
| Langkah cepat | Bergeser jauh, memakai stamina |
| Tangkis rendah / tinggi | Menahan serangan badan / kepala |
| Condong ke belakang | Menghindari serangan kepala, tidak bisa sambil menangkis |
| Ganti kaki depan | Mengubah sisi serangan |
| Tipuan | Membatalkan tahap awal tendangan, tetap memakai stamina |

Mengangkat kaki untuk menahan adalah pelanggaran. Karena itu `cut` harus berupa tendangan yang dituntaskan atau dilanjutkan serangan lain [WT 14, penjelasan 1.v].

### 5.3 Dorongan

Dorongan **tidak menghasilkan poin**, tetapi penting untuk membuka jarak dari posisi rapat. WT mengizinkan satu dorongan cepat, lalu atlet harus melepas kontak.

| Kondisi | Hasil |
|---|---|
| Satu dorongan singkat, lalu lepas | Legal, lawan mundur sekitar 0,6 m dan tertahan sebentar |
| Dorongan kedua sebelum menjauh atau menyerang | Gam-jeom |
| Dorongan yang membuat lawan keluar garis | Gam-jeom untuk pendorong, bukan untuk lawan |
| Dorongan saat lawan sudah memulai tendangan | Gam-jeom, karena menghalangi teknik |

Data awal: 7 / 3 / 15 tick, stamina 5, hanya jarak rapat. **[Desain]**

### 5.4 Tenaga dan stamina

`tenaga = tenaga dasar × ketepatan jarak × ketepatan waktu × faktor stamina × faktor tangkisan`

- Ambang sensor berbeda untuk badan dan kepala, dan diatur per kelas berat. WT juga membedakan ambang menurut berat, jenis kelamin, dan usia [WT 12.2.4].
- Stamina rendah memperlambat pemulihan dan menurunkan tenaga, tetapi tidak pernah mengunci kontrol.
- Tenaga yang lebih tinggi dari ambang tidak menambah poin.

### 5.5 Kontrol

Semua perangkat menghasilkan aksi yang sama. Hanya cara menekannya yang berbeda.

| Aksi | Layar sentuh | Keyboard | Gamepad |
|---|---|---|---|
| Gerak | Stik virtual kiri | W A S D | Stik kiri |
| Tendangan badan | Tombol besar "Badan" | K | A |
| Tendangan kepala | Tombol besar "Kepala" | L | Y |
| Putar | Ketuk "Putar" | Tahan Spasi | Tahan RT |
| Tangkis | Tahan "Tangkis" | Tahan Shift kiri | Tahan RB |
| Pukulan | Tombol kecil | J | X |
| Dorong | Tombol kecil | I | B |
| Cut kick | Tombol kecil | U | LB |

Kombinasi, dengan arah relatif terhadap lawan:

| Input | Hasil |
|---|---|
| Badan | `dollyeo_body` |
| Maju + Badan | `narae` |
| Putar + Badan | `dwi` |
| Putar + maju + Badan | `dolgae` |
| Kepala | `dollyeo_head` |
| Maju + Kepala | `naeryeo` |
| Mundur + Kepala | `huryeo` |
| Putar + Kepala | `dwi_huryeo` |

**Aturan khusus layar sentuh [Desain]**

- "Putar" cukup diketuk. Tendangan berikutnya dalam 1 detik menjadi tendangan berputar, dan tombolnya menyala selama aktif. Menahan dua tombol dengan satu ibu jari tidak nyaman.
- Tangkisan otomatis memilih rendah atau tinggi. Di keyboard dan gamepad, arah atas memilih tangkisan tinggi. Supaya adil, tangkisan otomatis bereaksi 6 tick lebih lambat.
- Tombol besar minimal 64 px, tombol kecil minimal 48 px, dan jarak antar tombol minimal 8 px.
- Ukuran, posisi, dan transparansi tombol bisa diatur, termasuk tata letak kidal.
- Tidak ada aksi yang hanya bisa dilakukan dengan getaran, gestur tepi layar, atau ketukan ganda.

Tombol keyboard dan gamepad bisa diatur ulang. Mode dua pemain hanya untuk desktop dan tablet dengan keyboard atau gamepad, karena layar ponsel terlalu sempit untuk dua set tombol.

## 6. Sabuk

### 6.1 Urutan

Game memakai **Versi A**, sudah disetujui. Sistem warna sabuk tidak seragam di seluruh dunia, dan dua sumber Indonesia yang ditemukan memang berbeda:

| Geup | Versi A (**dipakai**) | Versi B (pembanding) |
|---:|---|---|
| 10 | Putih | Putih |
| 9 | Kuning | Putih strip kuning |
| 8 | Kuning strip hijau | Kuning |
| 7 | Hijau | Kuning strip hijau |
| 6 | Hijau strip biru | Hijau |
| 5 | Biru | Hijau strip biru |
| 4 | Biru strip merah | Biru |
| 3 | Merah | Biru strip merah |
| 2 | Merah strip, tahap pertama | Merah |
| 1 | Merah strip, tahap kedua | Merah strip hitam |
| Dan | Hitam | Hitam |

- Versi A disusun dari [Good News From Indonesia](https://www.goodnewsfromindonesia.id/2022/12/16/mengenal-taekwondo-dari-sejarah-teknik-dasar-hingga-tingkatan-sabuk). Artikel itu memberi urutan warna, sedangkan nomor geup adalah penempatan penulis PRD.
- Versi B dari [HaiBunda](https://www.haibunda.com/parenting/20260606220410-61-392935/tingkatan-sabuk-taekwondo-warna-maknanya-yang-perlu-diketahui-orang-tua).
- Dokumen resmi PBTI tidak ditemukan. Urutan disimpan sebagai data sehingga mudah diganti.

### 6.2 Fungsi di game [Desain]

Sabuk membuka teknik, bukan menambah kekuatan.

| Geup | Teknik yang terbuka | Fokus latihan |
|---:|---|---|
| 10 | Langkah, tangkis, `jireugi`, `dollyeo_body` | Jarak dan poin sah |
| 9 | Dorongan | Legal dan ilegal |
| 8 | `cut` | Menahan lawan |
| 7 | `dollyeo_head` | Kepala dan badan |
| 6 | `naeryeo` | Melewati tangkisan |
| 5 | `dwi` | Serangan balik |
| 4 | `narae` | Kombinasi |
| 3 | `huryeo` | Variasi arah |
| 2 | `dolgae` | Mengejar |
| 1 | `dwi_huryeo` | Risiko tinggi |
| Dan I | Semua teknik | Turnamen nasional dan internasional |

- Ujian kenaikan sabuk berisi tantangan teknik ditambah satu pertandingan.
- Turnamen besar dibuka setelah sabuk hitam. Ini sejalan dengan syarat sertifikat Dan/Poom Kukkiwon untuk kejuaraan WT [WT 4.1.3].
- Mode dua pemain dan pertandingan bebas selalu membuka semua teknik. Sabuk hanya tampilan.
- Tabel ini **bukan** kurikulum ujian PBTI atau Kukkiwon, dan game harus menyatakannya.

## 7. Perlengkapan

Daftar wajib dari [WT 4.2.2]:

| Perlengkapan | Tampilan di game | Fungsi di game |
|---|---|---|
| Dobok | Putih, kerah V, dengan sabuk | Kustomisasi |
| Pelindung badan (hogu/PSS) | Biru atau merah | Area skor 2 / 4 dan pukulan 1 |
| Pelindung kepala (PSS) | Biru atau merah | Area skor 3 / 6 |
| Sarung tangan | Terlihat | Kontak pukulan |
| Kaus kaki sensor | Terlihat | Kontak tendangan |
| Pelindung lengan | Di balik dobok | Hanya di layar perlengkapan |
| Pelindung tulang kering | Di balik dobok | Hanya di layar perlengkapan |
| Pelindung kemaluan | Di balik dobok | Hanya di layar perlengkapan |
| Pelindung mulut | Putih atau transparan | Terlihat di kamera dekat |

- Perlengkapan tidak memberi bonus statistik. **[Desain]**
- Layar "Kenali perlengkapan" menampilkan model 3D tiap barang dan penjelasan singkat.
- Memakai merek fiktif. Logo WT, Kukkiwon, PBTI, dan merek PSS nyata tidak dipakai tanpa izin.

## 8. Mode permainan

| Mode | Isi | Tahap |
|---|---|---|
| Pertandingan bebas | Lawan AI, 3 tingkat kesulitan | MVP |
| Dua pemain lokal | Satu perangkat, desktop dan tablet | MVP |
| Latihan | Lawan diam, tampilan area kontak dan jarak | MVP |
| Tutorial | 3 pelajaran singkat: gerak dan jarak, poin, pelanggaran. Bisa dilewati | MVP |
| Karier sabuk | Putih sampai hitam, dengan ujian | v1 |
| Turnamen | Bagan 8 atlet per kelas berat | v1 |

**Kelas berat.** Mulai dari empat kelas Olimpiade per kategori [WT 5.2]. Putra: −58, −68, −80, +80 kg. Putri: −49, −57, −67, +67 kg. Kelas berat mengubah proporsi tubuh, jangkauan, dan ambang sensor secara wajar. MVP memakai satu kelas.

**AI lawan.** AI memilih aksi dari jarak, waktu, skor, stamina, dan posisi terhadap garis, lalu membaca kondisi pemain dengan jeda reaksi. Tingkat kesulitan mengubah jeda reaksi, ketepatan, dan variasi. AI tidak boleh membaca input pemain secara langsung atau mendapat bonus tenaga.

## 9. Tampilan

### 9.1 HUD pertandingan

```text
+--------------------------------------------------------------+
| (jeda)                                                       |
|  [Hong] ########--   12 |  0:47  |  8   --######## [Chung]    |
|         gam-jeom 1      |  o o . |          gam-jeom 3       |
|              (ikon) +4                                       |
|                                                              |
|                       (area laga)                            |
|                                                              |
|  stik, bertahan                                  tendangan   |
+--------------------------------------------------------------+
```

- Pemain (merah) di kiri dan lawan (biru) di kanan, sesuai posisi awal atlet. Tiga titik di bawah jam menunjukkan ronde.
- Setiap poin menampilkan nilai dan ikon tekniknya. Siluet ikon sudah membedakan sasaran badan dan kepala. Nama teknik dibacakan pembaca layar dan tertulis di Cara main.
- Setiap gam-jeom menampilkan aba-aba wasit dan ikon alasannya, misalnya "Kal-yeo" dengan ikon keluar garis. Alasan lengkapnya dibacakan pembaca layar.
- Sepuluh detik terakhir ditandai dengan perubahan waktu dan suara, karena sebagian pelanggaran bernilai 2.
- Di ponsel, permainan hanya dalam posisi mendatar. Posisi tegak menampilkan ajakan memutar ponsel.
- Di ponsel, skor, waktu, dan stamina dipadatkan dalam satu baris di atas, dan sudut bawah dikosongkan untuk kontrol. Panah gerak di kiri. Tendangan, Putar, Tangkis, dan Balas di kanan, melengkung mengitari tombol Badan, supaya pemain bisa menangkis sambil melangkah.
- Nama tombol ditulis sampai laga pertama selesai. Setelah itu tombol hanya memakai ikon.
- HUD menghindari poni layar dan garis navigasi bawah.
- Mode "bar" opsional: aturan WT mengizinkan papan skor berbentuk Health Bar [WT 13.8].

### 9.2 Kamera

- Kamera utama dari sisi, menjaga kedua atlet selalu terlihat.
- Kamera bergeser halus dan berputar terbatas agar arah kiri dan kanan tidak tertukar.
- Tayangan ulang lambat hanya setelah ronde selesai.

### 9.3 Gaya visual [Desain]

**Low-poly bergaya**: proporsi tubuh manusia yang wajar dengan bentuk disederhanakan, warna datar, dan wajah sederhana di balik pelindung kepala.

Gaya ini dipilih karena dua hal: ringan di ponsel, dan realistis dibuat AI lewat skrip. Karakter semi-realistis menuntut sculpting dan detail wajah yang sulit dicapai dengan cara itu. Perhatian utama ada pada siluet dan gerakan tendangan.

Kesan benturan dibuat dengan jeda sesaat, kilatan di pelindung, suara, dan angka poin. Tidak ada darah.

### 9.4 Aksesibilitas dan bahasa

- Bahasa Indonesia dan Inggris. Istilah Korea tetap tampil dengan terjemahan.
- Biru dan merah selalu disertai label dan sisi layar yang tetap.
- Teks untuk semua aba-aba wasit, pilihan mengurangi guncangan kamera dan gerak.
- Menu bisa dipakai dengan keyboard dan gamepad.

### 9.5 Suara

Aba-aba wasit, benturan pelindung, langkah kaki di matras, teriakan (kihap), penonton, bel ronde, dan bunyi poin.

## 10. Pendekatan teknis

### 10.1 Pilihan yang dipertimbangkan

**Sistem pertarungan**

| Pilihan | Kelebihan | Kekurangan |
|---|---|---|
| **A. Digerakkan animasi dengan data tick (disarankan)** | Responsif, adil, mudah diuji | Reaksi benturan perlu dibuat |
| B. Fisika penuh (ragdoll aktif) | Benturan alami dan bervariasi | Sulit dikontrol, sulit memastikan poin adil |
| C. Berbasis giliran atau reaksi waktu | Paling cepat dibuat | Kehilangan inti kyorugi: jarak dan gerak kaki |

**Hubungan Vue dan Three.js**

| Pilihan | Kelebihan | Kekurangan |
|---|---|---|
| **A. Three.js murni untuk game, Vue untuk menu dan HUD (disarankan)** | Loop game lepas dari reaktivitas Vue, logika bisa diuji tanpa browser | Perlu jembatan data kecil |
| B. TresJS (komponen Vue untuk Three.js) | Penulisan adegan ringkas | Menambah lapisan pada loop yang peka waktu |

Rekomendasi: **A dan A**. TresJS tetap boleh dipakai untuk layar statis seperti penampil perlengkapan bila terbukti menghemat kerja.

### 10.2 Susunan

```text
 Input / AI ──> Simulasi (60 tick/detik) ──> Kejadian ──> Mesin aturan
                        │                                      │
                        └──────────> State pertandingan <──────┘
                                         │            │
                                 Tampilan Three.js   HUD Vue
                                 (animasi, suara)    (skor, waktu)
```

```text
src/
  sim/        gerak, jarak, kontak, stamina (TypeScript murni)
  rules/      skor, gam-jeom, ronde, tie-break (TypeScript murni)
  ai/         pemilihan aksi
  data/       moves.json, belts.json, ruleset-wt-2026-11.json
  render/     adegan Three.js, animasi, kamera, efek
  ui/         komponen Vue, HUD, menu
  audio/
assets-src/   skrip Python Blender dan berkas .blend hasilnya
public/models/ hasil ekspor .glb
```

Aturan struktur:

- `sim/` dan `rules/` tidak boleh mengimpor Three.js atau Vue.
- Simulasi berjalan dengan langkah tetap 60 kali per detik, tidak bergantung pada frame rate layar.
- Input dan seed yang sama harus menghasilkan pertandingan yang sama. Ini dasar untuk tayangan ulang dan uji otomatis.
- Nilai aturan dibaca dari berkas ruleset berversi, bukan ditulis di kode.

### 10.3 Teknologi

Versi yang dipakai, dicek di npm dan di mesin pengembang pada 22 Desember 2026:

| Kebutuhan | Pilihan | Versi |
|---|---|---|
| Modeling, rig, animasi | Blender | 5.3.1 |
| Render | Three.js, `WebGLRenderer` | 0.188.0 |
| UI | Vue | 3.5.48 |
| State UI | Pinia | 4.1.1 |
| Build | Vite | 8.4.5 |
| Bahasa | TypeScript (versi 7 belum didukung `vue-tsc` 3.4.4) | 6.0.3 |
| Uji | Vitest | 5.1.2 |
| Suara | Howler | 2.2.4 |

- Game dapat dipasang ke layar utama ponsel sebagai aplikasi web (PWA) dan tetap bisa dimainkan melawan AI tanpa internet.
- WebGPU dievaluasi setelah MVP. WebGL 2 cukup untuk dua karakter dan satu arena.
- Mesin fisika tidak dibutuhkan di MVP. Kontak dihitung dengan bentuk kapsul dan bola yang menempel pada tulang.

### 10.4 Deteksi kontak dan garis

- Area serang: kepalan tangan dan kaki di bawah mata kaki. Aktif hanya pada tick aktif teknik.
- Area sasaran: badan depan dan samping, tulang belakang, kepala, lengan, kaki.
- Posisi tulang untuk simulasi berasal dari data yang diekspor dari Blender per tick, bukan dari animasi yang sedang ditampilkan. Dengan begitu campuran animasi tidak mengubah hasil pertandingan.
- Gerakan antar tick diperiksa sebagai sapuan agar tendangan cepat tidak menembus sasaran.
- Garis batas: titik tepi kaki yang menapak diperiksa terhadap delapan sisi berjarak 4 m dari pusat. Kaki yang masih di udara belum dihitung. **[Desain]**

### 10.5 Alur aset Blender oleh AI

Semua aset 3D dibuat AI dengan menulis skrip Python yang dijalankan Blender tanpa antarmuka. Sumber aslinya adalah **skrip**, sedangkan `.blend` dan `.glb` adalah hasilnya.

**Sudah dibuktikan (22 Desember 2026, Blender 5.3.1):** skrip percobaan membuat rangka 3 tulang, mesh yang terikat padanya, dan dua animasi, lalu mengekspornya ke satu `.glb`. Kedua nama animasi terbaca dan durasinya cocok dengan 34 dan 50 tick. **Belum dibuktikan:** kualitas gerakan tendangan pada tubuh manusia utuh. Itu tujuan tahap 2.

**Aturan alur**

1. Satu rangka dipakai semua atlet dan wasit. Skala 1 unit = 1 meter.
2. Tubuh, dobok, dan pelindung dibangun dari bentuk sederhana lewat skrip.
3. Tiap teknik adalah satu Action, dengan nama sama seperti ID di tabel 5.1, contoh `dwi_huryeo`.
4. Tiap teknik didefinisikan sebagai pose kunci: siap, angkat lutut, putar pinggul, kontak, tarik kaki, kembali. Telapak kaki tumpu dikunci agar tidak meluncur.
5. Animasi dibuat 60 fps agar satu frame sama dengan satu tick. Gerak maju tubuh disimpan sebagai data untuk simulasi.
6. Sisi kiri dan kanan dihasilkan dengan pencerminan, bukan dibuat dua kali.
7. Skrip pemeriksa menggagalkan build bila nama teknik hilang, panjang animasi berbeda dari `moves.json`, kaki tumpu bergeser lebih dari 2 cm tanpa disengaja, sendi melewati batas wajar, atau kaki tidak mencapai sasaran pada tick aktif.
8. Kompresi mesh dan tekstur dilakukan setelah ekspor.

**Pemeriksaan gerakan**

- Tiap teknik dirender menjadi lembar 8 gambar dari depan dan samping. AI memeriksa dan memperbaikinya sebelum diserahkan.
- Pemilik proyek menilai hasil akhirnya sebagai klip singkat: diterima, atau diulang dengan catatan.
- Bila satu teknik tetap kaku setelah 3 putaran perbaikan, pakai data gerak berlisensi bebas untuk teknik itu, atau tunda tekniknya.

**Daftar aset MVP**

| Aset | Jumlah |
|---|---|
| Tubuh atlet dengan dobok | 1 model, 3 variasi rambut dan warna kulit |
| Pelindung badan dan kepala | 1 set, varian biru dan merah |
| Sarung tangan, kaus kaki sensor, sabuk | 1 set, warna sabuk lewat material |
| Wasit | 1 model, rangka sama |
| Arena turnamen | 1, penonton berupa bentuk sederhana |
| Animasi teknik | 10 serangan + 1 dorongan |
| Animasi gerak dan bertahan | Sekitar 14 |
| Animasi reaksi, jatuh, bangkit | Sekitar 8 |
| Animasi upacara dan wasit | Sekitar 12 |

Model tubuh atlet putri masuk v1.

**Lisensi aset.** Usulan: MIT untuk kode dan CC0 untuk aset buatan AI, karena perlindungan hak cipta atas karya AI belum seragam di tiap negara. Suara dan data gerak dari pihak lain harus boleh didistribusikan ulang sebagai berkas mentah. **[Cek]**

### 10.6 Target kinerja [Desain]

Ponsel acuan: Android kelas menengah keluaran 3 tahun terakhir dengan RAM 6 GB, dan iPhone keluaran 4 tahun terakhir.

| Ukuran | Ponsel | Desktop |
|---|---|---|
| Frame rate | Target 60 fps, minimal stabil 30 fps | 60 fps, grafis terintegrasi, 1080p |
| Unduhan sampai bisa bermain | Maksimal 12 MB | Maksimal 12 MB |
| Waktu muat | Maksimal 8 detik pada 15 Mbps | Maksimal 5 detik pada 25 Mbps |
| Segitiga per atlet | Maksimal 12.000 | Sama |
| Draw call saat laga | Maksimal 80 | Maksimal 120 |
| Resolusi render | Maksimal 2× piksel CSS, turun otomatis bila lambat | Maksimal 2× |
| Bayangan | Bayangan bulat sederhana | Bayangan dinamis |
| Jeda input ke awal gerakan | Maksimal 4 frame | Maksimal 3 frame |

- Simulasi tetap 60 tick per detik walaupun layar berjalan di 30 fps, sehingga hasil pertandingan sama di semua perangkat.
- Satu pertandingan penuh tidak boleh membuat frame rate turun lebih dari 20% akibat panas.
- Pertandingan otomatis berhenti sementara saat pemain berpindah aplikasi atau menerima telepon.

**Dukungan browser:** dua versi terakhir Chrome Android, Safari iOS, serta Chrome, Edge, Firefox, dan Safari di desktop.

**Batasan iPhone.** Sumber yang ditemukan menyebut Safari iPhone tidak mendukung layar penuh untuk elemen selain video, dan tidak mendukung getaran. Penguncian orientasi juga tidak bisa diandalkan. Karena itu game harus tetap nyaman dimainkan dengan bilah browser terlihat, dan ketiga fitur itu hanya pelengkap. **[Cek]** di perangkat asli.

### 10.7 Hosting dan penyimpanan

Game adalah situs statis. Tidak ada backend, database, API, atau akun.

**GitHub Pages**

- Alamat: `https://ikhsank6.github.io/taekwondo/`. Karena game berada di subfolder, semua path aset harus relatif dan tidak boleh diawali `/`.
- Satu halaman saja. Perpindahan layar diatur di dalam aplikasi, tanpa mengubah URL, karena GitHub Pages memberi 404 untuk alamat yang bukan berkas.
- Deploy otomatis lewat GitHub Actions setiap ada perubahan di `main`, dan hanya jika semua uji lulus.
- [Batas GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits): situs maksimal 1 GB dan batas lunak 100 GB lalu lintas per bulan. Dengan unduhan 12 MB, itu sekitar 8.000 pemain baru per bulan. Pemain lama terbantu cache.
- Pada paket GitHub gratis, repo harus publik. Karena itu lisensi aset harus jelas sebelum aset pihak lain dimasukkan ke repo.

**Data pemain**

| Data | Tempat | Tahap |
|---|---|---|
| Pengaturan: suara, bahasa, tata letak tombol | `localStorage` | MVP |
| Sabuk, teknik terbuka, hasil turnamen | `localStorage` | v1 |
| Berkas game untuk main tanpa internet | Cache service worker | MVP |

- Data diberi nomor versi agar bisa dipindahkan ke format baru. Data yang rusak diganti nilai awal, dan game tetap terbuka.
- Bila browser menolak penyimpanan, misalnya di mode privat, game tetap bisa dimainkan tanpa menyimpan.
- Progres hanya ada di browser itu dan hilang bila data browser dihapus. v1 menyediakan ekspor dan impor progres sebagai berkas.
- Tidak ada pelacakan atau pengiriman data pemain.

## 11. Kriteria penerimaan mesin aturan

Setiap baris menjadi minimal satu uji otomatis.

| # | Kondisi | Hasil |
|---:|---|---|
| 1 | `dollyeo_body` sah mengenai badan | +2 |
| 2 | `dollyeo_head` sah mengenai kepala | +3, bukan 6 |
| 3 | `dwi_huryeo` sah mengenai kepala | +6 |
| 4 | Tendangan mengenai badan di bawah ambang | 0 poin, hit tanpa poin bertambah 1 |
| 5 | Tendangan mengenai tulang belakang | 0 poin |
| 6 | Kaki menapak melewati garis pada sisa waktu 0:30 | Lawan +1, gam-jeom 1 |
| 7 | Kaki menapak melewati garis pada sisa waktu 0:08 | Lawan +2, gam-jeom 1 |
| 8 | Kaki berada di Alert Area | Tidak ada pelanggaran |
| 9 | A mendorong B keluar garis | A kena gam-jeom, B tidak |
| 10 | A mencetak poin dengan `dwi`, lalu jatuh | +4, tanpa gam-jeom |
| 11 | A meleset dengan `dwi`, lalu jatuh | A kena gam-jeom |
| 12 | Selisih menjadi 15 | Ronde langsung selesai |
| 13 | Gam-jeom kelima dalam satu ronde | Lawan memenangi ronde |
| 14 | Seri 4–4, A punya 4 poin berputar, B tidak | A memenangi ronde |
| 15 | Seri 2–2 tanpa tendangan berputar, B mencetak lebih dulu | B memenangi ronde |
| 16 | Seri 0–0, hit tanpa poin 3 lawan 1 | Yang memiliki 3 memenangi ronde |
| 17 | Serangan dimulai sebelum "Kal-yeo" dan mengenai lawan setelahnya | Tidak ada gam-jeom |
| 18 | Pemain memenangi ronde 1 dan 2 | Pertandingan selesai 2–0 |
| 19 | Gam-jeom di ronde 1 | Hitungan kembali 0 di ronde 2 |
| 20 | Input dan seed yang sama dijalankan dua kali | State akhir identik |
| 21 | Input yang sama dijalankan dengan tampilan 30 fps dan 60 fps | State akhir identik |

## 12. Tahapan

| Tahap | Isi | Selesai bila |
|---|---|---|
| 0. Purwarupa gerak | Dua karakter kotak, langkah, 3 teknik, garis batas, kontrol sentuh dan keyboard | Duel terasa menarik di ponsel dan desktop tanpa grafis |
| 1. Mesin aturan | Seluruh bagian 3 untuk MVP | 21 kriteria di bagian 11 lulus |
| 2. Pembuktian aset AI | Satu atlet utuh, animasi `dollyeo_body`, `dwi`, dan langkah | Pemilik proyek menerima gerakannya, dan 30 fps tercapai di ponsel acuan |
| 3. MVP | 10 teknik, 1 arena, lawan AI, 2 pemain, latihan, tutorial, HUD ponsel dan desktop | Pertandingan lengkap dari hormat sampai pengumuman pemenang, di ponsel dan desktop |
| 4. v1 | Karier sabuk, turnamen, atlet putri, kelas berat, 2 arena, layar perlengkapan | Karier bisa ditamatkan dari putih sampai hitam |

Tahap 0 dan 2 menguji dua risiko terbesar lebih dulu: permainan yang benar aturannya tetapi tidak seru, dan tendangan buatan AI yang tidak meyakinkan. Sisa animasi baru dibuat setelah tahap 2 diterima.

**Ukuran keberhasilan MVP [Desain]**, dari minimal 10 penguji, separuhnya memakai ponsel:

- 8 dari 10 menyelesaikan pertandingan pertama tanpa bantuan.
- 8 dari 10 bisa menjelaskan alasan poin atau gam-jeom terakhir mereka.
- 7 dari 10 memilih bermain lagi setelah pertandingan pertama.
- Sedikitnya 2 orang yang pernah berlatih taekwondo dapat menyebut semua teknik dari animasinya.
- Tidak ada satu teknik yang menyumbang lebih dari 40% poin di seluruh pertandingan uji.

## 13. Risiko

| Risiko | Dampak | Penanganan |
|---|---|---|
| Animasi tendangan buatan AI terlihat kaku | Penggemar tidak percaya, serangan terasa lemah | Buktikan di tahap 2, pemeriksa otomatis, tinjauan pemilik, data gerak bebas sebagai cadangan |
| Tombol sentuh terlalu ramai | Pemain ponsel frustrasi | Uji sejak tahap 0, tombol bisa diatur, kombinasi sederhana |
| Ponsel panas atau lambat | Permainan tersendat | Target ketat di 10.6, kualitas turun otomatis, uji di perangkat asli |
| Aturan WT berubah lagi | Game cepat usang | Ruleset berversi dalam bentuk data |
| Satu teknik terlalu kuat | Permainan monoton | Catat pemakaian teknik saat uji main, atur data tick |
| Terlalu banyak gam-jeom | Pemain baru frustrasi | Peringatan visual di Alert Area, tingkat keketatan di mode santai |
| Aset lebih lama dari kode | MVP tertunda | Satu rangka, satu tubuh dasar, pencerminan animasi, model kotak sampai tahap 2 |
| Progres hilang saat data browser dihapus | Pemain karier kecewa | Ekspor dan impor progres, pemberitahuan di layar karier |
| Merek dan hak cipta | Masalah hukum | Merek fiktif, aturan ditulis ulang dengan kata sendiri |

## 14. Keputusan dan hal yang belum pasti

**Diputuskan pemilik proyek, 22 Desember 2026**

| Hal | Keputusan |
|---|---|
| Pemain dan tujuan | Penggemar taekwondo, murni hiburan |
| Urutan sabuk | Versi A: putih, kuning, kuning strip hijau, dan seterusnya |
| Ponsel | Bisa dimainkan di ponsel sejak rilis pertama |
| Pembuat aset | AI, di Blender |
| Hosting dan data | GitHub Pages, sepenuhnya di browser, tanpa database |

**Diperiksa sambil jalan, tidak menghalangi tahap 0**

| Hal | Diperiksa pada |
|---|---|
| Ejaan nama teknik di layar | Sebelum tutorial dibuat |
| Perilaku layar penuh dan orientasi di iPhone asli | Tahap 0 |
| Lisensi repo dan aset | Sebelum repo dibuka untuk umum |

## 15. Referensi

**Aturan utama**

- [WT Competition Rules & Interpretation, 1 November 2026](https://www.taekwondobond.nl/wp-content/uploads/WT-Competition-Rules-and-Interpretation-November-1-2026.pdf): sumber semua penanda [WT], salinan di situs federasi Belanda.
- [Daftar perubahan per 1 November 2026](https://www.taekwondobond.nl/wp-content/uploads/Changes-made-to-the-WT-Competition-Rules-and-Interpretation-as-of-NOV-1-2026.pdf)
- [WT Competition Rules, 1 Juni 2026](https://www.worldtaekwondo.org/upload/files/2026/05/9c7b3e13-0f32-4b64-b36b-36ca01747ad3.pdf): edisi sebelumnya di situs resmi WT.
- [Ringkasan perubahan 2026 untuk wasit, Taekwondo Canada](https://taekwondo-canada.com/wp-content/uploads/2026/09/2026-09-New-Rules-Kyorugi-WT.pdf). Urutan tie-break di dokumen ini sudah digantikan edisi November.

**Teknik dan sabuk**

- [Daftar nama tendangan, nbtkda.com](https://nbtkda.com/kicks)
- [Tingkatan sabuk, HaiBunda](https://www.haibunda.com/parenting/20260606220410-61-392935/tingkatan-sabuk-taekwondo-warna-maknanya-yang-perlu-diketahui-orang-tua)
- [Tingkatan sabuk, Good News From Indonesia](https://www.goodnewsfromindonesia.id/2022/12/16/mengenal-taekwondo-dari-sejarah-teknik-dasar-hingga-tingkatan-sabuk)

**Game pembanding**

- [Taekwondo Grand Prix di Steam](https://store.steampowered.com/app/462590?l=english)

**Teknis**

- [Sistem animasi Three.js](https://threejs.org/manual/en/animation-system.html)
- [Keterbatasan layar penuh di iPhone, forum Apple Developer](https://developer.apple.com/forums/thread/770080)
- [Kompatibilitas PWA di iOS, firt.dev](https://firt.dev/notes/pwa-ios/)
- [Karakter glTF beranimasi dengan Mixamo dan Blender](https://www.donmccurdy.com/2017/11/06/creating-animated-gltf-characters-with-mixamo-and-blender)
