'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { getStoredOrders, removeStoredOrder, clearStoredOrders } from '@/lib/utils/orderStorage'
import { formatPrice } from '@/lib/utils/formatPrice'

type Order = {
  id: number
  order_code: string
  tracking_token: string
  status: string
  total: number
  items: { name: string; price: number; quantity: number; image?: string }[]
  service_mode: string
  created_at: string
  customer_name: string | null
  table_name: string | null
}

const STATUS_LABELS: Record<string, string> = {
  'en-attente': 'En attente',
  'en-preparation': 'En préparation',
  'prete': 'Prête',
  'livree': 'Livrée',
  'annulee': 'Annulée',
}

const STATUS_COLORS: Record<string, string> = {
  'en-attente': 'bg-yellow-100 text-yellow-700',
  'en-preparation': 'bg-blue-100 text-blue-700',
  'prete': 'bg-green-100 text-green-700',
  'livree': 'bg-stone-100 text-stone-700',
  'annulee': 'bg-red-100 text-red-700',
}

export default function MyOrdersClient() {
  const router = useRouter()
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const [codes, setCodes] = useState<string[]>([])

  useEffect(() => {
    let active = true
    async function loadOrders() {
      const stored = getStoredOrders()
      const results = await Promise.all(
        stored.map((saved) =>
          fetch(`/api/order/${encodeURIComponent(saved.code)}`, { cache: 'no-store' })
            .then((response) => response.json())
            .then((json): Order | null => {
              const order = json?.order
              return order && typeof order.order_code === 'string' ? order as Order : null
            })
            .catch(() => null)
        )
      )
      if (!active) return
      setCodes(stored.map((saved) => saved.code))
      setOrders(results.filter((order): order is Order => order !== null))
      setLoading(false)
    }

    void loadOrders()
    const interval = window.setInterval(loadOrders, 15000)
    return () => {
      active = false
      window.clearInterval(interval)
    }
  }, [])

  function handleRemove(trackingToken: string) {
    removeStoredOrder(trackingToken)
    setOrders((prev) => prev.filter((order) => order.tracking_token !== trackingToken))
    setCodes((prev) => prev.filter((code) => code !== trackingToken))
  }

  function handleClear() {
    clearStoredOrders()
    setOrders([])
    setCodes([])
  }

  if (loading) {
    return <p className="p-8 text-center text-stone-500">Chargement...</p>
  }

  if (codes.length === 0) {
    return (
      <div className="min-h-screen bg-stone-50 flex items-center justify-center p-6">
        <div className="bg-white rounded-2xl shadow p-6 text-center max-w-sm">
          <div className="text-4xl mb-2">🧾</div>
          <h1 className="text-lg font-bold text-gray-900 mb-1">Aucune commande</h1>
          <p className="text-sm text-gray-500 mb-4">
            Vous n&apos;avez pas encore passé de commande depuis ce téléphone.
          </p>
          <Link href="/menu" className="bg-amber-600 text-white px-6 py-2.5 rounded-full font-semibold text-sm">
            Voir le menu
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-stone-50 py-8 px-4">
      <div className="max-w-md mx-auto">
        <div className="flex items-center justify-between mb-4">
          <button onClick={() => router.back()} className="text-amber-700 font-bold text-lg hover:underline">
            ← Retour
          </button>
          <h1 className="text-xl font-bold text-gray-900">Mes commandes</h1>
          <button
            onClick={handleClear}
            className="text-xs text-red-600 hover:text-red-700 font-semibold"
          >
            Tout effacer
          </button>
        </div>

        {orders.length === 0 ? (
          <div className="rounded-2xl border border-gray-100 bg-white p-5 text-center shadow-sm">
            <h2 className="font-semibold text-gray-900">Aucune commande disponible</h2>
            <p className="mt-2 text-sm text-gray-500">
              Les anciens liens de suivi ne sont peut-être plus valides. Vous pouvez vider cette liste et passer une nouvelle commande.
            </p>
            <Link href="/menu" className="mt-4 inline-flex rounded-full bg-amber-600 px-5 py-2.5 text-sm font-semibold text-white">
              Voir le menu
            </Link>
          </div>
        ) : (
        <div className="space-y-3">
          {orders.map((o) => (
            <div key={o.id} className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4">
              <div className="flex justify-between items-start mb-2">
                <div>
                  <p className="font-bold text-gray-900 text-sm">#{o.order_code}</p>
                  <p className="text-xs text-gray-500">
                    {new Date(o.created_at).toLocaleString('fr-FR')}
                  </p>
                </div>
                <span className={`text-[10px] font-semibold px-2 py-1 rounded-full ${STATUS_COLORS[o.status] ?? 'bg-gray-100 text-gray-700'}`}>
                  {STATUS_LABELS[o.status] ?? o.status}
                </span>
              </div>

              <ul className="space-y-2 text-xs text-gray-600 mb-2">
                {o.items.map((it, idx) => (
                  <li key={idx} className="flex items-center gap-2">
                    {it.image ? (
                      <img
                        src={it.image}
                        alt={it.name}
                        className="w-10 h-10 object-cover rounded-lg shrink-0"
                      />
                    ) : (
                      <div className="w-10 h-10 bg-stone-100 rounded-lg flex items-center justify-center shrink-0">
                        🍽️
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-gray-900 truncate">
                        {it.quantity}× {it.name}
                      </p>
                      <p className="text-[11px] text-gray-500">
                        {formatPrice(it.price * it.quantity)}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>

              <div className="flex justify-between items-center border-t pt-2">
                <span className="text-xs text-stone-500">
                  {o.service_mode === 'sur-place' ? 'Sur place' : o.service_mode === 'a-emporter' ? 'À emporter' : 'Livraison'}
                  {o.table_name ? ` · Table ${o.table_name}` : ''}
                </span>
                <span className="font-bold text-amber-700">{formatPrice(o.total)}</span>
              </div>

              <div className="flex gap-2 mt-3">
                <Link
                  href={`/order/${o.tracking_token}`}
                  className="flex-1 bg-amber-600 text-white text-center py-2 rounded-lg text-xs font-semibold hover:bg-amber-700"
                >
                  Suivre
                </Link>
                <button
                  onClick={() => handleRemove(o.tracking_token)}
                  className="flex-1 border border-gray-300 text-gray-700 py-2 rounded-lg text-xs font-semibold hover:bg-stone-50"
                >
                  Retirer
                </button>
              </div>
            </div>
          ))}
        </div>
        )}

        <div className="mt-6 text-center">
          <Link href="/" className="text-xs text-stone-400 hover:text-stone-600">← Retour à l&apos;accueil</Link>
        </div>
      </div>
    </div>
  )
}



