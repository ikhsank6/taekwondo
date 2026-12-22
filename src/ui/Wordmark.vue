<script setup lang="ts">
defineProps<{ fill?: number }>()

/* One set of strokes for everything, with the mat's cut corners. The strokes run past the edges of
   each letter's frame, which trims them flat. */
const WORD = [
  { x: 0, w: 50, d: 'M0 8.5H50M25 0V110' },
  { x: 56, w: 54, d: 'M8.5 120V25L25 8.5H29L45.5 25V120M8.5 74H45.5' },
  { x: 116, w: 43, d: 'M43 8.5H8.5V101.5H43M8.5 55H37' },
  { x: 233, w: 74, d: 'M8.5 -10V87L22 101.5H24L37 87V28M37 87L50 101.5H52L65.5 87V-10' },
  { x: 313, w: 52, d: 'M25 8.5H27L43.5 25V85L27 101.5H25L8.5 85V25Z' },
  { x: 371, w: 54, d: 'M8.5 120V-10M45.5 120V-10M6 -10L48 120' },
  { x: 431, w: 52, d: 'M8.5 8.5H27L43.5 25V85L27 101.5H8.5Z' },
  { x: 489, w: 52, d: 'M25 8.5H27L43.5 25V85L27 101.5H25L8.5 85V25Z' },
]
/** The K is an athlete: standing leg on the ground, the other kicking over the rest of the word. */
const KICK = 'M0 0H17V40L40 -12L54 -24L330 -56L376 -88L356 -34L66 -6L34 60L62 110H42L19 70H17V110H0Z'

const KYORUGI = [
  { at: 0, d: 'M12 0V100M70 -14L26 50L70 114M20 50H30' },
  { at: 76, d: 'M4 -14L38 48L72 -14M38 42V100' },
  { at: 160, d: 'M30 12H46L64 30V70L46 88H30L12 70V30Z' },
  { at: 248, d: 'M12 100V12H44L60 28V44L44 60H12M38 60L62 112' },
  { at: 332, d: 'M12 0V70L30 88H46L64 70V0' },
  { at: 420, d: 'M64 33V30L46 12H30L12 30V70L30 88H46L64 70V58H40' },
  { at: 508, d: 'M12 0V100' },
]
/** 겨루기, as Koreans write kyorugi. */
const HANGUL = 'M0 3H21V12L5 34M25 12H40M25 22H40M42 0V36M63 3H96V10.5H66V18H98M57 26H102M79.5 26V36M114 3H138V12L119 34M156 0V36'
</script>

<template>
  <svg class="wordmark" viewBox="0 -88 541 198" role="img" aria-label="Taekwondo Kyorugi">
    <g
      v-for="layer in fill === undefined ? ['ink'] : ['ghost', 'ink']"
      :key="layer"
      :class="layer"
      :style="layer === 'ghost' || fill === undefined ? undefined : { clipPath: `inset(0 ${100 - fill * 100}% 0 0)` }"
      fill="none"
      stroke="currentColor"
    >
      <path :d="HANGUL" transform="translate(0 -88)" stroke-width="6" />
      <svg y="-43" width="159" height="33" viewBox="0 0 532 100" preserveAspectRatio="none" stroke-width="23">
        <path v-for="l in KYORUGI" :key="l.at" :d="l.d" :transform="`translate(${l.at})`" />
      </svg>
      <svg v-for="l in WORD" :key="l.x" :x="l.x" :width="l.w" height="110" :viewBox="`0 0 ${l.w} 110`" stroke-width="17">
        <path :d="l.d" />
      </svg>
      <path class="kick" :d="KICK" transform="translate(165)" stroke="none" />
    </g>
  </svg>
</template>
