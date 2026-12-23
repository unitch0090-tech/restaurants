import { createAdminClient } from '@/lib/supabase/admin'

export async function GET() {
  const supabase = createAdminClient()
  const { data, error } = await supabase
    .from('orders')
    .select('id, order_code, status')
    .eq('order_code', 'ORD-20261223-000024')
    .single()

  return Response.json({ data, error, hasKey: !!process.env.SUPABASE_SERVICE_ROLE_KEY })
}
