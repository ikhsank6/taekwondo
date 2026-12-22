// @vitest-environment happy-dom
import { mount } from '@vue/test-utils'
import { expect, it } from 'vitest'
import ActionIcon from '../../src/ui/ActionIcon.vue'
import { iconShape, type IconName } from '../../src/ui/icons'

const ATHLETE: IconName[] = [
  'body', 'head', 'spin', 'spinBody', 'spinHead', 'guard', 'counter', 'breaker', 'step', 'hong', 'chung',
]

it.each(ATHLETE)('draws %s inside its own square', (name) => {
  const { viewBox, body, gear } = iconShape(name)
  const [x, y, width, height] = viewBox.split(' ').map(Number) as [number, number, number, number]
  expect(width).toBe(height)
  for (const path of [body, gear!]) {
    const points = [...path.matchAll(/(-?\d+) (-?\d+)/g)].map(([, px, py]) => [Number(px), Number(py)] as const)
    expect(points.length).toBeGreaterThan(8)
    expect(points.every(([px, py]) => px >= x && px <= x + width && py >= y && py <= y + height)).toBe(true)
  }
})

it('kicks higher for the head than for the trunk', () => {
  const tip = (name: IconName) =>
    [...iconShape(name).body.matchAll(/(-?\d+) (-?\d+)/g)]
      .map(([, x, y]) => [Number(x), Number(y)] as const)
      .sort((a, b) => b[0] - a[0])[0]![1]
  // y grows downwards.
  expect(tip('head')).toBeLessThan(tip('body') - 30)
  expect(tip('spinHead')).toBeLessThan(tip('spinBody') - 20)
})

it('stays out of the way of screen readers', () => {
  expect(mount(ActionIcon, { props: { name: 'body' } }).attributes('aria-hidden')).toBe('true')
})
