import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import DashboardClient from './DashboardClient'

import { Suspense } from 'react'
import { connection } from 'next/server'

export const instant = false

export default function DashboardPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-stone-500">Chargement...</div>}>
      <DashboardContent />
    </Suspense>
  )
}

async function DashboardContent() {
  await connection()
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single()

  if (profile?.role !== 'admin' && profile?.role !== 'cuisine') {
    redirect('/dashboard/orders')
  }

  const now = new Date()
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0).toISOString()
  const end = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999).toISOString()
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`

  const [{ data: initialOrders }, { data: initialReservations }, { data: initialDishes }] = await Promise.all([
    supabase
      .from('orders')
      .select('id,customer_email,service_mode,note,total,status,created_at,items')
      .gte('created_at', start)
      .lte('created_at', end)
      .order('created_at', { ascending: false }),
    supabase
      .from('reservations')
      .select('id,customer_name,customer_phone,customer_email,reservation_date,reservation_time,guests,table_name,status,note,created_at')
      .gte('reservation_date', today)
      .lte('reservation_date', today)
      .order('reservation_date', { ascending: true }),
    supabase
      .from('dishes')
      .select('id,name,description,price,category,images,variants,is_active')
      .order('id', { ascending: true }),
  ])

  return (
    <DashboardClient
      initialOrders={(initialOrders ?? []) as never[]}
      initialReservations={(initialReservations ?? []) as never[]}
      initialDishes={(initialDishes ?? []) as never[]}
    />
  )
}
