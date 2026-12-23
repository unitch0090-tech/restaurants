'use client'
import { useState } from 'react'
import { formatPrice } from '@/lib/utils/formatPrice'

export type Dish = {
  id: number
  name: string
  description: string
  price: number
  images: string[]
  category: string
  variants: { name: string; price: number }[] | null
}

export default function DishCard({
  dish,
  onSelect,
}: {
  dish: Dish
  onSelect?: (dish: Dish) => void
}) {
  const [imgIdx, setImgIdx] = useState(0)
  const images = dish.images.length > 0 ? dish.images : ['/placeholder.svg']

  return (
    <div
      onClick={() => onSelect?.(dish)}
      className="bg-white rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition cursor-pointer"
    >
      <div className="relative aspect-square bg-stone-100">
        <img src={images[imgIdx]} alt={dish.name} className="w-full h-full object-cover" />
        {images.length > 1 && (
          <>
            <button
              onClick={(e) => { e.stopPropagation(); setImgIdx((i) => (i - 1 + images.length) % images.length) }}
              className="absolute left-2 top-1/2 -translate-y-1/2 bg-white/80 rounded-full w-8 h-8"
            >‹</button>
            <button
              onClick={(e) => { e.stopPropagation(); setImgIdx((i) => (i + 1) % images.length) }}
              className="absolute right-2 top-1/2 -translate-y-1/2 bg-white/80 rounded-full w-8 h-8"
            >›</button>
          </>
        )}
      </div>
      <div className="p-3">
        <h3 className="font-semibold text-stone-900 truncate">{dish.name}</h3>
        <p className="text-xs text-stone-500 line-clamp-2 h-8">{dish.description}</p>
        <div className="flex items-center justify-between mt-2">
          <span className="font-bold text-amber-700">{formatPrice(dish.price)}</span>
          <button
            onClick={(e) => { e.stopPropagation(); onSelect?.(dish) }}
            className="bg-amber-600 text-white w-8 h-8 rounded-full text-lg leading-none hover:bg-amber-700"
          >+</button>
        </div>
      </div>
    </div>
  )
}
