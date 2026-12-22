<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, shallowRef, useTemplateRef } from 'vue'
import { createGame, type Game, type HudSnapshot } from '../app/game'
import { createKeyboard } from '../input/keyboard'
import { combineInputs } from '../input/source'
import { createTouchInput } from '../input/touch'
import { createView, type View } from '../render/view'
import HudBar from './HudBar.vue'
import { winnerText } from './messages'
import PauseOverlay from './PauseOverlay.vue'
import { togglePause } from './pauseKey'
import TouchControls from './TouchControls.vue'

const canvas = useTemplateRef<HTMLCanvasElement>('canvas')
const hud = shallowRef<HudSnapshot | null>(null)
const unsupported = ref(false)
const spinArmed = ref(false)
const portrait = ref(false)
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
  if (event.code === 'Escape' && !event.repeat && game) togglePause(game, portrait.value)
}

onMounted(() => {
  try {
    view = createView(canvas.value!)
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
  cancelAnimationFrame(animation)
  window.removeEventListener('resize', checkScreen)
  document.removeEventListener('visibilitychange', onVisibility)
  window.removeEventListener('keydown', onKeyDown)
  keyboard?.dispose()
  view?.dispose()
})
</script>

<template>
  <canvas ref="canvas" class="stage"></canvas>
  <PauseOverlay v-if="unsupported" title="Browser ini tidak mendukung WebGL 2." />
  <template v-else-if="hud">
    <HudBar :hud="hud" @pause="game?.pause()" />
    <TouchControls v-if="coarse" :touch="touch" :spin-armed="spinArmed" />
    <ul v-else class="hint">
      <li><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> gerak</li>
      <li><kbd>K</kbd> badan</li>
      <li><kbd>L</kbd> kepala</li>
      <li><kbd>Spasi</kbd> + <kbd>K</kbd> putar</li>
      <li><kbd>Shift</kbd> tangkis, tambah <kbd>W</kbd> untuk tinggi</li>
      <li><kbd>Esc</kbd> jeda</li>
    </ul>
    <p v-if="debug" class="debug">{{ debugText }}</p>
    <PauseOverlay v-if="portrait" title="Putar ponselmu ke posisi mendatar" />
    <PauseOverlay v-else-if="hud.paused" title="Jeda" action="Lanjut" @act="game?.resume()" />
    <PauseOverlay
      v-else-if="hud.winner !== null"
      :title="winnerText(hud.winner)"
      :detail="`Biru ${hud.score[0]}, Merah ${hud.score[1]}`"
      action="Main lagi"
      @act="game?.restart(Date.now())"
    />
  </template>
</template>
