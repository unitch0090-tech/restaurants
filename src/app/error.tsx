'use client'

import { useEffect } from 'react'
import Link from 'next/link'

export default function AppError({
  error,
  retry,
}: {
  error: Error & { digest?: string }
  retry: () => void
}) {
  useEffect(() => {
    console.error('Erreur d’affichage de la page', error)
  }, [error])

  return (
    <main className="flex min-h-[70vh] items-center justify-center bg-stone-50 px-4 py-12">
      <section className="w-full max-w-md rounded-2xl border border-stone-100 bg-white p-7 text-center shadow-sm">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-amber-50 text-2xl" aria-hidden="true">
          !
        </div>
        <h1 className="text-xl font-bold text-stone-900">Cette page n’a pas pu s’afficher</h1>
        <p className="mt-2 text-sm leading-6 text-stone-600">
          Un problème temporaire est survenu. Réessayez ou revenez à l’accueil.
        </p>
        {error.digest && <p className="mt-3 text-xs text-stone-400">Référence : {error.digest}</p>}
        <div className="mt-6 flex flex-col gap-2 sm:flex-row">
          <button
            type="button"
            onClick={retry}
            className="flex-1 rounded-full bg-amber-600 px-5 py-3 text-sm font-semibold text-white hover:bg-amber-700"
          >
            Réessayer
          </button>
          <Link
            href="/"
            className="flex-1 rounded-full border border-stone-200 px-5 py-3 text-sm font-semibold text-stone-700 hover:bg-stone-50"
          >
            Retour à l’accueil
          </Link>
        </div>
      </section>
    </main>
  )
}
