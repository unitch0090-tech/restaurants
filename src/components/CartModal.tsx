'use client'
import { useState } from 'react'
import { useCart } from '@/context/CartContext'
import { formatPrice } from '@/lib/utils/formatPrice'
import { createClient } from '@/lib/supabase/client'
import { useAuth } from '@/context/AuthContext'
import { addStoredOrder } from '@/lib/utils/orderStorage'

type Step = 'cart' | 'checkout' | 'confirm' | 'success'

export default function CartModal({
  open,
  onClose,
  tableId,
  tableName,
}: {
  open: boolean
  onClose: () => void
  tableId?: number
  tableName?: string
}) {
  const { items, total, updateQty, removeItem } = useCart()
  const { user } = useAuth()
  const supabase = createClient()

  const [step, setStep] = useState<Step>('cart')
  const [serviceMode, setServiceMode] = useState<'sur-place' | 'a-emporter' | 'livraison'>(
    tableId ? 'sur-place' : 'a-emporter'
  )
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [quartier, setQuartier] = useState('')
  const [note, setNote] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  if (!open) return null

  function resetAndClose() {
    setStep('cart')
    setError('')
    setServiceMode(tableId ? 'sur-place' : 'a-emporter')
    setName('')
    setPhone('')
    setQuartier('')
    setNote('')
    onClose()
  }

  async function submitOrder() {
    if (loading) return
    if (items.length === 0) {
      setError('Votre panier est vide.')
      setStep('cart')
      return
    }
    if (serviceMode === 'livraison' && (!name || !phone || !quartier)) {
      setError('Nom, téléphone et quartier sont obligatoires pour la livraison.')
      return
    }
    setLoading(true)
    setError('')

    try {
      const { data: inserted, error: err } = await supabase.from('orders').insert({
        user_id: user?.id ?? null,
        customer_name: name || null,
        customer_phone: phone || null,
        customer_quartier: quartier || null,
        customer_email: user?.email ?? null,
        table_id: tableId ?? null,
        table_name: tableName ?? null,
        service_mode: serviceMode,
        note: note || null,
        items: items.map((i) => ({
          dishId: i.dishId,
          name: i.name,
          price: i.price,
          quantity: i.quantity,
          image: i.image ?? null,
          variant: i.variant ?? null,
        })),
        total,
        status: 'en-attente',
      })
        .select('order_code')
        .single()

      if (err) {
        console.error('Échec de création de commande', err)
        setError(`Le serveur a renvoyé une erreur (${err.code || 'commande'}). La commande peut avoir été enregistrée : consultez « Mes commandes » avant de réessayer.`)
        return
      }
      const orderCode = inserted?.order_code
      if (!orderCode) {
        setError('La commande a été enregistrée, mais son numéro de suivi est indisponible. Contactez le restaurant avant de réessayer.')
        return
      }
      addStoredOrder(orderCode)
      window.location.href = `/order/${orderCode}`
    } catch (err) {
      console.error('Échec de création de commande', err)
      setError('La réponse du serveur a été interrompue. La commande peut avoir été enregistrée : consultez « Mes commandes » avant de réessayer.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div
      className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center"
      onClick={resetAndClose}
    >
      <div
        className="bg-white rounded-t-2xl sm:rounded-2xl w-full max-w-md max-h-[92dvh] sm:max-h-[90vh] overflow-y-auto p-4 sm:p-5 pb-[calc(1rem+env(safe-area-inset-bottom))]"
        onClick={(e) => e.stopPropagation()}
      >
        {step === 'cart' && (
          <>
            <h2 className="text-xl font-bold mb-4">Votre panier</h2>
            {items.length === 0 ? (
              <p className="text-stone-500 text-center py-8">Panier vide</p>
            ) : (
              <>
                <ul className="space-y-3">
                  {items.map((i) => (
                    <li key={`${i.dishId}-${i.variant ?? ''}`} className="flex gap-3 items-center">
                      {i.image && (
                        <img src={i.image} alt={i.name} className="w-14 h-14 rounded-lg object-cover" />
                      )}
                      <div className="flex-1">
                        <p className="font-medium">{i.name}</p>
                        {i.variant && <p className="text-xs text-stone-500">{i.variant}</p>}
                        <p className="text-sm text-amber-700 font-semibold">{formatPrice(i.price)}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => updateQty(i.dishId, i.variant, i.quantity - 1)}
                          className="w-7 h-7 border rounded-full"
                        >−</button>
                        <span>{i.quantity}</span>
                        <button
                          onClick={() => updateQty(i.dishId, i.variant, i.quantity + 1)}
                          className="w-7 h-7 border rounded-full"
                        >+</button>
                        <button
                          onClick={() => removeItem(i.dishId, i.variant)}
                          className="text-red-500 text-sm ml-2"
                        >✕</button>
                      </div>
                    </li>
                  ))}
                </ul>
                <div className="mt-4 border-t pt-4">
                  <div className="flex justify-between font-bold text-lg">
                    <span>Total</span>
                    <span className="text-amber-700">{formatPrice(total)}</span>
                  </div>
                  <button
                    onClick={() => setStep('checkout')}
                    className="w-full mt-4 bg-amber-600 text-white py-3 rounded-full font-semibold hover:bg-amber-700"
                  >
                    Valider le panier
                  </button>
                </div>
              </>
            )}
          </>
        )}

        {step === 'checkout' && (
          <>
            <h2 className="text-xl font-bold mb-4">Mode de service</h2>

            {!tableId && (
              <div className="flex gap-2 mb-4">
                {(['sur-place', 'a-emporter', 'livraison'] as const).map((m) => (
                  <button
                    key={m}
                    onClick={() => setServiceMode(m)}
                    className={`flex-1 py-2 rounded-xl text-sm font-medium border transition ${
                      serviceMode === m
                        ? 'bg-amber-600 text-white border-amber-600'
                        : 'bg-white text-stone-700 border-stone-200'
                    }`}
                  >
                    {m === 'sur-place' ? 'Sur place' : m === 'a-emporter' ? 'À emporter' : 'Livraison'}
                  </button>
                ))}
              </div>
            )}

            {tableId && (
              <p className="text-sm text-stone-600 mb-4">
                Commande pour la table <span className="font-semibold">{tableName}</span> (sur place).
              </p>
            )}

            {serviceMode === 'livraison' && (
              <div className="space-y-3 mb-4">
                <input
                  type="text"
                  placeholder="Votre nom *"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 border rounded-xl text-sm"
                />
                <input
                  type="tel"
                  placeholder="Téléphone *"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3 py-2 border rounded-xl text-sm"
                />
                <input
                  type="text"
                  placeholder="Quartier *"
                  value={quartier}
                  onChange={(e) => setQuartier(e.target.value)}
                  className="w-full px-3 py-2 border rounded-xl text-sm"
                />
              </div>
            )}

            <textarea
              placeholder="Note pour la cuisine (optionnel)"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={2}
              className="w-full px-3 py-2 border rounded-xl text-sm mb-4"
            />

            {error && <p className="text-red-600 text-sm mb-3">{error}</p>}

            <div className="flex gap-2">
              <button
                onClick={() => setStep('cart')}
                className="flex-1 py-3 rounded-full border font-semibold"
              >
                Retour
              </button>
              <button
                onClick={() => setStep('confirm')}
                className="flex-1 bg-amber-600 text-white py-3 rounded-full font-semibold hover:bg-amber-700"
              >
                Continuer
              </button>
            </div>
          </>
        )}

        {step === 'confirm' && (
          <>
            <h2 className="text-xl font-bold mb-4">Récapitulatif</h2>
            <ul className="space-y-2 text-sm mb-4">
              {items.map((i) => (
                <li key={`${i.dishId}-${i.variant ?? ''}`} className="flex justify-between">
                  <span>
                    {i.quantity}× {i.name}
                    {i.variant ? ` (${i.variant})` : ''}
                  </span>
                  <span>{formatPrice(i.price * i.quantity)}</span>
                </li>
              ))}
            </ul>
            <div className="border-t pt-3 flex justify-between font-bold text-lg mb-4">
              <span>Total</span>
              <span className="text-amber-700">{formatPrice(total)}</span>
            </div>
            <p className="text-xs text-stone-500 mb-4">
              Mode : {serviceMode === 'sur-place' ? 'Sur place' : serviceMode === 'a-emporter' ? 'À emporter' : 'Livraison'}
              {tableName && ` — Table ${tableName}`}
            </p>
            {error && <p className="text-red-600 text-sm mb-3">{error}</p>}
            <div className="flex gap-2">
              <button
                onClick={() => setStep('checkout')}
                className="flex-1 py-3 rounded-full border font-semibold"
              >
                Modifier
              </button>
              <button
                onClick={submitOrder}
                disabled={loading || items.length === 0}
                className="flex-1 bg-amber-600 text-white py-3 rounded-full font-semibold hover:bg-amber-700 disabled:opacity-50"
              >
                {loading ? 'Envoi...' : 'Confirmer la commande'}
              </button>
            </div>
          </>
        )}

        {step === 'success' && (
          <div className="text-center py-6">
            <div className="text-5xl mb-3">✅</div>
            <h2 className="text-xl font-bold mb-2">Commande enregistrée !</h2>
            <p className="text-sm text-stone-600 mb-6">
              Nous préparons votre commande. Vous serez contacté si besoin.
            </p>
            <button
              onClick={resetAndClose}
              className="bg-amber-600 text-white px-6 py-2.5 rounded-full font-semibold hover:bg-amber-700"
            >
              Fermer
            </button>
          </div>
        )}
      </div>
    </div>
  )
}









