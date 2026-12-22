export const TICKS_PER_SECOND = 60

/** Metres per second. */
export const SPEED_FORWARD = 2.0
export const SPEED_BACK = 1.7
export const SPEED_SIDE = 1.4

/** Metres between body centres. */
export const MIN_SEPARATION = 0.6

/** Front and rear foot, measured from the body centre along the facing direction. */
export const FOOT_OFFSET = 0.25
export const FOOT_RADIUS = 0.13

/** Power a kick needs before the protector registers points. */
export const THRESHOLD = { trunk: 0.6, head: 0.5 } as const
export const GUARD_FACTOR = 0.3
export const GUARD_MOVE_FACTOR = 0.5
/** Ticks before auto guard notices which level is under attack. */
export const AUTO_GUARD_DELAY = 6

export const STAMINA_MAX = 100
export const STAMINA_REGEN_PER_SECOND = 10
export const LOW_STAMINA = 25
export const LOW_STAMINA_RECOVERY = 1.25

export const BUFFER_TICKS = 6

export const SCORE_STUN = { ticks: 20, knockback: 0.3 } as const
export const TOUCH_STUN = { ticks: 8, knockback: 0.1 } as const

export const FOCUS_WINDOW = 10
export const FOCUS_COST = 12
export const BLOCK_COST = 9
export const PARRY_RECOVERY = 16
export const EXCHANGE_TICKS = 20
