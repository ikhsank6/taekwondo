import { expect, it, vi } from 'vitest'
import { createDemo, createIntro, LESSONS, type Lesson } from '../../src/app/scenes'
import { createSim, stepSim } from '../../src/sim/sim'
import { NEUTRAL_INPUT, type SimEvent, type SimState } from '../../src/sim/types'

const FRAME = 1000 / 60

function playIntro(frameMs: number) {
  const view = { draw: vi.fn() }
  const intro = createIntro(view)
  const stages: string[] = []
  let ms = 0
  let stage = 'play'
  while (stage !== 'done' && ms < 10_000) {
    stage = intro.frame(frameMs)
    ms += frameMs
    if (stages.at(-1) !== stage) stages.push(stage)
  }
  return { ms, stages, draw: view.draw }
}

it.each([FRAME, FRAME * 2])('opens with a kick that lands and is over within four seconds, at %d ms a frame', (frame) => {
  const { ms, stages, draw } = playIntro(frame)
  expect(stages).toEqual(['play', 'impact', 'done'])
  expect(ms).toBeGreaterThan(2000)
  expect(ms).toBeLessThan(4000)
  // Both bow first, and the kick is still on screen when the logo arrives.
  expect(draw.mock.calls[0]![3]).toBeGreaterThanOrEqual(0)
  const last = draw.mock.lastCall![1] as SimState
  expect(last.fighters[1].action?.moveId).toBe('dollyeo_head')
})

function eventsOf(lesson: Lesson) {
  const { apart, ticks, script } = LESSONS[lesson]
  let sim = createSim()
  sim.fighters.reverse()
  sim.fighters[1].pos.x = -apart / 2
  sim.fighters[0].pos.x = apart / 2
  const events: SimEvent[] = []
  for (let t = 0; t < ticks; t++) {
    const { blue, red } = script(t)
    const step = stepSim(sim, [{ ...NEUTRAL_INPUT, ...blue }, { ...NEUTRAL_INPUT, ...red }])
    sim = step.state
    events.push(...step.events)
  }
  return { sim, events }
}

it.each([
  ['body', 'dollyeo_body', 2],
  ['head', 'dollyeo_head', 3],
  ['spinBody', 'dwi', 4],
  ['spinHead', 'dwi_huryeo', 5],
] as const)('the %s lesson scores with %s for %i points', (lesson, moveId, points) => {
  expect(eventsOf(lesson).events).toContainEqual(expect.objectContaining({ type: 'hit', attacker: 1, moveId, points, outcome: 'score' }))
})

it.each([['guard', 'parry'], ['counter', 'counter'], ['breaker', 'breaker']] as const)(
  'the %s lesson ends in a %s by Hong',
  (lesson, technique) => {
    expect(eventsOf(lesson).events).toContainEqual({ type: 'defence', fighter: 1, technique })
  },
)

it('keeps every lesson inside the lines', () => {
  for (const lesson of Object.keys(LESSONS) as Lesson[]) {
    expect(eventsOf(lesson).events.filter((e) => e.type === 'boundary')).toEqual([])
  }
})

it('repeats a lesson and starts over when another is chosen', () => {
  const view = { draw: vi.fn() }
  const demo = createDemo(view)
  demo.show('body')
  const kicks = () => view.draw.mock.calls.filter(([, curr]) => (curr as SimState).fighters[1].action?.tick === 0).length
  for (let i = 0; i < LESSONS.body.ticks * 2; i++) demo.frame(FRAME)
  expect(kicks()).toBe(2)
  demo.show('head')
  view.draw.mockClear()
  demo.frame(FRAME)
  expect((view.draw.mock.lastCall![1] as SimState).fighters[1].action).toBeNull()
})
