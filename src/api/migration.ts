import type { MigrationPlan, PlanPreview, ProviderId } from '@/domain/migration'

export interface MigrationProgress {
  moved: number
  total: number
  done: boolean
}

/** Per-kind file counts used by the mock. Replace with the real estimate endpoint. */
const MOCK_FILES_PER_KIND = 120

/**
 * MOCK: code-drive has no migration endpoints yet (see docs/api-contract-proposals.md).
 * It simulates a run client-side. Returns a function that cancels the run.
 */
/** MOCK figures for the plan preview, per source; the design's sample numbers. */
const MOCK_SOURCES: Record<ProviderId, { files: number; sizeGb: number; estimate: string }> = {
  r2: { files: 9840, sizeGb: 148, estimate: 'About 2 h 10 min' },
  s3: { files: 6200, sizeGb: 96, estimate: 'About 1 h 25 min' },
  gdrive: { files: 2480, sizeGb: 33, estimate: 'About 45 min' },
  local: { files: 3214, sizeGb: 41, estimate: 'About 25 min' },
}

export const migrationApi = {
  /** MOCK: sample figures for the wizard's "Migration plan" card. */
  preview(source: ProviderId): PlanPreview {
    const m = MOCK_SOURCES[source]
    return {
      projects: 'All 12',
      files: m.files,
      sizeGb: m.sizeGb,
      sourceFiles: source === 'local' ? 'Stay on this computer' : 'Kept at source',
      estimate: m.estimate,
      fileNames: 'Project_Collection_0001',
    }
  },

  estimate(plan: MigrationPlan): { files: number } {
    return { files: plan.kinds.length * MOCK_FILES_PER_KIND }
  },

  run(plan: MigrationPlan, onProgress: (p: MigrationProgress) => void, stepMs = 300): () => void {
    const total = this.estimate(plan).files
    let moved = 0
    const timer = setInterval(() => {
      moved = Math.min(total, moved + Math.ceil(total / 12))
      const done = moved >= total
      onProgress({ moved, total, done })
      if (done) clearInterval(timer)
    }, stepMs)
    return () => clearInterval(timer)
  },
}