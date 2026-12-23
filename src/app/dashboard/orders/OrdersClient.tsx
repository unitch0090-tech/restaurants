'use client'
import { useEffect, useState } from 'react'
import { useAuth } from '@/context/AuthContext'
import { createClient } from '@/lib/supabase/client'
import { formatPrice } from '@/lib/utils/formatPrice'

type OrderItem = {
  id: number
  name: string
  price: number
  quantity: number
  image?: string
}

type Order = {
  id: number
  customer_email: string | null
  customer_name: string | null
  customer_phone: string | null
  customer_quartier: string | null
  table_id: number | null
  table_name: string | null
  service_mode: string
  note: string | null
  total: number
  status: string
  created_at: string
  items: OrderItem[]
}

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

const STATUSES = ['en-attente', 'en-preparation', 'prete', 'livree', 'annulee']

const STATUS_LABELS: Record<string, string> = {
  'en-attente': 'En attente',
  'en-preparation': 'En préparation',
  prete: 'Prête',
  livree: 'Livrée',
  annulee: 'Annulée',
}

const STATUS_COLORS: Record<string, string> = {
  'en-attente': 'bg-yellow-100 text-yellow-700',
  'en-preparation': 'bg-blue-100 text-blue-700',
  prete: 'bg-green-100 text-green-700',
  livree: 'bg-gray-100 text-gray-700',
  annulee: 'bg-red-100 text-red-700',
}

const MODES = [
  { value: 'all', label: 'Tous les modes', icon: '📋' },
  { value: 'sur-place', label: 'Sur place', icon: '🍽️' },
  { value: 'a-emporter', label: 'À emporter', icon: '🥡' },
  { value: 'livraison', label: 'Livraison', icon: '🛵' },
]

const RES_STATUSES = ['en-attente', 'confirmee', 'annulee']
const RES_STATUS_LABELS: Record<string, string> = {
  'en-attente': 'En attente',
  confirmee: 'Confirmée',
  annulee: 'Annulée',
}
const RES_STATUS_COLORS: Record<string, string> = {
  'en-attente': 'bg-yellow-100 text-yellow-700',
  confirmee: 'bg-green-100 text-green-700',
  annulee: 'bg-red-100 text-red-700',
}

export default function OrdersClient() {
  const supabase = createClient()
  const { profile } = useAuth()
  const [tab, setTab] = useState<'orders' | 'reservations'>('orders')

  const [orders, setOrders] = useState<Order[]>([])
  const [reservations, setReservations] = useState<Reservation[]>([])
  const [loading, setLoading] = useState(true)

  const [statusFilter, setStatusFilter] = useState('Toutes')
  const [modeFilter, setModeFilter] = useState('all')
  const [search, setSearch] = useState('')

  const [resStatusFilter, setResStatusFilter] = useState('Toutes')
  const [resSearch, setResSearch] = useState('')

  const canChangeStatus =
    profile?.role === 'admin' || profile?.role === 'cuisine'
  const canUpdateReservation =
    profile?.role === 'admin' || profile?.role === 'staff' || profile?.role === 'cuisine'

  useEffect(() => {
    fetchOrders()
    fetchReservations()
    const timer = setInterval(() => {
      fetchOrders()
      fetchReservations()
    }, 15000)
    return () => clearInterval(timer)
  }, [])

  async function fetchOrders() {
    const { data, error } = await supabase
      .from('orders')
      .select('*')
      .order('created_at', { ascending: false })
    if (error) console.error(error)
    else setOrders((data ?? []) as Order[])
    setLoading(false)
  }

  async function fetchReservations() {
    const { data, error } = await supabase
      .from('reservations')
      .select('*')
      .order('reservation_date', { ascending: false })
    if (error) console.error(error)
    else setReservations((data ?? []) as Reservation[])
  }

  async function updateStatus(id: number, status: string) {
    const { error } = await supabase
      .from('orders')
      .update({ status })
      .eq('id', id)
    if (error) {
      console.error(error)
      alert('Erreur mise à jour statut')
    } else {
      setOrders((prev) =>
        prev.map((o) => (o.id === id ? { ...o, status } : o))
      )
    }
  }

  async function updateReservationStatus(id: number, status: string) {
    const { error } = await supabase
      .from('reservations')
      .update({ status })
      .eq('id', id)
    if (error) {
      console.error(error)
      alert('Erreur mise à jour réservation')
    } else {
      setReservations((prev) =>
        prev.map((r) => (r.id === id ? { ...r, status } : r))
      )
    }
  }

  const filteredOrders = orders.filter((o) => {
    const matchStatus = statusFilter === 'Toutes' || o.status === statusFilter
    const matchMode = modeFilter === 'all' || o.service_mode === modeFilter
    const q = search.toLowerCase()
    const matchSearch =
      q === '' ||
      String(o.id).includes(q) ||
      (o.customer_email?.toLowerCase().includes(q) ?? false) ||
      (o.customer_name?.toLowerCase().includes(q) ?? false) ||
      (o.customer_phone?.toLowerCase().includes(q) ?? false) ||
      (o.customer_quartier?.toLowerCase().includes(q) ?? false) ||
      (o.table_name?.toLowerCase().includes(q) ?? false) ||
      o.items.some((it) => it.name.toLowerCase().includes(q))
    return matchStatus && matchMode && matchSearch
  })

  const filteredReservations = reservations.filter((r) => {
    const matchStatus =
      resStatusFilter === 'Toutes' || r.status === resStatusFilter
    const q = resSearch.toLowerCase()
    const matchSearch =
      q === '' ||
      r.customer_name.toLowerCase().includes(q) ||
      r.customer_phone.toLowerCase().includes(q) ||
      (r.customer_email?.toLowerCase().includes(q) ?? false) ||
      (r.table_name?.toLowerCase().includes(q) ?? false)
    return matchStatus && matchSearch
  })

  const counts = STATUSES.reduce((acc, s) => {
    acc[s] = orders.filter((o) => o.status === s).length
    return acc
  }, {} as Record<string, number>)

  const modeCounts = MODES.reduce((acc, m) => {
    acc[m.value] =
      m.value === 'all'
        ? orders.length
        : orders.filter((o) => o.service_mode === m.value).length
    return acc
  }, {} as Record<string, number>)

  const resCounts = RES_STATUSES.reduce((acc, s) => {
    acc[s] = reservations.filter((r) => r.status === s).length
    return acc
  }, {} as Record<string, number>)

  return (
    <div className="pb-10">
      <div className="flex gap-2 mb-4">
        <button
          onClick={() => setTab('orders')}
          className={`px-3 py-1.5 rounded-full text-xs font-medium transition ${
            tab === 'orders'
              ? 'bg-amber-600 text-white'
              : 'bg-white text-gray-700 border border-gray-200 hover:bg-stone-100'
          }`}
        >
          Commandes ({orders.length})
        </button>
        <button
          onClick={() => setTab('reservations')}
          className={`px-3 py-1.5 rounded-full text-xs font-medium transition ${
            tab === 'reservations'
              ? 'bg-amber-600 text-white'
              : 'bg-white text-gray-700 border border-gray-200 hover:bg-stone-100'
          }`}
        >
          Réservations ({reservations.length})
        </button>
      </div>

      {tab === 'orders' ? (
        <>
          <div className="mb-4">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Rechercher (n°, nom, téléphone, quartier, table, plat...)"
              className="w-full px-4 py-2.5 border border-gray-300 rounded-xl text-sm focus:ring-2 focus:ring-amber-500 focus:border-transparent outline-none"
            />

            <div className="flex gap-2 mt-3 overflow-x-auto pb-2 -mx-1 px-1">
              {MODES.map((m) => (
                <button
                  key={m.value}
                  onClick={() => setModeFilter(m.value)}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition flex items-center gap-1 ${
                    modeFilter === m.value
                      ? 'bg-amber-600 text-white'
                      : 'bg-white text-gray-700 border border-gray-200 hover:bg-stone-100'
                  }`}
                >
                  <span>{m.icon}</span>
                  {m.label} ({modeCounts[m.value] ?? 0})
                </button>
              ))}
            </div>

            <div className="flex gap-2 mt-2 overflow-x-auto pb-2 -mx-1 px-1">
              <button
                onClick={() => setStatusFilter('Toutes')}
                className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition ${
                  statusFilter === 'Toutes'
                    ? 'bg-amber-600 text-white'
                    : 'bg-white text-gray-700 border border-gray-200 hover:bg-stone-100'
                }`}
              >
                Toutes ({orders.length})
              </button>
              {STATUSES.map((s) => (
                <button
                  key={s}
                  onClick={() => setStatusFilter(s)}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition ${
                    statusFilter === s
                      ? 'bg-amber-600 text-white'
                      : 'bg-white text-gray-700 border border-gray-200 hover:bg-stone-100'
                  }`}
                >
                  {STATUS_LABELS[s]} ({counts[s] ?? 0})
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <p className="text-center text-gray-500 py-12">Chargement...</p>
          ) : filteredOrders.length === 0 ? (
            <p className="text-center text-gray-500 py-12">
              Aucune commande ne correspond.
            </p>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {filteredOrders.map((o) => (
                <div
                  key={o.id}
                  className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 flex flex-col"
                >
                  <div className="flex justify-between items-start mb-3">
                    <div>
                      <p className="font-bold text-gray-900">Commande #{o.id}</p>
                      <p className="text-xs text-gray-500">
                        {new Date(o.created_at).toLocaleString('fr-FR')}
                      </p>
                      {o.customer_email && (
                        <p className="text-xs text-gray-400">{o.customer_email}</p>
                      )}
                    </div>
                    <span
                      className={`text-[10px] font-semibold px-2 py-1 rounded-full ${
                        STATUS_COLORS[o.status] ?? 'bg-gray-100 text-gray-700'
                      }`}
                    >
                      {STATUS_LABELS[o.status] ?? o.status}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 mb-3 text-xs text-gray-600 flex-wrap">
                    <span className="bg-stone-100 px-2 py-0.5 rounded-full">
                      {o.service_mode === 'sur-place'
                        ? '🍽️ Sur place'
                        : o.service_mode === 'a-emporter'
                        ? '🥡 À emporter'
                        : '🛵 Livraison'}
                    </span>
                    {o.table_name && (
                      <span className="bg-amber-50 text-amber-700 px-2 py-0.5 rounded-full">
                        🪑 Table {o.table_name}
                      </span>
                    )}
                  </div>

                  {(o.customer_name || o.customer_phone || o.customer_quartier) && (
                    <div className="bg-stone-50 rounded-lg p-2 mb-3 text-xs text-gray-600 space-y-0.5">
                      {o.customer_name && <p>👤 {o.customer_name}</p>}
                      {o.customer_phone && <p>📞 {o.customer_phone}</p>}
                      {o.customer_quartier && <p>📍 {o.customer_quartier}</p>}
                    </div>
                  )}

                  <ul className="space-y-2 mb-3 flex-1">
                    {o.items.map((it, idx) => (
                      <li key={idx} className="flex items-center gap-2">
                        {it.image && (
                          <img
                            src={it.image}
                            alt={it.name}
                            className="w-10 h-10 object-cover rounded-lg shrink-0"
                          />
                        )}
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-semibold text-gray-900 truncate">
                            {it.quantity} × {it.name}
                          </p>
                          <p className="text-[11px] text-gray-500">
                            {formatPrice(it.price * it.quantity)}
                          </p>
                        </div>
                      </li>
                    ))}
                  </ul>

                  {o.note && (
                    <p className="text-xs text-gray-500 italic bg-stone-50 rounded-lg p-2 mb-3">
                      📝 {o.note}
                    </p>
                  )}

                  {o.status === 'annulee' && (
                    <p className="text-xs text-red-600 bg-red-50 rounded-lg p-2 mb-3">
                      ❌ Commande annulée — non comptabilisée dans le chiffre d&apos;affaires.
                    </p>
                  )}

                  <div className="flex justify-between items-center border-t pt-3 gap-2 flex-wrap">
                    <span className="text-sm font-bold text-amber-600">
                      {formatPrice(o.total)}
                    </span>
                    {canChangeStatus && (
                      <div className="flex gap-1 flex-wrap">
                        {STATUSES.map((s) => (
                          <button
                            key={s}
                            onClick={() => updateStatus(o.id, s)}
                            disabled={o.status === s}
                            className={`text-[10px] px-2 py-1 rounded-full border transition ${
                              o.status === s
                                ? 'bg-amber-600 text-white border-amber-600 cursor-default'
                                : 'bg-white text-gray-600 border-gray-200 hover:bg-stone-100'
                            }`}
                          >
                            {STATUS_LABELS[s]}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      ) : (
        <>
          <div className="mb-4">
            <input
              type="search"
              value={resSearch}
              onChange={(e) => setResSearch(e.target.value)}
              placeholder="Rechercher (nom, téléphone, email, table...)"
              className="w-full px-4 py-2.5 border border-gray-300 rounded-xl text-sm focus:ring-2 focus:ring-amber-500 focus:border-transparent outline-none"
            />

            <div className="flex gap-2 mt-3 overflow-x-auto pb-2 -mx-1 px-1">
              <button
                onClick={() => setResStatusFilter('Toutes')}
                className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition ${
                  resStatusFilter === 'Toutes'
                    ? 'bg-amber-600 text-white'
                    : 'bg-white text-gray-700 border border-gray-200 hover:bg-stone-100'
                }`}
              >
                Toutes ({reservations.length})
              </button>
              {RES_STATUSES.map((s) => (
                <button
                  key={s}
                  onClick={() => setResStatusFilter(s)}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition ${
                    resStatusFilter === s
                      ? 'bg-amber-600 text-white'
                      : 'bg-white text-gray-700 border border-gray-200 hover:bg-stone-100'
                  }`}
                >
                  {RES_STATUS_LABELS[s]} ({resCounts[s] ?? 0})
                </button>
              ))}
            </div>
          </div>

          {filteredReservations.length === 0 ? (
            <p className="text-center text-gray-500 py-12">
              Aucune réservation ne correspond.
            </p>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {filteredReservations.map((r) => (
                <div
                  key={r.id}
                  className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 flex flex-col"
                >
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <p className="font-bold text-gray-900">{r.customer_name}</p>
                      <p className="text-xs text-gray-500">{r.customer_phone}</p>
                      {r.customer_email && (
                        <p className="text-xs text-gray-400">{r.customer_email}</p>
                      )}
                    </div>
                    <span
                      className={`text-[10px] font-semibold px-2 py-1 rounded-full ${
                        RES_STATUS_COLORS[r.status] ?? 'bg-gray-100 text-gray-700'
                      }`}
                    >
                      {RES_STATUS_LABELS[r.status] ?? r.status}
                    </span>
                  </div>

                  <div className="text-xs text-gray-600 space-y-1 mb-3">
                    <p>📅 {r.reservation_date} à {r.reservation_time}</p>
                    <p>👥 {r.guests} personne(s)</p>
                    {r.table_name && <p>🪑 Table {r.table_name}</p>}
                    {r.note && <p className="italic">📝 {r.note}</p>}
                  </div>

                  {canUpdateReservation && (
                    <div className="flex gap-1 flex-wrap border-t pt-3">
                      {RES_STATUSES.map((s) => (
                        <button
                          key={s}
                          onClick={() => updateReservationStatus(r.id, s)}
                          disabled={r.status === s}
                          className={`text-[10px] px-2 py-1 rounded-full border transition ${
                            r.status === s
                              ? 'bg-amber-600 text-white border-amber-600 cursor-default'
                              : 'bg-white text-gray-600 border-gray-200 hover:bg-stone-100'
                          }`}
                        >
                          {RES_STATUS_LABELS[s]}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  )
}
