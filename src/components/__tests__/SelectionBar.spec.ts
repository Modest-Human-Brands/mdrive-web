import { describe, expect, it } from 'vite-plus/test'
import { mount } from '@vue/test-utils'
import SelectionBar from '../SelectionBar.vue'

const labels = (wrapper: ReturnType<typeof mount>) => wrapper.findAll('button').map((b) => b.text())

describe('SelectionBar', () => {
  it('shows only Clear and Download for a client', () => {
    const wrapper = mount(SelectionBar, { props: { count: 2 } })
    expect(labels(wrapper)).toEqual(['Clear', 'Download 2 files'])
  })

  it('adds Move and Delete for the team, before Download', () => {
    const wrapper = mount(SelectionBar, { props: { count: 3, team: true, canDownload: true } })
    expect(labels(wrapper)).toEqual(['Clear', 'Move', 'Delete', 'Download 3 files'])
  })

  it('hides Download when a selected file is not released', () => {
    const wrapper = mount(SelectionBar, { props: { count: 1, team: true, canDownload: false } })
    expect(labels(wrapper)).toEqual(['Clear', 'Move', 'Delete'])
  })

  it('emits move and remove', async () => {
    const wrapper = mount(SelectionBar, { props: { count: 1, team: true } })
    await wrapper.findAll('button')[1]!.trigger('click')
    await wrapper.findAll('button')[2]!.trigger('click')
    expect(wrapper.emitted('move')).toHaveLength(1)
    expect(wrapper.emitted('remove')).toHaveLength(1)
  })

  it('shows nothing when nothing is selected', () => {
    expect(mount(SelectionBar, { props: { count: 0 } }).html()).toBe('<!--v-if-->')
  })
})