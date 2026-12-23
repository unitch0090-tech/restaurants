'use client'
import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { formatPrice } from '@/lib/utils/formatPrice'

type Order = {
  id: number
  order_code: string
  status: string
  total: number
  items: { name: string; price: number; quantity: number; image?: string }[]
  service_mode: string
  created_at: string
  customer_name: string | null
  table_name: string | null
}

const STATUS_LABELS: Record<string, string> = {
  'en-attente': 'En attente de confirmation',
  'en-preparation': 'En préparation',
  'prete': 'Prête',
  'livree': 'Livrée',
  'annulee': 'Annulée',
}

const STATUS_STEPS = ['en-attente', 'en-preparation', 'prete', 'livree']

export default function OrderTrackingClient() {
  const params = useParams<{ code: string }>()
  const code = params.code
  const supabase = createClient()
  const [order, setOrder] = useState<Order | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    fetch(`/api/order/${code}`, { cache: 'no-store' })
      .then((r) => r.json())
      .then((json) => {
        if (json.order) setOrder(json.order)
        else setError(json.error ?? 'Commande introuvable')
        setLoading(false)
      })
      .catch(() => {
        setError('Erreur de chargement')
        setLoading(false)
      })
  }, [code])

  useEffect(() => {
    if (!order) return

    const channel = supabase
      .channel(`order-tracking-${order.id}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'orders',
          filter: `id=eq.${order.id}`,
        },
        (payload) => {
          setOrder((prev) => (prev ? { ...prev, ...(payload.new as Partial<Order>) } : prev))
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [order, supabase])

  if (loading) {
    return <p className="p-8 text-center text-stone-500">Chargement...</p>
  }

  if (error || !order) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="bg-white rounded-2xl shadow p-6 text-center max-w-sm">
          <p className="text-red-600 font-semibold mb-2">Erreur</p>
          <p className="text-sm text-gray-600">{error}</p>
          <Link href="/" className="block mt-4 text-amber-600 text-sm">← Retour à l&apos;accueil</Link>
        </div>
      </div>
    )
  }

  const currentIdx = STATUS_STEPS.indexOf(order.status)
  const isCancelled = order.status === 'annulee'

  return (
    <div className="min-h-screen bg-stone-50 py-8 px-4">
      <div className="max-w-md mx-auto bg-white rounded-2xl shadow p-6">
        <div className="text-center mb-6">
          <div className="text-4xl mb-2">🛎️</div>
          <h1 className="text-xl font-bold text-gray-900">Suivi de commande</h1>
          <p className="text-xs text-gray-500 mt-1">Commande #{order.order_code}</p>
        </div>

        {isCancelled ? (
          <div className="bg-red-50 text-red-600 text-sm p-4 rounded-lg text-center mb-6">
            ❌ Cette commande a été annulée.
          </div>
        ) : (
          <div className="mb-6">
            <div className="flex justify-between mb-2">
              {STATUS_STEPS.map((s, i) => (
                <div key={s} className="flex-1 text-center">
                  <div
                    className={`w-8 h-8 mx-auto rounded-full flex items-center justify-center text-xs font-bold ${
                      i <= currentIdx
                        ? 'bg-amber-600 text-white'
                        : 'bg-stone-200 text-stone-500'
                    }`}
                  >
                    {i < currentIdx ? '✓' : i + 1}
                  </div>
                  <p className={`text-[10px] mt-1 ${i <= currentIdx ? 'text-amber-700 font-semibold' : 'text-stone-400'}`}>
                    {STATUS_LABELS[s]}
                  </p>
                </div>
              ))}
            </div>
            <div className="h-1 bg-stone-200 rounded-full mt-2">
              <div
                className="h-1 bg-amber-600 rounded-full transition-all"
                style={{ width: `${((currentIdx + 1) / STATUS_STEPS.length) * 100}%` }}
              />
            </div>
          </div>
        )}

        <div className="border-t pt-4 mb-4">
          <p className="text-xs text-stone-500 mb-2">Détails</p>
          <ul className="space-y-2 text-sm">
            {order.items.map((it, idx) => (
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
          <div className="flex justify-between font-bold text-sm mt-2 pt-2 border-t">
            <span>Total</span>
            <span className="text-amber-700">{formatPrice(order.total)}</span>
          </div>
        </div>

        <div className="text-xs text-stone-500 space-y-1">
          <p>Mode : {order.service_mode === 'sur-place' ? 'Sur place' : order.service_mode === 'a-emporter' ? 'À emporter' : 'Livraison'}</p>
          {order.table_name && <p>Table : {order.table_name}</p>}
          <p>Commandé le {new Date(order.created_at).toLocaleString('fr-FR')}</p>
        </div>

        <div className="mt-6 text-center">
          <Link href="/" className="text-xs text-stone-400 hover:text-stone-600">← Retour à l&apos;accueil</Link>
        </div>
      </div>
    </div>
  )
}


