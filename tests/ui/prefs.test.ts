// @vitest-environment happy-dom
import { afterEach, expect, it, vi } from 'vitest'
import { loadPrefs, savePrefs } from '../../src/ui/prefs'

afterEach(() => {
  vi.restoreAllMocks()
  localStorage.clear()
})

it('starts in Haneul with the names of the controls shown', () => {
  expect(loadPrefs()).toEqual({ arena: 'haneul', played: false })
})

it('remembers each choice without losing the other', () => {
  savePrefs({ arena: 'senja' })
  savePrefs({ played: true })
  expect(loadPrefs()).toEqual({ arena: 'senja', played: true })
})

it.each(['{broken', 'null', '7', '{"arena":"toString","played":"yes"}'])('falls back when the saved text is %s', (text) => {
  localStorage.setItem('kyorugi', text)
  expect(loadPrefs()).toEqual({ arena: 'haneul', played: false })
})

it('carries on when the browser refuses storage', () => {
  vi.stubGlobal('localStorage', {
    getItem: () => { throw new DOMException('denied') },
    setItem: () => { throw new DOMException('denied') },
    clear() {},
  })
  expect(() => savePrefs({ played: true })).not.toThrow()
  expect(loadPrefs()).toEqual({ arena: 'haneul', played: false })
  vi.unstubAllGlobals()
})
