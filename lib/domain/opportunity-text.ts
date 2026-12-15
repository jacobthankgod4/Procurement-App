/**
 * The text a reader sees under the title of an opportunity.
 *
 * Many live notices have no buyer-written summary: the `summary` column holds
 * the title again, or is empty. Repeating the title tells the reader nothing.
 * This picks the first real paragraph of the stored notice text instead, and
 * returns null when the notice has no usable description. A caller must not
 * print the title twice.
 */
export function displayDescription(opportunity: {
  title: string
  summary?: string | null
  noticeText?: string | null
  noticeExcerpt?: string | null
}): string | null {
  const title = normalize(opportunity.title)
  const summary = (opportunity.summary ?? '').trim()
  if (summary && !repeatsTitle(normalize(summary), title)) return summary

  const fromNotice = firstParagraph(opportunity.noticeText)
  if (fromNotice) return fromNotice

  const excerpt = (opportunity.noticeExcerpt ?? '').trim()
  if (excerpt && excerpt.toLowerCase() !== title) return excerpt

  return null
}

function normalize(value: string): string {
  return value.trim().toLowerCase().replace(/[\s.]+$/, '')
}

/** True when the text only says the title again, with no extra detail. */
function repeatsTitle(text: string, title: string): boolean {
  if (text === title) return true
  if (!text.startsWith(title)) return false
  return text.slice(title.length).trim().length < 30
}

/** The first substantial paragraph of a notice, without nav labels or links. */
function firstParagraph(text?: string | null): string | null {
  if (!text) return null
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.replace(/\s+/g, ' ').trim())
    .filter(Boolean)

  const chosen: string[] = []
  for (const line of lines) {
    if (line.length < 120) continue
    if (/^(https?:\/\/|©|copyright)/i.test(line)) continue
    chosen.push(line)
    if (chosen.join(' ').length > 320) break
  }
  if (!chosen.length) return null

  const joined = chosen.join(' ').replace(/\s+/g, ' ')
  return joined.length > 700 ? `${joined.slice(0, 700).replace(/\s+\S*$/, '')}…` : joined
}
