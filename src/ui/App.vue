<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, shallowRef, useTemplateRef, watch } from 'vue'
import { cuesFor } from '../audio/cues'
import { createPlayer } from '../audio/player'
import { createSteps } from '../audio/steps'
import type { Level } from '../ai/prototypeBot'
import { createGame, type Game, type HudSnapshot } from '../app/game'
import { createDemo, createIntro, type IntroStage, type Lesson } from '../app/scenes'
import { createKeyboard } from '../input/keyboard'
import { combineInputs } from '../input/source'
import { createTouchInput } from '../input/touch'
import { arenaName, type ArenaName } from '../render/arenaScene'
import type { Shot } from '../render/camera'
import { createView, type View } from '../render/view'
import HomeScreen from './HomeScreen.vue'
import HudBar from './HudBar.vue'
import IconButton from './IconButton.vue'
import KeyHints from './KeyHints.vue'
import MatchTally from './MatchTally.vue'
import MoveGuide from './MoveGuide.vue'
import PauseOverlay from './PauseOverlay.vue'
import { togglePause } from './pauseKey'
import { loadPrefs, savePrefs } from './prefs'
import SoundButton from './SoundButton.vue'
import TouchControls from './TouchControls.vue'
import Wordmark from './Wordmark.vue'

const canvas = useTemplateRef<HTMLCanvasElement>('canvas')
const screen = ref<'loading' | 'failed' | 'intro' | 'home' | 'match'>('loading')
const introStage = ref<IntroStage>('play')
const guide = ref(false)
const loaded = ref(0)
/** Counts the cuts between shots, so each one can flash. */
const cuts = ref(0)
const hud = shallowRef<HudSnapshot | null>(null)
const spinArmed = ref(false)
const portrait = ref(false)
const debugText = ref('')

const prefs = loadPrefs()
const arena = ref<ArenaName>(arenaName(location.search, prefs.arena))
const level = ref(prefs.level)
const labels = ref(!prefs.played)

const player = createPlayer(!prefs.sound)
const footfall = createSteps()
const sound = ref(player.available ? prefs.sound : null)
/** The bell has to ring out before the referee names the winner. */
const VERDICT_MS = 1200
const LAST_SECONDS = 5

const touch = createTouchInput()
const coarseQuery = window.matchMedia('(pointer: coarse)')
const portraitQuery = window.matchMedia('(orientation: portrait)')
const calmQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
const coarse = ref(coarseQuery.matches)
const debug = new URLSearchParams(location.search).has('debug')

const running = computed(() => screen.value === 'match' && !!hud.value && !hud.value.paused && hud.value.winner === null)
const homeStage = computed(() => {
  if (guide.value) return null
  if (screen.value === 'home') return 'ready'
  return screen.value === 'intro' && introStage.value === 'impact' ? 'logo' : null
})
const shot = computed<Shot>(() => {
  if (guide.value) return 'guide'
  return screen.value === 'home' || screen.value === 'intro' ? screen.value : 'match'
})

let game: Game | null = null
let view: View | null = null
let demo: ReturnType<typeof createDemo> | null = null
let intro: ReturnType<typeof createIntro> | null = null
let keyboard: ReturnType<typeof createKeyboard> | null = null
let animation = 0
let lastTime: number | null = null
let fps = 60
/** Play was pressed on an upright phone: begin by itself once the phone is turned. */
let startWhenTurned = false

watch(shot, (next) => view?.setShot(next), { flush: 'sync' })
watch(() => hud.value?.winner, (winner) => {
  if (winner === null || winner === undefined) return
  savePrefs({ played: true })
  if (winner !== 'draw') player.playLater(winner === 1 ? 'hongseung' : 'cheongseung', VERDICT_MS)
})
watch(running, (on) => player.crowd(on))
watch(() => hud.value?.secondsLeft ?? 0, (left) => {
  if (running.value && left > 0 && left <= LAST_SECONDS) player.play('tick')
})
watch(introStage, (stage) => {
  if (stage === 'impact') player.play('head')
})

function loop(time: number) {
  const elapsed = lastTime === null ? 0 : time - lastTime
  lastTime = time
  if (guide.value || screen.value === 'home') demo!.frame(elapsed)
  else if (screen.value === 'intro') {
    introStage.value = intro!.frame(elapsed)
    if (introStage.value === 'done') goHome()
  } else game!.frame(elapsed)
  spinArmed.value = touch.spinArmed
  if (debug && game && elapsed > 0) {
    fps += (1000 / elapsed - fps) * 0.05
    const { distance, phases, lastHit } = game.inspect()
    debugText.value = `${fps.toFixed(0)} fps · ${distance.toFixed(2)} m · ${phases.join(' / ')} · ${lastHit}`
  }
  animation = requestAnimationFrame(loop)
}

function goHome() {
  player.hush()
  guide.value = false
  demo!.show(null)
  screen.value = 'home'
  cuts.value++
}

function toggleSound() {
  sound.value = !sound.value
  savePrefs({ sound: sound.value })
  player.mute(!sound.value)
}

function play() {
  player.hush()
  labels.value = !loadPrefs().played
  if (game) game.restart(Date.now(), level.value)
  else {
    game = createGame({
      input: combineInputs([keyboard!, touch]),
      view: view!,
      seed: Date.now(),
      level: level.value,
      onHud: (next) => (hud.value = next),
      onTick(events, sim) {
        for (const cue of cuesFor(events)) player.play(cue)
        if (footfall(sim)) player.play('step')
      },
    })
  }
  screen.value = 'match'
  cuts.value++
  startWhenTurned = portrait.value
  if (portrait.value) game.pause()
}

function chooseLevel(name: Level) {
  level.value = name
  savePrefs({ level: name })
}

function chooseArena(name: ArenaName) {
  arena.value = name
  savePrefs({ arena: name })
  view?.setArena(name)
}

function openGuide() {
  guide.value = true
}
function closeGuide() {
  guide.value = false
  demo!.show(null)
}

function checkScreen() {
  coarse.value = coarseQuery.matches
  portrait.value = coarseQuery.matches && portraitQuery.matches
  view?.resize()
  if (screen.value !== 'match') return
  if (portrait.value) game?.pause()
  else if (startWhenTurned) {
    startWhenTurned = false
    game?.resume()
  }
}

function onVisibility() {
  if (document.hidden && screen.value === 'match' && game?.hud.winner === null) game.pause()
}

function onKeyDown(event: KeyboardEvent) {
  if (event.code !== 'Escape' || event.repeat) return
  if (guide.value) closeGuide()
  else if (screen.value === 'match' && game) togglePause(game, portrait.value)
}

// On release, not on press: a held key would otherwise go on to press the button that appears.
function onKeyUp(event: KeyboardEvent) {
  if (screen.value === 'intro' && !['Tab', 'Shift', 'Control', 'Alt', 'Meta'].includes(event.key)) goHome()
}

let unmounted = false
onMounted(async () => {
  try {
    view = await createView(canvas.value!, arena.value, (share) => (loaded.value = share))
    if (unmounted) {
      view.dispose()
      return
    }
  } catch (error) {
    console.error(error)
    screen.value = 'failed'
    return
  }
  keyboard = createKeyboard(window)
  demo = createDemo(view)
  intro = createIntro(view)
  window.addEventListener('resize', checkScreen)
  document.addEventListener('visibilitychange', onVisibility)
  window.addEventListener('keydown', onKeyDown)
  window.addEventListener('keyup', onKeyUp)
  if (calmQuery.matches) goHome()
  else screen.value = 'intro'
  checkScreen()
  animation = requestAnimationFrame(loop)
})

onBeforeUnmount(() => {
  unmounted = true
  cancelAnimationFrame(animation)
  window.removeEventListener('resize', checkScreen)
  document.removeEventListener('visibilitychange', onVisibility)
  window.removeEventListener('keydown', onKeyDown)
  window.removeEventListener('keyup', onKeyUp)
  keyboard?.dispose()
  player.dispose()
  view?.dispose()
})
</script>

<template>
  <canvas ref="canvas" class="stage"></canvas>
  <Transition name="lift">
    <div v-if="screen === 'loading'" class="loading" role="status" aria-label="Menyiapkan arena">
      <Wordmark :fill="loaded" />
    </div>
  </Transition>
  <PauseOverlay v-if="screen === 'failed'" title="Arena gagal dimuat" headline>
    <p>Game ini butuh WebGL 2. Perbarui browser, lalu muat ulang halaman.</p>
  </PauseOverlay>

  <button v-if="screen === 'intro'" class="skip" aria-label="Lewati intro" @click="goHome"></button>
  <HomeScreen
    v-if="homeStage"
    :stage="homeStage"
    :arena="arena"
    :level="level"
    :sound="sound"
    :autofocus="!coarse"
    @play="play"
    @arena="chooseArena"
    @level="chooseLevel"
    @help="openGuide"
    @sound="toggleSound"
  />

  <template v-if="screen === 'match' && hud && !guide">
    <HudBar v-if="running" :hud="hud" @pause="game?.pause()" />
    <template v-if="running && hud.phase !== 'interval'">
      <TouchControls v-if="coarse" :touch="touch" :spin-armed="spinArmed" :labels="labels" :tired="hud.exhausted[1]" />
      <KeyHints v-else :labels="labels" :tired="hud.exhausted[1]" />
    </template>
    <p v-if="debug" class="debug">{{ debugText }}</p>
    <PauseOverlay v-if="portrait" title="Putar ponsel">
      <svg class="turn" viewBox="0 0 64 64" aria-hidden="true" fill="currentColor">
        <path class="phone" d="M24 10h16l4 4v36l-4 4H24l-4-4V14zM25 17v30h14V17z" fill-rule="evenodd" />
        <path d="M12 26A21 21 0 0 1 32 6" fill="none" stroke="var(--orange)" stroke-width="4" transform="rotate(96 32 32)" />
        <path d="M62 32l-10.5 0 5.3 9z" fill="var(--orange)" />
      </svg>
      <p>Putar ponsel</p>
      <IconButton icon="home" label="Ke halaman utama" @click="goHome" />
    </PauseOverlay>
    <PauseOverlay
      v-else-if="hud.paused"
      key="pause"
      title="Jeda"
      :action="{ icon: 'play', label: 'Lanjut' }"
      @act="game?.resume()"
    >
      <MatchTally :score="hud.score" />
      <template #others>
        <IconButton icon="home" label="Ke halaman utama" @click="goHome" />
        <IconButton icon="restart" label="Mulai ulang" @click="play" />
        <IconButton icon="help" label="Cara main" @click="openGuide" />
        <SoundButton :on="sound" @toggle="toggleSound" />
      </template>
    </PauseOverlay>
    <PauseOverlay
      v-else-if="hud.winner !== null"
      key="result"
      headline
      :title="hud.winner === 'draw' ? 'Seri' : hud.winner === 1 ? 'Menang' : 'Kalah'"
      :tone="hud.winner === 'draw' ? undefined : hud.winner === 1 ? 'red' : 'blue'"
      :action="{ icon: 'restart', label: 'Main lagi' }"
      @act="play"
    >
      <MatchTally :score="hud.score" />
      <template #others>
        <IconButton icon="home" label="Ke halaman utama" @click="goHome" />
        <IconButton icon="help" label="Cara main" @click="openGuide" />
        <SoundButton :on="sound" @toggle="toggleSound" />
      </template>
    </PauseOverlay>
  </template>

  <MoveGuide v-if="guide" :coarse="coarse" @show="demo?.show($event as Lesson)" @close="closeGuide" />
  <div v-if="cuts" :key="cuts" class="cutaway"></div>
</template>
