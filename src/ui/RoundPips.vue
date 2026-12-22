<script setup lang="ts">
import { ROUND_COUNT } from '../rules/prototypeMatch'

defineProps<{ round: number }>()
</script>

<template>
  <span class="pips" role="img" :aria-label="`Ronde ${round} dari ${ROUND_COUNT}`">
    <i v-for="n in ROUND_COUNT" :key="n" :class="{ on: n <= round }"></i>
  </span>
</template>
