import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, it } from 'vitest'

const PURE_DIRS = ['src/sim', 'src/rules', 'src/ai']
const FORBIDDEN = [
  /from ['"](three|vue)/,
  /\bMath\.(random|sin|cos|tan|atan2|acos)\b|\bDate\b|\bperformance\b/,
]

it.each(PURE_DIRS)('%s stays deterministic and free of UI libraries', (dir) => {
  if (!existsSync(dir)) return
  const files = readdirSync(dir, { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.ts'))
  const offenders = files.filter((f) => {
    const source = readFileSync(join(dir, f), 'utf8')
    return FORBIDDEN.some((pattern) => pattern.test(source))
  })
  expect(offenders).toEqual([])
})
