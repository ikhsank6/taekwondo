<script setup lang="ts">
import ActionIcon from './ActionIcon.vue'

defineProps<{ score: [number, number] }>()
</script>

<template>
  <p class="tally">
    <span class="sr">Kamu</span>
    <ActionIcon class="red" name="hong" />
    <b class="red">{{ score[1] }}</b>
    <b class="blue">{{ score[0] }}</b>
    <ActionIcon class="blue" name="chung" />
    <span class="sr">Komputer</span>
  </p>
</template>
