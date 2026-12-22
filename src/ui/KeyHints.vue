<script setup lang="ts">
import ActionIcon from './ActionIcon.vue'

defineProps<{ labels: boolean; tired: boolean }>()

// Each group sits on the side of the hand that presses it, which keeps the middle of the mat clear.
const HANDS = [
  { css: 'left', keys: [{ key: 'WASD', icon: 'step', name: 'Gerak' }, { key: 'Spasi', icon: 'spin', name: 'Putar' }] },
  {
    css: 'right',
    keys: [
      { key: 'U', icon: 'guard', name: 'Tangkis' },
      { key: 'J', icon: 'counter', name: 'Balas' },
      { key: 'I', icon: 'head', name: 'Kepala', kick: true },
      { key: 'K', icon: 'body', name: 'Badan', kick: true },
    ],
  },
] as const
</script>

<template>
  <ul v-for="hand in HANDS" :key="hand.css" class="keys medals" :class="[hand.css, { tired }]">
    <li v-for="k in hand.keys" :key="k.key" :class="{ main: 'kick' in k }">
      <span class="face"><ActionIcon :name="k.icon" /></span>
      <kbd>{{ k.key }}</kbd>
      <span :class="{ sr: !labels }">{{ k.name }}</span>
    </li>
  </ul>
</template>
