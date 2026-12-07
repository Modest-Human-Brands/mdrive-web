import { describe, expect, it } from 'vite-plus/test'
import {
  formatDate,
  formatMediaCount,
  formatProjectsLine,
  previewUrl,
  statusTone,
  toStage,
  todayIso,
  validateNewProject,
} from '../project'

describe('project domain', () => {
  it('summarises the projects and what awaits review', () => {
    expect(formatProjectsLine({ projects: 12, awaitingReview: 3 })).toBe(
      '12 projects · 3 awaiting your review',
    )
    expect(formatProjectsLine({ projects: 1, awaitingReview: 0 })).toBe('1 project')
  })

  it('formats media counts, omitting zeros and handling singular', () => {
    expect(formatMediaCount({ photo: 82, video: 20 })).toBe('82 photos · 20 videos')
    expect(formatMediaCount({ photo: 210, video: 0 })).toBe('210 photos')
    expect(formatMediaCount({ photo: 1, video: 1 })).toBe('1 photo · 1 video')
    expect(formatMediaCount({ photo: 0, video: 0 })).toBe('No media yet')
  })

  it('maps status to a tone', () => {
    expect(statusTone('Delivered')).toBe('success')
    expect(statusTone('shoot')).toBe('neutral')
    expect(statusTone('Edit')).toBe('info')
    expect(statusTone('Draft')).toBe('neutral')
  })

  it('formats dates and tolerates invalid input', () => {
    expect(formatDate('2026-05-10T00:00:00Z')).toBe('10 May 2026')
    expect(formatDate('nope')).toBe('')
  })
})
describe('new project and stages', () => {
  it('maps a status from the API to a stage', () => {
    expect(toStage('shoot')).toBe('Shoot')
    expect(toStage('Delivered')).toBe('Delivered')
    expect(toStage('active')).toBe('Plan')
  })

  it('formats today as YYYY-MM-DD', () => {
    expect(todayIso(new Date(2026, 0, 5))).toBe('2026-01-05')
  })

  it('checks the name and date of a new project', () => {
    expect(validateNewProject('   ', '2026-01-05')).toBe('Give the project a name.')
    expect(validateNewProject('a'.repeat(121), '2026-01-05')).toMatch(/120/)
    expect(validateNewProject('Spring shoot', '')).toBe('Pick a date.')
    expect(validateNewProject(' Spring shoot ', '2026-01-05')).toBeNull()
  })

  describe('previewUrl', () => {
    it('builds the image path for a released slug', () => {
      expect(previewUrl('photo-0001-0001-0001-001')).toMatch(
        /\/media\/image\/w_480&f_auto&q_75\/photo-0001-0001-0001-001$/,
      )
    })

    it('keeps the signed query of unreleased media as the URL query', () => {
      expect(previewUrl('photo-0001-0001-0001-001?exp=1&sig=abc')).toMatch(
        /\/photo-0001-0001-0001-001\?exp=1&sig=abc$/,
      )
    })
  })
})