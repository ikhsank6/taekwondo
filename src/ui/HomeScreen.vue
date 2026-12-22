<script setup lang="ts">
import { nextTick, onMounted, ref, useTemplateRef, watch } from 'vue'
import { LEVELS, type Level } from '../ai/prototypeBot'
import { ARENAS, type ArenaName } from '../render/arenaScene'
import ActionIcon from './ActionIcon.vue'
import IconButton from './IconButton.vue'
import SoundButton from './SoundButton.vue'
import Wordmark from './Wordmark.vue'

const props = defineProps<{
  /** `logo` while the opening kick lands: only the wordmark, in the middle. */
  stage: 'logo' | 'ready'
  arena: ArenaName
  level: Level
  sound: boolean | null
  /** Moves focus to the main button, for players on a keyboard. */
  autofocus?: boolean
}>()
defineEmits<{ play: []; arena: [name: ArenaName]; level: [name: Level]; help: []; sound: [] }>()

const LABELS: Record<ArenaName, string> = { haneul: 'Haneul', dojang: 'Dojang', senja: 'Senja' }
const LEVEL_NAMES: Record<Level, string> = { easy: 'Mudah', medium: 'Sedang', hard: 'Sulit' }
const picture = (name: string) => `${import.meta.env.BASE_URL}arenas/${name}.webp`

const brand = useTemplateRef<HTMLElement>('brand')
const play = useTemplateRef<HTMLButtonElement>('play')
const offset = ref('')

// The wordmark keeps its place in the layout. During the opening it is only moved to the middle, so
// letting go of the offset carries it home.
onMounted(() => {
  if (props.stage === 'logo') {
    const { left, top, width, height } = brand.value!.getBoundingClientRect()
    const room = innerWidth * (innerWidth < innerHeight ? 0.88 : 0.72)
    const scale = Math.min(room / (width || 1), (innerHeight * 0.42) / (height || 1), 1.9)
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
      <!-- Each level wears the belt it would have earned: white, blue, black. -->
      <div class="levels" role="group" aria-label="Tingkat lawan">
        <button
          v-for="(_, name) in LEVELS"
          :key="name"
          class="level"
          :class="name"
          :aria-pressed="name === level"
          @click="$emit('level', name)"
        >
          <span class="cut">
            <svg class="belt" viewBox="0 0 28 22" aria-hidden="true">
              <path d="M1 3H27V9H1ZM12 9L6 21H11L15 11ZM16 9L22 21H17L13 11ZM10 1H18V11H10Z" />
            </svg>
            {{ LEVEL_NAMES[name] }}
          </span>
        </button>
      </div>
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
      <div class="corner-buttons">
        <SoundButton :on="sound" @toggle="$emit('sound')" />
        <IconButton icon="help" label="Cara main" @click="$emit('help')" />
      </div>
    </template>
  </main>
</template>
