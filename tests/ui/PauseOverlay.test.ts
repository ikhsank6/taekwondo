// @vitest-environment happy-dom
import { mount } from '@vue/test-utils'
import { expect, it } from 'vitest'
import PauseOverlay from '../../src/ui/PauseOverlay.vue'

it('takes focus so Enter works straight away', () => {
  const wrapper = mount(PauseOverlay, { props: { title: 'Jeda', action: 'Lanjut' }, attachTo: document.body })
  expect(document.activeElement).toBe(wrapper.get('button').element)
  wrapper.unmount()
})

it('shows the detail line under the title', () => {
  const wrapper = mount(PauseOverlay, { props: { title: 'Biru menang', detail: 'Biru 6, Merah 3' } })
  expect(wrapper.text()).toContain('Biru 6, Merah 3')
})
