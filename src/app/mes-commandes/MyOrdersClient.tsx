'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { getStoredOrders, removeStoredOrder, clearStoredOrders } from '@/lib/utils/orderStorage'
import { clearStoredReservations, getStoredReservations, removeStoredReservation } from '@/lib/utils/reservationStorage'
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

type Reservation = {
  id: number
  reservation_date: string
  reservation_time: string
  guests: number
  table_name: string | null
  status: string
  note: string | null
  created_at: string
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

const RESERVATION_STATUS_LABELS: Record<string, string> = {
  'en-attente': 'En attente',
  confirmee: 'Confirmée',
  annulee: 'Annulée',
}

const RESERVATION_STATUS_COLORS: Record<string, string> = {
  'en-attente': 'bg-yellow-100 text-yellow-700',
  confirmee: 'bg-green-100 text-green-700',
  annulee: 'bg-red-100 text-red-700',
}

type ConfirmAction =
  | { kind: 'order'; orderCode: string; label: string }
  | { kind: 'reservation'; reservationId: number }
  | { kind: 'all' }

export default function MyOrdersClient() {
  const router = useRouter()
  const [orders, setOrders] = useState<Order[]>([])
  const [reservations, setReservations] = useState<Reservation[]>([])
  const [loading, setLoading] = useState(true)
  const [codes, setCodes] = useState<string[]>([])
  const [confirmAction, setConfirmAction] = useState<ConfirmAction | null>(null)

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

      const storedReservations = getStoredReservations()
      if (storedReservations.length > 0) {
        const reservationResponse = await fetch(
          `/api/reservations?ids=${storedReservations.map((reservation) => reservation.id).join(',')}`,
          { cache: 'no-store' }
        )
        const reservationJson = await reservationResponse.json()
        if (active) setReservations(Array.isArray(reservationJson.reservations) ? reservationJson.reservations : [])
      } else {
        setReservations([])
      }
      setLoading(false)
    }

    void loadOrders()
    const interval = window.setInterval(loadOrders, 15000)
    return () => {
      active = false
      window.clearInterval(interval)
    }
  }, [])

  function handleRemoveOrder(orderCode: string) {
    removeStoredOrder(orderCode)
    setOrders((prev) => prev.filter((order) => order.order_code !== orderCode))
    setCodes((prev) => prev.filter((code) => code !== orderCode))
  }

  function handleRemoveReservation(reservationId: number) {
    removeStoredReservation(reservationId)
    setReservations((prev) => prev.filter((reservation) => reservation.id !== reservationId))
  }

  function handleClear() {
    clearStoredOrders()
    clearStoredReservations()
    setOrders([])
    setReservations([])
    setCodes([])
  }

  function confirmRemoval() {
    if (!confirmAction) return
    if (confirmAction.kind === 'order') handleRemoveOrder(confirmAction.orderCode)
    if (confirmAction.kind === 'reservation') handleRemoveReservation(confirmAction.reservationId)
    if (confirmAction.kind === 'all') handleClear()
    setConfirmAction(null)
  }

  const confirmationDescription =
    confirmAction?.kind === 'order'
      ? `Retirer la commande #${confirmAction.label} de cette liste ?`
      : confirmAction?.kind === 'reservation'
        ? `Retirer la réservation #${confirmAction.reservationId} de cette liste ?`
        : 'Effacer toutes les commandes et réservations affichées sur cet appareil ?'

  if (loading) {
    return <p className="p-8 text-center text-stone-500">Chargement...</p>
  }

  if (codes.length === 0 && reservations.length === 0) {
    return (
      <div className="min-h-screen bg-stone-50 flex items-center justify-center p-6">
        <div className="bg-white rounded-2xl shadow p-6 text-center max-w-sm">
          <div className="text-4xl mb-2">🧾</div>
          <h1 className="text-lg font-bold text-gray-900 mb-1">Aucune commande ou réservation</h1>
          <p className="text-sm text-gray-500 mb-4">
            Vous n&apos;avez pas encore passé de commande ou effectué de réservation depuis ce téléphone.
          </p>
          <div className="flex justify-center gap-2">
            <Link href="/menu" className="bg-amber-600 text-white px-5 py-2.5 rounded-full font-semibold text-sm">
              Voir le menu
            </Link>
            <Link href="/reservation" className="border border-amber-600 text-amber-700 px-5 py-2.5 rounded-full font-semibold text-sm">
              Réserver
            </Link>
          </div>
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
            onClick={() => setConfirmAction({ kind: 'all' })}
            className="text-xs text-red-600 hover:text-red-700 font-semibold"
          >
            Tout effacer
          </button>
        </div>

        {reservations.length > 0 && (
          <section className="mb-6">
            <h2 className="mb-3 text-lg font-bold text-gray-900">Mes réservations</h2>
            <div className="space-y-3">
              {reservations.map((reservation) => (
                <div key={reservation.id} className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-bold text-gray-900">Réservation #{reservation.id}</p>
                      <p className="text-xs text-gray-500">
                        {new Date(`${reservation.reservation_date}T${reservation.reservation_time}`).toLocaleString('fr-FR')}
                      </p>
                    </div>
                    <span className={`rounded-full px-2 py-1 text-[10px] font-semibold ${RESERVATION_STATUS_COLORS[reservation.status] ?? 'bg-gray-100 text-gray-700'}`}>
                      {RESERVATION_STATUS_LABELS[reservation.status] ?? reservation.status}
                    </span>
                  </div>
                  <div className="mt-3 border-t pt-3 text-xs text-stone-600">
                    {reservation.guests} personne{reservation.guests > 1 ? 's' : ''}
                    {reservation.table_name ? ` · Table ${reservation.table_name}` : ''}
                  </div>
                  {reservation.note && (
                    <p className="mt-2 text-xs text-stone-500">Note : {reservation.note}</p>
                  )}
                  <button
                    onClick={() => setConfirmAction({ kind: 'reservation', reservationId: reservation.id })}
                    className="mt-3 w-full rounded-lg border border-gray-300 py-2 text-xs font-semibold text-gray-700 hover:bg-stone-50"
                  >
                    Retirer
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}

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
                  onClick={() => setConfirmAction({ kind: 'order', orderCode: o.order_code, label: o.order_code })}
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

      {confirmAction && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 p-4"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setConfirmAction(null)
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirmation-title"
            className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-xl"
          >
            <h2 id="confirmation-title" className="text-lg font-bold text-gray-900">Confirmer la suppression</h2>
            <p className="mt-2 text-sm text-gray-600">{confirmationDescription}</p>
            <p className="mt-2 text-xs text-gray-500">
              Cette action retire uniquement l’élément de la liste sur cet appareil. Elle n’annule pas la commande ou la réservation réelle.
            </p>
            <div className="mt-5 flex gap-3">
              <button
                type="button"
                onClick={() => setConfirmAction(null)}
                className="flex-1 rounded-lg border border-gray-300 py-2.5 text-sm font-semibold text-gray-700 hover:bg-stone-50"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={confirmRemoval}
                className="flex-1 rounded-lg bg-red-600 py-2.5 text-sm font-semibold text-white hover:bg-red-700"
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



