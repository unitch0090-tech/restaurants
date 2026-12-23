'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useAuth } from '@/context/AuthContext'

type Reservation = {
  id: number
  customer_name: string
  customer_phone: string
  customer_email: string | null
  reservation_date: string
  reservation_time: string
  guests: number
  table_name: string | null
  status: string
  note: string | null
  created_at: string
}

const STATUSES = ['en-attente', 'confirmee', 'annulee']
const STATUS_LABELS: Record<string, string> = {
  'en-attente': 'En attente',
  confirmee: 'Confirmée',
  annulee: 'Annulée',
}
const STATUS_COLORS: Record<string, string> = {
  'en-attente': 'bg-yellow-100 text-yellow-700',
  confirmee: 'bg-green-100 text-green-700',
  annulee: 'bg-red-100 text-red-700',
}

export default function ReservationsClient() {
  const supabase = createClient()
  const { profile } = useAuth()
  const [reservations, setReservations] = useState<Reservation[]>([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState('Toutes')
  const [search, setSearch] = useState('')

  const canUpdate = profile?.role === 'admin' || profile?.role === 'staff'

  useEffect(() => {
    fetchReservations()
    const timer = setInterval(fetchReservations, 15000)
    return () => clearInterval(timer)
  }, [])

  async function fetchReservations() {
    const { data, error } = await supabase
      .from('reservations')
      .select('*')
      .order('reservation_date', { ascending: false })
    if (error) console.error(error)
    else setReservations((data ?? []) as Reservation[])
    setLoading(false)
  }

  async function updateStatus(id: number, status: string) {
    const { error } = await supabase
      .from('reservations')
      .update({ status })
      .eq('id', id)
    if (error) {
      console.error(error)
      alert('Erreur mise à jour')
    } else {
      setReservations((prev) =>
        prev.map((r) => (r.id === id ? { ...r, status } : r))
      )
    }
  }

  async function handleDelete(id: number) {
    if (!confirm('Supprimer cette réservation ?')) return
    const { error } = await supabase.from('reservations').delete().eq('id', id)
    if (error) {
      console.error(error)
      alert('Erreur suppression')
    } else {
      setReservations((prev) => prev.filter((r) => r.id !== id))
    }
  }

  const filtered = reservations.filter((r) => {
    const matchStatus = statusFilter === 'Toutes' || r.status === statusFilter
    const q = search.toLowerCase()
    const matchSearch =
      q === '' ||
      r.customer_name.toLowerCase().includes(q) ||
      r.customer_phone.toLowerCase().includes(q) ||
      (r.customer_email?.toLowerCase().includes(q) ?? false) ||
      (r.table_name?.toLowerCase().includes(q) ?? false)
    return matchStatus && matchSearch
  })

  const counts = STATUSES.reduce((acc, s) => {
    acc[s] = reservations.filter((r) => r.status === s).length
    return acc
  }, {} as Record<string, number>)

  return (
    <div className="pb-10">
      <h1 className="text-xl font-bold text-gray-900 mb-3">Réservations</h1>

      <input
        type="search"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Rechercher (nom, téléphone, table...)"
        className="w-full px-4 py-2.5 border border-gray-300 rounded-xl text-sm focus:ring-2 focus:ring-amber-500 outline-none mb-3"
      />

      <div className="flex gap-2 overflow-x-auto pb-2 -mx-1 px-1 mb-4">
        <button
          onClick={() => setStatusFilter('Toutes')}
          className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap ${
            statusFilter === 'Toutes'
              ? 'bg-amber-600 text-white'
              : 'bg-white text-gray-700 border border-gray-200'
          }`}
        >
          Toutes ({reservations.length})
        </button>
        {STATUSES.map((s) => (
          <button
            key={s}
            onClick={() => setStatusFilter(s)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap ${
              statusFilter === s
                ? 'bg-amber-600 text-white'
                : 'bg-white text-gray-700 border border-gray-200'
            }`}
          >
            {STATUS_LABELS[s]} ({counts[s] ?? 0})
          </button>
        ))}
      </div>

      {loading ? (
        <p className="text-center text-gray-500 py-12">Chargement...</p>
      ) : filtered.length === 0 ? (
        <p className="text-center text-gray-500 py-12">Aucune réservation.</p>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filtered.map((r) => (
            <div key={r.id} className="bg-white rounded-2xl shadow-sm border p-4">
              <div className="flex justify-between items-start mb-2">
                <div>
                  <p className="font-bold text-gray-900">{r.customer_name}</p>
                  <p className="text-xs text-gray-500">{r.customer_phone}</p>
                  {r.customer_email && (
                    <p className="text-xs text-gray-400">{r.customer_email}</p>
                  )}
                </div>
                <span className={`text-[10px] font-semibold px-2 py-1 rounded-full ${STATUS_COLORS[r.status]}`}>
                  {STATUS_LABELS[r.status]}
                </span>
              </div>

              <div className="text-xs text-gray-600 space-y-1 mb-3">
                <p>📅 {r.reservation_date} à {r.reservation_time}</p>
                <p>👥 {r.guests} personne(s)</p>
                {r.table_name && <p>🪑 Table {r.table_name}</p>}
                {r.note && <p className="italic">📝 {r.note}</p>}
              </div>

              {canUpdate && (
                <div className="flex gap-1 flex-wrap border-t pt-3">
                  {STATUSES.map((s) => (
                    <button
                      key={s}
                      onClick={() => updateStatus(r.id, s)}
                      disabled={r.status === s}
                      className={`text-[10px] px-2 py-1 rounded-full border ${
                        r.status === s
                          ? 'bg-amber-600 text-white border-amber-600'
                          : 'bg-white text-gray-600 border-gray-200 hover:bg-stone-100'
                      }`}
                    >
                      {STATUS_LABELS[s]}
                    </button>
                  ))}
                  {profile?.role === 'admin' && (
                    <button
                      onClick={() => handleDelete(r.id)}
                      className="text-[10px] px-2 py-1 rounded-full bg-red-50 text-red-600 border border-red-200 hover:bg-red-100"
                    >
                      Supprimer
                    </button>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
