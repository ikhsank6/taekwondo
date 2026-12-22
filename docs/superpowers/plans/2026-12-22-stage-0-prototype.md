# Tahap 0: Purwarupa Gerak Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Duel satu menit melawan bot dengan dua karakter kotak, langkah, tiga teknik, dan garis batas, yang bisa dimainkan di ponsel dan desktop dari GitHub Pages.

**Architecture:** Simulasi TypeScript murni berjalan 60 tick per detik dan menghasilkan state baru beserta daftar kejadian. Three.js menggambar state itu dengan interpolasi, sedangkan Vue menampilkan HUD dan tombol sentuh. Keyboard, sentuhan, dan bot sama-sama menghasilkan `InputFrame`, jadi simulasi tidak tahu siapa yang bermain.

**Tech Stack:** Vue 3.5, Three.js, TypeScript, Vite, Vitest, GitHub Actions, GitHub Pages.

**Spec:** [docs/PRD.md](../../PRD.md), terutama bagian 4, 5, 9, 10, dan 12.

## Global Constraints

- Versi persis: three 0.188.0, vue 3.5.48, vite 8.4.5, vitest 5.1.2, typescript **6.0.3**, vue-tsc 3.4.4, @vitejs/plugin-vue 6.1.2, @types/three 0.188.0, @vue/tsconfig 0.9.1, @vue/test-utils 2.6.0, happy-dom 21.0.4, pnpm 11.0.7. Jangan naik ke TypeScript 7: `vue-tsc` 3.4.4 gagal jalan dengannya.
- Situs statis: tanpa server, database, API, akun, atau pelacakan. Path aset relatif, tidak diawali `/`.
- `src/sim/`, `src/rules/`, dan `src/ai/` tidak boleh mengimpor `three` atau `vue`, dan tidak boleh memakai `Math.random`, `Math.sin`, `Math.cos`, `Math.tan`, `Math.atan2`, `Math.acos`, `Date`, atau `performance`. Fungsi trigonometri dapat berbeda hasil antar mesin browser.
- Simulasi 60 tick per detik, terpisah dari frame rate layar.
- Satuan 1 = 1 meter. Sumbu x ke kanan layar, sumbu z ke arah kamera (garis luar 1), sumbu y ke atas. Biru mulai di x = −1, merah di x = +1.
- Teks layar berbahasa Indonesia. Istilah Korea dieja seperti di PRD.
- Tombol besar minimal 64 px, tombol kecil minimal 48 px, jarak minimal 8 px.
- Tidak ada logo atau merek nyata.
- Pesan commit berbahasa Inggris, format Conventional Commits, tanpa baris atribusi AI.

**Sengaja tidak dibuat di tahap 0:** ronde dan best of 3, tie-break, aturan 10 detik terakhir, selisih 15 poin, pasif, knockdown, dorongan, tujuh teknik lain, langkah cepat, tipuan, gamepad, dua pemain, suara, PWA, penyimpanan, dan model Blender.

**Tiga teknik dipilih** karena bersama-sama menguji inti duel: `dollyeo_body` (serangan utama), `dollyeo_head` (memaksa lawan memilih tangkisan), dan `dwi` (serangan balik berisiko). `Putar + Kepala` untuk sementara menghasilkan `dollyeo_head`.

## Review Focus

1. Jendela kehilangan fokus saat tombol ditahan: atlet berhenti bergerak, tidak berjalan sendiri keluar garis. (Task 6)
2. Pemain pindah tab atau menerima telepon: permainan berhenti sementara dan tidak mengejar waktu yang terlewat saat kembali. (Task 1, Task 9)
3. Sentuhan dibatalkan sistem atau jari kedua menyentuh stik: stik kembali ke tengah dan tidak tersangkut. (Task 6, Task 9)
4. Ponsel diputar tegak di tengah laga: permainan berhenti sementara dan menampilkan ajakan memutar. (Task 9)
5. Kejadian serentak, yaitu kedua atlet saling mengenai atau sama-sama keluar garis di tick yang sama: hasilnya simetris, tidak menguntungkan biru karena diproses lebih dulu. (Task 4, Task 5)

## Struktur berkas

| Berkas | Tanggung jawab |
|---|---|
| `src/sim/types.ts` | Semua tipe bersama simulasi |
| `src/sim/arena.ts` | Geometri segi delapan dan uji garis |
| `src/sim/moves.ts` + `src/data/moves.json` | Data teknik dan pembacanya |
| `src/sim/tuning.ts` | Kecepatan, stamina, stun, ambang, dan konstanta lain |
| `src/sim/sim.ts` | `createSim`, `stepSim` |
| `src/sim/combat.ts` | Perhitungan kontak dan tenaga |
| `src/rules/prototypeMatch.ts` | Skor sederhana dan waktu, diganti mesin aturan di tahap 1 |
| `src/ai/rng.ts`, `src/ai/prototypeBot.ts` | Acak berseed dan bot |
| `src/input/*.ts` | Keyboard, sentuhan, penggabungan |
| `src/app/stepper.ts`, `src/app/game.ts` | Langkah tetap, penghubung semua bagian |
| `src/render/*.ts` | Matras, karakter kotak, kamera |
| `src/ui/*.vue` | HUD, tombol sentuh, layar jeda |
| `.github/workflows/deploy.yml` | Uji, build, deploy |

---

### Task 1: Kerangka proyek dan langkah waktu tetap

**Files:**
- Create: `package.json`, `.gitignore`, `.node-version`, `tsconfig.json`, `vite.config.ts`, `index.html`, `src/main.ts`, `src/ui/App.vue`, `src/app/stepper.ts`
- Test: `tests/app/stepper.test.ts`, `tests/architecture.test.ts`

**Interfaces:**
- Produces: `createStepper(): Stepper` dengan `interface Stepper { advance(elapsedMs: number): { ticks: number; alpha: number }; reset(): void }`. `alpha` berada di rentang [0, 1) dan dipakai untuk interpolasi.

- [ ] **Step 1: Commit dokumen, lalu buat branch**

```bash
git add docs && git commit -m "docs: add product requirements and stage 0 plan"
git switch -c feat/stage-0-prototype
```

- [ ] **Step 2: Buat kerangka proyek**

- `package.json`: `"private": true`, `"type": "module"`, `"packageManager": "pnpm@11.0.7"`, versi dependensi persis dari Global Constraints tanpa `^`. Skrip: `dev` = `vite --host`, `typecheck` = `vue-tsc --noEmit`, `test` = `vitest run`, `build` = `vue-tsc --noEmit && vite build`, `preview` = `vite preview --host`.
- `.node-version`: `24`. Node 25 lokal terbukti bisa menjalankan Vitest walaupun tidak tercantum sebagai versi yang didukung.
- `tsconfig.json`: extends `@vue/tsconfig/tsconfig.dom.json`, `strict`, `noEmit`, `resolveJsonModule`, `noUncheckedIndexedAccess`, `types: ["vite/client", "node"]`. Tambahkan `@types/node` versi 24 terbaru.
- `vite.config.ts`: `defineConfig` dari `vitest/config`, plugin Vue, `base: './'`, environment uji `node`. Uji komponen memakai `// @vitest-environment happy-dom` di baris pertama berkas.
- `index.html`: `lang="id"`, judul "Kyorugi", viewport `width=device-width, initial-scale=1, viewport-fit=cover`.
- `.gitignore`: `node_modules`, `dist`, `.DS_Store`, `*.local`.

- [ ] **Step 3: Tulis uji yang gagal**

```ts
// tests/app/stepper.test.ts
const FRAME = 1000 / 60
it('runs one tick per 60 Hz frame', () => {
  const s = createStepper()
  let ticks = 0
  for (let i = 0; i < 600; i++) ticks += s.advance(FRAME).ticks
  expect(Math.abs(ticks - 600)).toBeLessThanOrEqual(1)
})
it('runs two ticks per 30 Hz frame', () => {
  const s = createStepper()
  let ticks = 0
  for (let i = 0; i < 300; i++) ticks += s.advance(FRAME * 2).ticks
  expect(Math.abs(ticks - 600)).toBeLessThanOrEqual(1)
})
it('drops time beyond 15 ticks instead of catching up', () => {
  const s = createStepper()
  expect(s.advance(10_000).ticks).toBe(15)
  expect(s.advance(0)).toEqual({ ticks: 0, alpha: 0 })
})
it('ignores negative and non-finite elapsed time', () => {
  const s = createStepper()
  expect(s.advance(-5).ticks).toBe(0)
  expect(s.advance(Number.NaN).ticks).toBe(0)
})
```

`tests/architecture.test.ts`: baca semua `.ts` di `src/sim`, `src/rules`, `src/ai` (abaikan folder yang belum ada) dan pastikan tidak ada yang cocok dengan `/from ['"](three|vue)/` atau `/\bMath\.(random|sin|cos|tan|atan2|acos)\b|\bDate\b|\bperformance\b/`.

- [ ] **Step 4: Jalankan, pastikan gagal.** Run: `pnpm install && pnpm test`. Expected: FAIL, `createStepper` belum ada.

- [ ] **Step 5: Implementasi `createStepper` di `src/app/stepper.ts`**, serta `App.vue` minimal yang menampilkan teks "Kyorugi".

- [ ] **Step 6: Verifikasi**

Run: `pnpm test && pnpm build && ! grep -E '(src|href)="/' dist/index.html`
Expected: semua uji PASS, build sukses, dan grep tidak menemukan path absolut.

- [ ] **Step 7: Commit** `chore: scaffold Vue and Vite project with fixed-step timing`

---

### Task 2: Geometri arena

**Files:**
- Create: `src/sim/types.ts`, `src/sim/arena.ts`
- Test: `tests/sim/arena.test.ts`

**Interfaces:**
- Produces di `types.ts`: `type Side = 0 | 1` (0 biru, 1 merah), `interface Vec2 { x: number; z: number }`.
- Produces di `arena.ts`: `CONTEST_APOTHEM = 4`, `ALERT_WIDTH = 0.6`, `COMPETITION_SIZE = 12`, `octagonDistance(p: Vec2): number` (proyeksi terbesar pada delapan normal sisi), `isOutside(p: Vec2, radius: number): boolean`, `octagonVertices(apothem: number): Vec2[]`.

- [ ] **Step 1: Tulis uji yang gagal**

```ts
it('measures 8 m between opposite sides and about 3.3 m per side', () => {
  const v = octagonVertices(CONTEST_APOTHEM)
  expect(v).toHaveLength(8)
  expect(Math.max(...v.map(p => p.x)) - Math.min(...v.map(p => p.x))).toBeCloseTo(8, 6)
  expect(Math.hypot(v[1]!.x - v[0]!.x, v[1]!.z - v[0]!.z)).toBeCloseTo(3.3137, 3)
})
it('treats straight and diagonal sides the same', () => {
  expect(octagonDistance({ x: 4, z: 0 })).toBeCloseTo(4, 9)
  expect(octagonDistance({ x: -4 * Math.SQRT1_2, z: 4 * Math.SQRT1_2 })).toBeCloseTo(4, 9)
})
it('flags a foot as soon as any part of it crosses the line', () => {
  expect(isOutside({ x: 3.86, z: 0 }, 0.13)).toBe(false)
  expect(isOutside({ x: 3.88, z: 0 }, 0.13)).toBe(true)
})
it('does not flag the alert area', () => {
  expect(isOutside({ x: 3.6, z: 0 }, 0.13)).toBe(false)
})
```

- [ ] **Step 2: Jalankan, pastikan gagal.** Run: `pnpm vitest run tests/sim/arena.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implementasi.** Normal sisi memakai konstanta `0`, `1`, dan `Math.SQRT1_2`. Titik sudut dihitung dari `apothem * (Math.SQRT2 - 1)`, tanpa trigonometri.
- [ ] **Step 4: Jalankan, pastikan lulus.** Run: `pnpm test`. Expected: PASS.
- [ ] **Step 5: Commit** `feat: add octagonal contest area geometry`

---

### Task 3: Langkah, arah hadap, dan garis batas

**Files:**
- Modify: `src/sim/types.ts`
- Create: `src/sim/tuning.ts`, `src/sim/sim.ts`
- Test: `tests/sim/movement.test.ts`, `tests/sim/helpers.ts`

**Interfaces:**
- Consumes: `Vec2`, `Side`, `isOutside`.
- Produces di `types.ts`:

```ts
export type MoveId = 'dollyeo_body' | 'dollyeo_head' | 'dwi'
export type Target = 'trunk' | 'head'
export type GuardLevel = 'none' | 'low' | 'high'
export interface InputFrame {
  moveX: number                       // -1..1, kanan layar positif
  moveZ: number                       // -1..1, ke arah kamera positif
  attack: 'none' | 'body' | 'head'    // hanya pada tick saat tombol ditekan
  spin: boolean
  guard: GuardLevel | 'auto'
}
export interface FighterState {
  pos: Vec2
  facing: Vec2                        // vektor satuan
  stamina: number                     // 0..100
  guard: GuardLevel
  action: { moveId: MoveId; tick: number; recoveryTicks: number; resolved: boolean } | null
  stun: { ticksLeft: number; stepX: number; stepZ: number } | null
  buffered: { moveId: MoveId; ticksLeft: number } | null
}
export interface SimState { tick: number; fighters: [FighterState, FighterState] }
export type SimEvent =
  | { type: 'attack'; fighter: Side; moveId: MoveId }
  | { type: 'hit'; attacker: Side; moveId: MoveId; target: Target; points: number;
      outcome: 'score' | 'touch'; guarded: boolean }
  | { type: 'boundary'; fighter: Side }
export const NEUTRAL_INPUT: Readonly<InputFrame>
```

- Produces di `sim.ts`: `createSim(): SimState`, `stepSim(state: SimState, inputs: readonly [InputFrame, InputFrame]): { state: SimState; events: SimEvent[] }`. Fungsi ini tidak mengubah `state` masukan, karena render membutuhkan state sebelumnya.
- Produces di `helpers.ts`: `run(state, ticks, blue?, red?)` yang mengembalikan state akhir dan semua kejadian, serta `simAt(distance: number, center?: Vec2)` yang menempatkan kedua atlet berjarak tertentu pada sumbu x.

**Nilai di `tuning.ts`:** `TICKS_PER_SECOND 60`, `SPEED_FORWARD 2.0`, `SPEED_BACK 1.7`, `SPEED_SIDE 1.4` (m/s), `MIN_SEPARATION 0.6`, `FOOT_OFFSET 0.25` (kaki depan dan belakang dari pusat, sepanjang arah hadap), `FOOT_RADIUS 0.13`.

- [ ] **Step 1: Tulis uji yang gagal**

```ts
const right = { ...NEUTRAL_INPUT, moveX: 1 }, left = { ...NEUTRAL_INPUT, moveX: -1 }
it('starts 1 m either side of the centre, facing each other', () => {
  const [b, r] = createSim().fighters
  expect([b.pos.x, r.pos.x, b.facing.x, r.facing.x]).toEqual([-1, 1, 1, -1])
})
it('moves 1 m forward and 0.85 m back in half a second', () => {
  expect(run(createSim(), 30, right).state.fighters[0].pos.x).toBeCloseTo(0, 6)
  expect(run(createSim(), 30, left).state.fighters[0].pos.x).toBeCloseTo(-1.85, 6)
})
it('stops at the opponent without pushing them', () => {
  const { state } = run(createSim(), 120, right)
  expect(state.fighters[1].pos.x).toBeCloseTo(1, 6)
  expect(state.fighters[0].pos.x).toBeCloseTo(0.4, 6)
})
it('keeps facing the opponent while circling', () => {
  const { state } = run(createSim(), 60, { ...NEUTRAL_INPUT, moveZ: -1 })
  const [b, r] = state.fighters
  const d = Math.hypot(r.pos.x - b.pos.x, r.pos.z - b.pos.z)
  expect(b.pos.z).toBeLessThan(-0.5)
  expect(b.facing.x).toBeCloseTo((r.pos.x - b.pos.x) / d, 6)
})
it('reports crossing the line with the rear foot', () => {
  const s = createSim()
  s.fighters[0].pos.x = -3.61
  expect(run(s, 1).events).toEqual([])
  s.fighters[0].pos.x = -3.63
  expect(run(s, 1).events).toContainEqual({ type: 'boundary', fighter: 0 })
})
it('survives overlapping positions and bad input', () => {
  const s = simAt(0)
  const { state } = run(s, 5, { ...NEUTRAL_INPUT, moveX: Number.NaN, moveZ: Infinity })
  for (const f of state.fighters) expect(Number.isFinite(f.pos.x + f.pos.z + f.facing.x)).toBe(true)
})
it('does not mutate the input state', () => {
  const s = createSim(), before = structuredClone(s)
  stepSim(s, [right, left])
  expect(s).toEqual(before)
})
```

- [ ] **Step 2: Jalankan, pastikan gagal.** Run: `pnpm vitest run tests/sim/movement.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implementasi.** Ketentuan yang tidak terlihat dari uji:
  - Input dibatasi ke panjang vektor maksimal 1. Nilai tidak terhingga atau NaN dianggap 0.
  - Input dipecah menjadi komponen sepanjang arah hadap (maju atau mundur) dan tegak lurus (samping), masing-masing dengan kecepatannya sendiri.
  - Koreksi jarak minimum dibagi sesuai besar gerakan tiap atlet di tick itu, sehingga atlet yang diam tidak terdorong. Jika keduanya diam, koreksi dibagi rata. Posisi yang persis sama dipisahkan sepanjang sumbu x.
  - Arah hadap diperbarui setelah gerak, dan dipertahankan bila jaraknya nol.
- [ ] **Step 4: Jalankan, pastikan lulus.** Run: `pnpm test`. Expected: PASS.
- [ ] **Step 5: Commit** `feat: add footwork, facing and boundary detection`

---

### Task 4: Serangan, tangkisan, dan stamina

**Files:**
- Create: `src/data/moves.json`, `src/sim/moves.ts`, `src/sim/combat.ts`
- Modify: `src/sim/sim.ts`, `src/sim/tuning.ts`
- Test: `tests/sim/combat.test.ts`

**Interfaces:**
- Consumes: semua tipe Task 3, `run`, `simAt`.
- Produces: `MOVES: Record<MoveId, MoveData>`, `resolveMoveId(attack: 'body' | 'head', spin: boolean): MoveId`, `movePhase(f: FighterState): 'free' | 'startup' | 'active' | 'recovery' | 'stun'`.
- `MoveData = { name: string; target: Target; points: number; startup: number; active: number; recovery: number; stamina: number; lunge: number; minRange: number; maxRange: number; bestRange: number; minFacingDot: number; power: number }`

**Nilai `moves.json`:**

| | `dollyeo_body` | `dollyeo_head` | `dwi` |
|---|---:|---:|---:|
| name | Dollyeo chagi | Dollyeo chagi | Dwi chagi |
| target / points | trunk / 2 | head / 3 | trunk / 4 |
| startup / active / recovery | 12 / 4 / 18 | 16 / 4 / 22 | 18 / 4 / 28 |
| stamina | 7 | 10 | 14 |
| lunge (m, dibagi rata selama startup) | 0.25 | 0.20 | 0.35 |
| minRange / bestRange / maxRange | 0.5 / 1.0 / 1.4 | 0.6 / 1.0 / 1.35 | 0.6 / 1.2 / 1.7 |
| minFacingDot | 0.90 | 0.90 | 0.966 |
| power | 1.0 | 1.0 | 1.4 |

**Tambahan `tuning.ts`:** `THRESHOLD { trunk: 0.6, head: 0.5 }`, `GUARD_FACTOR 0.3`, `GUARD_MOVE_FACTOR 0.5`, `AUTO_GUARD_DELAY 6`, `STAMINA_REGEN_PER_SECOND 10`, `LOW_STAMINA 25`, `LOW_STAMINA_RECOVERY 1.25`, `BUFFER_TICKS 6`, `SCORE_STUN { ticks: 20, knockback: 0.3 }`, `TOUCH_STUN { ticks: 8, knockback: 0.1 }`.

**Rumus tenaga:** `power × max(0.5, 1 − |jarak − bestRange|) × waktu × (0.6 + 0.4 × stamina / 100) × tangkisan`. Faktor waktu 1.0 pada paruh pertama tick aktif dan 0.8 pada paruh kedua. Stamina dibaca setelah biaya teknik dipotong. Tenaga ≥ ambang menghasilkan `score`. Di bawahnya menghasilkan `touch` dengan `points: 0`.

- [ ] **Step 1: Tulis uji yang gagal**

```ts
const body = { ...NEUTRAL_INPUT, attack: 'body' as const }
const head = { ...NEUTRAL_INPUT, attack: 'head' as const }
const back = { ...body, spin: true }
const guard = (g: InputFrame['guard']) => ({ ...NEUTRAL_INPUT, guard: g })
// press(state, input, ticks, red?) = input pada tick pertama, lalu NEUTRAL_INPUT; tambahkan ke helpers.ts
const hits = (e: SimEvent[]) => e.filter(x => x.type === 'hit')

it.each([[body, 'dollyeo_body', 'trunk', 2, 12], [head, 'dollyeo_head', 'head', 3, 16], [back, 'dwi', 'trunk', 4, 18]] as const)(
  'scores %#', (input, moveId, target, points, startup) => {
    expect(hits(press(simAt(1.25), input, startup).events)).toEqual([])
    expect(hits(press(simAt(1.25), input, startup + 1).events)).toEqual([
      { type: 'hit', attacker: 0, moveId, target, points, outcome: 'score', guarded: false }])
  })
it('maps spin plus head to a plain head kick for now', () =>
  expect(resolveMoveId('head', true)).toBe('dollyeo_head'))
it('hits at most once per attack', () =>
  expect(hits(press(simAt(1.25), body, 60).events)).toHaveLength(1))
it('misses out of range', () => expect(hits(press(simAt(2), body, 60).events)).toEqual([]))
it('only touches when jammed at close range', () =>
  expect(hits(press(simAt(0.6), body, 60).events)[0]).toMatchObject({ outcome: 'touch', points: 0 }))
it('blocks only the guarded level', () => {
  expect(hits(press(simAt(1.25), body, 40, guard('low')).events)[0]).toMatchObject({ outcome: 'touch', guarded: true })
  expect(hits(press(simAt(1.25), body, 40, guard('high')).events)[0]).toMatchObject({ outcome: 'score', guarded: false })
  expect(hits(press(simAt(1.25), head, 40, guard('high')).events)[0]).toMatchObject({ outcome: 'touch', guarded: true })
})
it('auto guard follows the attack after 6 ticks', () => {
  expect(press(simAt(1.25), head, 6, guard('auto')).state.fighters[1].guard).toBe('low')
  expect(press(simAt(1.25), head, 8, guard('auto')).state.fighters[1].guard).toBe('high')
})
it('lets a sidestep evade a back kick but not a round kick', () => {
  const side = { ...NEUTRAL_INPUT, moveZ: -1 }
  expect(hits(press(simAt(1.4), back, 60, side).events)).toEqual([])
  expect(hits(press(simAt(1.25), body, 60, side).events)).toHaveLength(1)
})
it('resolves simultaneous hits for both fighters', () => {
  const first = stepSim(simAt(1.25), [body, body])
  const { events, state } = run(first.state, 20)
  expect(hits(events).map(h => h.type === 'hit' && [h.attacker, h.points])).toEqual([[0, 2], [1, 2]])
  expect(state.fighters[0].pos.x).toBeCloseTo(-state.fighters[1].pos.x, 9)
})
it('interrupts an attack on a score but not on a touch', () => { /* lihat ketentuan */ })
it('buffers a press made up to 6 ticks before recovery ends', () => { /* lihat ketentuan */ })
it('never locks attacks at zero stamina', () => {
  const s = simAt(1.25); s.fighters[0].stamina = 0
  const { events, state } = press(s, body, 14)
  expect(events[0]).toEqual({ type: 'attack', fighter: 0, moveId: 'dollyeo_body' })
  expect(state.fighters[0].stamina).toBeGreaterThanOrEqual(0)
})
it('lifts the kicking foot, so only the front foot counts for the line', () => {
  const s = simAt(1.25, { x: -3, z: 0 })
  s.fighters[0].pos.x = -3.61
  const { state } = stepSim(s, [body, NEUTRAL_INPUT])
  state.fighters[0].pos.x = -3.7
  expect(stepSim(state, [NEUTRAL_INPUT, NEUTRAL_INPUT]).events).not.toContainEqual({ type: 'boundary', fighter: 0 })
})
```

Dua uji yang badannya ditulis pelaksana:
  - **Interupsi:** merah memulai `dwi`, dan biru memulai `dollyeo_body` di tick yang sama pada jarak 1.25. Biru mengenai lebih dulu dan `action` merah menjadi `null`. Ulangi dengan `power` efektif di bawah ambang, yaitu jarak 0.6: `action` merah tetap `dwi`.
  - **Buffer:** pada jarak 2, tekan `body`, lalu tekan lagi 6 tick sebelum `recovery` selesai. Kejadian `attack` kedua muncul di tick pertama atlet bebas. Tekan 7 tick sebelumnya: tidak ada serangan kedua.

- [ ] **Step 2: Jalankan, pastikan gagal.** Run: `pnpm vitest run tests/sim/combat.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implementasi.** Ketentuan:
  - `action.tick` bernilai 0 di tick serangan dimulai. Fase aktif adalah `startup ≤ tick < startup + active`.
  - Arah hadap dikunci selama serangan. Kontak sah bila jarak di dalam rentang dan hasil kali titik arah hadap dengan arah ke lawan ≥ `minFacingDot`.
  - Kontak kedua atlet dihitung dari state yang sama, baru kemudian diterapkan ke keduanya.
  - Knockback dibagi rata selama stun, menjauhi penyerang. `touch` hanya memberi stun pada lawan yang sedang bebas.
  - Tangkisan hanya berlaku saat bebas, dan stamina tidak pulih selama menangkis atau menyerang. Tangkisan `auto` bernilai `low` sampai lawan menyerang selama 6 tick, lalu mengikuti sasaran serangannya.
  - Kaki belakang adalah kaki penendang, terangkat selama startup dan aktif.
- [ ] **Step 4: Jalankan, pastikan lulus.** Run: `pnpm test`. Expected: PASS. Bila satu angka uji bertentangan dengan angka lain di tabel, laporkan. Jangan mengubah tabel diam-diam.
- [ ] **Step 5: Commit** `feat: add three kicks with guard, stamina and hit resolution`

---

### Task 5: Pertandingan sederhana

**Files:**
- Create: `src/rules/prototypeMatch.ts`
- Test: `tests/rules/prototypeMatch.test.ts`

**Interfaces:**
- Consumes: `createSim`, `stepSim`, `SimEvent`, `InputFrame`, `Side`.
- Produces:

```ts
export type MatchPhase = 'ready' | 'fight' | 'break' | 'over'
export interface MatchState {
  sim: SimState; phase: MatchPhase; phaseTicks: number; ticksLeft: number
  score: [number, number]; gamjeom: [number, number]
}
export type MatchEvent = SimEvent | { type: 'phase'; phase: MatchPhase }
export function createMatch(): MatchState
export function stepMatch(m: MatchState, inputs: readonly [InputFrame, InputFrame]): { match: MatchState; events: MatchEvent[] }
export function matchWinner(m: MatchState): Side | 'draw'
```

Durasi: `ready` 90 tick, laga 3600 tick, `break` 60 tick.

- [ ] **Step 1: Tulis uji yang gagal**
  - `'ignores input until ready ends'`: input menyerang selama 90 tick tidak menggerakkan `sim`. Kejadian `{ type: 'phase', phase: 'fight' }` muncul tepat sekali.
  - `'adds points from scoring hits only'`: `dollyeo_body` sah menghasilkan `score` `[2, 0]`, dan hit tertangkis menghasilkan `[0, 0]`.
  - `'penalises leaving the area'`: biru keluar garis menghasilkan `score` `[0, 1]`, `gamjeom` `[1, 0]`, dan fase `break`. Setelah 60 tick fase kembali `fight`, posisi x kembali −1 dan 1, dan stamina tidak berubah karena jeda.
  - `'penalises both when both leave on the same tick'`: `score` `[1, 1]`, `gamjeom` `[1, 1]`.
  - `'stops the clock during break'`: `ticksLeft` tidak berkurang selama `break`.
  - `'ends after 3600 fight ticks'`: fase `over`, lalu `stepMatch` berikutnya tidak mengubah state.
  - `'is deterministic'`: 1200 tick input dari urutan tetap, dijalankan dua kali, menghasilkan `JSON.stringify` yang sama.
- [ ] **Step 2: Jalankan, pastikan gagal.** Run: `pnpm vitest run tests/rules`. Expected: FAIL.
- [ ] **Step 3: Implementasi.** Poin hit di tick yang sama dengan keluar garis tetap dihitung.
- [ ] **Step 4: Jalankan, pastikan lulus.** Run: `pnpm test`. Expected: PASS.
- [ ] **Step 5: Commit** `feat: add one-minute prototype match with boundary penalties`

---

### Task 6: Input keyboard dan sentuhan

**Files:**
- Create: `src/input/source.ts`, `src/input/keyboard.ts`, `src/input/touch.ts`
- Test: `tests/input/keyboard.test.ts` (happy-dom), `tests/input/touch.test.ts`

**Interfaces:**
- Consumes: `InputFrame`, `NEUTRAL_INPUT`.
- Produces:

```ts
export interface InputSource { poll(): InputFrame; release(): void }   // poll dipanggil sekali per tick
export function combineInputs(sources: readonly InputSource[]): InputSource
export function createKeyboard(target: Window): InputSource & { dispose(): void }
export interface TouchInput extends InputSource {
  readonly spinArmed: boolean
  moveStick(x: number, y: number): void      // -1..1, bawah layar positif
  releaseStick(): void
  press(button: 'body' | 'head' | 'spin' | 'guard'): void
  lift(button: 'guard'): void
}
export function createTouchInput(): TouchInput
```

Tombol keyboard memakai `event.code`: `KeyW`, `KeyA`, `KeyS`, `KeyD` bergerak, `KeyK` badan, `KeyL` kepala, `Space` putar (ditahan), `ShiftLeft` tangkis.

- [ ] **Step 1: Tulis uji yang gagal**
  - Keyboard:
    - `'reports an attack for exactly one poll'`: tekan K, poll pertama `body`, poll kedua `none`. `keydown` dengan `repeat: true` tidak menghasilkan serangan baru.
    - `'keeps a tap shorter than one tick'`: `keydown` dan `keyup` K sebelum poll tetap menghasilkan `body`.
    - `'guards high with W and does not sidestep'`: Shift + W menghasilkan `guard: 'high'`, `moveZ: 0`. Shift saja menghasilkan `low`.
    - `'cancels opposite directions'`: A + D menghasilkan `moveX: 0`.
    - `'releases everything when the window loses focus'`: tahan D, kirim `blur`, poll menghasilkan `NEUTRAL_INPUT`.
  - Sentuhan:
    - `'arms spin for the next kick only'`: `press('spin')`, `press('body')` menghasilkan `attack: 'body', spin: true`. Tendangan berikutnya `spin: false`.
    - `'disarms spin after 60 ticks'`: setelah 60 poll, `spinArmed` bernilai `false`.
    - `'uses auto guard while held'`: `press('guard')` menghasilkan `auto`, `lift('guard')` menghasilkan `none`.
    - `'applies a dead zone and clamps the stick'`: panjang di bawah 0.2 menjadi 0, dan `moveStick(3, 0)` menghasilkan `moveX: 1`.
    - `'returns to centre on release'`: berlaku untuk `releaseStick()` dan `release()`.
  - Gabungan: `'merges sources'`: gerak dijumlah dan dibatasi −1..1, `attack` dan `guard` memakai sumber pertama yang bukan `none`, dan `spin` mengikuti sumber serangan.
- [ ] **Step 2: Jalankan, pastikan gagal.** Run: `pnpm vitest run tests/input`. Expected: FAIL.
- [ ] **Step 3: Implementasi.** `preventDefault` hanya untuk tombol permainan, supaya pintasan browser tetap bekerja.
- [ ] **Step 4: Jalankan, pastikan lulus.** Run: `pnpm test`. Expected: PASS.
- [ ] **Step 5: Commit** `feat: add keyboard and touch input sources`

---

### Task 7: Bot lawan

**Files:**
- Create: `src/ai/rng.ts`, `src/ai/prototypeBot.ts`
- Test: `tests/ai/prototypeBot.test.ts`

**Interfaces:**
- Consumes: `MatchState`, `InputFrame`, `Side`, `MOVES`, `octagonDistance`.
- Produces: `createRng(seed: number): () => number` (mulberry32, hasil [0, 1)), `createBot(seed: number): { next(match: MatchState, self: Side): InputFrame }`.

**Perilaku, urutan prioritas:**
1. Bila `octagonDistance(posisi) > 3.0`, bergerak ke arah tengah.
2. Bila lawan terlihat menyerang dan bot bebas: peluang 45% menangkis sesuai sasaran, 20% mundur, selain itu diam. Keputusan dibuat sekali per serangan lawan.
3. Bila lawan terlihat dalam fase `recovery` dan berjarak ≤ 1.4: menyerang `dollyeo_body`.
4. Bila jarak ≤ 1.5: setiap 20 sampai 50 tick menyerang, dengan bobot 55% `dollyeo_body`, 25% `dollyeo_head`, 20% `dwi`.
5. Selain itu, menjaga jarak 1.3 sampai 1.7 m, dengan langkah samping sesekali. Dalam jarak ≤ 1.6, bot menahan tangkisan rendah selama 20 sampai 40 tick dengan peluang 35% di antara serangan. Ini perlu karena `dollyeo_body` mengenai di tick ke-12, lebih cepat daripada reaksi bot.

Bot melihat posisi dan aksi lawan **14 tick yang lalu** lewat antrean, tidak pernah menerima `InputFrame` pemain, dan tidak mendapat bonus.

- [ ] **Step 1: Tulis uji yang gagal**
  - `'is deterministic for a seed'`: dua laga penuh dengan seed 7 menghasilkan state akhir identik.
  - `'scores against an idle opponent'`: laga penuh seed 1 menghasilkan skor bot > 0.
  - `'does not walk out against an idle opponent'`: `gamjeom` bot 0 untuk seed 1 sampai 20.
  - `'reacts no sooner than 14 ticks'`: untuk seed 1 sampai 50, saat lawan memulai `dollyeo_head`, tangkisan `high` pertama muncul paling cepat di tick ke-14. Tangkisan `low` boleh muncul kapan saja.
  - `'sometimes blocks round kicks'`: melawan pemain yang menekan `body` setiap 45 tick dari jarak 1.25, ada hit dengan `guarded: true` dan ada yang `false`, dalam gabungan seed 1 sampai 10.
  - `'uses all three kicks'`: ketiga `MoveId` muncul dalam laga seed 1 sampai 5.
  - `'does not let one side dominate'`: 100 laga bot lawan bot dengan seed berbeda. Tidak ada sisi yang memenangi lebih dari 65 laga.
- [ ] **Step 2: Jalankan, pastikan gagal.** Run: `pnpm vitest run tests/ai`. Expected: FAIL.
- [ ] **Step 3: Implementasi.** Antrean dikosongkan saat fase bukan `fight`.
- [ ] **Step 4: Jalankan, pastikan lulus.** Run: `pnpm test`. Expected: PASS.
- [ ] **Step 5: Commit** `feat: add seeded prototype opponent`

---

### Task 8: Tampilan 3D

**Files:**
- Create: `src/render/camera.ts`, `src/render/pose.ts`, `src/render/boxFighter.ts`, `src/render/mat.ts`, `src/render/view.ts`
- Test: `tests/render/camera.test.ts`, `tests/render/pose.test.ts`

**Interfaces:**
- Consumes: `SimState`, `FighterState`, `Side`, `Vec2`, `movePhase`, `MOVES`, `octagonVertices`, konstanta arena.
- Produces:

```ts
export function frameCamera(a: Vec2, b: Vec2, aspect: number): { position: [number, number, number]; target: [number, number, number] }  // FOV vertikal 40
export interface BoxPose {
  torsoYaw: number; torsoLean: number            // radian
  kickLeg: { pitch: number; knee: number }       // pitch 0 = lurus ke bawah, PI/2 = mendatar
  arms: 'ready' | 'low' | 'high'
}
export function poseFor(f: FighterState): BoxPose
export interface View { draw(prev: SimState, curr: SimState, alpha: number): void; resize(): void; dispose(): void }
export function createView(canvas: HTMLCanvasElement): View
```

- [ ] **Step 1: Tulis uji yang gagal**
  - Kamera, untuk rasio 16:9, 19.5:9, dan 4:3, serta posisi `(±1, 0)`, `(±3.5, 0)`, `(−3, −2)`/`(3, 2)`, dan `(0, −0.5)`/`(0, 0.5)`: buat `PerspectiveCamera(40, aspect)`, terapkan hasil `frameCamera`, lalu proyeksikan kaki (y 0) dan kepala (y 1.8) kedua atlet. Semua |x| dan |y| < 0.95.
  - `'keeps blue on its own side'`: kamera selalu di z lebih besar daripada kedua atlet, dan x kamera sama dengan x titik tengah.
  - Pose: `'stands neutral when free'` (`pitch` 0, `arms` `'ready'`), `'raises the leg to the target height at contact'` (`pitch` ≥ 80° untuk `dollyeo_body`, ≥ 115° untuk `dollyeo_head` pada tick aktif pertama), `'turns the back for dwi'` (`torsoYaw` ≥ 150° pada tick aktif pertama), `'telegraphs before contact'` (ketiga teknik sudah berbeda dari pose netral pada tick ke-4), dan `'returns to neutral'` pada tick pemulihan terakhir dengan toleransi 0.15 rad.
- [ ] **Step 2: Jalankan, pastikan gagal.** Run: `pnpm vitest run tests/render`. Expected: FAIL.
- [ ] **Step 3: Implementasi**
  - Matras: persegi 12 × 12 m `#14213d`, area laga `#1b2f5b`, dan pita alert 0.6 m `#f28c28` di sisi dalam garis batas.
  - Atlet: kotak putih untuk dobok, dengan torso dan kepala `#1e6fff` (biru) atau `#e02b2b` (merah). Tinggi 1.75 m, bayangan bulat sederhana di kaki, dan tanda merah di matras saat kaki berada di Alert Area.
  - Posisi diinterpolasi dari `prev` ke `curr`. Kilatan putih 6 tick di pelindung saat terkena serangan.
  - `WebGLRenderer` dengan `antialias`, dan `setPixelRatio(Math.min(devicePixelRatio, 2))`. Mesh dan material dibuat sekali, tidak ada alokasi per frame di `draw`. `dispose` membebaskan semuanya.
- [ ] **Step 4: Jalankan, pastikan lulus.** Run: `pnpm test && pnpm typecheck`. Expected: PASS.
- [ ] **Step 5: Commit** `feat: render mat, box fighters and duel camera`

---

### Task 9: Permainan utuh di ponsel dan desktop

**Files:**
- Create: `src/app/game.ts`, `src/ui/HudBar.vue`, `src/ui/TouchControls.vue`, `src/ui/PauseOverlay.vue`, `src/ui/messages.ts`, `src/ui/style.css`
- Modify: `src/ui/App.vue`, `src/main.ts`
- Test: `tests/app/game.test.ts`, `tests/ui/messages.test.ts`, `tests/ui/TouchControls.test.ts` (happy-dom)

**Interfaces:**
- Consumes: `createStepper`, `createMatch`, `stepMatch`, `matchWinner`, `createBot`, `InputSource`, `TouchInput`, `View`.
- Produces:

```ts
export interface HudSnapshot {
  phase: MatchPhase; paused: boolean; secondsLeft: number
  score: [number, number]; gamjeom: [number, number]; stamina: [number, number]
  message: string | null; winner: Side | 'draw' | null
}
export interface Game {
  frame(elapsedMs: number): void
  pause(): void; resume(): void; restart(seed: number): void
  readonly hud: HudSnapshot
}
export function createGame(o: { input: InputSource; view: Pick<View, 'draw'>; seed: number; onHud(h: HudSnapshot): void }): Game
export function describeEvent(e: MatchEvent): string | null
```

**Teks persis:**

| Kejadian | Teks |
|---|---|
| Hit bernilai | `+2 Dollyeo chagi, badan`, `+3 Dollyeo chagi, kepala`, `+4 Dwi chagi, badan` |
| Garis batas | `Kal-yeo. Biru keluar garis, +1 merah`, dan kebalikannya |
| Mulai siap / laga | `Joon-bi` / `Shi-jak` |
| Selesai | `Biru menang`, `Merah menang`, `Seri` |
| Tombol | `Badan`, `Kepala`, `Putar`, `Tangkis`, `Lanjut`, `Main lagi` |
| Ponsel tegak | `Putar ponselmu ke posisi mendatar` |

- [ ] **Step 1: Tulis uji yang gagal**
  - Game:
    - `'freezes while paused'`: setelah `pause()`, 60 frame tidak mengubah `secondsLeft`, dan `input.release` terpanggil.
    - `'does not catch up after resume'`: `pause()`, `resume()`, lalu `frame(16.7)` menjalankan maksimal 2 tick.
    - `'plays the same at 30 and 60 fps'`: input menurut nomor poll, seed sama, dijalankan sampai fase `over`. Skor dan gam-jeom akhir identik.
    - `'restart clears the result'`: skor `[0, 0]`, `winner: null`, fase `ready`.
    - `'only notifies when the snapshot changes'`: `onHud` tidak terpanggil pada frame tanpa perubahan nilai yang tampil. Stamina dibulatkan ke bilangan bulat.
  - Pesan: tiap baris tabel di atas. Hit `touch` dan kejadian `attack` menghasilkan `null`.
  - TouchControls:
    - `'centres the stick on pointercancel'` dan `'on lostpointercapture'`.
    - `'ignores a second finger on the stick'`: `pointermove` dengan `pointerId` lain tidak mengubah arah.
    - `'presses on pointerdown'`: `Badan` memanggil `press('body')` tanpa menunggu `click`.
- [ ] **Step 2: Jalankan, pastikan gagal.** Run: `pnpm vitest run tests/app tests/ui`. Expected: FAIL.
- [ ] **Step 3: Implementasi**
  - `App.vue` memegang `requestAnimationFrame`. Jeda otomatis saat `visibilitychange` menjadi tersembunyi, dan saat layar sentuh berada dalam posisi tegak. Kembali bermain memerlukan ketukan `Lanjut`.
  - HUD sesuai PRD 9.1 tanpa ronde: biru di kiri, merah di kanan, waktu di tengah, lalu gam-jeom dan stamina.
  - Tombol sentuh hanya tampil bila `matchMedia('(pointer: coarse)')` cocok. Stik di kiri bawah. Badan, Kepala, Putar, dan Tangkis di kanan bawah, masing-masing minimal 64 px. `Putar` menyala selama `spinArmed`.
  - Gaya: `100dvh`, `env(safe-area-inset-*)`, `touch-action: none`, `user-select: none`, `overscroll-behavior: none`. Animasi pesan mati saat `prefers-reduced-motion`.
  - Parameter `?debug` menampilkan fps, jarak antar atlet, fase kedua atlet, dan tenaga hit terakhir.
  - Bila WebGL tidak tersedia, tampilkan `Browser ini tidak mendukung WebGL 2.`
- [ ] **Step 4: Jalankan semua uji.** Run: `pnpm test && pnpm build`. Expected: PASS.
- [ ] **Step 5: Periksa di browser sungguhan.** Jalankan `pnpm preview`, lalu buka dengan Chrome DevTools pada 1440×900 dan emulasi ponsel 844×390 dengan sentuhan. Ambil tangkapan layar keduanya. Expected: satu laga selesai sampai `Main lagi`, tidak ada galat konsol, tombol tidak menutupi atlet, dan posisi tegak 390×844 menampilkan ajakan memutar.
- [ ] **Step 6: Commit** `feat: add playable prototype with HUD and touch controls`

---

### Task 10: Deploy dan uji main

**Files:**
- Create: `.github/workflows/deploy.yml`, `README.md`, `docs/playtests/stage-0.md`

- [ ] **Step 1: Tulis workflow.** Pemicu: `push` ke `main` dan `pull_request`. Job `build`: `actions/checkout@v7`, `pnpm/action-setup@v6`, `actions/setup-node@v7` dengan `node-version-file: .node-version` dan cache pnpm, `pnpm install --frozen-lockfile`, `pnpm test`, `pnpm build`, `actions/configure-pages@v6`, `actions/upload-pages-artifact@v5` dengan `path: dist`. Job `deploy` memakai `actions/deploy-pages@v5`, `needs: build`, dan hanya berjalan untuk push ke `main`. Langkah configure dan upload juga dilewati pada pull request. Izin: `contents: read`, `pages: write`, `id-token: write`. `concurrency: pages`.

- [ ] **Step 2: Uji path subfolder secara lokal**

```bash
pnpm build && SITE="$(mktemp -d)" && cp -R dist "$SITE/taekwondo"
python3 -m http.server 4180 --directory "$SITE"
```

Buka `http://localhost:4180/taekwondo/`. Expected: game tampil, dan tidak ada respons 404.

- [ ] **Step 3: Tulis `README.md`** berbahasa Indonesia: apa game ini, kontrol, cara menjalankan (`pnpm install`, `pnpm dev`), cara uji, tautan ke PRD, dan pernyataan bahwa game ini tidak berafiliasi dengan World Taekwondo, Kukkiwon, atau PBTI.

- [ ] **Step 4: Tulis `docs/playtests/stage-0.md`**, lembar uji main dengan kolom perangkat, browser, fps dari `?debug`, dan jawaban:
  1. Apakah kamu langsung ingin main lagi?
  2. Apakah jarak menyerang terasa jelas?
  3. Apakah `Badan`, `Kepala`, dan `Dwi chagi` masing-masing punya waktu yang tepat untuk dipakai?
  4. Apakah tangkisan otomatis di ponsel terlalu kuat atau terlalu lemah?
  5. Apakah ada tombol yang salah tekan atau sulit dijangkau?
  6. Apakah ada poin atau pelanggaran yang membingungkan?
  7. Khusus iPhone: apakah bilah Safari mengganggu, dan apakah layar bisa dibuat penuh?

- [ ] **Step 5: Commit** `ci: deploy to GitHub Pages and add playtest sheet`

- [ ] **Step 6: Minta izin pemilik, lalu terbitkan.** Push membuat kode dan game terlihat publik. Pemilik mengaktifkan Pages lewat Settings → Pages → Source: GitHub Actions. Setelah diizinkan: push `main` dan branch, buat pull request, lalu gabungkan setelah pemeriksaan lulus. Expected: `https://ikhsank6.github.io/taekwondo/` membuka game.

- [ ] **Step 7: Pemilik bermain minimal 5 laga di ponsel dan 5 di desktop,** lalu mengisi lembar uji main. Penyetelan hanya mengubah `moves.json` dan `tuning.ts`, dan uji disesuaikan bila angkanya memang berubah.

**Tahap 0 selesai bila** pemilik menjawab "ya" untuk pertanyaan 1 dan 2 di ponsel dan desktop. Bila belum setelah 3 putaran penyetelan, desain duel ditinjau ulang sebelum masuk tahap 1.
