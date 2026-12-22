<script setup lang="ts">
defineProps<{ name: 'head' | 'body' | 'spin' | 'guard' | 'counter' }>()
</script>

<!-- Head and trunk show the target filled in on the same small figure; guard is two raised forearms
     crossed in front, with fists so it does not read as a close button. -->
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
    <path v-else-if="name === 'counter'" d="M6 9a8 8 0 1 1 0 7M2 3v7h7M9 13h8m-4-4 4 4-4 4" />
    <template v-else>
      <path d="M5 22 16 8M19 22 8 8" stroke-width="4" />
      <path d="M14.5 1.5h5l2 3-2 4h-5zM9.5 1.5h-5l-2 3 2 4h5z" fill="currentColor" stroke="none" />
    </template>
  </svg>
</template>
