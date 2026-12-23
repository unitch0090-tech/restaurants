import { NextResponse } from 'next/server'
import { connection } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ code: string }> }
) {
  await connection()
  const { code } = await params
  console.log('[api/order] code =', JSON.stringify(code))

  const supabase = createAdminClient()
  const { data, error } = await supabase
    .from('orders')
    .select('id, order_code, status, total, items, service_mode, created_at, customer_name, table_name')
    .eq('order_code', code)
    .single()

  if (error) {
    console.error('[api/order] error =', JSON.stringify(error))
    return NextResponse.json({ error: error.message ?? 'Commande introuvable' }, { status: 404 })
  }
  return NextResponse.json({ order: data })
}



