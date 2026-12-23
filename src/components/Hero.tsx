'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import TrackOrderButton from './TrackOrderButton'

type Settings = {
  hero_title: string
  hero_subtitle: string
  hero_image_url: string | null
}

const DEFAULTS: Settings = {
  hero_title: 'Saveurs authentiques, livrées chez vous',
  hero_subtitle: 'Découvrez notre menu, commandez en ligne ou réservez votre table.',
  hero_image_url: null,
}

export default function Hero() {
  const [s, setS] = useState<Settings>(DEFAULTS)

  useEffect(() => {
    fetch('/api/settings', { cache: 'no-store' })
      .then((r) => r.json())
      .then((json) => {
        if (json.settings) {
          setS({
            hero_title: json.settings.hero_title ?? DEFAULTS.hero_title,
            hero_subtitle: json.settings.hero_subtitle ?? DEFAULTS.hero_subtitle,
            hero_image_url: json.settings.hero_image_url ?? null,
          })
        }
      })
      .catch(() => {})
  }, [])

  return (
    <section className="relative h-[90vh] flex items-center justify-center overflow-hidden pt-16">
      {/* Image de fond */}
      <div
        className="absolute inset-0 bg-cover bg-center bg-no-repeat"
        style={{
          backgroundImage: s.hero_image_url
            ? `url('${s.hero_image_url}')`
            : "url('https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=1920&q=80')",
        }}
      />
      {/* Overlay sombre pour la lisibilité */}
      <div className="absolute inset-0 bg-black/50" />

      {/* Contenu */}
      <div className="relative z-10 text-center px-4 max-w-3xl">
        <h1 className="text-4xl md:text-6xl font-bold text-white mb-4 drop-shadow-lg">
          {s.hero_title}
        </h1>
        <p className="text-lg text-stone-100 mb-8 drop-shadow">
          {s.hero_subtitle}
        </p>
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Link
            href="/menu"
            className="bg-amber-600 text-white px-8 py-3 rounded-full font-semibold hover:bg-amber-700 transition shadow-lg"
          >
            Voir le menu
          </Link>
          <Link
            href="/reservation"
            className="border-2 border-white text-white px-8 py-3 rounded-full font-semibold hover:bg-white/10 transition backdrop-blur-sm"
          >
            Réserver une table
          </Link>
          <TrackOrderButton variant="hero" />
        </div>
      </div>
    </section>
  )
}

