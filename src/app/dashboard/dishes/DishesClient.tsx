'use client'
import { useEffect, useState } from 'react'
import { useAuth } from '@/context/AuthContext'
import { createClient } from '@/lib/supabase/client'
import { formatPrice } from '@/lib/utils/formatPrice'
import { compressImage } from '@/lib/utils/compressImage'

type Variant = { name: string; price: number }

type Dish = {
  id?: number
  name: string
  description: string
  price: number
  category: string
  images: string[]
  variants: Variant[] | null
  is_active?: boolean
}

const EMPTY_DISH: Dish = {
  name: '',
  description: '',
  price: 0,
  category: 'Plats',
  images: [],
  variants: null,
  is_active: true,
}

type ConfirmAction = {
  type: 'toggle' | 'delete'
  dish: Dish
}

export default function DishesClient() {
  const supabase = createClient()
  const { profile } = useAuth()
  const [dishes, setDishes] = useState<Dish[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Dish | null>(null)
  const [form, setForm] = useState<Dish>(EMPTY_DISH)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [uploadedImages, setUploadedImages] = useState<string[]>([])
  const [confirmAction, setConfirmAction] = useState<ConfirmAction | null>(null)
  const [confirmLoading, setConfirmLoading] = useState(false)

  const isAdmin = profile?.role === 'admin'
  const categories = ['Entrées', 'Plats', 'Desserts', 'Boissons', 'Autres']

  useEffect(() => { fetchDishes() }, [])

  async function fetchDishes() {
    setLoading(true)
    const { data, error } = await supabase.from('dishes').select('*').order('id', { ascending: true })
    if (error) console.error(error)
    else setDishes((data ?? []) as Dish[])
    setLoading(false)
  }

  function openCreate() {
    setEditing(null)
    setForm(EMPTY_DISH)
    setUploadedImages([])
    setError('')
    setModalOpen(true)
  }

  function openEdit(dish: Dish) {
    setEditing(dish)
    setForm({ ...dish, variants: dish.variants ?? [], is_active: dish.is_active ?? true })
    setUploadedImages(dish.images ?? [])
    setError('')
    setModalOpen(true)
  }

  async function handleUpload(files: FileList | null) {
    if (!files || files.length === 0) return
    setUploading(true)
    setError('')
    const newUrls: string[] = []

    for (const file of Array.from(files)) {
      // ✅ Compression haute qualité avant upload
      const optimized = await compressImage(file, {
        maxWidth: 2000,
        maxHeight: 2000,
        quality: 0.9,
        mimeType: 'image/webp',
      })

      const ext = optimized.name.split('.').pop() || 'webp'
      const fileName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`
      const { error: uploadError } = await supabase.storage.from('dish-images').upload(fileName, optimized, { cacheControl: '3600', upsert: false })
      if (uploadError) { setError(`Erreur upload : ${uploadError.message}`); setUploading(false); return }
      const { data: publicUrlData } = supabase.storage.from('dish-images').getPublicUrl(fileName)
      if (publicUrlData.publicUrl) newUrls.push(publicUrlData.publicUrl)
    }

    setUploadedImages((prev) => [...prev, ...newUrls])
    setUploading(false)
  }

  function removeImage(url: string) {
    setUploadedImages((prev) => prev.filter((u) => u !== url))
  }

  async function handleSave() {
    if (!isAdmin) return
    setError('')
    if (!form.name.trim()) { setError('Le nom est obligatoire.'); return }
    if (form.price <= 0) { setError('Le prix doit être supérieur à 0.'); return }

    const payload = {
      name: form.name.trim(),
      description: form.description.trim(),
      price: Number(form.price),
      category: form.category,
      images: uploadedImages.filter((u) => u.startsWith('http')),
      variants: form.variants && form.variants.length > 0
        ? form.variants.map((v) => ({ name: v.name.trim(), price: Number(v.price) }))
        : null,
      is_active: form.is_active ?? true,
    }

    setSaving(true)
    const result = editing && editing.id
      ? await supabase.from('dishes').update(payload).eq('id', editing.id)
      : await supabase.from('dishes').insert(payload)

    if (result.error) { setError(result.error.message); setSaving(false); return }
    setSaving(false)
    setModalOpen(false)
    await fetchDishes()
  }

  async function confirmToggle() {
    if (!confirmAction || confirmAction.type !== 'toggle') return
    const dish = confirmAction.dish
    const next = !(dish.is_active ?? true)
    setConfirmLoading(true)
    const { error } = await supabase.from('dishes').update({ is_active: next }).eq('id', dish.id)
    setConfirmLoading(false)

    if (error) { console.error(error); alert('Erreur mise à jour'); return }
    setDishes((prev) => prev.map((d) => (d.id === dish.id ? { ...d, is_active: next } : d)))
    setConfirmAction(null)
  }

  async function confirmDelete() {
    if (!confirmAction || confirmAction.type !== 'delete') return
    const dish = confirmAction.dish
    setConfirmLoading(true)
    const { error } = await supabase.from('dishes').delete().eq('id', dish.id)
    setConfirmLoading(false)

    if (error) { console.error(error); alert('Erreur suppression'); return }
    setDishes((prev) => prev.filter((d) => d.id !== dish.id))
    setConfirmAction(null)
  }

  const filtered = dishes.filter((d) => {
    const q = search.toLowerCase()
    return q === '' || d.name.toLowerCase().includes(q) || d.category.toLowerCase().includes(q) || d.description.toLowerCase().includes(q)
  })

  return (
    <div className="pb-10">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-xl font-bold text-gray-900">Gestion des plats</h1>
        {isAdmin && (
          <button onClick={openCreate} className="bg-amber-600 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-amber-700 transition">+ Nouveau plat</button>
        )}
      </div>

      {!isAdmin && (
        <div className="bg-yellow-50 text-yellow-700 text-sm rounded-lg p-3 mb-4">Seuls les administrateurs peuvent modifier les plats.</div>
      )}

      <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Rechercher un plat..." className="w-full px-4 py-2.5 border border-gray-300 rounded-xl text-sm focus:ring-2 focus:ring-amber-500 focus:border-transparent outline-none mb-4" />

      {loading ? (
        <p className="text-center text-gray-500 py-12">Chargement...</p>
      ) : filtered.length === 0 ? (
        <p className="text-center text-gray-500 py-12">Aucun plat.</p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((dish) => (
            <div key={dish.id} className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden flex flex-col">
              {dish.images && dish.images.length > 0 ? (
                <img src={dish.images[0]} alt={dish.name} className="w-full h-36 object-cover" />
              ) : (
                <div className="w-full h-36 bg-stone-100 flex items-center justify-center text-3xl">🍽️</div>
              )}

              <div className="p-4 flex flex-col flex-1">
                <div className="flex justify-between items-start mb-1">
                  <h3 className="font-bold text-gray-900 text-sm">{dish.name}</h3>
                  <span className="text-amber-600 font-bold text-sm">{formatPrice(dish.price)}</span>
                </div>
                <p className="text-xs text-gray-500 mb-1">{dish.description}</p>
                <p className="text-[10px] text-gray-400 mb-3">
                  {dish.category}{dish.variants && dish.variants.length > 0 ? ` · ${dish.variants.length} variante(s)` : ''}
                  {dish.is_active === false ? ' · Inactif' : ''}
                </p>

                {isAdmin && (
                  <div className="flex gap-2 mt-auto">
                    <button onClick={() => openEdit(dish)} className="flex-1 border border-gray-300 text-gray-700 py-1.5 rounded-lg text-xs font-semibold hover:bg-stone-50 transition">Modifier</button>
                    <button onClick={() => setConfirmAction({ type: 'toggle', dish })} className={`flex-1 py-1.5 rounded-lg text-xs font-semibold transition ${dish.is_active === false ? 'bg-green-50 text-green-700 hover:bg-green-100' : 'bg-yellow-50 text-yellow-700 hover:bg-yellow-100'}`}>
                      {dish.is_active === false ? 'Activer' : 'Désactiver'}
                    </button>
                    <button onClick={() => setConfirmAction({ type: 'delete', dish })} className="flex-1 bg-red-50 text-red-600 py-1.5 rounded-lg text-xs font-semibold hover:bg-red-100 transition">Supprimer</button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
          <div className="absolute inset-0 bg-black/60" onClick={() => setModalOpen(false)} />
          <div className="relative bg-white w-full sm:max-w-lg sm:rounded-2xl rounded-t-2xl max-h-[92vh] flex flex-col shadow-xl">
            <div className="flex items-center justify-between px-4 py-3 border-b shrink-0">
              <h2 className="font-bold text-gray-900 text-base">{editing ? 'Modifier le plat' : 'Nouveau plat'}</h2>
              <button onClick={() => setModalOpen(false)} className="text-gray-500 hover:text-gray-800 text-2xl leading-none" aria-label="Fermer">×</button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3 min-h-0">
              {error && <div className="bg-red-50 text-red-600 text-xs p-2.5 rounded-lg">{error}</div>}

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Nom *</label>
                <input type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-amber-500 outline-none" />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Description</label>
                <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={2} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-amber-500 outline-none resize-none" />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Prix (F CFA) *</label>
                  <input type="number" value={form.price} onChange={(e) => setForm({ ...form, price: Number(e.target.value) })} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-amber-500 outline-none" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Catégorie</label>
                  <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-amber-500 outline-none bg-white">
                    {categories.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
              </div>

              <div className="bg-stone-50 rounded-xl p-3">
                <label className="block text-xs font-medium text-gray-700 mb-2">Images</label>
                <input type="file" accept="image/*" multiple onChange={(e) => handleUpload(e.target.files)} disabled={uploading} className="block w-full text-xs text-gray-600 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-amber-600 file:text-white hover:file:bg-amber-700" />
                {uploading && <p className="text-[11px] text-amber-600 mt-1">Upload en cours...</p>}
                {uploadedImages.length > 0 && (
                  <div className="mt-3 grid grid-cols-3 gap-2">
                    {uploadedImages.map((url) => (
                      <div key={url} className="relative group">
                        <img src={url} alt="Aperçu" className="w-full h-20 object-cover rounded-lg" />
                        <button type="button" onClick={() => removeImage(url)} className="absolute top-1 right-1 bg-red-500 text-white w-5 h-5 rounded-full text-xs flex items-center justify-center opacity-90" aria-label="Supprimer l'image">✕</button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-medium text-gray-700">Variantes</label>
                  <button type="button" onClick={() => setForm({ ...form, variants: [...(form.variants ?? []), { name: '', price: 0 }] })} className="text-xs text-amber-600 hover:text-amber-700 font-medium">+ Ajouter</button>
                </div>
                <div className="space-y-2">
                  {(form.variants ?? []).map((v, i) => (
                    <div key={i} className="flex gap-2 items-center">
                      <input type="text" value={v.name} placeholder="Nom" onChange={(e) => { const next = [...(form.variants ?? [])]; next[i] = { ...next[i], name: e.target.value }; setForm({ ...form, variants: next }) }} className="flex-1 px-2 py-1.5 border border-gray-300 rounded-lg text-xs focus:ring-2 focus:ring-amber-500 outline-none" />
                      <input type="number" value={v.price} placeholder="Prix" onChange={(e) => { const next = [...(form.variants ?? [])]; next[i] = { ...next[i], price: Number(e.target.value) }; setForm({ ...form, variants: next }) }} className="w-24 px-2 py-1.5 border border-gray-300 rounded-lg text-xs focus:ring-2 focus:ring-amber-500 outline-none" />
                      <button type="button" onClick={() => { const next = [...(form.variants ?? [])]; next.splice(i, 1); setForm({ ...form, variants: next }) }} className="text-red-500 text-xs hover:text-red-600">✕</button>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="border-t p-4 flex gap-2 shrink-0">
              <button onClick={handleSave} disabled={saving || uploading} className="flex-1 bg-amber-600 text-white py-2.5 rounded-lg font-semibold hover:bg-amber-700 transition text-sm disabled:opacity-60">{saving ? 'Enregistrement...' : editing ? 'Enregistrer' : 'Créer'}</button>
              <button onClick={() => setModalOpen(false)} className="flex-1 border border-gray-300 text-gray-700 py-2.5 rounded-lg font-semibold hover:bg-stone-50 transition text-sm">Annuler</button>
            </div>
          </div>
        </div>
      )}

      {confirmAction && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
          <div className="absolute inset-0 bg-black/60" onClick={() => setConfirmAction(null)} />
          <div className="relative bg-white w-full max-w-sm rounded-2xl shadow-xl p-6 text-center">
            <div className="text-4xl mb-3">
              {confirmAction.type === 'delete' ? '🗑️' : confirmAction.dish.is_active === false ? '✅' : '⏸️'}
            </div>
            <h2 className="text-lg font-bold text-gray-900 mb-1">
              {confirmAction.type === 'delete'
                ? 'Supprimer ce plat ?'
                : confirmAction.dish.is_active === false
                ? 'Activer ce plat ?'
                : 'Désactiver ce plat ?'}
            </h2>
            <p className="text-sm text-gray-500 mb-4">
              {confirmAction.type === 'delete'
                ? `« ${confirmAction.dish.name} » sera définitivement supprimé.`
                : confirmAction.dish.is_active === false
                ? `« ${confirmAction.dish.name} » sera visible dans le menu public.`
                : `« ${confirmAction.dish.name} » ne sera plus visible dans le menu public.`}
            </p>

            <div className="flex gap-2">
              <button
                onClick={() => setConfirmAction(null)}
                disabled={confirmLoading}
                className="flex-1 border border-gray-300 text-gray-700 py-2.5 rounded-lg font-semibold hover:bg-stone-50 transition text-sm"
              >
                Annuler
              </button>
              <button
                onClick={confirmAction.type === 'delete' ? confirmDelete : confirmToggle}
                disabled={confirmLoading}
                className={`flex-1 text-white py-2.5 rounded-lg font-semibold transition text-sm disabled:opacity-60 ${
                  confirmAction.type === 'delete'
                    ? 'bg-red-600 hover:bg-red-700'
                    : confirmAction.dish.is_active === false
                    ? 'bg-green-600 hover:bg-green-700'
                    : 'bg-amber-600 hover:bg-amber-700'
                }`}
              >
                {confirmLoading
                  ? '...'
                  : confirmAction.type === 'delete'
                  ? 'Supprimer'
                  : confirmAction.dish.is_active === false
                  ? 'Activer'
                  : 'Désactiver'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

