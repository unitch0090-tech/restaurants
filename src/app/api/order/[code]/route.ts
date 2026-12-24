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
    .select('id, order_code, tracking_token, status, total, items, service_mode, created_at, customer_name, table_name')
    .eq('tracking_token', code)
    .maybeSingle()

  if (error) {
    console.error('[api/order] error =', JSON.stringify(error))
    return NextResponse.json(
      {
        error: error.message || 'La base de données a refusé la lecture de la commande.',
        code: error.code ?? null,
      },
      { status: 500 }
    )
  }
  if (!data) {
    return NextResponse.json({ error: 'Aucune commande trouvée avec ce code.' }, { status: 404 })
  }
  return NextResponse.json({ order: data })
}



