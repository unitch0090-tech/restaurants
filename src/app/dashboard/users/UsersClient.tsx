'use client'
import { useEffect, useState } from 'react'
import { useAuth } from '@/context/AuthContext'

type Profile = {
  id: string
  email: string | null
  role: 'admin' | 'staff' | 'cuisine'
  full_name: string | null
  avatar_url: string | null
  is_active: boolean
  created_at: string
}

const ROLE_LABELS: Record<string, string> = {
  admin: 'Administrateur',
  staff: 'Personnel',
  cuisine: 'Cuisine',
}

const ROLE_COLORS: Record<string, string> = {
  admin: 'bg-amber-100 text-amber-700',
  staff: 'bg-blue-100 text-blue-700',
  cuisine: 'bg-green-100 text-green-700',
}

export default function UsersClient() {
  const { profile } = useAuth()
  const [users, setUsers] = useState<Profile[]>([])
  const [loading, setLoading] = useState(true)
  const [formOpen, setFormOpen] = useState(false)
  const [form, setForm] = useState({
    full_name: '',
    email: '',
    password: '',
    role: 'staff' as 'admin' | 'staff' | 'cuisine',
  })
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [saving, setSaving] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState<Profile | null>(null)
  const [confirmToggle, setConfirmToggle] = useState<Profile | null>(null)

  const isAdmin = profile?.role === 'admin'

  async function load() {
    setLoading(true)
    const res = await fetch('/api/admin/list-users')
    const json = await res.json()
    if (res.ok) setUsers(json.users ?? [])
    else setError(json.error ?? 'Erreur chargement')
    setLoading(false)
  }

  useEffect(() => { if (isAdmin) load() }, [isAdmin])

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setSuccess('')
    if (!form.full_name.trim() || !form.email.trim() || !form.password) {
      setError('Tous les champs sont obligatoires.')
      return
    }
    if (form.password.length < 6) {
      setError('Le mot de passe doit contenir au moins 6 caractères.')
      return
    }
    setSaving(true)
    const res = await fetch('/api/admin/create-user', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    })
    const json = await res.json()
    setSaving(false)
    if (!res.ok) {
      setError(json.error ?? 'Erreur création')
      return
    }
    setSuccess(`Utilisateur ${form.email} créé avec succès.`)
    setForm({ full_name: '', email: '', password: '', role: 'staff' })
    setFormOpen(false)
    load()
  }

  async function handleDelete() {
    if (!confirmDelete) return
    const res = await fetch('/api/admin/delete-user', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user_id: confirmDelete.id }),
    })
    const json = await res.json()
    if (!res.ok) {
      alert(json.error ?? 'Erreur suppression')
    } else {
      setUsers((prev) => prev.filter((u) => u.id !== confirmDelete.id))
    }
    setConfirmDelete(null)
  }

  async function handleToggle() {
    if (!confirmToggle) return
    const newState = !confirmToggle.is_active
    const res = await fetch('/api/admin/toggle-user', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user_id: confirmToggle.id, is_active: newState }),
    })
    const json = await res.json()
    if (!res.ok) {
      alert(json.error ?? 'Erreur')
    } else {
      setUsers((prev) =>
        prev.map((u) => (u.id === confirmToggle.id ? { ...u, is_active: newState } : u))
      )
    }
    setConfirmToggle(null)
  }

  if (!isAdmin) {
    return (
      <div className="p-8 text-center text-red-600">
        Accès réservé aux administrateurs.
      </div>
    )
  }

  return (
    <div className="pb-10">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Utilisateurs</h1>
          <p className="text-xs text-gray-500">Gestion du personnel et des rôles</p>
        </div>
        <button
          onClick={() => { setFormOpen(true); setError(''); setSuccess('') }}
          className="bg-amber-600 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-amber-700 transition"
        >
          + Nouvel utilisateur
        </button>
      </div>

      {success && (
        <div className="bg-green-50 text-green-700 text-sm p-3 rounded-lg mb-4">{success}</div>
      )}
      {error && !formOpen && (
        <div className="bg-red-50 text-red-600 text-sm p-3 rounded-lg mb-4">{error}</div>
      )}

      {loading ? (
        <p className="text-center text-gray-500 py-12">Chargement...</p>
      ) : users.length === 0 ? (
        <p className="text-center text-gray-500 py-12">Aucun utilisateur.</p>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {users.map((u) => (
            <div key={u.id} className={`bg-white rounded-2xl shadow-sm border p-4 ${u.is_active ? 'border-gray-100' : 'border-red-200 opacity-75'}`}>
              <div className="flex justify-between items-start mb-2">
                <div className="flex items-center gap-3">
                  {u.avatar_url ? (
                    <img src={u.avatar_url} alt={u.full_name || ''} className="w-10 h-10 rounded-full object-cover" />
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-stone-100 flex items-center justify-center text-stone-500 font-bold">
                      {(u.full_name || u.email || '?')[0].toUpperCase()}
                    </div>
                  )}
                  <div>
                    <p className="font-bold text-gray-900">{u.full_name || 'Sans nom'}</p>
                    <p className="text-xs text-gray-500">{u.email}</p>
                  </div>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <span className={`text-[10px] font-semibold px-2 py-1 rounded-full ${ROLE_COLORS[u.role]}`}>
                    {ROLE_LABELS[u.role]}
                  </span>
                  <span className={`text-[10px] font-semibold px-2 py-1 rounded-full ${u.is_active ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                    {u.is_active ? 'Actif' : 'Inactif'}
                  </span>
                </div>
              </div>
              <p className="text-[11px] text-gray-400 mt-2">
                Créé le {new Date(u.created_at).toLocaleDateString('fr-FR')}
              </p>
              {u.id !== profile?.id && (
                <div className="border-t mt-3 pt-3 flex gap-3">
                  <button
                    onClick={() => setConfirmToggle(u)}
                    className={`text-xs font-semibold ${u.is_active ? 'text-yellow-700 hover:text-yellow-800' : 'text-green-700 hover:text-green-800'}`}
                  >
                    {u.is_active ? 'Désactiver' : 'Activer'}
                  </button>
                  <button
                    onClick={() => setConfirmDelete(u)}
                    className="text-xs text-red-600 hover:text-red-700 font-semibold"
                  >
                    Supprimer
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {formOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
          <div className="absolute inset-0 bg-black/60" onClick={() => setFormOpen(false)} />
          <div className="relative bg-white w-full sm:max-w-md sm:rounded-2xl rounded-t-2xl max-h-[92vh] flex flex-col shadow-xl">
            <div className="flex items-center justify-between px-4 py-3 border-b shrink-0">
              <h2 className="font-bold text-gray-900">Nouvel utilisateur</h2>
              <button onClick={() => setFormOpen(false)} className="text-gray-500 text-2xl leading-none">×</button>
            </div>

            <form onSubmit={handleCreate} className="flex-1 overflow-y-auto p-4 space-y-3">
              {error && <div className="bg-red-50 text-red-600 text-xs p-2.5 rounded-lg">{error}</div>}

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Nom complet *</label>
                <input
                  type="text"
                  value={form.full_name}
                  onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-amber-500 outline-none"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Email *</label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-amber-500 outline-none"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Mot de passe *</label>
                <input
                  type="password"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-amber-500 outline-none"
                  minLength={6}
                  required
                />
                <p className="text-[10px] text-gray-400 mt-1">Minimum 6 caractères</p>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Rôle *</label>
                <select
                  value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value as 'admin' | 'staff' | 'cuisine' })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-amber-500 outline-none"
                  required
                >
                  <option value="staff">Personnel (staff)</option>
                  <option value="cuisine">Cuisine</option>
                  <option value="admin">Administrateur</option>
                </select>
              </div>

              <div className="border-t pt-3 flex gap-2">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="flex-1 border border-gray-300 text-gray-700 py-2.5 rounded-lg font-semibold text-sm"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 bg-amber-600 text-white py-2.5 rounded-lg font-semibold text-sm disabled:opacity-60"
                >
                  {saving ? 'Création...' : 'Créer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {confirmToggle && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
          <div className="absolute inset-0 bg-black/60" onClick={() => setConfirmToggle(null)} />
          <div className="relative bg-white w-full max-w-sm rounded-2xl shadow-xl p-6 text-center">
            <div className="text-4xl mb-3">{confirmToggle.is_active ? '⏸️' : '✅'}</div>
            <h2 className="text-lg font-bold text-gray-900 mb-1">
              {confirmToggle.is_active ? 'Désactiver ce compte ?' : 'Activer ce compte ?'}
            </h2>
            <p className="text-sm text-gray-500 mb-4">
              {confirmToggle.is_active
                ? `« ${confirmToggle.full_name || confirmToggle.email} » ne pourra plus se connecter.`
                : `« ${confirmToggle.full_name || confirmToggle.email} » pourra de nouveau se connecter.`}
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setConfirmToggle(null)}
                className="flex-1 border border-gray-300 text-gray-700 py-2.5 rounded-lg font-semibold text-sm"
              >
                Annuler
              </button>
              <button
                onClick={handleToggle}
                className={`flex-1 text-white py-2.5 rounded-lg font-semibold text-sm ${
                  confirmToggle.is_active ? 'bg-yellow-600 hover:bg-yellow-700' : 'bg-green-600 hover:bg-green-700'
                }`}
              >
                {confirmToggle.is_active ? 'Désactiver' : 'Activer'}
              </button>
            </div>
          </div>
        </div>
      )}

      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
          <div className="absolute inset-0 bg-black/60" onClick={() => setConfirmDelete(null)} />
          <div className="relative bg-white w-full max-w-sm rounded-2xl shadow-xl p-6 text-center">
            <div className="text-4xl mb-3">🗑️</div>
            <h2 className="text-lg font-bold text-gray-900 mb-1">Supprimer cet utilisateur ?</h2>
            <p className="text-sm text-gray-500 mb-4">
              « {confirmDelete.full_name || confirmDelete.email} » sera définitivement supprimé.
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setConfirmDelete(null)}
                className="flex-1 border border-gray-300 text-gray-700 py-2.5 rounded-lg font-semibold text-sm"
              >
                Annuler
              </button>
              <button
                onClick={handleDelete}
                className="flex-1 bg-red-600 text-white py-2.5 rounded-lg font-semibold text-sm hover:bg-red-700"
              >
                Supprimer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
