import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { sendPushToUser } from '@/lib/push/send'

export async function POST(req: NextRequest) {
  try {
    const { type, record } = await req.json()
    const supabase = createAdminClient()

    const { data: profiles } = await supabase
      .from('profiles')
      .select('id')
      .in('role', ['admin', 'staff', 'cuisine'])

    if (!profiles) return NextResponse.json({ ok: true })

    const payload =
      type === 'order'
        ? {
            title: '🛎️ Nouvelle commande',
            body: `${record.customer_name ?? 'Client'} — ${record.total} FCFA`,
            url: `${process.env.NEXT_PUBLIC_APP_URL}/dashboard/orders`,
          }
        : {
            title: '📅 Nouvelle réservation',
            body: `${record.customer_name} — ${record.guests} pers. le ${record.reservation_date}`,
            url: `${process.env.NEXT_PUBLIC_APP_URL}/dashboard/reservations`,
          }

    await Promise.all(profiles.map((p) => sendPushToUser(p.id, payload)))
    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error(err)
    return NextResponse.json({ ok: false }, { status: 500 })
  }
}
