# UI Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Beri Kyorugi intro, home, dan UI laga yang modern, minim teks, dengan ikon siluet dari gerakan aslinya.

**Architecture:** `App.vue` memegang satu `screen` (`intro | home | match`). `View` mendapat `setArena()` dan `showcase()` untuk menggambar satu atlet dari dekat, dipakai home dan cara main. Intro menjalankan simulasi yang sama dengan input berskrip. Ikon dibuat dari GLB oleh halaman alat dan disimpan sebagai data path SVG.

**Tech Stack:** Vue 3.5, Three.js 0.188, Vite 8, Vitest 5.

**Spec:** [2026-12-22-ui-redesign-design.md](../specs/2026-12-22-ui-redesign-design.md)

## Global Constraints

- Tanpa dependensi baru. Path aset relatif. `src/sim`, `src/rules`, `src/ai` tidak disentuh.
- Teks layar berbahasa Indonesia, istilah Korea seperti di PRD.
- Tombol besar minimal 64 px, kecil 48 px, jarak minimal 8 px.
- Pesan commit bahasa Inggris, Conventional Commits, tanpa atribusi AI.

## Catatan pelaksanaan

- Alat ikon menjadi skrip Node `assets-src/icons.mjs` dan hasilnya `src/ui/poses.ts`, bukan halaman HTML.
- `View.setShot()` menggantikan `showcase()`. Intro dan peragaan gerakan berada di `src/app/scenes.ts`.
- Tugas 3 sampai 5 masuk dalam satu commit karena `App.vue`, `HudSnapshot`, dan gaya CSS saling bergantung.

## Review Focus

1. Penyimpanan browser ditolak atau berisi nilai rusak: arena kembali ke Haneul dan game tetap jalan. (Task 2)
2. Arena diganti cepat berkali-kali: yang tampil adalah pilihan terakhir. (Task 2)
3. Tombol yang melewati intro tidak boleh sekaligus menekan Main. (Task 3)
4. Game yang ditinggal di home tidak boleh berjalan dan tidak menerima input laga. (Task 3)
5. Ponsel tegak: home tetap bisa dipakai, laga meminta ponsel diputar. (Task 3)

### Task 1: Ikon dari pose model

**Files:** Create `assets-src/icons.html` (alat), `src/ui/moveIcons.ts` (hasil), Modify `src/ui/ActionIcon.vue`, Test `tests/ui/ActionIcon.test.ts`

**Interfaces:** Produces `type MoveIcon = 'body' | 'head' | 'spin' | 'spinBody' | 'spinHead' | 'guard' | 'counter' | 'breaker' | 'step' | 'hong' | 'chung'`; `MOVE_ICONS: Record<MoveIcon, { box: string; layers: string[] }>`; `<ActionIcon :name />`.

- [x] Alat memuat GLB, menahan klip pada waktu kontak, merender siluet, menjiplak kontur menjadi path
- [x] Uji: setiap nama punya kotak pandang dan path tidak kosong, svg `aria-hidden`
- [x] Commit `feat(ui): draw action icons from the athlete's own poses`

### Task 2: View untuk home dan pilihan arena

**Files:** Modify `src/render/view.ts`, `src/render/athlete.ts`, `src/render/camera.ts`, `src/render/arenaScene.ts`; Create `src/ui/prefs.ts`; Test `tests/ui/prefs.test.ts`, `tests/render/camera.test.ts`

**Interfaces:** Produces `View.setArena(name): Promise<void>`, `View.showcase(timeTicks: number, move: ShowMove | null): void`, `showcaseCamera(aspect)`, `loadPrefs(): { arena, played }`, `savePrefs(patch)`.

- [x] Uji `prefs`: nilai bawaan, nilai rusak, penyimpanan yang melempar galat
- [x] Uji kamera: Hong di paruh kanan saat mendatar, di paruh atas saat tegak
- [x] Commit `feat(render): show one athlete up close and swap arenas`

### Task 3: Intro, home, dan alur layar

**Files:** Create `src/app/intro.ts`, `src/ui/HomeScreen.vue`, `src/ui/Wordmark.vue`, `public/arenas/*.webp`; Modify `src/ui/App.vue`; Test `tests/app/intro.test.ts`, `tests/ui/HomeScreen.test.ts`

**Interfaces:** Produces `createIntro(view): { frame(ms): 'play' | 'impact' | 'done' }`; `HomeScreen` props `stage: 'logo' | 'ready'`, `arena`, emits `play`, `arena`, `help`.

- [x] Uji intro: tendangan Hong kena, selesai kurang dari 4 detik, sama pada 30 dan 60 fps
- [x] Uji home: Main, pilih arena dengan status terpilih, tidak ada tombol aktif sebelum `ready`
- [x] Commit `feat(ui): open with an intro and a home screen`

### Task 4: Tombol laga dan HUD

**Files:** Modify `src/ui/messages.ts`, `src/app/game.ts`, `src/ui/HudBar.vue`, `src/ui/TouchControls.vue`; Create `src/ui/KeyHints.vue`; Test yang bersangkutan

**Interfaces:** Produces `interface Call { text: string; points: number | null; icon: IconName | null }`, `describeEvent(e): Call | null`, `HudSnapshot.call: Call | null` (menggantikan `message`), prop `labels: boolean` pada `TouchControls` dan `KeyHints`.

- [x] Uji: poin memakai ikon teknik, aba-aba tetap teks, `labels=false` menyembunyikan nama tetapi `aria-label` tetap ada
- [x] Commit `feat(ui): rebuild the match controls and HUD around icons`

### Task 5: Jeda, hasil, cara main

**Files:** Modify `src/ui/PauseOverlay.vue`, `src/ui/MatchTally.vue`; Create `src/ui/MoveGuide.vue`; Test yang bersangkutan

**Interfaces:** `MoveGuide` props `coarse`, emits `show(move)`, `close`.

- [x] Uji: fokus ke tombol utama, Escape menutup, memilih gerakan memancarkan `show`
- [x] Commit `feat(ui): replace the text guide with a live demonstration`

### Task 6: Verifikasi dan dokumen

- [x] Tangkapan layar pada 844×390, 667×375, 390×844, 1440×810, dan gerak dikurangi
- [x] Kontras teks minimal 4.5:1, laga penuh dimainkan sampai hasil, konsol bersih, `pnpm test`, `pnpm build`
- [x] Perbarui `DESIGN.md`, `README.md`, PRD 9.1
- [x] Commit `docs: describe the new screens and design direction`
