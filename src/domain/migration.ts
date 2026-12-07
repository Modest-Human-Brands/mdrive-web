export type ProviderId = 'r2' | 's3' | 'gdrive' | 'local'
export type KindId = 'photos' | 'videos' | 'audio' | 'documents'

export interface Provider {
  id: ProviderId
  name: string
  hint: string
}

export const PROVIDERS: Provider[] = [
  { id: 'r2', name: 'Cloudflare R2', hint: 'Access key and bucket name' },
  { id: 's3', name: 'Amazon S3', hint: 'Access key and bucket name' },
  { id: 'gdrive', name: 'Google Drive', hint: 'Sign in with Google' },
  { id: 'local', name: 'This computer', hint: 'Pick a folder or drop files' },
]

export const KINDS: { id: KindId; label: string; hint: string }[] = [
  { id: 'photos', label: 'Photos', hint: 'JPG, PNG, HEIC, RAW' },
  { id: 'videos', label: 'Videos', hint: 'MP4, MOV' },
  { id: 'audio', label: 'Audio', hint: 'WAV, MP3' },
  { id: 'documents', label: 'Documents', hint: 'PDF and design files' },
]

/** The three parts of the migration wizard's progress bar. */
export const WIZARD_STEPS = ['Source & destination', 'What to move', 'Review & start'] as const

/** Providers that can be a destination: "This computer" is a source only. */
export function canBeDestination(id: ProviderId): boolean {
  return id !== 'local'
}

export interface PlanPreview {
  projects: string
  files: number
  sizeGb: number
  /** Whether the files stay where they are */
  sourceFiles: string
  estimate: string
  fileNames: string
}

/** Footer text of the source and destination step. */
export function destinationNote(destination: ProviderId | null): string {
  return destination
    ? `${providerName(destination)} selected as destination`
    : 'Choose a destination'
}

/** "9,840" */
export function formatCount(n: number): string {
  return new Intl.NumberFormat('en-US').format(n)
}

export interface MigrationPlan {
  source: ProviderId | null
  destination: ProviderId | null
  kinds: KindId[]
}

export function providerName(id: ProviderId | null): string {
  return PROVIDERS.find((p) => p.id === id)?.name ?? ''
}

/** A plan can start once source and destination differ and something is selected. */
export function planError(plan: MigrationPlan): string | null {
  if (!plan.source || !plan.destination) return 'Choose where to move from and where to move to.'
  if (plan.source === plan.destination) return 'Source and destination must be different.'
  if (plan.kinds.length === 0) return 'Choose at least one kind of media to move.'
  return null
}

export function toggleKind(kinds: KindId[], id: KindId): KindId[] {
  return kinds.includes(id) ? kinds.filter((k) => k !== id) : [...kinds, id]
}

/** Progress as a whole percentage, clamped to 0..100. */
export function percent(done: number, total: number): number {
  if (total <= 0) return 0
  return Math.min(100, Math.max(0, Math.round((done / total) * 100)))
}