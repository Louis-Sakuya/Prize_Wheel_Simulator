/**
 * Assign wheel sector colors so neighbors differ.
 * Prefers unused palette colors; when reuse is required, avoids adjacent (and first/last) matches.
 */
export function assignSectorColors(count: number, palette: string[]): string[] {
  if (count <= 0) return []
  if (palette.length === 0) return Array.from({ length: count }, () => '#888888')

  const result: string[] = []

  for (let i = 0; i < count; i++) {
    const prev = i > 0 ? result[i - 1]! : null
    const wrapBlock = i === count - 1 && count > 2 ? result[0]! : null

    const usage = new Map<string, number>()
    for (const c of result) usage.set(c, (usage.get(c) ?? 0) + 1)

    const unused = palette.filter((c) => !usage.has(c))
    let pool = unused.length > 0 ? unused : [...palette]

    const notAdjacent = pool.filter((c) => c !== prev && c !== wrapBlock)
    if (notAdjacent.length > 0) pool = notAdjacent
    else {
      const notPrev = pool.filter((c) => c !== prev)
      if (notPrev.length > 0) pool = notPrev
    }

    pool.sort((a, b) => (usage.get(a) ?? 0) - (usage.get(b) ?? 0))
    result.push(pool[0]!)
  }

  if (count > 2 && result[0] === result[count - 1]) {
    const prev = result[count - 2]!
    const first = result[0]!
    const usage = new Map<string, number>()
    for (let i = 0; i < count - 1; i++) {
      const c = result[i]!
      usage.set(c, (usage.get(c) ?? 0) + 1)
    }
    const alt = [...palette]
      .filter((c) => c !== prev && c !== first)
      .sort((a, b) => (usage.get(a) ?? 0) - (usage.get(b) ?? 0))
    if (alt[0]) result[count - 1] = alt[0]
  }

  return result
}

/**
 * Same sourceId (logical prize) → same color.
 * Unique sources first get distinct palette colors; slices inherit.
 */
export function assignColorsBySourceId(
  sourceIds: string[],
  palette: string[],
): string[] {
  if (sourceIds.length === 0) return []
  const unique: string[] = []
  for (const id of sourceIds) {
    if (!unique.includes(id)) unique.push(id)
  }
  const uniqueColors = assignSectorColors(unique.length, palette)
  const map = new Map<string, string>()
  unique.forEach((id, i) => {
    map.set(id, uniqueColors[i]!)
  })
  return sourceIds.map((id) => map.get(id) ?? palette[0] ?? '#888888')
}
