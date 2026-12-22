<script setup lang="ts">
import { ref } from 'vue'
import type { TouchInput } from '../input/touch'
import ActionIcon from './ActionIcon.vue'

const props = defineProps<{
  touch: TouchInput
  spinArmed: boolean
  /** Writes the name of each action under its picture. */
  labels?: boolean
  /** The fighter is out of stamina, so kicks do nothing for now. */
  tired?: boolean
}>()

/** How far an arrow has to be pushed before it lights up. */
const LIT = 0.38
const push = ref({ x: 0, y: 0 })
let finger: number | null = null

function moveStick(event: PointerEvent) {
  if (event.pointerId !== finger) return
  const rect = (event.currentTarget as HTMLElement).getBoundingClientRect()
  const radius = Math.min(rect.width, rect.height) / 2 || 60
  const x = (event.clientX - (rect.left + rect.width / 2)) / radius
  const y = (event.clientY - (rect.top + rect.height / 2)) / radius
  props.touch.moveStick(x, y)
  push.value = { x, y }
}

function grabStick(event: PointerEvent) {
  if (finger !== null) return
  finger = event.pointerId
  ;(event.currentTarget as Element).setPointerCapture?.(event.pointerId)
  moveStick(event)
}

function dropStick(event: PointerEvent) {
  if (event.pointerId !== finger) return
  finger = null
  push.value = { x: 0, y: 0 }
  props.touch.releaseStick()
}

// A tap already acted on pointerdown; only a keyboard activation arrives with no click count.
function pressFromKeyboard(event: MouseEvent, button: 'body' | 'head' | 'spin') {
  if (event.detail === 0) props.touch.press(button)
}

function holdGuardKey(event: KeyboardEvent) {
  event.preventDefault()
  props.touch.press('guard')
}

let guardY = 0
function holdGuard(event: PointerEvent) {
  guardY = event.clientY
  ;(event.currentTarget as Element).setPointerCapture?.(event.pointerId)
  props.touch.press('guard')
}

function holdFocus(event: PointerEvent) {
  ;(event.currentTarget as Element).setPointerCapture?.(event.pointerId)
  props.touch.press('focus')
}
</script>

<template>
  <div class="touch" @contextmenu.prevent>
    <div
      class="stick"
      data-test="stick"
      role="img"
      aria-label="Gerak"
      @pointerdown.prevent="grabStick"
      @pointermove="moveStick"
      @pointerup="dropStick"
      @pointercancel="dropStick"
      @lostpointercapture="dropStick"
    >
      <svg class="arrows" viewBox="0 0 208 140" aria-hidden="true">
        <path :class="{ on: push.x < -LIT }" d="M4 70L52 26L68 35L50 70L68 105L52 114Z" />
        <path :class="{ on: push.x > LIT }" d="M204 70L156 26L140 35L158 70L140 105L156 114Z" />
        <path :class="{ on: push.y < -LIT }" d="M104 6L127 29L120 38L104 28L88 38L81 29Z" />
        <path :class="{ on: push.y > LIT }" d="M104 134L127 111L120 102L104 112L88 102L81 111Z" />
      </svg>
    </div>
    <!-- With a spin armed, the two kicks show the kick that will really come out. -->
    <div class="kicks medals" :class="{ tired }">
      <button
        class="oct main head"
        data-test="head"
        aria-label="Kepala"
        @pointerdown.prevent="touch.press('head')"
        @click="pressFromKeyboard($event, 'head')"
      >
        <span class="face"><ActionIcon :name="spinArmed ? 'spinHead' : 'head'" /><span v-if="labels">Kepala</span></span>
      </button>
      <button
        class="oct spin"
        :class="{ armed: spinArmed }"
        data-test="spin"
        aria-label="Putar"
        :aria-pressed="spinArmed"
        @pointerdown.prevent="touch.press('spin')"
        @click="pressFromKeyboard($event, 'spin')"
      >
        <span class="face"><ActionIcon name="spin" /><span v-if="labels">Putar</span></span>
      </button>
      <button
        class="oct main body"
        data-test="body"
        aria-label="Badan"
        @pointerdown.prevent="touch.press('body')"
        @click="pressFromKeyboard($event, 'body')"
      >
        <span class="face"><ActionIcon :name="spinArmed ? 'spinBody' : 'body'" /><span v-if="labels">Badan</span></span>
      </button>
      <button
        class="oct guard"
        data-test="guard"
        aria-label="Tangkis"
        @pointerdown.prevent="holdGuard"
        @pointermove="touch.aimGuard(guardY - $event.clientY)"
        @pointerup="touch.lift('guard')"
        @pointercancel="touch.lift('guard')"
        @lostpointercapture="touch.lift('guard')"
        @keydown.enter="holdGuardKey"
        @keydown.space="holdGuardKey"
        @keyup.enter="touch.lift('guard')"
        @keyup.space="touch.lift('guard')"
        @blur="touch.lift('guard')"
      >
        <span class="face">
          <!-- The guard can be slid up or down to pick the level; the marks are the only hint of that. -->
          <svg class="slide" viewBox="0 0 12 66" aria-hidden="true" fill="currentColor">
            <path d="M6 1l6 6H0zM6 65l6-6H0z" />
          </svg>
          <ActionIcon name="guard" /><span v-if="labels">Tangkis</span>
        </span>
      </button>
      <button
        class="oct focus"
        data-test="focus"
        aria-label="Balas"
        @pointerdown.prevent="holdFocus"
        @pointerup="touch.lift('focus')"
        @pointercancel="touch.lift('focus')"
        @lostpointercapture="touch.lift('focus')"
        @keydown.enter.prevent="touch.press('focus')"
        @keydown.space.prevent="touch.press('focus')"
        @keyup.enter="touch.lift('focus')"
        @keyup.space="touch.lift('focus')"
        @blur="touch.lift('focus')"
      >
        <span class="face"><ActionIcon name="counter" /><span v-if="labels">Balas</span></span>
      </button>
    </div>
  </div>
</template>
