# Kyorugi

Game duel taekwondo kyorugi di browser, untuk ponsel dan desktop. Saat ini masih purwarupa tahap 0: satu ronde satu menit melawan lawan komputer, dengan atlet berbentuk balok.

Game ini murni hiburan. Tidak berafiliasi dengan, dan tidak didukung oleh, World Taekwondo, Kukkiwon, atau PBTI.

## Kontrol

| Aksi | Keyboard | Ponsel (posisi mendatar) |
|---|---|---|
| Gerak | `W` `A` `S` `D` | Stik kiri |
| Tendang badan | `K` | Badan |
| Tendang kepala | `L` | Kepala |
| Tendangan putar | `Spasi` + `K` | Putar, lalu Badan |
| Tangkis | `Shift` (tambah `W` untuk tinggi) | Tahan Tangkis |
| Jeda | `Esc` | Tombol di kiri atas, atau otomatis saat pindah aplikasi |

## Menjalankan

Butuh Node 24 dan pnpm 11.

```bash
pnpm install
pnpm dev
```

## Menguji

```bash
pnpm test
pnpm build
```

Tambahkan `?debug` di alamat untuk melihat fps, jarak, dan fase gerakan.

## Dokumen

- [Rancangan game (PRD)](docs/PRD.md)
- [Lembar uji main tahap 0](docs/playtests/stage-0.md)
