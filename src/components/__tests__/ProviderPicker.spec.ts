import { describe, expect, it } from 'vite-plus/test'
import { mount } from '@vue/test-utils'
import ProviderPicker from '../ProviderPicker.vue'

describe('ProviderPicker', () => {
  it('lists every provider as a source', () => {
    const wrapper = mount(ProviderPicker, { props: { label: 'From', modelValue: null } })
    expect(wrapper.findAll('input')).toHaveLength(4)
    expect(wrapper.text()).toContain('This computer')
  })

  it('leaves "This computer" out of the destinations and disables the source', () => {
    const wrapper = mount(ProviderPicker, {
      props: { label: 'To', modelValue: null, destination: true, sameAs: 'r2' },
    })
    expect(wrapper.text()).not.toContain('This computer')
    expect(wrapper.text()).toContain('Same as the source')
    const disabled = wrapper.findAll('input').filter((i) => i.attributes('disabled') !== undefined)
    expect(disabled).toHaveLength(1)
  })

  it('emits the picked provider', async () => {
    const wrapper = mount(ProviderPicker, { props: { label: 'From', modelValue: null } })
    await wrapper.findAll('input')[1]!.setValue(true)
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual(['s3'])
  })
})