// @vitest-environment happy-dom
import { afterEach, expect, it, vi } from 'vitest'
import { loadPrefs, savePrefs } from '../../src/ui/prefs'

afterEach(() => {
  vi.restoreAllMocks()
  localStorage.clear()
})

it('starts in Haneul with the names of the controls shown', () => {
  expect(loadPrefs()).toEqual({ arena: 'haneul', level: 'medium', played: false, sound: true })
})

it('remembers each choice without losing the other', () => {
  savePrefs({ arena: 'senja' })
  savePrefs({ played: true })
  savePrefs({ sound: false })
  savePrefs({ level: 'hard' })
  expect(loadPrefs()).toEqual({ arena: 'senja', level: 'hard', played: true, sound: false })
})

it.each(['{broken', 'null', '7', '{"arena":"toString","level":"toString","played":"yes"}'])('falls back when the saved text is %s', (text) => {
  localStorage.setItem('kyorugi', text)
  expect(loadPrefs()).toEqual({ arena: 'haneul', level: 'medium', played: false, sound: true })
})

it('carries on when the browser refuses storage', () => {
  vi.stubGlobal('localStorage', {
    getItem: () => { throw new DOMException('denied') },
    setItem: () => { throw new DOMException('denied') },
    clear() {},
  })
  expect(() => savePrefs({ played: true })).not.toThrow()
  expect(loadPrefs()).toEqual({ arena: 'haneul', level: 'medium', played: false, sound: true })
  vi.unstubAllGlobals()
})
