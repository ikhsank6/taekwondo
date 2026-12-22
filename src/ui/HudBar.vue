<script setup lang="ts">
import type { HudSnapshot } from '../app/game'
import { LOW_STAMINA } from '../sim/tuning'

defineProps<{ hud: HudSnapshot }>()
defineEmits<{ pause: [] }>()

const SIDES = [
  { index: 0, name: 'Biru', css: 'blue' },
  { index: 1, name: 'Merah', css: 'red' },
] as const

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
</script>

<template>
  <button class="octagon pause" aria-label="Jeda" @click="$emit('pause')">
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M5 4h5v16H5zM14 4h5v16h-5z" /></svg>
  </button>
  <header class="hud">
    <section v-for="side in SIDES" :key="side.index" class="corner" :class="side.css">
      <div
        class="stamina"
        :class="{ low: hud.stamina[side.index] < LOW_STAMINA }"
        role="meter"
        :aria-label="`Stamina ${side.name}`"
        aria-valuemin="0"
        aria-valuemax="100"
        :aria-valuenow="hud.stamina[side.index]"
      >
        <span class="fill" :style="{ width: `${hud.stamina[side.index]}%` }"></span>
        <span class="label">Stamina</span>
      </div>
      <div class="who">
        <span class="name">{{ side.name }}</span>
        <span class="gamjeom">Gam-jeom {{ hud.gamjeom[side.index] }}</span>
      </div>
      <output class="score" :aria-label="`Skor ${side.name}`">{{ hud.score[side.index] }}</output>
    </section>
    <div class="clock">{{ clock(hud.secondsLeft) }}</div>
  </header>
  <p class="message" :class="{ blue: hud.messageSide === 0, red: hud.messageSide === 1 }" aria-live="polite">
    <span v-if="hud.message">{{ hud.message }}</span>
  </p>
</template>
