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

  return <DashboardClient />
}
