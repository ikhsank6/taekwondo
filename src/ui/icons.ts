import { POSES } from './poses'

/** Extra strokes that say what the pose alone cannot: a turn, a shield, a way back. */
interface PoseIcon {
  pose: keyof typeof POSES
  /** Drawn behind the athlete. */
  behind?: string
  marks?: string
  /** Widens the picture to hold the marks: left, top, right, bottom. */
  room?: readonly [number, number, number, number]
}

/** One frame for both heads, so they come out the same size. */
const HEAD = [-31, -178, 27, -134] as const

const SWEEP = 'M-52 -14A62 20 0 0 0 64 -14M40 -36L66 -14L46 14'

const POSE_ICONS = {
  body: { pose: 'body' },
  head: { pose: 'head' },
  spin: {
    pose: 'spin',
    behind: 'M-74 -58A78 27 0 0 1 82 -66',
    marks: 'M82 -66A78 27 0 0 1 -36 -42M-8 -66L-38 -42L-8 -16',
    room: [-82, -176, 90, 0],
  },
  spinBody: { pose: 'spinBody', marks: SWEEP, room: [-60, -180, 107, 18] },
  spinHead: { pose: 'spinHead', marks: SWEEP, room: [-63, -169, 90, 18] },
  guard: { pose: 'guard', marks: 'M62 -182Q90 -138 62 -94', room: [-31, -186, 84, -90] },
  counter: { pose: 'counter', marks: 'M112 -178H84A21 21 0 0 0 84 -136H108M88 -160L112 -136L88 -112', room: [-31, -186, 120, -86] },
  breaker: { pose: 'body', marks: 'M118 -196Q136 -176 141 -152M141 -88Q136 -64 118 -44', room: [-46, -200, 146, -20] },
  step: { pose: 'step', marks: 'M-72 -44L-94 -22L-72 0M78 -44L100 -22L78 0', room: [-98, -178, 104, 4] },
  hong: { pose: 'hong', room: HEAD },
  chung: { pose: 'chung', room: HEAD },
} as const satisfies Record<string, PoseIcon>

/** Plain controls, on a 24 unit square. */
const GLYPHS = {
  play: 'M6 3v18l15-9z',
  pause: 'M5 4h5v16H5zM14 4h5v16h-5z',
  restart: 'M12 3a9 9 0 1 0 9 9h-3.4A5.6 5.6 0 1 1 12 6.4V10l7-5-7-5z',
  home: 'M12 2.5 1.5 11.5H5V21h5v-6h4v6h5v-9.5h3.5z',
  help: 'M7 8.6C7 5.4 9.2 3 12.2 3 15 3 17.2 5 17.2 7.8c0 3.6-3.6 4-3.6 6.9h-3.3c0-4.2 3.4-4.5 3.4-6.7 0-1-.6-1.8-1.6-1.8-1.1 0-1.8.9-1.8 2.4zM10.2 17h3.5v3.6h-3.5z',
  back: 'M10.5 3.5 2 12l8.5 8.5 2.6-2.6L9 13.8h13v-3.6H9l4.1-4.1z',
  sound: 'M2 8.5h4.5L12 3.5v17l-5.5-5H2zM14.5 7.6a6 6 0 0 1 0 8.8l1.8 1.9a8.6 8.6 0 0 0 0-12.6zM18 4a11 11 0 0 1 0 16l1.8 1.9a13.6 13.6 0 0 0 0-19.8z',
  mute: 'M2 8.5h4.5L12 3.5v17l-5.5-5H2zM14.4 9.8l1.9-1.9 2.4 2.4 2.4-2.4L23 9.8 20.6 12.2 23 14.6l-1.9 1.9-2.4-2.4-2.4 2.4-1.9-1.9 2.4-2.4z',
  out: 'M2 3h3.4v18H2zM8 10.2h7.6l-3-3L15 4.8 22.2 12 15 19.2l-2.4-2.4 3-3H8z',
} as const

export type IconName = keyof typeof POSE_ICONS | keyof typeof GLYPHS

export interface IconShape {
  viewBox: string
  body: string
  gear?: string
  behind?: string
  marks?: string
}

const PADDING = 4

export function iconShape(name: IconName): IconShape {
  if (name in GLYPHS) return { viewBox: '0 0 24 24', body: GLYPHS[name as keyof typeof GLYPHS] }
  const { pose, behind, marks, room }: PoseIcon = POSE_ICONS[name as keyof typeof POSE_ICONS]
  const { box, body, gear } = POSES[pose]
  const [left, top, right, bottom] = room ?? box
  // Square and centred, so every icon carries the same weight inside its button.
  const size = Math.max(right - left, bottom - top) + 2 * PADDING
  const x = (left + right - size) / 2
  const y = (top + bottom - size) / 2
  return { viewBox: `${x} ${y} ${size} ${size}`, body, gear, behind, marks }
}
