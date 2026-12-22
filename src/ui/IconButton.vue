<script setup lang="ts">
import { useTemplateRef } from 'vue'
import ActionIcon from './ActionIcon.vue'
import type { IconName } from './icons'

defineProps<{ icon: IconName; label: string; main?: boolean }>()
const button = useTemplateRef<HTMLButtonElement>('button')
defineExpose({ focus: () => button.value?.focus() })
</script>

<!-- Pictures only, so the name lives in the label and in the tooltip. -->
<template>
  <button ref="button" class="oct" :class="{ main }" :aria-label="label" :title="label">
    <span class="face"><ActionIcon :name="icon" /></span>
  </button>
</template>
