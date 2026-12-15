/**
 * Procurement categories.
 *
 * A notice gets a category only when its text matches one of the keyword rules
 * below. The rules are ordered: the first match wins, so put narrow categories
 * before broad ones. A notice that matches nothing is `Other`; the platform
 * never guesses a category that the text does not support.
 *
 * Titles arrive in many languages from the sources, so the terms include
 * English, French, Spanish and Portuguese words for the same goods and works.
 */

export interface Category {
  code: string
  name: string
  terms: string[]
}

export const CATEGORIES: Category[] = [
  {
    code: 'MED',
    name: 'Medical equipment',
    terms: ['medical', 'surgic', 'hospital', 'clinic', 'diagnostic', 'ultrasound', 'x-ray', 'xray', 'radiology', 'cold chain', 'ambulance', 'sterili', 'pharmac', 'vaccine', 'syringe', 'therapeutic', 'dental', 'patient monitor', 'anaesth', 'anesth', 'medicament', 'medicamento', 'sanitaire'],
  },
  {
    code: 'MOB',
    name: 'Mobility aids',
    terms: ['wheelchair', 'orthop', 'orthotic', 'prosthe', 'calliper', 'caliper', 'mobility aid', 'assistive', 'crutch', 'walking frame', 'hearing aid', 'braille', 'fauteuil roulant'],
  },
  {
    code: 'LAB',
    name: 'Laboratory equipment',
    terms: ['laboratory', 'lab equipment', 'reagent', 'microscope', 'spectrometer', 'test kit', 'testing kit', 'centrifuge', 'incubator', 'laboratoire', 'laboratorio'],
  },
  {
    code: 'ICT',
    name: 'ICT equipment',
    terms: ['computer', 'laptop', 'desktop', 'server', 'router', 'printer', 'scanner', 'hardware', 'tablet', 'workstation', 'data centre', 'data center', 'cybersecurity', 'cyber security', 'software licence', 'software license', 'ict equipment', 'it equipment', 'information technology', 'informatique', 'ordinateur', 'impresora', 'imprimante', 'ict'],
  },
  {
    code: 'DIG',
    name: 'Digital and geospatial services',
    terms: ['gis', 'geospatial', 'digital twin', 'remote sensing', 'spatial data', 'data platform', 'management information system', 'software development', 'web portal', 'mobile application', 'database system', 'digital platform', 'digital learning'],
  },
  {
    code: 'TEL',
    name: 'Telecommunications',
    terms: ['telecommunication', 'telecom', 'fibre optic', 'fiber optic', 'broadband', 'mobile network', 'vsat', 'satellite link', 'network tower'],
  },
  {
    code: 'CON',
    name: 'Construction and works',
    terms: ['construction', 'rehabilitation of', 'civil works', 'road works', 'bridge', 'building works', 'renovation', 'refurbishment', 'drainage', 'retaining wall', 'travaux', 'obra', 'obras', 'demolicion', 'demolition', 'rehabilitacion', 'rehabilitation', 'batiment'],
  },
  {
    code: 'WAT',
    name: 'Water and sanitation',
    terms: ['water supply', 'water treatment', 'borehole', 'watsan', 'sanitation', 'sewerage', 'latrine', 'hand pump', 'water point', 'irrigation', 'forage', 'eau potable', 'approvisionnement en eau', 'agua potable'],
  },
  {
    code: 'ENE',
    name: 'Energy and solar',
    terms: ['solar', 'photovoltaic', 'inverter', 'generator', 'electrification', 'substation', 'transformer', 'wind turbine', 'mini-grid', 'street light', 'electrical installation', 'solaire', 'lampadaire', 'energie', 'energia', 'panneau solaire'],
  },
  {
    code: 'TRA',
    name: 'Vehicles and transport',
    terms: ['vehicle', 'truck', 'motorcycle', 'tyre', 'tire', 'spare part', 'transport service', 'freight', 'logistics', 'fleet', 'boat', 'ferry', 'travel management', 'vehicle hire', 'car hire', 'vehicule', 'vehiculo', 'transporte', 'location de vehicule'],
  },
  {
    code: 'FUR',
    name: 'Furniture and fittings',
    // "cabinet" is left out on purpose: in French it means a firm, not a
    // filing cabinet, and it sent consultancy notices to furniture.
    terms: ['furniture', 'chair', 'table', 'desk', 'shelving', 'mattress', 'seating', 'fittings', 'mobilier', 'mobiliario', 'chaise', 'meuble'],
  },
  {
    code: 'OFF',
    name: 'Office supplies',
    terms: ['stationery', 'toner', 'cartridge', 'office supplies', 'printing paper', 'office equipment', 'fourniture de bureau', 'papeleria', 'suministros de oficina'],
  },
  {
    code: 'PRN',
    name: 'Printing and publishing',
    terms: ['printing', 'publication', 'brochure', 'signage', 'banner', 'book binding', 'branding', 'hoarding', 'impresion', 'impression', 'imprimerie', 'imprenta', 'materiales de impresion'],
  },
  {
    code: 'AGR',
    name: 'Agriculture and food',
    terms: ['agricultur', 'seed ', 'fertiliser', 'fertilizer', 'pesticide', 'livestock', 'poultry', 'animal feed', 'crop ', 'food supply', 'catering', 'food ration', 'compost', 'agriculture', 'agricultura', 'alimentaire', 'alimentos'],
  },
  {
    code: 'FAC',
    name: 'Cleaning and facility management',
    terms: ['cleaning', 'janitorial', 'waste management', 'refuse', 'fumigation', 'pest control', 'laundry', 'facility management', 'maintenance service', 'landscaping', 'gardening', 'nettoyage', 'limpieza', 'gestion des dechets', 'entretien'],
  },
  {
    code: 'SEC',
    name: 'Security and safety',
    terms: ['security service', 'security guard', 'surveillance', 'cctv', 'alarm system', 'fire fighting', 'fire extinguisher', 'safety equipment', 'protective equipment', 'ppe', 'securite', 'seguridad', 'gardiennage'],
  },
  {
    code: 'TEX',
    name: 'Textiles and uniforms',
    terms: ['textile', 'uniform', 'clothing', 'garment', 'footwear', 'fabric', 'curtain', 'bedding', 'textil', 'vetement', 'uniformes'],
  },
  {
    code: 'EDU',
    name: 'Education and training',
    terms: ['education', 'training', 'curriculum', 'textbook', 'school furniture', 'e-learning', 'tuition', 'scholarship', 'learning module', 'formacion', 'formation professionnelle', 'educacion'],
  },
  {
    code: 'HR',
    name: 'Human resources and staffing',
    terms: ['staff augmentation', 'recruitment', 'human resource', 'personnel service', 'temporary staff', 'individual contractor', 'consultant roster'],
  },
  {
    code: 'CONS',
    name: 'Consultancy',
    terms: ['consultanc', 'consultant', 'advisory', 'technical assistance', 'assessment', 'evaluation', 'audit service', 'research study', 'feasibility', 'bureau d etude', 'bureau d\'etude', 'etude', 'estudio', 'consultoria', 'evaluacion'],
  },
  {
    code: 'MEDIA',
    name: 'Media and events',
    terms: ['media campaign', 'communication campaign', 'video production', 'photography', 'radio station', 'television', 'conference', 'event management', 'venue hire', 'campaign design', 'communication strategy'],
  },
  {
    code: 'ENV',
    name: 'Environment and climate',
    terms: ['environment', 'climate', 'conservation', 'forest restoration', 'biodiversity', 'emission', 'adaptation', 'resilience', 'green finance', 'nature reserve', 'ecosystem', 'environnement', 'medio ambiente'],
  },
  {
    code: 'GRANT',
    name: 'Grants and community programmes',
    terms: ['small grant', 'call for proposals', 'cfp', 'csos', 'civil society', 'community project', 'sub-grant', 'subgrant'],
  },
  {
    code: 'IND',
    name: 'Mining and industrial',
    terms: ['mining', 'mine ', 'ore handling', 'conveyor', 'industrial equipment', 'machinery', 'compressor', 'valve', 'workshop equipment', 'drilling rig', 'drilling equipment'],
  },
  {
    code: 'FIN',
    name: 'Insurance and finance',
    terms: ['insurance', 'actuarial', 'banking service', 'financial service', 'microfinance', 'asset valuation', 'assurance', 'seguro', 'seguros'],
  },
  {
    code: 'TRV',
    name: 'Travel and accommodation',
    terms: ['air ticket', 'airfare', 'travel service', 'accommodation', 'hotel service', 'travel agency', 'vol', 'hebergement'],
  },
]

/** Broad terms for a source that accepts only a keyword query. */
export const SEARCH_TERMS = [
  'supply', 'equipment', 'construction', 'vehicle', 'furniture', 'medical', 'software',
  'maintenance', 'training', 'cleaning', 'solar', 'water', 'printing', 'security',
  'agriculture', 'laboratory', 'transport', 'office', 'network', 'sanitation',
]

/** Fold accents so "étude" matches "etude" and "médical" matches "medical". */
function fold(value: string): string {
  return value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()
}

function mentions(text: string, term: string): boolean {
  const needle = fold(term).trim()
  if (!needle) return false
  // A long term is a stem on purpose: "rehabilitat", "agricultur". A short one
  // needs a word edge, or "table" would match "tablettes" and put tablets in
  // the furniture category.
  if (needle.length >= 7) return text.includes(needle)
  const escaped = needle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return new RegExp('(?:^|[^a-z0-9])' + escaped + '(?:s|es)?(?![a-z0-9])').test(text)
}

/** Returns the first category whose terms appear in the text, or null. */
export function classifyCategory(text: string): Category | null {
  const value = fold(String(text || ''))
  return CATEGORIES.find((c) => c.terms.some((t) => mentions(value, fold(t)))) ?? null
}

export interface Classification {
  code: string
  name: string
  /** Higher means the text supports the category more strongly. */
  score: number
}

/**
 * Read a notice and pick the category its words support best.
 *
 * First-match-wins was wrong: "Furniture for UNDP and UN Clinic offices" hit
 * the medical rule through the word "clinic" and lost the furniture it was
 * actually about. The title now carries most of the weight, an early match
 * beats a late one, and the notice body only breaks ties. A place word such as
 * "clinic" therefore cannot outvote the goods the buyer names first.
 */
export function classifyNotice(input: { title?: string | null; text?: string | null }): Classification | null {
  const title = fold(String(input.title ?? ''))
  const body = fold(String(input.text ?? ''))
  if (!title && !body) return null

  let best: Classification | null = null
  for (const category of CATEGORIES) {
    let score = 0
    let earliest = Number.POSITIVE_INFINITY
    let titleHits = 0
    let bodyHits = 0
    for (const term of category.terms) {
      const needle = fold(term)
      if (title && mentions(title, needle)) {
        titleHits += 1
        const at = title.indexOf(needle)
        if (at >= 0 && at < earliest) earliest = at
      }
      if (body && mentions(body, needle)) bodyHits += 1
    }
    if (titleHits) {
      // 6 for a title match, 2 more when it opens the title, 1 per extra term.
      score = 6 + Math.min(4, titleHits - 1) + (earliest <= 12 ? 2 : 0)
    }
    // When the title already names a category, the body may only nudge it.
    // A body word alone may still carry a record whose title says nothing.
    if (bodyHits) score += titleHits ? Math.min(1, bodyHits) : Math.min(2, bodyHits)
    if (score <= 0) continue
    // A tie keeps the category that sits earlier in the taxonomy, which is the
    // narrower one by design.
    if (!best || score > best.score) best = { code: category.code, name: category.name, score }
  }
  return best
}

export function categoryName(code: string | null | undefined): string {
  if (!code) return 'Other'
  return CATEGORIES.find((c) => c.code === code)?.name ?? 'Other'
}

/** Reverse lookup, for storage that keys on the code. Unknown names become OTHER. */
export function categoryCode(name: string | null | undefined): string {
  return CATEGORIES.find((c) => c.name === name)?.code ?? 'OTHER'
}
