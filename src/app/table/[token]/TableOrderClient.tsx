'use client'
import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { useCart } from '@/context/CartContext'
import DishCard, { type Dish } from '@/components/DishCard'
import DishModal from '@/components/DishModal'
import CartModal from '@/components/CartModal'

type Table = {
  id: number
  name: string
  qr_token: string
  is_active: boolean
}

export default function TableOrderClient() {
  const params = useParams<{ token: string }>()
  const token = params.token
  const supabase = createClient()
  const { count } = useCart()

  const [table, setTable] = useState<Table | null>(null)
  const [dishes, setDishes] = useState<Dish[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [cartOpen, setCartOpen] = useState(false)
  const [selected, setSelected] = useState<Dish | null>(null)

  useEffect(() => {
    async function load() {
      setLoading(true)
      const { data: tableData, error: tableError } = await supabase
        .from('tables')
        .select('*')
        .eq('qr_token', token)
        .eq('is_active', true)
        .maybeSingle()

      if (tableError || !tableData) {
        setError('Table introuvable ou inactive.')
        setLoading(false)
        return
      }

      setTable(tableData as Table)

      const { data: dishData, error: dishError } = await supabase
        .from('dishes')
        .select('*')
        .eq('is_active', true)
        .order('id', { ascending: true })

      if (dishError) {
        console.error(dishError)
        setError(dishError.message)
      } else {
        setDishes(
          (dishData ?? []).map((d) => ({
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
      setLoading(false)
    }
    load()
  }, [token, supabase])

  if (loading) {
    return <p className="p-8 text-center text-gray-500">Chargement...</p>
  }

  if (error || !table) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="bg-white rounded-2xl shadow p-6 text-center max-w-sm">
          <p className="text-red-600 font-semibold mb-2">Erreur</p>
          <p className="text-sm text-gray-600">{error || 'Table introuvable.'}</p>
          <Link href="/" className="block mt-4 text-amber-600 text-sm">← Retour à l’accueil</Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-stone-50 pb-24">
      <header className="sticky top-0 bg-white/95 backdrop-blur-md shadow-sm z-30">
        <div className="max-w-4xl mx-auto px-3 sm:px-4 h-14 flex items-center justify-between gap-2">
          <Link href="/" className="shrink-0 text-amber-700 font-bold text-sm sm:text-lg">← Accueil</Link>
          <h1 className="min-w-0 truncate text-center font-bold text-gray-900 text-sm sm:text-base">Table {table.name}</h1>
          <div className="w-14 sm:w-16" />
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-3 sm:px-4 py-4 sm:py-6">
        <div className="grid grid-cols-1 min-[380px]:grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {dishes.map((dish) => (
            <DishCard key={dish.id} dish={dish} onSelect={setSelected} />
          ))}
        </div>
      </main>

      <div className="fixed bottom-0 left-0 right-0 bg-white border-t shadow-lg z-40">
        <div className="max-w-4xl mx-auto px-3 sm:px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] flex items-center justify-between gap-3">
          <span className="text-sm text-gray-600">
            {count > 0 ? `${count} article${count > 1 ? 's' : ''}` : 'Panier vide'}
          </span>
          <button
            onClick={() => setCartOpen(true)}
            className="shrink-0 bg-amber-600 text-white px-4 sm:px-6 py-2.5 rounded-full text-sm sm:text-base font-semibold hover:bg-amber-700 active:scale-95 transition"
          >
            Voir le panier
          </button>
        </div>
      </div>

      {selected && <DishModal key={selected.id} dish={selected} onClose={() => setSelected(null)} />}
      <CartModal
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        tableId={table.id}
        tableName={table.name}
      />
    </div>
  )
}
