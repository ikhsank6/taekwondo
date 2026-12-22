<script setup lang="ts">
import type { HudSnapshot } from '../app/game'

defineProps<{ hud: HudSnapshot }>()

const SIDES = [
  { index: 0, name: 'Biru', css: 'blue' },
  { index: 1, name: 'Merah', css: 'red' },
] as const

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
</script>

<template>
  <header class="hud">
    <section v-for="side in SIDES" :key="side.index" class="corner" :class="side.css">
      <div class="plate">
        <span class="name">{{ side.name }}</span>
        <output class="score" :aria-label="`Skor ${side.name}`">{{ hud.score[side.index] }}</output>
      </div>
      <div class="under">
        <div
          class="stamina"
          role="meter"
          :aria-label="`Stamina ${side.name}`"
          aria-valuemin="0"
          aria-valuemax="100"
          :aria-valuenow="hud.stamina[side.index]"
        >
          <span :style="{ width: `${hud.stamina[side.index]}%` }"></span>
        </div>
        <span class="gamjeom">Gam-jeom {{ hud.gamjeom[side.index] }}</span>
      </div>
    </section>
    <div class="clock">{{ clock(hud.secondsLeft) }}</div>
  </header>
  <p class="message" :class="{ blue: hud.messageSide === 0, red: hud.messageSide === 1 }" aria-live="polite">
    <span v-if="hud.message">{{ hud.message }}</span>
  </p>
</template>
