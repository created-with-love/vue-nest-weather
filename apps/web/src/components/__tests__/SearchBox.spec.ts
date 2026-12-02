import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import SearchBox from '../SearchBox.vue'

const results = [
  {
    id: 1,
    name: 'Paris',
    country: 'France',
    countryCode: 'FR',
    admin1: 'Île-de-France',
    latitude: 48.85,
    longitude: 2.35,
    population: 1,
  },
  {
    id: 2,
    name: 'Paris',
    country: 'United States',
    countryCode: 'US',
    admin1: 'Texas',
    latitude: 33.66,
    longitude: -95.55,
    population: 1,
  },
]

describe('SearchBox', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json(results)))
  })
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  async function typed(text: string) {
    const wrapper = mount(SearchBox, { attachTo: document.body })
    const input = wrapper.get('input')
    await input.setValue(text)
    await vi.advanceTimersByTimeAsync(300)
    await flushPromises()
    return { wrapper, input }
  }

  it('shows suggestions with region and country', async () => {
    const { wrapper } = await typed('Paris')
    const options = wrapper.findAll('[role="option"]')
    expect(options).toHaveLength(2)
    expect(options[1]!.text()).toContain('Texas, United States')
    wrapper.unmount()
  })

  it('selects with the keyboard and resets the input', async () => {
    const { wrapper, input } = await typed('Paris')
    await input.trigger('keydown', { key: 'ArrowDown' })
    await input.trigger('keydown', { key: 'ArrowDown' })
    expect(input.attributes('aria-activedescendant')).toMatch(/-1$/)
    await input.trigger('keydown', { key: 'Enter' })

    expect(wrapper.emitted('select')).toEqual([[results[1]]])
    expect((input.element as HTMLInputElement).value).toBe('')
    expect(wrapper.find('[role="listbox"]').exists()).toBe(false)
    wrapper.unmount()
  })

  it('selects with the mouse', async () => {
    const { wrapper } = await typed('Paris')
    await wrapper.findAll('[role="option"]')[0]!.trigger('mousedown')
    expect(wrapper.emitted('select')![0]).toEqual([results[0]])
    wrapper.unmount()
  })

  it('shows an empty state', async () => {
    vi.mocked(fetch).mockResolvedValueOnce(Response.json([]))
    const { wrapper } = await typed('Qwxyz')
    expect(wrapper.text()).toContain('No cities found for “Qwxyz”')
    wrapper.unmount()
  })
})
