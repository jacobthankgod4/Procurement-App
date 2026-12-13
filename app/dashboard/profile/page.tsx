import { Callout, Card, PageHeader, Stat } from '@/components/ui'
import { load } from '@/lib/data/store'
import { updateProfileAction } from '../actions'
import { COUNTRY_ZONES } from '@/lib/domain/deadline'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Business profile' }

const COUNTRY_OPTIONS = Object.keys(COUNTRY_ZONES)
  .sort()
  .map((code) => [code, new Intl.DisplayNames(['en'], { type: 'region' }).of(code) ?? code] as const)

export default async function ProfilePage({ searchParams }: { searchParams: Promise<{ saved?: string; error?: string }> }) {
  const params = await searchParams
  const { organisation } = load()

  return (
    <>
      <PageHeader
        title="Business profile"
        description="This profile powers matching, eligibility questions and alert relevance. Only what you enter is used."
      />

      {params.saved && <div className="mb-4"><Callout tone="ok">Profile saved.</Callout></div>}
      {params.error && <div className="mb-4"><Callout tone="bad">{params.error}</Callout></div>}

      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        <Stat label="Profile complete" value={`${organisation.profileComplete}%`} tone="brand" />
        <Stat label="Categories" value={organisation.categories.length} />
        <Stat label="Documents" value={0} hint="Private upload needs Supabase storage" tone="warn" />
      </div>

      <Card className="p-5">
        <form action={updateProfileAction} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="name" className="label">Company name</label>
              <input id="name" name="name" defaultValue={organisation.name} required className="input" />
            </div>
            <div>
              <label htmlFor="country" className="label">Country</label>
              <select id="country" name="country" defaultValue={organisation.country} className="input">
                {COUNTRY_OPTIONS.map(([code, name]) => (
                  <option key={code} value={code}>
                    {name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="categories" className="label">Categories (comma separated)</label>
            <input id="categories" name="categories" defaultValue={organisation.categories.join(', ')} className="input" />
            <p className="field-hint">Example: medical_equipment, ict_equipment, facility_management</p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="products" className="label">Products</label>
              <input id="products" name="products" defaultValue={organisation.products.join(', ')} className="input" />
            </div>
            <div>
              <label htmlFor="services" className="label">Services</label>
              <input id="services" name="services" defaultValue={organisation.services.join(', ')} className="input" />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="coverage" className="label">Where you deliver</label>
              <input id="coverage" name="coverage" defaultValue={organisation.coverage.join(', ')} className="input" />
            </div>
            <div>
              <label htmlFor="years" className="label">Years operating</label>
              <input id="years" name="years" type="number" min={0} defaultValue={organisation.yearsOperating ?? ''} className="input" />
            </div>
          </div>

          <div>
            <label htmlFor="certifications" className="label">Certifications you hold</label>
            <input id="certifications" name="certifications" defaultValue={organisation.certifications.join(', ')} className="input" />
            <p className="field-hint">Only list certificates you can produce. We do not verify them here.</p>
          </div>

          <Callout tone="info" title="Documents stay private">
            Company documents are private by default and never appear on a public page. Upload requires Supabase
            storage; until it is configured the upload control is not shown.
          </Callout>

          <button type="submit" className="btn-primary">Save profile</button>
        </form>
      </Card>
    </>
  )
}
