import { Badge, Card, PageHeader } from '@/components/ui'
import { CATALOGUE } from '@/lib/domain/pricing'
import { money } from '@/lib/utils'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Pricing' }

export default async function AdminPricingPage() {
  return (
    <>
      <PageHeader eyebrow="Admin" title="Pricing" description="Approved prices. Changes are audited in price_audit." />
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="table-base min-w-[720px]">
            <thead>
              <tr>
                <th>Product</th>
                <th>ID</th>
                <th>Price</th>
                <th>Currency</th>
                <th>Interval</th>
                <th>Self-serve</th>
                <th>Active</th>
              </tr>
            </thead>
            <tbody>
              {CATALOGUE.map((p) => (
                <tr key={p.id}>
                  <td className="text-[16.5px] font-medium">{p.name}</td>
                  <td className="mono text-[15px]">{p.id}</td>
                  <td className="num text-[16.5px]">{money(p.price, p.currency)}</td>
                  <td className="text-[15.5px]">{p.currency}</td>
                  <td className="text-[15.5px]">{p.interval}</td>
                  <td className="text-[15.5px]">{p.selfServe ? 'Yes' : 'No'}</td>
                  <td className="text-[15.5px]">{p.active ? 'Yes' : 'No'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
      <Card className="mt-4 p-5">
        <h2 className="text-[19px] font-semibold">Approved prices (do not change without authorisation)</h2>
        <ul className="mt-2 space-y-1.5 text-[16.5px] text-ink-500">
          <li>· Notice-tier report: ₦4,900</li>
          <li>· Full research dossier: ₦9,900</li>
          <li>· Five-report bundle: ₦12,999 (5 credits)</li>
          <li>· Pro membership: ₦14,900 per month</li>
        </ul>
        <p className="mt-3 text-[15.5px] text-ink-400">DB-backed editing of service_plans and price_audit is on the build list; prices currently come from lib/domain/pricing.ts.</p>
      </Card>
    </>
  )
}
