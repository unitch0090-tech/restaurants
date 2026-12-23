import Link from 'next/link'

export default function TrackOrderButton({ variant = 'hero' }: { variant?: 'hero' | 'menu' }) {
  const className =
    variant === 'hero'
      ? 'border-2 border-white text-white px-8 py-3 rounded-full font-semibold hover:bg-white/10 transition backdrop-blur-sm text-center'
      : 'text-amber-700 font-bold text-sm hover:underline'

  return (
    <Link href="/mes-commandes" className={className}>
      Mes commandes
    </Link>
  )
}
