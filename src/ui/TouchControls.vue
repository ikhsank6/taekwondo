<script setup lang="ts">
import { ref } from 'vue'
import type { TouchInput } from '../input/touch'
import ActionIcon from './ActionIcon.vue'

const props = defineProps<{ touch: TouchInput; spinArmed: boolean }>()

const knob = ref({ x: 0, y: 0 })
let finger: number | null = null

function moveStick(event: PointerEvent) {
  if (event.pointerId !== finger) return
  const rect = (event.currentTarget as HTMLElement).getBoundingClientRect()
  const radius = rect.width / 2 || 60
  const x = (event.clientX - (rect.left + rect.width / 2)) / radius
  const y = (event.clientY - (rect.top + rect.height / 2)) / radius
  props.touch.moveStick(x, y)
  const scale = 1 / Math.max(1, Math.hypot(x, y))
  knob.value = { x: x * scale, y: y * scale }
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
  knob.value = { x: 0, y: 0 }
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
      aria-label="Gerak"
      @pointerdown.prevent="grabStick"
      @pointermove="moveStick"
      @pointerup="dropStick"
      @pointercancel="dropStick"
      @lostpointercapture="dropStick"
    >
      <svg class="arrows" viewBox="0 0 100 100" aria-hidden="true" fill="currentColor">
        <path d="M7 50l12-10v20zM93 50 81 40v20z" />
        <path d="M50 7l10 12H40zM50 93l10-12H40z" opacity="0.6" />
      </svg>
      <span class="knob" :style="{ transform: `translate(${knob.x * 40}px, ${knob.y * 40}px)` }"></span>
    </div>
    <div class="defence">
      <button
        class="key guard"
        data-test="guard"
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
        <span class="face"><ActionIcon name="guard" />Tangkis</span>
        <!-- The guard can be slid up or down to pick the level; the marks are the only hint of that. -->
        <svg class="slide" viewBox="0 0 12 66" aria-hidden="true" fill="currentColor">
          <path d="M6 1l6 6H0zM6 65l6-6H0z" />
        </svg>
      </button>
      <button
        class="key focus"
        data-test="focus"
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
        <span class="face"><ActionIcon name="counter" />Balas</span>
      </button>
    </div>
    <div class="kicks" :class="{ armed: spinArmed }">
      <button
        class="key head"
        data-test="head"
        @pointerdown.prevent="touch.press('head')"
        @click="pressFromKeyboard($event, 'head')"
      >
        <span class="face"><ActionIcon name="head" />Kepala</span>
      </button>
      <button
        class="key spin"
        :class="{ armed: spinArmed }"
        data-test="spin"
        :aria-pressed="spinArmed"
        @pointerdown.prevent="touch.press('spin')"
        @click="pressFromKeyboard($event, 'spin')"
      >
        <span class="face"><ActionIcon name="spin" />Putar</span>
      </button>
      <button
        class="key body"
        data-test="body"
        @pointerdown.prevent="touch.press('body')"
        @click="pressFromKeyboard($event, 'body')"
      >
        <span class="face"><ActionIcon name="body" />Badan</span>
      </button>
    </div>
  </div>
</template>
