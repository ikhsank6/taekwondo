import { createSim, stepSim } from '../../src/sim/sim'
import { NEUTRAL_INPUT, type InputFrame, type SimEvent, type SimState, type Vec2 } from '../../src/sim/types'

export interface RunResult {
  state: SimState
  events: SimEvent[]
}

export function run(
  state: SimState,
  ticks: number,
  blue: InputFrame = NEUTRAL_INPUT,
  red: InputFrame = NEUTRAL_INPUT,
): RunResult {
  const events: SimEvent[] = []
  for (let i = 0; i < ticks; i++) {
    const step = stepSim(state, [blue, red])
    state = step.state
    events.push(...step.events)
  }
  return { state, events }
}

/** Both fighters on the x axis, `distance` metres apart. */
export function simAt(distance: number, center: Vec2 = { x: 0, z: 0 }): SimState {
  const state = createSim()
  state.fighters[0].pos = { x: center.x - distance / 2, z: center.z }
  state.fighters[1].pos = { x: center.x + distance / 2, z: center.z }
  return state
}

/** Blue holds `input` for the first tick only; red holds theirs throughout. */
export function press(
  state: SimState,
  input: InputFrame,
  ticks: number,
  red: InputFrame = NEUTRAL_INPUT,
): RunResult {
  const first = run(state, 1, input, red)
  const rest = run(first.state, ticks - 1, NEUTRAL_INPUT, red)
  return { state: rest.state, events: [...first.events, ...rest.events] }
}
