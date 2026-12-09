import { describe, expect, it } from 'vite-plus/test'
import { pickConfig, readConfig } from '../config'

describe('config', () => {
  it('picks the first non-empty value', () => {
    expect(pickConfig(undefined, '  ', ' https://a ')).toBe('https://a')
    expect(pickConfig()).toBe('')
  })

  it('uses the runtime values written at container start', () => {
    expect(readConfig({ siteUrl: 'https://drive-web.example.com', apiBaseUrl: '' })).toEqual({
      siteUrl: 'https://drive-web.example.com',
      apiBaseUrl: '',
    })
  })

  it('keeps the API on the same origin when nothing is set', () => {
    expect(readConfig({}, {}).apiBaseUrl).toBe('')
    expect(readConfig(undefined, {}).apiBaseUrl).toBe('')
  })

  it('calls the API at the address written at container start, before the build-time one', () => {
    expect(
      readConfig(
        { apiBaseUrl: 'https://drive-api.example.com/' },
        { apiBaseUrl: 'https://old.example.com' },
      ).apiBaseUrl,
    ).toBe('https://drive-api.example.com')
    expect(readConfig({}, { apiBaseUrl: 'https://drive-api.example.com' }).apiBaseUrl).toBe(
      'https://drive-api.example.com',
    )
  })
})