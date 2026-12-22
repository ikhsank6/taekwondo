<script setup lang="ts">
import IconButton from './IconButton.vue'

/** `on` is null when there are no sounds to switch. */
defineProps<{ on: boolean | null }>()
defineEmits<{ toggle: [] }>()
</script>

<template>
  <IconButton
    v-if="on !== null"
    :icon="on ? 'sound' : 'mute'"
    :label="on ? 'Matikan suara' : 'Nyalakan suara'"
    @click="$emit('toggle')"
  />
</template>
