import { NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const customerName = typeof body?.customerName === 'string' ? body.customerName.trim() : ''
    const customerPhone = typeof body?.customerPhone === 'string' ? body.customerPhone.trim() : ''
    const customerEmail = typeof body?.customerEmail === 'string' ? body.customerEmail.trim() : ''
    const reservationDate = typeof body?.reservationDate === 'string' ? body.reservationDate : ''
    const reservationTime = typeof body?.reservationTime === 'string' ? body.reservationTime : ''
    const guests = Number(body?.guests)
    const tableId = body?.tableId ? Number(body.tableId) : null
    const tableName = typeof body?.tableName === 'string' ? body.tableName.trim() || null : null
    const note = typeof body?.note === 'string' ? body.note.trim() || null : null

    if (!customerName || !customerPhone || !reservationDate || !reservationTime || !Number.isFinite(guests) || guests < 1) {
      return NextResponse.json({ error: 'Informations de réservation invalides.' }, { status: 400 })
    }

    const supabase = createAdminClient()
    const { data, error } = await supabase
      .from('reservations')
      .insert({
        customer_name: customerName,
        customer_phone: customerPhone,
        customer_email: customerEmail || null,
        reservation_date: reservationDate,
        reservation_time: reservationTime,
        guests,
        table_id: tableId,
        table_name: tableName,
        note,
        status: 'en-attente',
      })
      .select('id')
      .single()

    if (error) {
      console.error(error)
      return NextResponse.json({ error: 'Impossible d’enregistrer la réservation.' }, { status: 500 })
    }

    return NextResponse.json({ reservation: data })
  } catch (error) {
    console.error(error)
    return NextResponse.json({ error: 'Requête invalide.' }, { status: 400 })
  }
}

export async function GET(request: Request) {
  const idsParam = new URL(request.url).searchParams.get('ids') ?? ''
  const ids = [...new Set(idsParam.split(',').map((value) => Number(value)).filter((value) => Number.isInteger(value) && value > 0))].slice(0, 50)
  if (ids.length === 0) return NextResponse.json({ reservations: [] })

  const supabase = createAdminClient()
  const { data, error } = await supabase
    .from('reservations')
    .select('id, customer_name, customer_phone, customer_email, reservation_date, reservation_time, guests, table_name, status, note, created_at')
    .in('id', ids)

  if (error) {
    console.error(error)
    return NextResponse.json({ error: 'Impossible de charger les réservations.' }, { status: 500 })
  }

  const byId = new Map((data ?? []).map((reservation) => [reservation.id, reservation]))
  return NextResponse.json({ reservations: ids.map((id) => byId.get(id)).filter(Boolean) })
}
