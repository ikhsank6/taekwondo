<script setup lang="ts">
import type { HudSnapshot } from '../app/game'
import { LOW_STAMINA } from '../sim/tuning'
import ActionIcon from './ActionIcon.vue'
import IconButton from './IconButton.vue'
import MatchTally from './MatchTally.vue'
import RoundPips from './RoundPips.vue'

defineProps<{ hud: HudSnapshot }>()
defineEmits<{ pause: [] }>()

const SIDES = [
  { index: 1, name: 'Merah', css: 'red', who: 'Kamu', athlete: 'Hong' },
  { index: 0, name: 'Biru', css: 'blue', who: 'Komputer', athlete: 'Chung' },
] as const

const portrait = (athlete: string) => `${import.meta.env.BASE_URL}portraits/${athlete.toLowerCase()}.webp`
const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
</script>

<template>
  <div class="frame"></div>
  <IconButton class="pause" icon="pause" label="Jeda" @click="$emit('pause')" />
  <!-- Between rounds the same score stands in the middle of the screen. -->
  <header v-if="hud.phase !== 'interval'" class="hud">
    <template v-for="side in SIDES" :key="side.index">
      <section class="corner" :class="side.css" :aria-label="side.who">
        <span class="portrait"><img :src="portrait(side.athlete)" alt="" width="256" height="256" /></span>
        <div
          class="stamina"
          :class="{ low: hud.stamina[side.index] < LOW_STAMINA, spent: hud.exhausted[side.index] }"
          role="meter"
          :aria-label="`Stamina ${side.name}`"
          aria-valuemin="0"
          aria-valuemax="100"
          :aria-valuenow="hud.stamina[side.index]"
          :aria-valuetext="hud.exhausted[side.index] ? 'Habis, belum bisa menyerang' : undefined"
        >
          <span class="lost" :style="{ width: `${hud.stamina[side.index]}%` }"></span>
          <span class="fill" :style="{ width: `${hud.stamina[side.index]}%` }"></span>
          <!-- Attacks come back at this mark, so it only appears while they are locked. -->
          <span v-if="hud.exhausted[side.index]" class="goal" :style="{ '--at': `${LOW_STAMINA}%` }"></span>
        </div>
        <p class="who">
          {{ side.athlete }}
          <span v-if="hud.gamjeom[side.index]" class="fouls" role="img" :aria-label="`Pelanggaran ${hud.gamjeom[side.index]}`">
            <ActionIcon name="out" />{{ hud.gamjeom[side.index] }}
          </span>
        </p>
      </section>
      <div v-if="side.index === 1" class="board cut">
        <output class="score red" aria-label="Skor Merah"><span :key="hud.score[1]">{{ hud.score[1] }}</span></output>
        <div class="clock" :class="{ urgent: hud.secondsLeft <= 5 }">
          <b>{{ clock(hud.secondsLeft) }}</b>
          <RoundPips :round="hud.round" />
        </div>
        <output class="score blue" aria-label="Skor Biru"><span :key="hud.score[0]">{{ hud.score[0] }}</span></output>
      </div>
    </template>
  </header>
  <p class="sr" aria-live="polite">{{ hud.call?.text }}</p>
  <div v-if="hud.phase === 'interval'" class="interval" role="status" :aria-label="`Ronde ${hud.round} selesai`">
    <MatchTally :score="hud.score" />
    <RoundPips :round="hud.round" />
  </div>
  <div
    v-else-if="hud.call"
    :key="hud.call.id"
    class="call cut"
    :class="{ blue: hud.call.side === 0, red: hud.call.side === 1, beside: hud.call.side !== null && !hud.call.word }"
    aria-hidden="true"
  >
    <ActionIcon v-if="hud.call.icon" :name="hud.call.icon" />
    <span v-if="hud.call.word">{{ hud.call.word }}</span>
    <b v-if="hud.call.points">+{{ hud.call.points }}</b>
  </div>
</template>
