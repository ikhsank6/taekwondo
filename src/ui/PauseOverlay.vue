<script setup lang="ts">
import { onMounted, useTemplateRef } from 'vue'

defineProps<{ title: string; detail?: string; action?: string }>()
defineEmits<{ act: [] }>()

const button = useTemplateRef<HTMLButtonElement>('button')
// The autofocus attribute only works on first page load, not on an overlay added later.
onMounted(() => button.value?.focus())
</script>

<template>
  <div class="overlay" role="dialog" aria-modal="true" :aria-label="title">
    <h1>{{ title }}</h1>
    <p v-if="detail" class="detail">{{ detail }}</p>
    <button v-if="action" ref="button" class="octagon" @click="$emit('act')">{{ action }}</button>
  </div>
</template>
