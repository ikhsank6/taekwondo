<script setup lang="ts">
import { computed } from 'vue'
import { iconShape, type IconName } from './icons'

const props = defineProps<{ name: IconName }>()
const shape = computed(() => iconShape(props.name))
</script>

<!-- The protectors take --gear and the direction marks take --mark; both fall back to one colour. -->
<template>
  <svg class="icon" :viewBox="shape.viewBox" aria-hidden="true" fill="currentColor">
    <path v-if="shape.behind" class="mark" :d="shape.behind" />
    <path :d="shape.body" fill-rule="evenodd" />
    <path v-if="shape.gear" class="gear" :d="shape.gear" fill-rule="evenodd" />
    <path v-if="shape.marks" class="mark" :d="shape.marks" />
  </svg>
</template>

<style>
.icon {
  display: block;
}
.icon .gear {
  fill: var(--gear, currentColor);
}
.icon .mark {
  fill: none;
  stroke: var(--mark, currentColor);
  stroke-width: 13;
}
</style>
