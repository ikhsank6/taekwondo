<script setup lang="ts">
defineProps<{ name: 'head' | 'body' | 'spin' | 'guard' }>()
</script>

<!-- Head and trunk show the target filled in on the same small figure; guard is two crossed forearms. -->
<template>
  <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4">
    <template v-if="name === 'head' || name === 'body'">
      <path d="M10 1.5h4l2.5 2.5v3L14 9.5h-4L7.5 7V4z" :fill="name === 'head' ? 'currentColor' : 'none'" />
      <path d="M5 12.5h14l-2 10H7z" :fill="name === 'body' ? 'currentColor' : 'none'" />
    </template>
    <template v-else-if="name === 'spin'">
      <path d="M19.5 14.5A8 8 0 1 1 18 6.7" />
      <path d="M19.8 1.5v6.8H13z" fill="currentColor" stroke="none" />
    </template>
    <path v-else d="M4 3l16 18M20 3L4 21" stroke-width="5" />
  </svg>
</template>
