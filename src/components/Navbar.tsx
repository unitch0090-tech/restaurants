'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import TrackOrderButton from './TrackOrderButton'

type Settings = {
  restaurant_name: string
  logo_url: string | null
}

const DEFAULTS: Settings = {
  restaurant_name: 'Le Gourmet',
  logo_url: null,
}

export default function Navbar() {
  const [s, setS] = useState<Settings>(DEFAULTS)

  useEffect(() => {
    fetch('/api/settings', { cache: 'no-store' })
      .then((r) => r.json())
      .then((json) => {
        if (json.settings) {
          setS({
            restaurant_name: json.settings.restaurant_name ?? DEFAULTS.restaurant_name,
            logo_url: json.settings.logo_url ?? null,
          })
        }
      })
      .catch(() => {})
  }, [])

  return (
    <nav className="fixed top-0 inset-x-0 z-50 bg-white/90 backdrop-blur-md border-b">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2 font-bold text-amber-700 text-xl">
          {s.logo_url ? (
            <img src={s.logo_url} alt={s.restaurant_name} className="w-8 h-8 object-contain" />
          ) : (
            <span>🍽️</span>
          )}
          <span>{s.restaurant_name}</span>
        </Link>
        <div className="hidden md:flex gap-6 text-sm font-medium">
          <Link href="/menu" className="hover:text-amber-700">Menu</Link>
          <Link href="/reservation" className="hover:text-amber-700">Réserver</Link>
          <Link href="/mes-commandes" className="hover:text-amber-700">Mes commandes</Link>
        </div>
        <div className="flex items-center gap-3"><TrackOrderButton variant="menu" /><Link href="/menu" className="bg-amber-600 text-white px-4 py-2 rounded-full text-sm font-semibold hover:bg-amber-700">Commander</Link></div>
      </div>
    </nav>
  )
}



