import Link from 'next/link'

export default function NotFound() {
  return (
    <main className="flex min-h-[70vh] items-center justify-center bg-stone-50 px-4 py-12">
      <section className="w-full max-w-md rounded-2xl border border-stone-100 bg-white p-7 text-center shadow-sm">
        <p className="text-sm font-bold tracking-[0.2em] text-amber-700">404</p>
        <h1 className="mt-2 text-xl font-bold text-stone-900">Page introuvable</h1>
        <p className="mt-2 text-sm leading-6 text-stone-600">Cette adresse n’existe pas ou n’est plus disponible.</p>
        <Link href="/" className="mt-6 inline-flex rounded-full bg-amber-600 px-6 py-3 text-sm font-semibold text-white hover:bg-amber-700">
          Retour à l’accueil
        </Link>
      </section>
    </main>
  )
}
