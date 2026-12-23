'use client'
import { useEffect, useState } from 'react'
import { useAuth } from '@/context/AuthContext'
import { createClient } from '@/lib/supabase/client'
import { compressImage } from '@/lib/utils/compressImage'

type Settings = {
  hero_title: string
  hero_subtitle: string
  hero_image_url: string | null
  about_title: string
  about_text: string
  about_image_url: string | null
  contact_email: string
  contact_phone: string
  contact_address: string
  footer_text: string
  facebook_url: string | null
  instagram_url: string | null
  gallery_images: string[]
  logo_url: string | null
  restaurant_name: string
}

const DEFAULTS: Settings = {
  hero_title: 'Saveurs authentiques, livrées chez vous',
  hero_subtitle: 'Découvrez notre menu, commandez en ligne ou réservez votre table.',
  hero_image_url: null,
  about_title: 'Notre histoire',
  about_text: '',
  about_image_url: null,
  contact_email: 'contact@legourmet.fr',
  contact_phone: '',
  contact_address: '',
  footer_text: '',
  facebook_url: null,
  instagram_url: null,
  gallery_images: [],
  logo_url: null,
  restaurant_name: 'Le Gourmet',
}

export default function SettingsClient() {
  const { profile } = useAuth()
  const supabase = createClient()
  const [form, setForm] = useState<Settings>(DEFAULTS)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const isAdmin = profile?.role === 'admin'

  useEffect(() => {
    if (!isAdmin) return
    fetch('/api/settings', { cache: 'no-store' })
      .then((r) => r.json())
      .then((json) => {
        if (json.settings) {
          setForm({ ...DEFAULTS, ...json.settings, gallery_images: Array.isArray(json.settings.gallery_images) ? json.settings.gallery_images : [] })
        }
        setLoading(false)
      })
      .catch(() => setLoading(false))
  }, [isAdmin])

  async function handleUpload(
    e: React.ChangeEvent<HTMLInputElement>,
    field: 'hero_image_url' | 'about_image_url' | 'logo_url' | 'logo_url'
  ) {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(field)
    setError('')

    const optimized = await compressImage(file, {
      maxWidth: 1920,
      maxHeight: 1080,
      quality: 0.9,
      mimeType: 'image/webp',
    })

    const ext = optimized.name.split('.').pop() || 'webp'
    const fileName = `${field}-${Date.now()}.${ext}`

    const { error: uploadErr } = await supabase.storage
      .from('site-images')
      .upload(fileName, optimized, { upsert: true, cacheControl: '3600' })

    if (uploadErr) {
      setError(`Erreur upload : ${uploadErr.message}`)
      setUploading(null)
      return
    }

    const { data: urlData } = supabase.storage.from('site-images').getPublicUrl(fileName)
    setForm((prev) => ({ ...prev, [field]: urlData.publicUrl }))
    setUploading(null)
  }

  async function handleGalleryUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files
    if (!files || files.length === 0) return
    setUploading('gallery')
    setError('')

    const newUrls: string[] = []
    for (const file of Array.from(files)) {
      const optimized = await compressImage(file, {
        maxWidth: 800,
        maxHeight: 800,
        quality: 0.9,
        mimeType: 'image/webp',
      })

      const ext = optimized.name.split('.').pop() || 'webp'
      const fileName = `gallery-${Date.now()}-${Math.random().toString(36).slice(2, 6)}.${ext}`

      const { error: uploadErr } = await supabase.storage
        .from('site-images')
        .upload(fileName, optimized, { upsert: true, cacheControl: '3600' })

      if (uploadErr) {
        setError(`Erreur upload : ${uploadErr.message}`)
        continue
      }

      const { data: urlData } = supabase.storage.from('site-images').getPublicUrl(fileName)
      newUrls.push(urlData.publicUrl)
    }

    setForm((prev) => ({ ...prev, gallery_images: [...prev.gallery_images, ...newUrls] }))
    setUploading(null)
  }

  function removeGalleryImage(url: string) {
    setForm((prev) => ({
      ...prev,
      gallery_images: prev.gallery_images.filter((u) => u !== url),
    }))
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    setError('')
    setSuccess('')

    const res = await fetch('/api/settings/update', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    })
    const json = await res.json()
    setSaving(false)
    if (!res.ok) {
      setError(json.error ?? 'Erreur enregistrement')
    } else {
      setSuccess('Paramètres enregistrés.')
    }
  }

  if (!isAdmin) {
    return (
      <div className="p-8 text-center text-red-600">
        Accès réservé aux administrateurs.
      </div>
    )
  }

  if (loading) {
    return <p className="text-center text-stone-500 py-12">Chargement...</p>
  }

  return (
    <div className="pb-10 max-w-3xl">
      <h1 className="text-xl font-bold text-gray-900 mb-1">Paramètres du site</h1>
      <p className="text-xs text-gray-500 mb-6">
        Modifiez les textes, photos et informations de contact de la page d&apos;accueil.
      </p>

      {error && <div className="bg-red-50 text-red-600 text-sm p-3 rounded-lg mb-4">{error}</div>}
      {success && <div className="bg-green-50 text-green-700 text-sm p-3 rounded-lg mb-4">{success}</div>}

      <form onSubmit={handleSave} className="space-y-6">
                {/* IDENTITÉ */}
        <section className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
          <h2 className="font-semibold text-gray-900 mb-4">Identité du restaurant</h2>
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Nom du restaurant</label>
              <input
                type="text"
                value={form.restaurant_name}
                onChange={(e) => setForm({ ...form, restaurant_name: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-amber-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Logo</label>
              {form.logo_url && (
                <img src={form.logo_url} alt="Logo" className="w-24 h-24 object-contain rounded-lg mb-2 bg-stone-50 p-2" />
              )}
              <input
                type="file"
                accept="image/*"
                onChange={(e) => handleUpload(e, 'logo_url')}
                disabled={uploading === 'logo_url'}
                className="block w-full text-xs text-gray-600 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-amber-600 file:text-white hover:file:bg-amber-700"
              />
              {uploading === 'logo_url' && (
                <p className="text-[11px] text-amber-600 mt-1">Upload...</p>
              )}
            </div>
          </div>
        </section>
{/* HERO */}
        <section className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
          <h2 className="font-semibold text-gray-900 mb-4">Section Hero</h2>
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Titre</label>
              <input
                type="text"
                value={form.hero_title}
                onChange={(e) => setForm({ ...form, hero_title: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-amber-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Sous-titre</label>
              <textarea
                value={form.hero_subtitle}
                onChange={(e) => setForm({ ...form, hero_subtitle: e.target.value })}
                rows={2}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-amber-500 outline-none resize-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Image de fond</label>
              {form.hero_image_url && (
                <img
                  src={form.hero_image_url}
                  alt="Hero"
                  className="w-full h-40 object-cover rounded-lg mb-2"
                />
              )}
              <input
                type="file"
                accept="image/*"
                onChange={(e) => handleUpload(e, 'hero_image_url')}
                disabled={uploading === 'hero_image_url'}
                className="block w-full text-xs text-gray-600 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-amber-600 file:text-white hover:file:bg-amber-700"
              />
              {uploading === 'hero_image_url' && (
                <p className="text-[11px] text-amber-600 mt-1">Upload...</p>
              )}
            </div>
          </div>
        </section>

        {/* ABOUT */}
        <section className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
          <h2 className="font-semibold text-gray-900 mb-4">Section À propos</h2>
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Titre</label>
              <input
                type="text"
                value={form.about_title}
                onChange={(e) => setForm({ ...form, about_title: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-amber-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Texte</label>
              <textarea
                value={form.about_text}
                onChange={(e) => setForm({ ...form, about_text: e.target.value })}
                rows={4}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-amber-500 outline-none resize-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Image</label>
              {form.about_image_url && (
                <img
                  src={form.about_image_url}
                  alt="About"
                  className="w-full h-40 object-cover rounded-lg mb-2"
                />
              )}
              <input
                type="file"
                accept="image/*"
                onChange={(e) => handleUpload(e, 'about_image_url')}
                disabled={uploading === 'about_image_url'}
                className="block w-full text-xs text-gray-600 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-amber-600 file:text-white hover:file:bg-amber-700"
              />
              {uploading === 'about_image_url' && (
                <p className="text-[11px] text-amber-600 mt-1">Upload...</p>
              )}
            </div>
          </div>
        </section>

        {/* GALERIE */}
        <section className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
          <h2 className="font-semibold text-gray-900 mb-4">Galerie</h2>
          <div className="space-y-3">
            {form.gallery_images.length > 0 && (
              <div className="grid grid-cols-3 gap-2">
                {form.gallery_images.map((url, i) => (
                  <div key={i} className="relative group">
                    <img
                      src={url}
                      alt={`Galerie ${i + 1}`}
                      className="w-full h-24 object-cover rounded-lg"
                    />
                    <button
                      type="button"
                      onClick={() => removeGalleryImage(url)}
                      className="absolute top-1 right-1 bg-red-500 text-white w-5 h-5 rounded-full text-xs flex items-center justify-center"
                      aria-label="Supprimer"
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
            )}
            <input
              type="file"
              accept="image/*"
              multiple
              onChange={handleGalleryUpload}
              disabled={uploading === 'gallery'}
              className="block w-full text-xs text-gray-600 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-amber-600 file:text-white hover:file:bg-amber-700"
            />
            {uploading === 'gallery' && (
              <p className="text-[11px] text-amber-600 mt-1">Upload...</p>
            )}
          </div>
        </section>

        {/* CONTACT */}
        <section className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
          <h2 className="font-semibold text-gray-900 mb-4">Contact</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Email</label>
              <input
                type="email"
                value={form.contact_email}
                onChange={(e) => setForm({ ...form, contact_email: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-amber-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Téléphone</label>
              <input
                type="tel"
                value={form.contact_phone}
                onChange={(e) => setForm({ ...form, contact_phone: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-amber-500 outline-none"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-gray-700 mb-1">Adresse</label>
              <input
                type="text"
                value={form.contact_address}
                onChange={(e) => setForm({ ...form, contact_address: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-amber-500 outline-none"
              />
            </div>
          </div>
        </section>

        {/* FOOTER & RÉSEAUX */}
        <section className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
          <h2 className="font-semibold text-gray-900 mb-4">Pied de page & réseaux</h2>
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Texte du footer</label>
              <input
                type="text"
                value={form.footer_text}
                onChange={(e) => setForm({ ...form, footer_text: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-amber-500 outline-none"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Facebook</label>
                <input
                  type="url"
                  value={form.facebook_url ?? ''}
                  onChange={(e) => setForm({ ...form, facebook_url: e.target.value || null })}
                  placeholder="https://facebook.com/..."
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-amber-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Instagram</label>
                <input
                  type="url"
                  value={form.instagram_url ?? ''}
                  onChange={(e) => setForm({ ...form, instagram_url: e.target.value || null })}
                  placeholder="https://instagram.com/..."
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-amber-500 outline-none"
                />
              </div>
            </div>
          </div>
        </section>

        <button
          type="submit"
          disabled={saving || uploading !== null}
          className="w-full bg-amber-600 text-white py-3 rounded-lg font-semibold hover:bg-amber-700 disabled:opacity-60"
        >
          {saving ? 'Enregistrement...' : 'Enregistrer les paramètres'}
        </button>
      </form>
    </div>
  )
}






