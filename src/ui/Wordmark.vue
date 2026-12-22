<script setup lang="ts">
defineProps<{ fill?: number }>()

/* Drawn on a 100 unit cap height with the mat's cut corners. The strokes run past the edges of the
   frame, which trims them flat. */
const LETTERS = [
  { at: 0, d: 'M12 0V100M70 -14L26 50L70 114M20 50H30' },
  { at: 76, d: 'M4 -14L38 48L72 -14M38 42V100' },
  { at: 160, d: 'M30 12H46L64 30V70L46 88H30L12 70V30Z' },
  { at: 248, d: 'M12 100V12H44L60 28V44L44 60H12M38 60L62 112' },
  { at: 332, d: 'M12 0V70L30 88H46L64 70V0' },
  { at: 420, d: 'M64 33V30L46 12H30L12 30V70L30 88H46L64 70V58H40' },
  { at: 508, d: 'M12 0V100' },
]
</script>

<template>
  <svg class="wordmark" viewBox="0 0 532 100" role="img" aria-label="Kyorugi" fill="none" stroke="currentColor" stroke-width="24">
    <g v-if="fill !== undefined" opacity="0.2">
      <path v-for="l in LETTERS" :key="l.at" :d="l.d" :transform="`translate(${l.at})`" />
    </g>
    <g class="ink" :style="fill === undefined ? undefined : { clipPath: `inset(0 ${100 - fill * 100}% 0 0)` }">
      <path v-for="l in LETTERS" :key="l.at" :d="l.d" :transform="`translate(${l.at})`" />
    </g>
  </svg>
</template>
