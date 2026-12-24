'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import DishCard, { type Dish } from './DishCard'

export default function Menu() {
  const [dishes, setDishes] = useState<Dish[]>([])
  const supabase = createClient()

  useEffect(() => {
    supabase
      .from('dishes')
      .select('*')
      .eq('is_active', true)
      .order('id', { ascending: true })
      .limit(6)
      .then(({ data }) => {
        if (data) {
          setDishes(
            data.map((d) => ({
              id: d.id,
              name: d.name ?? 'Sans nom',
              description: d.description ?? '',
              price: Number(d.price ?? 0),
              images: Array.isArray(d.images) ? d.images.filter(Boolean) : [],
              category: d.category ?? 'Autres',
              variants: Array.isArray(d.variants) ? d.variants : null,
            }))
          )
        }
      })
  }, [supabase])

  return (
    <section className="py-20 bg-stone-50">
      <div className="max-w-6xl mx-auto px-4">
        <h2 className="text-3xl font-bold text-stone-900 text-center mb-2">Nos plats</h2>
        <p className="text-center text-stone-600 mb-10">Un aperçu de notre carte</p>
        <div className="grid grid-cols-1 min-[380px]:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
          {dishes.map((d) => (
            <DishCard key={d.id} dish={d} />
          ))}
        </div>
        <div className="text-center mt-10">
          <Link
            href="/menu"
            className="inline-block bg-amber-600 text-white px-8 py-3 rounded-full font-semibold hover:bg-amber-700"
          >
            Voir tout le menu
          </Link>
        </div>
      </div>
    </section>
  )
}
