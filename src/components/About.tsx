'use client'
import { useEffect, useState } from 'react'

type Settings = {
  about_title: string
  about_text: string
  about_image_url: string | null
}

const DEFAULTS: Settings = {
  about_title: 'Notre histoire',
  about_text: 'Depuis 2010, Le Gourmet propose une cuisine authentique préparée avec des produits frais et locaux. Chaque plat est pensé pour ravir vos papilles.',
  about_image_url: null,
}

export default function About() {
  const [s, setS] = useState<Settings>(DEFAULTS)

  useEffect(() => {
    fetch('/api/settings')
      .then((r) => r.json())
      .then((json) => {
        if (json.settings) {
          setS({
            about_title: json.settings.about_title ?? DEFAULTS.about_title,
            about_text: json.settings.about_text ?? DEFAULTS.about_text,
            about_image_url: json.settings.about_image_url ?? null,
          })
        }
      })
      .catch(() => {})
  }, [])

  return (
    <section id="about" className="py-20 bg-white">
      <div className="max-w-5xl mx-auto px-4 grid md:grid-cols-2 gap-8 items-center">
        <div>
          <h2 className="text-3xl font-bold text-stone-900 mb-4">{s.about_title}</h2>
          <p className="text-stone-600 leading-relaxed">{s.about_text}</p>
        </div>
        {s.about_image_url && (
          <img
            src={s.about_image_url}
            alt={s.about_title}
            className="rounded-2xl aspect-square object-cover shadow-lg"
          />
        )}
      </div>
    </section>
  )
}
