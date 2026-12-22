# Desain ulang UI Kyorugi

Disetujui pemilik pada 22 Desember 2026.

## Alasan

Arena dan atlet 3D sudah bagus, tetapi UI menutupinya: ikon berupa kotak abstrak, tombol bergantung pada teks, menu jeda berupa pita hitam besar, dan game langsung mulai tanpa pembuka. Pemilik meminta tampilan modern, sedikit teks, ikon yang menggambarkan gerakannya, serta intro dan home yang bagus.

## Yang dibuat

- **Intro** sekitar 3 detik, bisa dilewati dengan ketukan atau tombol apa pun: kedua atlet memberi hormat, Hong menendang, logo muncul saat tendangan kena. Dilewati otomatis bila perangkat meminta gerak dikurangi.
- **Home** dengan arena 3D asli sebagai latar dan Hong dari dekat: logo, tombol Main, tiga pilihan arena, cara main. Bisa dipakai tegak maupun mendatar. Pilihan arena diingat.
- **Tombol laga** segi delapan dengan siluet atlet yang sedang melakukan gerakannya. Nama tombol hanya tampil pada laga pertama.
- **HUD**: kepala atlet menggantikan nama, tiga titik menggantikan "Ronde 1/3", poin tampil sebagai angka dan ikon teknik.
- **Jeda dan hasil** dengan tombol berikon. **Cara main** berupa daftar ikon; memilih satu gerakan membuat Hong memperagakannya di latar.

## Bukan bagian ini

Mode baru, suara, pengaturan, perubahan aturan atau simulasi, dan animasi tendangan baru. Mode yang belum jadi tidak ditampilkan.

## Batasan

- Nama setiap kontrol dan setiap kejadian tetap tersedia untuk pembaca layar.
- Aba-aba wasit tetap berupa teks (PRD 9.4).
- Tombol besar minimal 64 px, tombol kecil 48 px, jarak 8 px (PRD 5.5).
- Bila penyimpanan browser ditolak, game tetap jalan tanpa mengingat pilihan.
- Nama teknik tidak lagi tampil di setiap poin. Ini mengubah PRD 9.1 dan disetujui pemilik.

## Pilihan yang dipertimbangkan

| Bagian | Dipilih | Tidak dipilih |
|---|---|---|
| Latar home | Arena 3D langsung, menyatu dengan game dan memakai aset yang memang dimuat | Gambar atau video: lebih mudah, tetapi terasa terpisah dan menambah unduhan |
| Ikon | Siluet yang dijiplak dari pose model 3D | Library ikon: tidak punya gerakan taekwondo |
| Bentuk | Segi delapan matras | Bidang miring lama |
