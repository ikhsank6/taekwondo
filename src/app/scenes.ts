import type { FightView } from '../render/view'
import { MOVES } from '../sim/moves'
import { createSim, stepSim } from '../sim/sim'
import { NEUTRAL_INPUT, type InputFrame, type SimState } from '../sim/types'
import { createStepper } from './stepper'

/** What the guide can demonstrate. */
export type Lesson = 'step' | 'body' | 'head' | 'spinBody' | 'spinHead' | 'guard' | 'counter' | 'breaker'

/** Both athletes' inputs for one tick, blue first. Leaving one out means standing still. */
type Script = (tick: number) => { blue?: Partial<InputFrame>; red?: Partial<InputFrame> }

interface Demo {
  /** Metres between the athletes at the start. */
  apart: number
  ticks: number
  script: Script
}

const ATTACK_AT = 30
const on = (tick: number, input: Partial<InputFrame>, at = ATTACK_AT) => (tick === at ? input : undefined)
/** The kick lands at the end of its startup, so a defence is timed from there. */
const landing = (move: keyof typeof MOVES) => ATTACK_AT + MOVES[move].startup

export const LESSONS: Record<Lesson, Demo> = {
  step: {
    apart: 1.9,
    ticks: 160,
    script: (t) => ({ red: { moveX: t < 24 ? 0 : t < 54 ? 1 : t < 84 ? -1 : 0, moveZ: t < 94 || t > 146 ? 0 : t < 120 ? 1 : -1 } }),
  },
  body: { apart: 1.3, ticks: 110, script: (t) => ({ red: on(t, { attack: 'body' }) }) },
  head: { apart: 1.25, ticks: 110, script: (t) => ({ red: on(t, { attack: 'head' }) }) },
  spinBody: { apart: 1.45, ticks: 120, script: (t) => ({ red: on(t, { attack: 'body', spin: true }) }) },
  spinHead: { apart: 1.25, ticks: 120, script: (t) => ({ red: on(t, { attack: 'head', spin: true }) }) },
  guard: {
    apart: 1.25,
    ticks: 130,
    script: (t) => ({ blue: on(t, { attack: 'head' }), red: t > 14 && t < 74 ? { guard: 'high', aggressive: true } : undefined }),
  },
  counter: {
    apart: 1.25,
    ticks: 130,
    script: (t) => ({ blue: on(t, { attack: 'body' }), red: t >= landing('dollyeo_body') - 5 && t < landing('dollyeo_body') + 4 ? { guard: 'focus' } : undefined }),
  },
  breaker: {
    apart: 1.25,
    ticks: 120,
    script: (t) => ({ blue: t < 60 ? { guard: 'low' } : undefined, red: on(t, { attack: 'body', attackDirection: -1 }) }),
  },
}

/** Hong stands on the left, as in a match. */
function stand(apart: number): SimState {
  const sim = createSim()
  sim.fighters.reverse()
  sim.fighters[1].pos.x = -apart / 2
  sim.fighters[0].pos.x = apart / 2
  return sim
}

const advance = (sim: SimState, script: Script, tick: number) => {
  const { blue, red } = script(tick)
  return stepSim(sim, [{ ...NEUTRAL_INPUT, ...blue }, { ...NEUTRAL_INPUT, ...red }])
}

/** Plays a scripted exchange through the real simulation, so a demonstration can never differ from the game. */
export function createDemo(view: FightView) {
  const stepper = createStepper()
  let demo: Demo | null = null
  let tick = 0
  let curr = stand(2)
  let prev = curr

  return {
    /** Starts a lesson from the top, or with null just stands ready. */
    show(lesson: Lesson | null) {
      demo = lesson && LESSONS[lesson]
      tick = 0
      prev = curr = stand(demo?.apart ?? 2)
      stepper.reset()
    },
    frame(elapsedMs: number) {
      const { ticks, alpha } = stepper.advance(elapsedMs)
      for (let i = 0; i < ticks; i++) {
        if (demo && tick >= demo.ticks) {
          tick = 0
          curr = stand(demo.apart)
        }
        prev = curr
        const step = advance(curr, demo?.script ?? (() => ({})), tick++)
        curr = step.state
        view.onStep?.(prev, curr, step.events)
      }
      view.draw(prev, curr, alpha)
    },
  }
}

const BOW_TICKS = 66
const WALK_TICKS = 20
/** How slowly time runs once the kick has landed. */
const IMPACT_SPEED = 0.12
const IMPACT_MS = 950

export type IntroStage = 'play' | 'impact' | 'done'

/** The opening: both bow, Hong steps in and kicks. The logo comes in on the impact. */
export function createIntro(view: FightView) {
  const stepper = createStepper()
  const script: Script = (t) => ({
    red: t < WALK_TICKS ? { moveX: 1 } : t === WALK_TICKS ? { attack: 'head' } : undefined,
  })
  let bowed = 0
  let tick = 0
  let curr = stand(2)
  let prev = curr
  let impactMs = 0
  let stage: IntroStage = 'play'

  return {
    frame(elapsedMs: number): IntroStage {
      if (stage === 'impact') {
        impactMs += elapsedMs
        if (impactMs >= IMPACT_MS) stage = 'done'
      }
      const { ticks, alpha } = stepper.advance(stage === 'play' ? elapsedMs : elapsedMs * IMPACT_SPEED)
      for (let i = 0; i < ticks; i++) {
        if (bowed < BOW_TICKS) {
          bowed++
          continue
        }
        prev = curr
        const step = advance(curr, script, tick++)
        curr = step.state
        view.onStep?.(prev, curr, step.events)
        if (step.events.some((e) => e.type === 'hit')) stage = 'impact'
      }
      if (bowed < BOW_TICKS) view.draw(prev, curr, 0, (bowed + alpha) / BOW_TICKS)
      else view.draw(prev, curr, alpha)
      return stage
    },
  }
}
