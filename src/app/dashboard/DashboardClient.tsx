'use client'
import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useAuth } from '@/context/AuthContext'
import { createClient } from '@/lib/supabase/client'
import { formatPrice } from '@/lib/utils/formatPrice'

type OrderItem = { id: number; name: string; price: number; quantity: number; image?: string }
type Order = {
  id: number
  customer_email: string | null
  service_mode: string
  note: string | null
  total: number
  status: string
  created_at: string
  items: OrderItem[]
}
type Dish = {
  id: number
  name: string
  description: string
  price: number
  category: string
  images: string[] | null
  variants: { name: string; price: number }[] | null
  is_active?: boolean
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

type Period = 'today' | 'yesterday' | '7days' | 'thisMonth' | 'lastMonth' | 'all'

const PERIOD_LABELS: Record<Period, string> = {
  today: "Aujourd'hui",
  yesterday: 'Hier',
  '7days': '7 derniers jours',
  thisMonth: 'Ce mois',
  lastMonth: 'Mois précédent',
  all: 'Tout',
}

function getPeriodRange(period: Period): { start: Date | null; end: Date | null } {
  const now = new Date()
  const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0)
  const endOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999)
  switch (period) {
    case 'today': return { start: startOfDay(now), end: endOfDay(now) }
    case 'yesterday': { const y = new Date(now); y.setDate(y.getDate() - 1); return { start: startOfDay(y), end: endOfDay(y) } }
    case '7days': { const s = new Date(now); s.setDate(s.getDate() - 6); return { start: startOfDay(s), end: endOfDay(now) } }
    case 'thisMonth': return { start: new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0), end: endOfDay(now) }
    case 'lastMonth': {
      const firstOfLast = new Date(now.getFullYear(), now.getMonth() - 1, 1)
      const lastOfLast = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999)
      return { start: firstOfLast, end: lastOfLast }
    }
    case 'all': return { start: null, end: null }
  }
}

export default function DashboardClient({
  initialOrders,
  initialReservations,
  initialDishes,
}: {
  initialOrders: Order[]
  initialReservations: Reservation[]
  initialDishes: Dish[]
}) {
  const supabase = useMemo(() => createClient(), [])
  const { profile } = useAuth()
  const [orders, setOrders] = useState<Order[]>(initialOrders)
  const [dishes, setDishes] = useState<Dish[]>(initialDishes)
  const [reservations, setReservations] = useState<Reservation[]>(initialReservations)
  const [loading, setLoading] = useState(false)
  const [period, setPeriod] = useState<Period>('today')
  const [dishSearch, setDishSearch] = useState('')

  useEffect(() => {
    if (period === 'today') {
      setOrders(initialOrders)
      setReservations(initialReservations)
      setLoading(false)
      return
    }

    let cancelled = false
    async function fetchPeriodData() {
      setLoading(true)
      const { start, end } = getPeriodRange(period)
      let ordersQuery = supabase
        .from('orders')
        .select('id,customer_email,service_mode,note,total,status,created_at,items')
        .order('created_at', { ascending: false })
      let reservationsQuery = supabase
        .from('reservations')
        .select('id,customer_name,customer_phone,customer_email,reservation_date,reservation_time,guests,table_name,status,note,created_at')
        .order('reservation_date', { ascending: true })

      if (start) ordersQuery = ordersQuery.gte('created_at', start.toISOString())
      if (end) ordersQuery = ordersQuery.lte('created_at', end.toISOString())
      if (start) reservationsQuery = reservationsQuery.gte('reservation_date', `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, '0')}-${String(start.getDate()).padStart(2, '0')}`)
      if (end) reservationsQuery = reservationsQuery.lte('reservation_date', `${end.getFullYear()}-${String(end.getMonth() + 1).padStart(2, '0')}-${String(end.getDate()).padStart(2, '0')}`)

      const [ordersResult, reservationsResult] = await Promise.all([ordersQuery, reservationsQuery])
      if (cancelled) return
      if (ordersResult.error) console.error(ordersResult.error)
      else setOrders((ordersResult.data ?? []) as Order[])
      if (reservationsResult.error) console.error(reservationsResult.error)
      else setReservations((reservationsResult.data ?? []) as Reservation[])
      setLoading(false)
    }

    fetchPeriodData()
    return () => { cancelled = true }
  }, [period, initialOrders, initialReservations, supabase])

  const { start, end } = getPeriodRange(period)
  const activeOrders = orders.filter((o) => o.status !== 'annulee')
  const filteredOrders = activeOrders.filter((o) => {
    const d = new Date(o.created_at)
    if (start && d < start) return false
    if (end && d > end) return false
    return true
  })

  const reservationsInPeriod = reservations.filter((r) => {
    const d = new Date(r.reservation_date)
    if (start && d < start) return false
    if (end && d > end) return false
    return true
  })

  const revenue = filteredOrders.reduce((sum, o) => sum + o.total, 0)
  const totalOrders = filteredOrders.length
  const avgTicket = totalOrders > 0 ? revenue / totalOrders : 0
  const guests = totalOrders * 2

  const cancelledCount = orders.filter((o) => {
    if (o.status !== 'annulee') return false
    const d = new Date(o.created_at)
    if (start && d < start) return false
    if (end && d > end) return false
    return true
  }).length

  const dishCount: Record<string, { name: string; qty: number; total: number; image?: string }> = {}
  filteredOrders.forEach((o) => {
    o.items.forEach((it) => {
      if (!dishCount[it.name]) dishCount[it.name] = { name: it.name, qty: 0, total: 0, image: it.image }
      dishCount[it.name].qty += it.quantity
      dishCount[it.name].total += it.price * it.quantity
    })
  })
  const topDishes = Object.values(dishCount).sort((a, b) => b.qty - a.qty).slice(0, 4)

  const statusCounts = activeOrders.reduce((acc, o) => {
    acc[o.status] = (acc[o.status] ?? 0) + 1
    return acc
  }, {} as Record<string, number>)

  let chartLabels: string[] = []
  let chartValues: number[] = []
  if (period === 'thisMonth' || period === 'lastMonth') {
    const ref = period === 'thisMonth' ? new Date() : new Date(new Date().getFullYear(), new Date().getMonth() - 1, 1)
    const year = ref.getFullYear(), month = ref.getMonth()
    const daysInMonth = new Date(year, month + 1, 0).getDate()
    for (let d = 1; d <= daysInMonth; d++) {
      const dayStart = new Date(year, month, d, 0, 0, 0, 0), dayEnd = new Date(year, month, d, 23, 59, 59, 999)
      chartValues.push(activeOrders.filter((o) => { const od = new Date(o.created_at); return od >= dayStart && od <= dayEnd }).reduce((s, o) => s + o.total, 0))
      chartLabels.push(String(d))
    }
  } else if (period === 'today' || period === 'yesterday') {
    const ref = period === 'today' ? new Date() : new Date(Date.now() - 86400000)
    for (let h = 0; h < 24; h += 3) {
      const hStart = new Date(ref.getFullYear(), ref.getMonth(), ref.getDate(), h, 0, 0, 0), hEnd = new Date(ref.getFullYear(), ref.getMonth(), ref.getDate(), h + 2, 59, 59, 999)
      chartValues.push(activeOrders.filter((o) => { const od = new Date(o.created_at); return od >= hStart && od <= hEnd }).reduce((s, o) => s + o.total, 0))
      chartLabels.push(`${h}h`)
    }
  } else {
    const last7 = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - (6 - i)); return d })
    chartValues = last7.map((d) => {
      const ds = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0), de = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999)
      return activeOrders.filter((o) => { const od = new Date(o.created_at); return od >= ds && od <= de }).reduce((s, o) => s + o.total, 0)
    })
    chartLabels = last7.map((d) => d.toLocaleDateString('fr-FR', { weekday: 'short' }))
  }

  const maxRev = Math.max(...chartValues, 1)
  const points = chartValues.map((v, i) => { const x = chartValues.length > 1 ? (i / (chartValues.length - 1)) * 100 : 50; return `${x},${100 - (v / maxRev) * 100}` }).join(' ')
  const periods: Period[] = ['today', 'yesterday', '7days', 'thisMonth', 'lastMonth', 'all']

  const filteredDishes = dishes.filter((d) => {
    const q = dishSearch.toLowerCase()
    return q === '' || d.name.toLowerCase().includes(q) || d.category.toLowerCase().includes(q)
  })

  const upcomingReservations = reservationsInPeriod
    .filter((r) => r.status !== 'annulee')
    .sort((a, b) => (a.reservation_date + a.reservation_time).localeCompare(b.reservation_date + b.reservation_time))
    .slice(0, 5)

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Tableau de bord</h1>
          <p className="text-sm text-gray-500">Connecté en tant que <span className="font-semibold">{profile?.email}</span></p>
        </div>
        <div className="flex gap-2 overflow-x-auto pb-1">
          {periods.map((p) => (
            <button key={p} onClick={() => setPeriod(p)} className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition ${period === p ? 'bg-amber-600 text-white' : 'bg-white text-gray-700 border border-gray-200 hover:bg-stone-100'}`}>{PERIOD_LABELS[p]}</button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-6 gap-3">
        <div className="bg-white rounded-2xl p-4 shadow-sm"><p className="text-xs text-gray-500">Revenu</p><p className="text-xl font-bold text-gray-900 mt-1">{formatPrice(revenue)}</p><p className="text-[11px] text-amber-600 font-medium mt-0.5">{PERIOD_LABELS[period]}</p></div>
        <div className="bg-white rounded-2xl p-4 shadow-sm"><p className="text-xs text-gray-500">Commandes</p><p className="text-xl font-bold text-gray-900 mt-1">{totalOrders}</p><p className="text-[11px] text-amber-600 font-medium mt-0.5">{PERIOD_LABELS[period]}</p></div>
        <div className="bg-white rounded-2xl p-4 shadow-sm"><p className="text-xs text-gray-500">Réservations</p><p className="text-xl font-bold text-gray-900 mt-1">{reservationsInPeriod.length}</p><p className="text-[11px] text-amber-600 font-medium mt-0.5">{PERIOD_LABELS[period]}</p></div>
        <div className="bg-white rounded-2xl p-4 shadow-sm"><p className="text-xs text-gray-500">Panier moyen</p><p className="text-xl font-bold text-gray-900 mt-1">{formatPrice(Math.round(avgTicket))}</p><p className="text-[11px] text-amber-600 font-medium mt-0.5">Par commande</p></div>
        <div className="bg-white rounded-2xl p-4 shadow-sm"><p className="text-xs text-gray-500">Clients servis</p><p className="text-xl font-bold text-gray-900 mt-1">{guests}</p><p className="text-[11px] text-amber-600 font-medium mt-0.5">Estimation</p></div>
        <div className="bg-white rounded-2xl p-4 shadow-sm"><p className="text-xs text-gray-500">Annulées</p><p className="text-xl font-bold text-red-600 mt-1">{cancelledCount}</p><p className="text-[11px] text-red-500 font-medium mt-0.5">Non comptabilisées</p></div>
      </div>

      <div className="grid lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 bg-white rounded-2xl p-4 shadow-sm">
          <h2 className="font-semibold text-gray-900 text-sm mb-3">Ventes — {PERIOD_LABELS[period]}</h2>
          <div className="relative h-44">
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="w-full h-full">
              <polyline points={points} fill="none" stroke="#d97706" strokeWidth="2" vectorEffect="non-scaling-stroke" />
              <polyline points={`0,100 ${points} 100,100`} fill="rgba(217,119,6,0.10)" stroke="none" />
            </svg>
          </div>
          <div className="flex justify-between text-[10px] text-gray-400 mt-1 overflow-hidden">{chartLabels.map((l, i) => <span key={i}>{l}</span>)}</div>
        </div>
        <div className="bg-white rounded-2xl p-4 shadow-sm">
          <h2 className="font-semibold text-gray-900 text-sm mb-3">Statuts</h2>
          <div className="grid grid-cols-2 gap-2">
            {[
              { key: 'en-attente', label: 'En attente', cls: 'bg-yellow-50 text-yellow-700 border-yellow-200' },
              { key: 'en-preparation', label: 'En préparation', cls: 'bg-blue-50 text-blue-700 border-blue-200' },
              { key: 'prete', label: 'Prêtes', cls: 'bg-green-50 text-green-700 border-green-200' },
              { key: 'livree', label: 'Livrées', cls: 'bg-stone-50 text-stone-700 border-stone-200' },
              { key: 'annulee', label: 'Annulées', cls: 'bg-red-50 text-red-700 border-red-200' },
            ].map((s) => (
              <div key={s.key} className={`rounded-xl border p-3 text-center ${s.cls}`}><p className="text-xl font-bold">{statusCounts[s.key] ?? 0}</p><p className="text-[10px] font-medium">{s.label}</p></div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl p-4 shadow-sm">
          <h2 className="font-semibold text-gray-900 text-sm mb-3">Plats les plus vendus</h2>
          <ul className="space-y-3">
            {topDishes.length === 0 && <li className="text-xs text-gray-400">Aucune vente sur cette période.</li>}
            {topDishes.map((d) => (
              <li key={d.name} className="flex items-center gap-3">
                {d.image ? <img src={d.image} alt={d.name} className="w-10 h-10 rounded-lg object-cover" /> : <div className="w-10 h-10 rounded-lg bg-stone-100 flex items-center justify-center">🍽️</div>}
                <div className="flex-1 min-w-0"><p className="text-xs font-semibold text-gray-900 truncate">{d.name}</p><p className="text-[10px] text-gray-500">{d.qty} vendu(s)</p></div>
                <span className="text-xs font-bold text-gray-900">{formatPrice(d.total)}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="lg:col-span-2 bg-white rounded-2xl p-4 shadow-sm overflow-x-auto">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-semibold text-gray-900 text-sm">Dernières commandes — {PERIOD_LABELS[period]}</h2>
            <Link href="/dashboard/orders" className="text-xs text-amber-600 hover:text-amber-700 font-medium">Tout voir →</Link>
          </div>
          {loading ? <p className="text-xs text-gray-400">Chargement...</p> : filteredOrders.length === 0 ? <p className="text-xs text-gray-400">Aucune commande sur cette période.</p> : (
            <table className="w-full text-xs min-w-[480px]">
              <thead><tr className="text-left text-gray-400 border-b"><th className="py-2 pr-2">N°</th><th className="py-2 pr-2">Mode</th><th className="py-2 pr-2">Date</th><th className="py-2 pr-2">Statut</th><th className="py-2 text-right">Total</th></tr></thead>
              <tbody>
                {filteredOrders.slice(0, 5).map((o) => (
                  <tr key={o.id} className="border-b last:border-0">
                    <td className="py-2 pr-2 font-semibold text-gray-900">#{o.id}</td>
                    <td className="py-2 pr-2 text-gray-600">{o.service_mode}</td>
                    <td className="py-2 pr-2 text-gray-600">{new Date(o.created_at).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}</td>
                    <td className="py-2 pr-2"><span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 text-[10px] font-semibold">{o.status}</span></td>
                    <td className="py-2 text-right font-bold text-amber-600">{formatPrice(o.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <div className="bg-white rounded-2xl p-4 shadow-sm overflow-x-auto">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-semibold text-gray-900 text-sm">Prochaines réservations</h2>
          <Link href="/dashboard/reservations" className="text-xs text-amber-600 hover:text-amber-700 font-medium">Tout voir →</Link>
        </div>
        {upcomingReservations.length === 0 ? (
          <p className="text-xs text-gray-400">Aucune réservation sur cette période.</p>
        ) : (
          <table className="w-full text-xs min-w-[480px]">
            <thead><tr className="text-left text-gray-400 border-b"><th className="py-2 pr-2">Nom</th><th className="py-2 pr-2">Date</th><th className="py-2 pr-2">Heure</th><th className="py-2 pr-2">Pers.</th><th className="py-2 pr-2">Table</th><th className="py-2 pr-2">Statut</th></tr></thead>
            <tbody>
              {upcomingReservations.map((r) => (
                <tr key={r.id} className="border-b last:border-0">
                  <td className="py-2 pr-2 font-semibold text-gray-900">{r.customer_name}</td>
                  <td className="py-2 pr-2 text-gray-600">{r.reservation_date}</td>
                  <td className="py-2 pr-2 text-gray-600">{r.reservation_time}</td>
                  <td className="py-2 pr-2 text-gray-600">{r.guests}</td>
                  <td className="py-2 pr-2 text-gray-600">{r.table_name ?? '—'}</td>
                  <td className="py-2 pr-2"><span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 text-[10px] font-semibold">{r.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="bg-white rounded-2xl p-4 shadow-sm overflow-x-auto">
        <div className="flex items-center justify-between mb-3 gap-2">
          <h2 className="font-semibold text-gray-900 text-sm">Tous les plats</h2>
          <Link href="/dashboard/dishes" className="text-xs text-amber-600 hover:text-amber-700 font-medium">Gérer →</Link>
        </div>
        <input type="search" value={dishSearch} onChange={(e) => setDishSearch(e.target.value)} placeholder="Rechercher un plat..." className="w-full px-4 py-2 border border-gray-300 rounded-xl text-xs focus:ring-2 focus:ring-amber-500 outline-none mb-3" />
        {filteredDishes.length === 0 ? <p className="text-xs text-gray-400">Aucun plat trouvé.</p> : (
          <table className="w-full text-xs min-w-[560px]">
            <thead><tr className="text-left text-gray-400 border-b"><th className="py-2 pr-2">Image</th><th className="py-2 pr-2">Nom</th><th className="py-2 pr-2">Catégorie</th><th className="py-2 pr-2">Prix</th><th className="py-2 pr-2">Statut</th><th className="py-2 pr-2">Variantes</th><th className="py-2 text-right">Ventes</th></tr></thead>
            <tbody>
              {filteredDishes.map((d) => {
                const sales = dishCount[d.name]
                return (
                  <tr key={d.id} className="border-b last:border-0">
                    <td className="py-2 pr-2">{d.images && d.images[0] ? <img src={d.images[0]} alt={d.name} className="w-10 h-10 object-cover rounded-lg" /> : <div className="w-10 h-10 bg-stone-100 rounded-lg flex items-center justify-center">🍽️</div>}</td>
                    <td className="py-2 pr-2 font-semibold text-gray-900">{d.name}</td>
                    <td className="py-2 pr-2 text-gray-600">{d.category}</td>
                    <td className="py-2 pr-2 text-amber-600 font-bold">{formatPrice(d.price)}</td>
                    <td className="py-2 pr-2"><span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${d.is_active === false ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>{d.is_active === false ? 'Inactif' : 'Actif'}</span></td>
                    <td className="py-2 pr-2 text-gray-600">{d.variants && d.variants.length > 0 ? `${d.variants.length}` : '—'}</td>
                    <td className="py-2 text-right text-gray-900 font-semibold">{sales ? `${sales.qty}` : '0'}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
