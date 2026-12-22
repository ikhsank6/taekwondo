import { expect, it } from 'vitest'
import { createBot, type Level } from '../../src/ai/prototypeBot'
import { createRng } from '../../src/ai/rng'
import { createMatch, matchWinner, stepMatch, type MatchEvent, type MatchState } from '../../src/rules/prototypeMatch'
import { NEUTRAL_INPUT, type InputFrame } from '../../src/sim/types'

type Player = (match: MatchState, tick: number) => InputFrame
const idle: Player = () => NEUTRAL_INPUT
const bot = (seed: number, side: 0 | 1, level?: Level): Player => {
  const b = createBot(seed, level)
  return (match) => b.next(match, side)
}

function playMatch(blue: Player, red: Player) {
  let match = createMatch()
  const events: MatchEvent[] = []
  for (let tick = 0; match.phase !== 'over'; tick++) {
    const step = stepMatch(match, [blue(match, tick), red(match, tick)])
    match = step.match
    events.push(...step.events)
  }
  return { match, events }
}

const seeds = (count: number) => Array.from({ length: count }, (_, i) => i + 1)

it('gives repeatable numbers in [0, 1)', () => {
  const a = createRng(7)
  const b = createRng(7)
  const values = seeds(1000).map(() => a())
  expect(seeds(1000).map(() => b())).toEqual(values)
  expect(Math.min(...values)).toBeGreaterThanOrEqual(0)
  expect(Math.max(...values)).toBeLessThan(1)
  expect(new Set(values).size).toBeGreaterThan(990)
})

it('is deterministic for a seed', () => {
  const play = () => JSON.stringify(playMatch(bot(7, 0), bot(8, 1)).match)
  expect(play()).toBe(play())
})

it('scores against an idle opponent', () => {
  expect(playMatch(idle, bot(1, 1)).match.score[1]).toBeGreaterThan(0)
})

it('does not walk out against an idle opponent', () => {
  for (const seed of seeds(20)) expect(playMatch(idle, bot(seed, 1)).match.gamjeom[1]).toBe(0)
})

it('reacts no sooner than 14 ticks', () => {
  let reactions = 0
  for (const seed of seeds(50)) {
    let match = createMatch()
    while (match.phase !== 'fight') match = stepMatch(match, [NEUTRAL_INPUT, NEUTRAL_INPUT]).match
    const b = createBot(seed)
    for (let tick = 0; tick < 30; tick++) {
      const red = b.next(match, 1)
      if (red.guard === 'high') {
        reactions++
        expect(tick).toBeGreaterThanOrEqual(14)
        break
      }
      const blue: InputFrame = tick === 0 ? { ...NEUTRAL_INPUT, attack: 'head' } : NEUTRAL_INPUT
      match = stepMatch(match, [blue, red]).match
    }
  }
  expect(reactions).toBeGreaterThan(5)
})

it('sometimes blocks round kicks', () => {
  const guarded = new Set<boolean>()
  const kicker: Player = (_, tick) => (tick % 45 === 0 ? { ...NEUTRAL_INPUT, attack: 'body' } : NEUTRAL_INPUT)
  for (const seed of seeds(10)) {
    for (const e of playMatch(kicker, bot(seed, 1)).events) {
      if (e.type === 'hit' && e.attacker === 0) guarded.add(e.guarded)
    }
  }
  expect([...guarded].sort()).toEqual([false, true])
})

it('uses all four kick techniques', () => {
  const used = new Set<string>()
  for (const seed of seeds(5)) {
    for (const e of playMatch(idle, bot(seed, 1)).events) if (e.type === 'attack') used.add(e.moveId)
  }
  expect([...used].sort()).toEqual(['dollyeo_body', 'dollyeo_head', 'dwi', 'dwi_huryeo'])
})

it('does not let one side dominate', () => {
  const wins = [0, 0]
  for (const seed of seeds(100)) {
    const winner = matchWinner(playMatch(bot(seed, 0), bot(seed + 1000, 1)).match)
    if (winner !== 'draw') wins[winner]!++
  }
  expect(Math.max(...wins)).toBeLessThanOrEqual(65)
})

it('does not spam jammed kicks against itself', () => {
  let attacks = 0
  let scored = 0
  let touched = 0
  for (const seed of seeds(20)) {
    for (const e of playMatch(bot(seed, 0), bot(seed + 1000, 1)).events) {
      if (e.type === 'attack') attacks++
      if (e.type === 'hit') e.outcome === 'score' ? scored++ : touched++
    }
  }
  // Compare attempts per fighter per minute. The three rounds last three minutes together.
  expect(attacks / (40 * 3)).toBeLessThan(50)
  expect(scored).toBeGreaterThan(touched)
})

it('gets its breath back before it attacks again', () => {
  const kicksFrom = (stamina: number) => {
    let kicks = 0
    for (const seed of seeds(10)) {
      let match = createMatch()
      while (match.phase !== 'fight') match = stepMatch(match, [NEUTRAL_INPUT, NEUTRAL_INPUT]).match
      match.sim.fighters[1].stamina = stamina
      const b = createBot(seed)
      for (let tick = 0; tick < 120; tick++) {
        const red = b.next(match, 1)
        if (red.attack !== 'none') kicks++
        match = stepMatch(match, [NEUTRAL_INPUT, red]).match
      }
    }
    return kicks
  }
  expect(kicksFrom(30)).toBe(0)
  expect(kicksFrom(100)).toBeGreaterThan(5)
})

it.each([['medium', 'easy'], ['hard', 'medium']] as const)('makes %s clearly stronger than %s', (strong, weak) => {
  let wins = 0
  for (const seed of seeds(40)) {
    // Swap corners half-way, so neither level gains from its side.
    const side = seed % 2 === 0 ? 0 : 1
    const a = bot(seed, side, strong)
    const b = bot(seed + 1000, side === 0 ? 1 : 0, weak)
    if (matchWinner(playMatch(side === 0 ? a : b, side === 0 ? b : a).match) === side) wins++
  }
  expect(wins).toBeGreaterThanOrEqual(30)
})

/** A beginner who walks in and presses kick every half second, whatever the distance. */
const masher = (seed: number): Player => {
  const random = createRng(seed)
  return (match, tick) => {
    const [me, other] = match.sim.fighters
    const dx = other.pos.x - me.pos.x
    const dz = other.pos.z - me.pos.z
    const distance = Math.sqrt(dx * dx + dz * dz)
    const walk = distance > 0.9 ? { moveX: dx / distance, moveZ: dz / distance } : {}
    if (tick % 30) return { ...NEUTRAL_INPUT, ...walk }
    return { ...NEUTRAL_INPUT, ...walk, attack: random() < 0.5 ? 'body' : 'head', spin: random() < 0.3 }
  }
}

it('lets a beginner win on easy and not on hard', () => {
  const winsAgainst = (level: Level) =>
    seeds(30).filter((seed) => matchWinner(playMatch(masher(seed), bot(seed + 1000, 1, level)).match) === 0).length
  expect(winsAgainst('easy')).toBeGreaterThanOrEqual(27)
  expect(winsAgainst('hard')).toBeLessThanOrEqual(8)
})
