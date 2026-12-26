'use client'
import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import DishCard, { type Dish } from '@/components/DishCard'
import DishModal from '@/components/DishModal'
import CartModal from '@/components/CartModal'
import { useCart } from '@/context/CartContext'
import TrackOrderButton from '@/components/TrackOrderButton'

export default function MenuClient({ initialDishes }: { initialDishes: Dish[] }) {
  const router = useRouter()
  const [dishes] = useState<Dish[]>(initialDishes)
  const loading = false
  const error = ''
  const [cartOpen, setCartOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('Tous')
  const [selected, setSelected] = useState<Dish | null>(null)
  const { count } = useCart()

  const categories = ['Tous', ...Array.from(new Set(dishes.map((d) => d.category)))]

  const filteredDishes = dishes.filter((dish) => {
    const matchCategory = category === 'Tous' || dish.category === category
    const q = search.trim().toLowerCase()
    const matchSearch =
      q === '' ||
      dish.name.toLowerCase().includes(q) ||
      dish.description.toLowerCase().includes(q)
    return matchCategory && matchSearch
  })

  return (
    <div className="min-h-screen bg-stone-50 pb-24">
      <header className="sticky top-0 bg-white/95 backdrop-blur-md shadow-sm z-30">
        <div className="max-w-4xl mx-auto px-4 h-14 flex items-center justify-between">
          <button onClick={() => router.back()} className="text-amber-700 font-bold text-lg hover:underline">← Retour</button>
          <h1 className="font-bold text-gray-900">Notre Menu</h1>
          <TrackOrderButton variant="menu" />
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-4 pt-4">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Rechercher un plat..."
          className="w-full px-4 py-2.5 border border-gray-300 rounded-xl text-sm focus:ring-2 focus:ring-amber-500 focus:border-transparent outline-none"
        />

        <div className="flex gap-2 mt-3 overflow-x-auto pb-2 -mx-1 px-1">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategory(cat)}
              className={`px-4 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition ${
                category === cat
                  ? 'bg-amber-600 text-white'
                  : 'bg-white text-gray-700 border border-gray-200 hover:bg-stone-100'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <main className="max-w-4xl mx-auto px-4 py-6">
        {loading ? (
          <p className="text-center text-gray-500 py-12">Chargement du menu...</p>
        ) : error ? (
          <p className="text-center text-red-600 py-12">Erreur : {error}</p>
        ) : filteredDishes.length === 0 ? (
          <p className="text-center text-gray-500 py-12">
            Aucun plat ne correspond à votre recherche.
          </p>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-2 sm:gap-3">
            {filteredDishes.map((dish) => (
              <DishCard key={dish.id} dish={dish} onSelect={setSelected} />
            ))}
          </div>
        )}
      </main>

      <div className="fixed bottom-0 left-0 right-0 bg-white border-t shadow-lg z-40">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between">
          <span className="text-sm text-gray-600">
            {count > 0 ? `${count} article${count > 1 ? 's' : ''}` : 'Panier vide'}
          </span>
          <button
            onClick={() => setCartOpen(true)}
            className="bg-amber-600 text-white px-6 py-2 rounded-full font-semibold hover:bg-amber-700 active:scale-95 transition"
          >
            Voir le panier
          </button>
        </div>
      </div>

      {selected && <DishModal key={selected.id} dish={selected} onClose={() => setSelected(null)} />}
      <CartModal open={cartOpen} onClose={() => setCartOpen(false)} />
    </div>
  )
}


