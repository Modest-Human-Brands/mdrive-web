/** Time left as a short phrase ("about 1 min", "under a minute"); empty when unknown. */
export function formatEta(etaSec: number | undefined): string {
  if (etaSec === undefined || !Number.isFinite(etaSec)) return ''
  if (etaSec < 60) return 'under a minute'
  const minutes = Math.round(etaSec / 60)
  if (minutes < 60) return `about ${minutes} min`
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  return rest === 0 ? `about ${hours} h` : `about ${hours} h ${rest} min`
}

/** Text of the badge while the optimised version is made: "Optimising 42% · about 1 min left". */
export function renditionLabel(progress: number | undefined, etaSec: number | undefined): string {
  if (!progress || progress <= 0) return 'Preparing optimised version'
  const eta = formatEta(etaSec)
  return `Optimising ${Math.min(100, Math.round(progress))}%${eta ? ` · ${eta} left` : ''}`
}