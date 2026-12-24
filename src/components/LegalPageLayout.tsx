import Link from 'next/link'
import type { ReactNode } from 'react'

export default function LegalPageLayout({
  title,
  intro,
  children,
}: {
  title: string
  intro: string
  children: ReactNode
}) {
  return (
    <main className="min-h-screen bg-stone-50 px-4 py-10 sm:py-14">
      <article className="mx-auto max-w-3xl rounded-2xl border border-stone-100 bg-white p-6 shadow-sm sm:p-10">
        <Link href="/" className="text-sm font-semibold text-amber-700 hover:underline">
          ← Accueil
        </Link>
        <h1 className="mt-6 text-3xl font-bold text-stone-900">{title}</h1>
        <p className="mt-3 text-sm leading-6 text-stone-600">{intro}</p>
        <div className="mt-8 space-y-7 text-sm leading-7 text-stone-700 [&_h2]:mb-2 [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:text-stone-900 [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-5">
          {children}
        </div>
        <p className="mt-10 border-t border-stone-100 pt-4 text-xs text-stone-400">
          Dernière mise à jour : 24 décembre 2026
        </p>
      </article>
    </main>
  )
}
