import Link from 'next/link'
import type { ReactNode } from 'react'
import { PageHeader } from '@/components/ui'

export interface Section {
  heading: string
  body: string[]
  list?: string[]
}

export function ProsePage({
  eyebrow,
  title,
  intro,
  sections,
  updated,
  children,
}: {
  eyebrow?: string
  title: string
  intro: string
  sections: Section[]
  updated?: string
  children?: ReactNode
}) {
  return (
    <div className="container-page max-w-3xl py-10">
      <PageHeader eyebrow={eyebrow} title={title} description={intro} />
      {updated && <p className="mb-6 text-[12px] text-ink-400">Last updated: {updated}</p>}
      <div className="space-y-8">
        {sections.map((section) => (
          <section key={section.heading}>
            <h2 className="text-[17px] font-semibold">{section.heading}</h2>
            {section.body.map((paragraph) => (
              <p key={paragraph} className="mt-2 text-[13.5px] leading-relaxed text-ink-700">
                {paragraph}
              </p>
            ))}
            {section.list && (
              <ul className="mt-3 space-y-1.5">
                {section.list.map((item) => (
                  <li key={item} className="flex gap-2 text-[13.5px] leading-relaxed text-ink-700">
                    <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-ink-300" aria-hidden />
                    {item}
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </div>
      {children}
      <div className="mt-10 rounded-xl border border-line bg-white p-4 text-[12.5px] leading-relaxed text-ink-500">
        Questions about this page? <Link href="/contact" className="link">Contact us</Link>.
      </div>
    </div>
  )
}
