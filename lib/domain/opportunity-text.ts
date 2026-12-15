/**
 * What an opportunity is about, in one readable paragraph.
 *
 * The free description is the first thing a supplier reads. It must say what
 * the buyer wants, not repeat the title and not paste the source page with its
 * menus, cookie banners and footer links.
 *
 * Sources, in order of trust:
 *  1. the buyer's own summary, when it says more than the title;
 *  2. the first real paragraph of the stored original notice text;
 *  3. the short verbatim excerpt already stored with the record.
 *
 * The function never invents a fact. When nothing usable is stored it returns
 * null, and the page says so in plain words.
 */

export type DescriptionSource = 'buyer summary' | 'original notice' | 'notice excerpt'

export interface OpportunityDescription {
  text: string
  source: DescriptionSource
}

export interface DescriptionInput {
  title: string
  summary?: string | null
  scope?: string | null
  noticeText?: string | null
  noticeExcerpt?: string | null
}

const MAX_CHARS = 950
const MAX_WORDS = 170
const MIN_LINE = 100

/** Website furniture that appears on source pages and says nothing about the tender. */
const CHROME = [
  /skip to (?:the )?(?:main )?content/i,
  /\bcookie/i,
  /\bprivacy (?:policy|notice|statement)\b/i,
  /\bterms of (?:use|service)\b/i,
  /\ball rights reserved\b/i,
  /\bcopyright\b|^©/i,
  /\b(?:sign|log)\s?in (?:to|here|now)\b|\b(?:sign|log)\s?out\b|\bregister (?:now|here|today)\b/i,
  /\bnewsletter\b|\bsubscribe\b|\bfollow us\b/i,
  /\b(?:share|print|download)\s+(?:this|page)\b/i,
  /\bback to (?:top|results|search)\b/i,
  /\b(?:accessibility|sitemap|site map)\b/i,
  /\bjavascript\b|\benable cookies\b|\bupgrade your browser\b/i,
  /\bfacebook\b|\btwitter\b|\blinkedin\b|\byoutube\b|\binstagram\b|\bwhatsapp\b/i,
  /^(?:home|menu|search|contact us|about us|news|events|careers)\s*$/i,
  /^\s*(?:https?:\/\/|www\.)\S+\s*$/i,
  /\bunsubscribe\b|\bmanage (?:your )?preferences\b/i,
  /\bthis (?:site|website) uses\b/i,
]

/** Lines that label a field instead of describing the work. */
const LABEL_ONLY = /^(?:reference|tender|notice|procurement|project|country|buyer|organisation|organization|deadline|closing date|published|status|type|category|lot \d+|section \d+)[\s:.\-]*$/i

function normalize(value: string): string {
  return value
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()
    .replace(/[\s.:;]+$/, '')
}

/** True when the text only says the title again, with no extra detail. */
export function repeatsTitle(text: string, title: string): boolean {
  const a = normalize(text)
  const b = normalize(title)
  if (!a || !b) return false
  if (a === b) return true
  if (!a.startsWith(b)) return false
  return a.slice(b.length).replace(/^[\s\-–—:.,|]+/, '').length < 30
}

/** Remove a leading repetition of the title from a notice paragraph. */
function stripTitle(text: string, title: string): string {
  const clean = text.trim()
  const head = clean.slice(0, title.length + 20)
  if (!head.toLowerCase().startsWith(title.trim().toLowerCase())) return clean
  return clean.slice(title.trim().length).replace(/^[\s\-–—:.,|]+/, '')
}

function letterRatio(text: string): number {
  const letters = (text.match(/[A-Za-zÀ-ÿ]/g) ?? []).length
  return text.length ? letters / text.length : 0
}

function looksLikeChrome(line: string): boolean {
  return CHROME.some((pattern) => pattern.test(line))
}

/** A sentence-bearing paragraph, not a heading, a table row or a link list. */
function isParagraph(line: string): boolean {
  if (line.length < MIN_LINE) return false
  if (LABEL_ONLY.test(line)) return false
  if (looksLikeChrome(line)) return false
  if (letterRatio(line) < 0.7) return false
  if (/[|<>{}]{2,}/.test(line)) return false
  // A paragraph carries at least one full stop and at least fifteen words.
  if (!/[.!?]/.test(line)) return false
  if ((line.match(/\S+/g) ?? []).length < 15) return false
  return true
}

const GOODS =
  /\b(supply|supplies|delivery|construction|rehabilitat|retrofit|upgrad|renovat|acquisition|provision|purchase|installat|works|equipment|goods|services|furniture|vehicles?|software|medicines?|laborator\w*|drilling|fourniture|travaux|equipement|equipements|acquisition|amenagement|suministro|obras|adquisicion)\b/i
const INVITES = /\b(invites?|seeks?|is seeking|request(?:s|ing)?|calls? for|solicits?|wishes to|intends? to|procure)\b/i
const ADMIN =
  /\b(bidding will be conducted|procurement regulations|disbursement|payment method|proceeds of (?:this|the) loan|will not be accepted|late (?:bids|offers)|shall be (?:conducted|rejected)|submission of (?:bids|offers)|offres devront|delai limite|reglement|sera ecartee)\b/i

/** How much a paragraph tells a supplier about the work, not the paperwork. */
function salience(paragraph: string, index: number): number {
  let score = 0
  const goods = GOODS.test(paragraph)
  const invites = INVITES.test(paragraph)
  if (goods) score += 3
  if (invites) score += 3
  if (goods && invites) score += 2
  // Rules, payment mechanics and closing instructions are evidence, but they
  // do not say what the buyer wants.
  if (ADMIN.test(paragraph)) score -= 5
  score += Math.min(2, paragraph.split(/(?<=[.!?])\s+/).length - 1) * 0.5
  if (index < 3) score += 1
  if (/^(contract (?:id|reference|title)|reference no|lot \d|section \d)/i.test(paragraph)) score -= 2
  // A bullet in a qualification list names a past contract, not this one.
  if (/[;:]\s*$/.test(paragraph)) score -= 3
  if ((paragraph.match(/\//g) ?? []).length > 2) score -= 3
  if (/\b(at least|minimum of|shall have|must have|experience in|is required to)\b/i.test(paragraph)) score -= 3
  return score
}

/**
 * Drop the financing sentence that opens many notices when a later sentence
 * says what the money buys. The financing line is true, but it is not what the
 * supplier needs first.
 */
function quoteOfWork(paragraph: string): string {
  const sentences = paragraph.split(/(?<=[.!?])\s+/).map((s) => s.trim()).filter(Boolean)
  if (sentences.length < 2) return paragraph
  const boilerplate =
    /\b(has|have)\s+(?:received|obtained|secured)\b[^.]{0,80}\b(financing|loan|credit|grant)\b|\bobtained a (?:credit|loan|grant)\b|\ba obtenu (?:un|une)\b|\ba recu\b|\bha (?:obtenido|recibido)\b/i
  const namesGoods = /\b(supply|supplies|construction|rehabilitat|acquisition|provision|purchase|installat|works|equipment|goods|services)\b/i
  let start = 0
  while (start < sentences.length - 1) {
    const line = sentences[start]
    if (boilerplate.test(line) && !namesGoods.test(line)) start += 1
    else break
  }
  return sentences.slice(start).join(' ')
}

function tidy(lines: string[]): string {
  let text = lines.join(' ').replace(/\s+/g, ' ').trim()
  if (text.length > MAX_CHARS) {
    const cut = text.slice(0, MAX_CHARS)
    const end = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('; '), cut.lastIndexOf(', '))
    text = end > MAX_CHARS * 0.6 ? cut.slice(0, end + 1) : cut.replace(/\s+\S*$/, '') + '…'
  }
  const words = text.split(/\s+/)
  if (words.length > MAX_WORDS) {
    text = words.slice(0, MAX_WORDS).join(' ').replace(/[,;:]$/, '') + '…'
  }
  return text
}

/** The first real paragraph of a notice, without the site around it. */
export function noticeParagraph(text: string | null | undefined, title = ''): string | null {
  if (!text) return null
  const seen = new Set<string>()
  const lines = String(text)
    .split(/\r?\n/)
    .map((line) => line.replace(/\s+/g, ' ').trim())
    .filter(Boolean)
    .map((line) => stripTitle(line, title))
    .filter((line) => {
      if (!line) return false
      const key = normalize(line)
      if (seen.has(key)) return false
      seen.add(key)
      return true
    })

  const candidates = lines.filter((line) => {
    if (!isParagraph(line)) return false
    // A line that only restates the title is not a description.
    if (title && repeatsTitle(line, title)) return false
    return true
  })
  if (!candidates.length) return null

  // The best paragraph, not the first one: a list header or a contract number
  // often comes before the sentence that names the goods.
  let best = candidates[0]
  let bestScore = salience(best, 0)
  for (const [index, line] of candidates.slice(0, 10).entries()) {
    const score = salience(line, index + 1)
    if (score > bestScore) {
      best = line
      bestScore = score
    }
  }
  return tidy([quoteOfWork(cleanPrefix(best))])
}

/** Remove labels that sit in front of the sentence the buyer wrote. */
function cleanPrefix(paragraph: string): string {
  return paragraph
    .replace(/^\d+[.)]\s+/, '')
    .replace(/^contract (?:id|reference) no\.?\s*[\w-]+\s*/i, '')
    .replace(/^contract title\s*:\s*/i, '')
    .replace(/^nom du march[eé]\s*:\s*/i, '')
    .trim()
}

export function describeOpportunity(opportunity: DescriptionInput): OpportunityDescription | null {
  const title = String(opportunity.title ?? '')
  const summary = String(opportunity.summary ?? '').trim()
  if (summary.length >= 40 && !repeatsTitle(summary, title)) {
    return { text: summary, source: 'buyer summary' }
  }

  const scope = String(opportunity.scope ?? '').trim()
  if (scope.length >= 60 && !repeatsTitle(scope, title)) {
    return { text: scope, source: 'buyer summary' }
  }

  const fromNotice = noticeParagraph(opportunity.noticeText, title)
  if (fromNotice) return { text: fromNotice, source: 'original notice' }

  const excerpt = String(opportunity.noticeExcerpt ?? '').trim()
  if (excerpt.length >= 80 && !repeatsTitle(excerpt, title)) {
    return { text: excerpt, source: 'notice excerpt' }
  }

  return null
}

/** The description text only, or null. Kept for callers that need one string. */
export function displayDescription(opportunity: DescriptionInput): string | null {
  return describeOpportunity(opportunity)?.text ?? null
}

export const DESCRIPTION_SOURCE_LABEL: Record<DescriptionSource, string> = {
  'buyer summary': 'Summary published by the buyer',
  'original notice': 'Taken from the original notice text',
  'notice excerpt': 'Short extract from the original notice',
}
