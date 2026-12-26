'use client'
import { usePublicSettings } from '@/context/PublicSettingsContext'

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
  const settings = usePublicSettings()
  const s: Settings = {
    about_title: (settings.about_title as string) ?? DEFAULTS.about_title,
    about_text: (settings.about_text as string) ?? DEFAULTS.about_text,
    about_image_url: (settings.about_image_url as string | null) ?? null,
  }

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
