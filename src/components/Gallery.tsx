'use client'
import { usePublicSettings } from '@/context/PublicSettingsContext'

const DEFAULTS: string[] = [
  'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=600',
  'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=600',
  'https://images.unsplash.com/photo-1552566626-52f8b828add9?w=600',
  'https://images.unsplash.com/photo-1559339352-11d035aa65de?w=600',
]

export default function Gallery() {
  const settings = usePublicSettings()
  const configuredImages = settings.gallery_images
  const images =
    Array.isArray(configuredImages) && configuredImages.length > 0
      ? (configuredImages as string[])
      : DEFAULTS

  return (
    <section className="py-20 bg-stone-50">
      <div className="max-w-6xl mx-auto px-4">
        <h2 className="text-3xl font-bold text-stone-900 text-center mb-10">Galerie</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {images.map((src, i) => (
            <img key={i} src={src} alt={`Plat ${i + 1}`} className="rounded-xl aspect-square object-cover" />
          ))}
        </div>
      </div>
    </section>
  )
}
