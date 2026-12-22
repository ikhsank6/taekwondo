<script setup lang="ts">
import { onMounted, useTemplateRef } from 'vue'

defineProps<{ title: string; detail?: string; action?: string; tone?: 'red' | 'blue' }>()
defineEmits<{ act: [] }>()

const button = useTemplateRef<HTMLButtonElement>('button')
// The autofocus attribute only works on first page load, not on an overlay added later.
onMounted(() => button.value?.focus())
</script>

<template>
  <div class="overlay" role="dialog" aria-modal="true" :aria-label="title">
    <div class="band" :class="tone">
      <div class="lead">
        <h1>{{ title }}</h1>
        <p v-if="detail" class="detail">{{ detail }}</p>
        <slot />
      </div>
      <div v-if="action" class="actions">
        <button ref="button" class="menu-action primary" @click="$emit('act')"><span>{{ action }}</span></button>
        <slot name="options" />
      </div>
    </div>
  </div>
</template>
