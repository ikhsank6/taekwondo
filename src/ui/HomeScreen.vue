<script setup lang="ts">
import { nextTick, onMounted, ref, useTemplateRef, watch } from 'vue'
import { ARENAS, type ArenaName } from '../render/arenaScene'
import ActionIcon from './ActionIcon.vue'
import IconButton from './IconButton.vue'
import Wordmark from './Wordmark.vue'

const props = defineProps<{
  /** `logo` while the opening kick lands: only the wordmark, in the middle. */
  stage: 'logo' | 'ready'
  arena: ArenaName
  /** Moves focus to the main button, for players on a keyboard. */
  autofocus?: boolean
}>()
defineEmits<{ play: []; arena: [name: ArenaName]; help: [] }>()

const LABELS: Record<ArenaName, string> = { haneul: 'Haneul', dojang: 'Dojang', senja: 'Senja' }
const picture = (name: string) => `${import.meta.env.BASE_URL}arenas/${name}.webp`

const brand = useTemplateRef<HTMLElement>('brand')
const play = useTemplateRef<HTMLButtonElement>('play')
const offset = ref('')

// The wordmark keeps its place in the layout. During the opening it is only moved to the middle, so
// letting go of the offset carries it home.
onMounted(() => {
  if (props.stage === 'logo') {
    const { left, top, width, height } = brand.value!.getBoundingClientRect()
    const scale = Math.min((innerWidth * (innerWidth < innerHeight ? 0.88 : 0.72)) / (width || 1), 1.9)
    const x = innerWidth / 2 - (left + width / 2)
    const y = innerHeight * 0.74 - (top + height / 2)
    offset.value = `translate(${x}px, ${y}px) scale(${scale})`
  }
})

watch(
  () => props.stage,
  async (stage) => {
    if (stage !== 'ready') return
    offset.value = ''
    await nextTick()
    if (props.autofocus) play.value?.focus()
  },
  { immediate: true, flush: 'post' },
)
</script>

<template>
  <main class="home" :class="stage">
    <h1 ref="brand" class="brand" :style="{ transform: offset }"><Wordmark /></h1>
    <template v-if="stage === 'ready'">
      <button ref="play" class="play" @click="$emit('play')">
        <span class="cut"><ActionIcon name="play" />Main</span>
      </button>
      <div class="arenas" role="group" aria-label="Pilih arena">
        <button
          v-for="(_, name) in ARENAS"
          :key="name"
          class="arena"
          :aria-label="LABELS[name]"
          :title="LABELS[name]"
          :aria-pressed="name === arena"
          @click="$emit('arena', name)"
        >
          <span class="cut"><img class="cut" :src="picture(name)" alt="" width="320" height="180" /></span>
        </button>
      </div>
      <IconButton class="help" icon="help" label="Cara main" @click="$emit('help')" />
    </template>
  </main>
</template>
