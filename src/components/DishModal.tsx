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
        className="bg-white rounded-t-2xl sm:rounded-2xl w-full max-w-md max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {dish.images[0] && (
          <img src={dish.images[0]} alt={dish.name} className="w-full aspect-video object-cover rounded-t-2xl" />
        )}
        <div className="p-5">
          <h2 className="text-xl font-bold text-stone-900">{dish.name}</h2>
          <p className="text-sm text-stone-600 mt-1">{dish.description}</p>

          {dish.variants && dish.variants.length > 0 && (
            <div className="mt-4">
              <label className="text-sm font-medium text-stone-700">Variante</label>
              <select
                value={variant}
                onChange={(e) => setVariant(e.target.value)}
                className="w-full mt-1 px-3 py-2 border rounded-xl"
              >
                {dish.variants.map((v) => (
                  <option key={v.name} value={v.name}>
                    {v.name} — {formatPrice(v.price)}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="flex items-center justify-between mt-5">
            <span className="text-2xl font-bold text-amber-700">{formatPrice(price)}</span>
            <button
              onClick={handleAdd}
              className="bg-amber-600 text-white px-5 py-2.5 rounded-full font-semibold hover:bg-amber-700"
            >
              + Ajouter au panier
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
