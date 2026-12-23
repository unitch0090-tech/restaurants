'use client'
import { useEffect, useState } from 'react'
import { useAuth } from '@/context/AuthContext'
import { createClient } from '@/lib/supabase/client'
import { compressImage } from '@/lib/utils/compressImage'

export default function ProfileClient() {
  const supabase = createClient()
  const { user, profile } = useAuth()
  const [fullName, setFullName] = useState('')
  const [avatarUrl, setAvatarUrl] = useState('')
  const [uploading, setUploading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name ?? '')
    }
  }, [profile])

  useEffect(() => {
    if (user) {
      supabase
        .from('profiles')
        .select('avatar_url')
        .eq('id', user.id)
        .single()
        .then(({ data }) => {
          if (data?.avatar_url) setAvatarUrl(data.avatar_url)
        })
    }
  }, [user, supabase])

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file || !user) return
    setUploading(true)
    setError('')

    // ✅ Compression haute qualité (avatar : 512px max)
    const optimized = await compressImage(file, {
      maxWidth: 512,
      maxHeight: 512,
      quality: 0.9,
      mimeType: 'image/webp',
    })

    const ext = optimized.name.split('.').pop() || 'webp'
    const path = `${user.id}/avatar-${Date.now()}.${ext}`

    const { error: uploadErr } = await supabase.storage
      .from('avatars')
      .upload(path, optimized, { upsert: true, cacheControl: '3600' })

    if (uploadErr) {
      setError(`Erreur upload : ${uploadErr.message}`)
      setUploading(false)
      return
    }

    const { data: urlData } = supabase.storage.from('avatars').getPublicUrl(path)
    setAvatarUrl(urlData.publicUrl)
    setUploading(false)
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    if (!user) return
    setSaving(true)
    setError('')
    setSuccess('')

    const { error: updateErr } = await supabase
      .from('profiles')
      .update({ full_name: fullName.trim() || null, avatar_url: avatarUrl || null })
      .eq('id', user.id)

    setSaving(false)
    if (updateErr) {
      setError(updateErr.message)
    } else {
      setSuccess('Profil mis à jour.')
    }
  }

  if (!profile) {
    return <div className="p-8 text-center text-stone-500">Chargement...</div>
  }

  return (
    <div className="max-w-md mx-auto">
      <h1 className="text-xl font-bold text-gray-900 mb-4">Mon profil</h1>

      {error && <div className="bg-red-50 text-red-600 text-sm p-3 rounded-lg mb-4">{error}</div>}
      {success && <div className="bg-green-50 text-green-700 text-sm p-3 rounded-lg mb-4">{success}</div>}

      <form onSubmit={handleSave} className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 space-y-4">
        {/* Avatar */}
        <div className="flex flex-col items-center">
          {avatarUrl ? (
            <img src={avatarUrl} alt="Avatar" className="w-24 h-24 rounded-full object-cover mb-3" />
          ) : (
            <div className="w-24 h-24 rounded-full bg-stone-100 flex items-center justify-center text-3xl text-stone-500 mb-3">
              {(profile.full_name || profile.email || '?')[0].toUpperCase()}
            </div>
          )}
          <label className="cursor-pointer text-xs text-amber-700 font-semibold hover:underline">
            {uploading ? 'Upload...' : 'Changer la photo'}
            <input type="file" accept="image/*" onChange={handleUpload} className="hidden" disabled={uploading} />
          </label>
        </div>

        {/* Nom */}
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">Nom complet</label>
          <input
            type="text"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-amber-500 outline-none"
          />
        </div>

        {/* Email (lecture seule) */}
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">Email</label>
          <input
            type="email"
            value={profile.email ?? ''}
            disabled
            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm bg-stone-50 text-stone-500"
          />
        </div>

        {/* Rôle (lecture seule) */}
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">Rôle</label>
          <input
            type="text"
            value={profile.role}
            disabled
            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm bg-stone-50 text-stone-500 capitalize"
          />
        </div>

        <button
          type="submit"
          disabled={saving || uploading}
          className="w-full bg-amber-600 text-white py-2.5 rounded-lg font-semibold hover:bg-amber-700 disabled:opacity-60"
        >
          {saving ? 'Enregistrement...' : 'Enregistrer'}
        </button>
      </form>
    </div>
  )
}

