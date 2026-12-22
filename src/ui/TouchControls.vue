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

function holdGuard(event: PointerEvent) {
  ;(event.currentTarget as Element).setPointerCapture?.(event.pointerId)
  props.touch.press('guard')
}
</script>

<template>
  <div class="touch" @contextmenu.prevent>
    <div
      class="stick octagon"
      data-test="stick"
      aria-label="Gerak"
      @pointerdown.prevent="grabStick"
      @pointermove="moveStick"
      @pointerup="dropStick"
      @pointercancel="dropStick"
      @lostpointercapture="dropStick"
    >
      <svg class="arrows" viewBox="0 0 100 100" aria-hidden="true" fill="currentColor">
        <path d="M6 50l14-13v26zM94 50L80 37v26z" />
        <path d="M50 8l8 9H42zM50 92l8-9H42z" opacity="0.6" />
      </svg>
      <span class="knob" :style="{ transform: `translate(${knob.x * 40}px, ${knob.y * 40}px)` }"></span>
    </div>
    <button
      class="octagon guard"
      data-test="guard"
      @pointerdown.prevent="holdGuard"
      @pointerup="touch.lift('guard')"
      @pointercancel="touch.lift('guard')"
      @lostpointercapture="touch.lift('guard')"
      @keydown.enter="holdGuardKey"
      @keydown.space="holdGuardKey"
      @keyup.enter="touch.lift('guard')"
      @keyup.space="touch.lift('guard')"
      @blur="touch.lift('guard')"
    >
      <ActionIcon name="guard" />
      Tangkis
    </button>
    <button
      class="octagon head"
      data-test="head"
      @pointerdown.prevent="touch.press('head')"
      @click="pressFromKeyboard($event, 'head')"
    >
      <ActionIcon name="head" />
      Kepala
    </button>
    <button
      class="octagon spin"
      :class="{ armed: spinArmed }"
      data-test="spin"
      :aria-pressed="spinArmed"
      @pointerdown.prevent="touch.press('spin')"
      @click="pressFromKeyboard($event, 'spin')"
    >
      <ActionIcon name="spin" />
      Putar
    </button>
    <button
      class="octagon body"
      data-test="body"
      @pointerdown.prevent="touch.press('body')"
      @click="pressFromKeyboard($event, 'body')"
    >
      <ActionIcon name="body" />
      Badan
    </button>
  </div>
</template>
