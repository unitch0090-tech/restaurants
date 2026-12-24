'use client'
import { useState } from 'react'
import { formatPrice } from '@/lib/utils/formatPrice'
import { useCart } from '@/context/CartContext'
import type { Dish } from './DishCard'

export default function DishModal({
  dish,
  onClose,
}: {
  dish: Dish
  onClose: () => void
}) {
  const { addItem } = useCart()
  const [variant, setVariant] = useState<string | undefined>(dish.variants?.[0]?.name)
  const price = dish.variants?.find((v) => v.name === variant)?.price ?? dish.price

  function handleAdd() {
    addItem({
      dishId: dish.id,
      name: dish.name,
      price,
      image: dish.images[0],
      variant,
    })
    onClose()
  }

  return (
    <div
      className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-t-2xl sm:rounded-2xl w-full max-w-md max-h-[92dvh] sm:max-h-[90vh] overflow-y-auto pb-[env(safe-area-inset-bottom)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex justify-end bg-white/95 backdrop-blur-sm px-3 pt-2 sm:hidden">
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-stone-100 text-xl leading-none text-stone-700"
            aria-label="Fermer"
          >
            ×
          </button>
        </div>
        {dish.images[0] && (
          <img src={dish.images[0]} alt={dish.name} className="w-full aspect-video object-cover rounded-t-2xl" />
        )}
        <div className="p-4 sm:p-5">
          <h2 className="text-xl font-bold text-stone-900">{dish.name}</h2>
          <p className="text-sm text-stone-600 mt-1">{dish.description}</p>

          {dish.variants && dish.variants.length > 0 && (
            <div className="mt-5">
              <p className="block text-sm font-semibold text-stone-700 mb-2">
                Variante
              </p>
              <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Choisir une variante">
                  {dish.variants.map((v) => (
                    <label
                      key={v.name}
                      className={`flex min-h-12 cursor-pointer items-center gap-2 rounded-xl border-2 px-3 py-2 text-sm transition ${
                        variant === v.name
                          ? 'border-amber-600 bg-amber-50 text-stone-900'
                          : 'border-stone-200 bg-white text-stone-700 hover:border-amber-300'
                      }`}
                    >
                      <input
                        type="radio"
                        name={`dish-variant-${dish.id}`}
                        value={v.name}
                        checked={variant === v.name}
                        onChange={() => setVariant(v.name)}
                        className="h-4 w-4 shrink-0 accent-amber-600"
                      />
                      <span className="min-w-0">
                        <span className="block truncate font-medium">{v.name}</span>
                        <span className="block text-xs text-stone-500">{formatPrice(v.price)}</span>
                      </span>
                    </label>
                  ))}
              </div>
            </div>
          )}

          <div className="flex items-center justify-between gap-3 mt-5">
            <span className="text-2xl font-bold text-amber-700">{formatPrice(price)}</span>
            <button
              onClick={handleAdd}
              className="shrink-0 bg-amber-600 text-white px-4 sm:px-5 py-3 rounded-full text-sm sm:text-base font-semibold hover:bg-amber-700"
            >
              + Ajouter au panier
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
