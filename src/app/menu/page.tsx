export const instant = false

import MenuClient from './MenuClient'
import { createClient } from '@/lib/supabase/server'
import type { Dish } from '@/components/DishCard'

export default async function MenuPage() {
  const supabase = await createClient()
  const { data } = await supabase
    .from('dishes')
    .select('id,name,description,price,images,category,variants')
    .eq('is_active', true)
    .order('id', { ascending: true })

  const dishes: Dish[] = (data ?? []).map((d) => ({
    id: d.id,
    name: d.name ?? 'Sans nom',
    description: d.description ?? '',
    price: Number(d.price ?? 0),
    images: Array.isArray(d.images) ? d.images.filter(Boolean) : [],
    category: d.category ?? 'Autres',
    variants: Array.isArray(d.variants) ? d.variants : null,
  }))

  return <MenuClient initialDishes={dishes} />
}
