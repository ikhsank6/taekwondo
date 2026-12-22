<script setup lang="ts">
import { computed, onMounted, ref, useTemplateRef } from 'vue'
import type { Lesson } from '../app/scenes'
import { MOVES } from '../sim/moves'
import ActionIcon from './ActionIcon.vue'
import IconButton from './IconButton.vue'
import type { IconName } from './icons'

const props = defineProps<{ coarse: boolean }>()
const emit = defineEmits<{ show: [lesson: Lesson]; close: [] }>()

interface Entry {
  icon: IconName
  name: string
  hint?: string
  points?: number
  keys: string[]
  /** The same input on a phone: pictures of the controls to use. */
  touch: (IconName | 'stick' | 'stickBack' | 'slide')[]
}

const kick = (id: keyof typeof MOVES) => ({ name: MOVES[id].name, points: MOVES[id].points })

const LESSONS: Record<Lesson, Entry> = {
  body: { icon: 'body', ...kick('dollyeo_body'), keys: ['K'], touch: ['body'] },
  head: { icon: 'head', ...kick('dollyeo_head'), keys: ['I'], touch: ['head'] },
  spinBody: { icon: 'spinBody', ...kick('dwi'), keys: ['Spasi', 'K'], touch: ['spin', 'body'] },
  spinHead: { icon: 'spinHead', ...kick('dwi_huryeo'), keys: ['Spasi', 'I'], touch: ['spin', 'head'] },
  step: { icon: 'step', name: 'Gerak', hint: 'Jangan keluar garis', keys: ['W', 'A', 'S', 'D'], touch: ['stick'] },
  guard: { icon: 'guard', name: 'Tangkis', hint: 'Tahan, arahkan ke sasaran', keys: ['U', '↑ ↓'], touch: ['guard', 'slide'] },
  counter: { icon: 'counter', name: 'Balas', hint: 'Tahan tepat sebelum kena', keys: ['J'], touch: ['counter'] },
  breaker: { icon: 'breaker', name: 'Tembus tangkisan', hint: 'Mundur sambil menendang', keys: ['←', 'K'], touch: ['stickBack', 'body'] },
}

const chosen = ref<Lesson>('body')
const entry = computed(() => LESSONS[chosen.value])

function choose(lesson: Lesson) {
  chosen.value = lesson
  emit('show', lesson)
}
const lessons = useTemplateRef<HTMLElement>('lessons')
onMounted(() => {
  choose('body')
  if (!props.coarse) lessons.value?.querySelector('button')?.focus()
})
</script>

<template>
  <section class="guide" role="dialog" aria-modal="true" aria-label="Cara main">
    <IconButton class="back" icon="back" label="Kembali" @click="$emit('close')" />
    <div ref="lessons" class="lessons" role="group" aria-label="Gerakan">
      <button
        v-for="(l, id) in LESSONS"
        :key="id"
        class="oct"
        :data-test="id"
        :aria-label="l.points ? `${l.name}, ${l.points} poin` : l.name"
        :aria-pressed="id === chosen"
        @click="choose(id)"
      >
        <span class="face"><ActionIcon :name="l.icon" /></span>
      </button>
    </div>
    <div class="lesson" aria-live="polite">
      <h2>{{ entry.name }}<b v-if="entry.points">+{{ entry.points }}</b></h2>
      <p v-if="coarse" class="inputs">
        <template v-for="part in entry.touch" :key="part">
          <svg v-if="part === 'slide'" class="slide" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
            <path d="M12 1l6 8H6zM12 23l6-8H6z" />
          </svg>
          <span v-else-if="part === 'stick' || part === 'stickBack'" class="chip">
            <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
              <circle :cx="part === 'stick' ? 12 : 9" cy="12" r="4" />
              <path v-if="part === 'stick'" d="M12 1l4 4H8zM12 23l4-4H8zM1 12l4-4v8zM23 12l-4-4v8z" />
              <path v-else d="M0 12l5-5v10z" />
            </svg>
          </span>
          <span v-else class="chip"><ActionIcon :name="part" /></span>
        </template>
      </p>
      <p v-else class="inputs"><kbd v-for="k in entry.keys" :key="k">{{ k }}</kbd></p>
      <p v-if="entry.hint" class="hint">{{ entry.hint }}</p>
    </div>
  </section>
</template>
