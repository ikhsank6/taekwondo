<script setup lang="ts">
import { onMounted, useTemplateRef } from 'vue'
import IconButton from './IconButton.vue'
import type { IconName } from './icons'

defineProps<{
  title: string
  /** Shows the title. Without it the picture on the button says enough and the title is only read out. */
  headline?: boolean
  action?: { icon: IconName; label: string }
  tone?: 'red' | 'blue'
}>()
defineEmits<{ act: [] }>()

const button = useTemplateRef<InstanceType<typeof IconButton>>('button')
// The autofocus attribute only works on first page load, not on an overlay added later.
onMounted(() => button.value?.focus())
</script>

<template>
  <div class="overlay" :class="tone" role="dialog" aria-modal="true" :aria-label="title">
    <h1 :class="{ sr: !headline }">{{ title }}</h1>
    <slot />
    <div v-if="action" class="actions">
      <IconButton ref="button" main :icon="action.icon" :label="action.label" @click="$emit('act')" />
      <div class="others"><slot name="others" /></div>
    </div>
  </div>
</template>
