import { expect, it } from 'vitest'
import { cuesFor } from '../../src/audio/cues'
import { groupTakes } from '../../src/audio/player'
import { createSteps } from '../../src/audio/steps'
import { createSim } from '../../src/sim/sim'

const hit = { type: 'hit', attacker: 1, moveId: 'dollyeo_head', target: 'head', points: 3, outcome: 'score', guarded: false } as const

it('lets a scoring kick be heard, scored and cheered', () => {
  expect(cuesFor([hit])).toEqual(['head', 'point', 'cheer'])
  expect(cuesFor([{ ...hit, target: 'trunk', outcome: 'touch', points: 0 }])).toEqual(['body'])
})

it('plays one block for a parried kick', () => {
  const blocked = { ...hit, outcome: 'touch', points: 0, guarded: true } as const
  expect(cuesFor([blocked, { type: 'defence', fighter: 0, technique: 'parry' }])).toEqual(['block'])
})

it('gives the referee a voice and rings the end of a round', () => {
  const phase = (name: 'ready' | 'fight' | 'break' | 'interval' | 'over') => cuesFor([{ type: 'phase', phase: name }])
  expect([phase('ready'), phase('fight'), phase('interval'), phase('over')]).toEqual([['junbi'], ['sijak'], ['bell'], ['bell']])
  expect(cuesFor([{ type: 'boundary', fighter: 0 }, { type: 'phase', phase: 'break' }])).toEqual(['kalyeo', 'point'])
})

it('counts numbered files as takes of one cue', () => {
  const takes = groupTakes({ './sounds/kihap-1.mp3': 'a', './sounds/kihap-2.mp3': 'b', './sounds/bell.mp3': 'c' })
  expect([...takes]).toEqual([['kihap', ['a', 'b']], ['bell', ['c']]])
})

it('puts a foot down every stride, but not when athletes return to their marks', () => {
  const footfall = createSteps()
  const at = (x: number) => {
    const sim = createSim()
    sim.fighters[1].pos = { x, z: 0 }
    return footfall(sim)
  }
  expect([0, 0.2, 0.4, 0.6, 0.8].map(at)).toEqual([false, false, false, true, false])
  expect(at(3)).toBe(false)
})
