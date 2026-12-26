import Navbar from '@/components/Navbar'
import Hero from '@/components/Hero'
import About from '@/components/About'
import Menu from '@/components/Menu'
import Team from '@/components/Team'
import Gallery from '@/components/Gallery'
import Footer from '@/components/Footer'
import { createClient } from '@/lib/supabase/server'
import type { Dish } from '@/components/DishCard'
import { connection } from 'next/server'

export const instant = false

export default async function HomePage() {
  await connection()
  const supabase = await createClient()
  const { data } = await supabase
    .from('dishes')
    .select('id,name,description,price,images,category,variants')
    .eq('is_active', true)
    .order('id', { ascending: true })
    .limit(6)

  const dishes: Dish[] = (data ?? []).map((d) => ({
    id: d.id,
    name: d.name ?? 'Sans nom',
    description: d.description ?? '',
    price: Number(d.price ?? 0),
    images: Array.isArray(d.images) ? d.images.filter(Boolean) : [],
    category: d.category ?? 'Autres',
    variants: Array.isArray(d.variants) ? d.variants : null,
  }))

  return (
    <>
      <Navbar />
      <Hero />
      <About />
      <Menu dishes={dishes} />
      <Team />
      <Gallery />
      <Footer />
    </>
  )
}
