<script setup lang="ts">
import { computed } from 'vue'
import type { HudSnapshot } from '../app/game'
import { ROUND_COUNT } from '../rules/prototypeMatch'
import { LOW_STAMINA } from '../sim/tuning'
import MatchTally from './MatchTally.vue'
import { splitPoints } from './messages'

const props = defineProps<{ hud: HudSnapshot }>()
defineEmits<{ pause: [] }>()

const SIDES = [
  { index: 1, name: 'Merah', css: 'red', label: 'Kamu' },
  { index: 0, name: 'Biru', css: 'blue', label: 'Komputer' },
] as const

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`

const call = computed(() => {
  if (props.hud.phase === 'ready') return { points: null, text: `Ronde ${props.hud.round}, siap` }
  return props.hud.message === null ? null : splitPoints(props.hud.message)
})
</script>

<template>
  <button class="key pause" aria-label="Jeda" @click="$emit('pause')">
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M5 4h5v16H5zM14 4h5v16h-5z" /></svg>
  </button>
  <header class="hud">
    <template v-for="side in SIDES" :key="side.index">
      <section class="corner" :class="side.css">
        <div
          class="stamina"
          :class="{ low: hud.stamina[side.index] < LOW_STAMINA }"
          role="meter"
          :aria-label="`Stamina ${side.name}`"
          aria-valuemin="0"
          aria-valuemax="100"
          :aria-valuenow="hud.stamina[side.index]"
        >
          <span class="spent" :style="{ width: `${hud.stamina[side.index]}%` }"></span>
          <span class="fill" :style="{ width: `${hud.stamina[side.index]}%` }"></span>
        </div>
        <div class="under">
          <output class="score" :aria-label="`Skor ${side.name}`">
            <span :key="hud.score[side.index]">{{ String(hud.score[side.index]).padStart(2, '0') }}</span>
          </output>
          <div class="who">
            <span class="name">{{ side.label }}</span>
            <span v-if="hud.gamjeom[side.index]" class="note"><i>Pelanggaran {{ hud.gamjeom[side.index] }}</i></span>
            <span v-if="hud.exhausted[side.index]" class="note tired"><i>Pulihkan stamina</i></span>
          </div>
        </div>
      </section>
      <div v-if="side.index === 1" class="clock" :class="{ urgent: hud.secondsLeft <= 5 }">
        <small>Ronde {{ hud.round }}/{{ ROUND_COUNT }}</small>
        <b>{{ clock(hud.secondsLeft) }}</b>
      </div>
    </template>
  </header>
  <div v-if="hud.phase === 'interval'" class="round-call band" role="status">
    <strong>Ronde {{ hud.round }} selesai</strong>
    <MatchTally :score="hud.score" />
  </div>
  <p v-else class="message" :class="{ blue: hud.messageSide === 0, red: hud.messageSide === 1 }" aria-live="polite">
    <span v-if="call" :key="`${call.points}${call.text}`" class="call">
      <b v-if="call.points" class="points">{{ call.points }}</b>{{ ' ' }}
      <span>{{ call.text }}</span>
    </span>
  </p>
</template>
