<script setup lang="ts">
defineProps<{ score: [number, number] }>()
</script>

<template>
  <p class="tally">
    <span>Kamu</span>
    <b class="red"><i>{{ String(score[1]).padStart(2, '0') }}</i></b>
    <b class="blue"><i>{{ String(score[0]).padStart(2, '0') }}</i></b>
    <span>Komputer</span>
  </p>
</template>
