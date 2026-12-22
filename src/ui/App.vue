<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, shallowRef, useTemplateRef } from 'vue'
import { createGame, type Game, type HudSnapshot } from '../app/game'
import { createKeyboard } from '../input/keyboard'
import { combineInputs } from '../input/source'
import { createTouchInput } from '../input/touch'
import { arenaName } from '../render/arenaScene'
import { createView, type View } from '../render/view'
import HudBar from './HudBar.vue'
import MatchTally from './MatchTally.vue'
import PauseOverlay from './PauseOverlay.vue'
import { togglePause } from './pauseKey'
import TouchControls from './TouchControls.vue'

const canvas = useTemplateRef<HTMLCanvasElement>('canvas')
const hud = shallowRef<HudSnapshot | null>(null)
const unsupported = ref(false)
const spinArmed = ref(false)
const portrait = ref(false)
const help = ref(false)
const debugText = ref('')

const touch = createTouchInput()
const coarseQuery = window.matchMedia('(pointer: coarse)')
const portraitQuery = window.matchMedia('(orientation: portrait)')
const coarse = ref(coarseQuery.matches)
const debug = new URLSearchParams(location.search).has('debug')

let game: Game | null = null
let view: View | null = null
let keyboard: ReturnType<typeof createKeyboard> | null = null
let animation = 0
let lastTime: number | null = null
let fps = 60

function loop(time: number) {
  const elapsed = lastTime === null ? 0 : time - lastTime
  lastTime = time
  game!.frame(elapsed)
  spinArmed.value = touch.spinArmed
  if (debug && elapsed > 0) {
    fps += (1000 / elapsed - fps) * 0.05
    const { distance, phases, lastHit } = game!.inspect()
    debugText.value = `${fps.toFixed(0)} fps · ${distance.toFixed(2)} m · ${phases.join(' / ')} · ${lastHit}`
  }
  animation = requestAnimationFrame(loop)
}

function checkScreen() {
  coarse.value = coarseQuery.matches
  portrait.value = coarseQuery.matches && portraitQuery.matches
  if (portrait.value) game?.pause()
  view?.resize()
}

function onVisibility() {
  if (document.hidden && game?.hud.phase !== 'over') game?.pause()
}

function onKeyDown(event: KeyboardEvent) {
  if (event.code !== 'Escape' || event.repeat || !game) return
  if (help.value) help.value = false
  else togglePause(game, portrait.value)
}

let unmounted = false
onMounted(async () => {
  try {
    view = await createView(canvas.value!, arenaName(location.search))
    if (unmounted) {
      view.dispose()
      return
    }
  } catch (error) {
    console.error(error)
    unsupported.value = true
    return
  }
  keyboard = createKeyboard(window)
  game = createGame({
    input: combineInputs([keyboard, touch]),
    view,
    seed: Date.now(),
    onHud: (next) => (hud.value = next),
  })
  window.addEventListener('resize', checkScreen)
  document.addEventListener('visibilitychange', onVisibility)
  window.addEventListener('keydown', onKeyDown)
  checkScreen()
  animation = requestAnimationFrame(loop)
})

onBeforeUnmount(() => {
  unmounted = true
  cancelAnimationFrame(animation)
  window.removeEventListener('resize', checkScreen)
  document.removeEventListener('visibilitychange', onVisibility)
  window.removeEventListener('keydown', onKeyDown)
  keyboard?.dispose()
  view?.dispose()
})
</script>

<template>
  <canvas
    ref="canvas"
    class="stage"
    :class="{ muted: hud && (hud.paused || hud.phase === 'interval' || hud.winner !== null) }"
  ></canvas>
  <PauseOverlay
    v-if="unsupported"
    title="Arena gagal dimuat"
    detail="Game ini butuh WebGL 2. Perbarui browser, lalu muat ulang halaman."
  />
  <PauseOverlay v-else-if="!hud" title="Menyiapkan arena…" />
  <template v-else>
    <HudBar :hud="hud" @pause="game?.pause()" />
    <TouchControls v-if="coarse && !hud.paused && hud.winner === null" :touch="touch" :spin-armed="spinArmed" />
    <!-- The keys sit on the side of the hand that presses them, which keeps the middle of the mat clear. -->
    <template v-else-if="!coarse && !hud.paused && hud.winner === null">
      <ul class="hint left">
        <li><kbd>WASD</kbd> gerak</li>
        <li><kbd>Esc</kbd> jeda, panduan</li>
      </ul>
      <ul class="hint right">
        <li><kbd>U</kbd> tangkis</li>
        <li><kbd>J</kbd> balas</li>
        <li><kbd>I</kbd> kepala</li>
        <li><kbd>K</kbd> badan</li>
      </ul>
    </template>
    <p v-if="debug" class="debug">{{ debugText }}</p>
    <PauseOverlay v-if="portrait" title="Putar ponselmu ke posisi mendatar" />
    <PauseOverlay v-else-if="hud.paused && help" key="guide" title="Cara main" action="Kembali" @act="help = false">
      <div class="guide">
        <p>Kamu memakai pelindung merah. Raih poin terbanyak dalam 3 ronde × 30 detik.</p>
        <dl>
          <div>
            <dt>{{ coarse ? 'Stik' : 'WASD atau panah' }}</dt>
            <dd>Atur jarak. Jika stamina habis, menjauh sampai pulih.</dd>
          </div>
          <div>
            <dt>{{ coarse ? 'Badan, Kepala' : 'K, I' }}</dt>
            <dd>Tendang badan 2 poin, tendang kepala 3 poin.</dd>
          </div>
          <div>
            <dt>{{ coarse ? 'Putar, lalu tendang' : 'Spasi + K atau I' }}</dt>
            <dd>Tendangan putar. Badan 4 poin, kepala 5 poin.</dd>
          </div>
          <div>
            <dt>{{ coarse ? 'Mundur + Badan' : 'Mundur + K' }}</dt>
            <dd>Tembus tangkisan lawan dan bertukar posisi.</dd>
          </div>
          <div>
            <dt>{{ coarse ? 'Tahan Tangkis' : 'Tahan U' }}</dt>
            <dd>
              {{ coarse ? 'Geser ke atas atau bawah' : 'Tambah ↑ atau ↓' }} sesuai sasaran untuk menghentikan lawan dan
              memulihkan stamina.
            </dd>
          </div>
          <div>
            <dt>{{ coarse ? 'Tahan Balas' : 'Tahan J' }}</dt>
            <dd>Tekan tepat sebelum terkena tendangan untuk membalas otomatis.</dd>
          </div>
        </dl>
      </div>
    </PauseOverlay>
    <PauseOverlay v-else-if="hud.paused" key="pause" title="Jeda" action="Lanjut" @act="game?.resume()">
      <MatchTally :score="hud.score" />
      <template #options>
        <button class="menu-action" @click="help = true"><span>Cara main</span></button>
        <button class="menu-action" @click="game?.restart(Date.now())"><span>Mulai ulang</span></button>
      </template>
    </PauseOverlay>
    <PauseOverlay
      v-else-if="hud.winner !== null"
      key="result"
      :title="hud.winner === 'draw' ? 'Seri' : hud.winner === 1 ? 'Kamu menang' : 'Komputer menang'"
      :tone="hud.winner === 'draw' ? undefined : hud.winner === 1 ? 'red' : 'blue'"
      action="Main lagi"
      @act="game?.restart(Date.now())"
    >
      <MatchTally :score="hud.score" />
    </PauseOverlay>
  </template>
</template>
