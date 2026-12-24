import { NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { createClient } from '@/lib/supabase/server'

const RATE_WINDOW_MS = 10 * 60 * 1000
const MAX_ORDERS_PER_WINDOW = 20
const recentOrders = new Map<string, { count: number; expiresAt: number }>()

type RequestedItem = {
  dishId: number
  quantity: number
  variant?: string | null
}

function allowRequest(request: Request) {
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim()
    || request.headers.get('x-real-ip')
  if (!ip) return true

  const now = Date.now()
  for (const [key, value] of recentOrders) {
    if (value.expiresAt <= now) recentOrders.delete(key)
  }
  const current = recentOrders.get(ip)
  if (!current || current.expiresAt <= now) {
    recentOrders.set(ip, { count: 1, expiresAt: now + RATE_WINDOW_MS })
    return true
  }
  if (current.count >= MAX_ORDERS_PER_WINDOW) return false
  current.count += 1
  return true
}

export async function POST(request: Request) {
  if (!allowRequest(request)) {
    return NextResponse.json({ error: 'Trop de commandes envoyées. Réessayez dans quelques minutes.' }, { status: 429 })
  }

  try {
    const body = await request.json()
    const serviceMode = body?.serviceMode
    const items = body?.items as RequestedItem[] | undefined
    const tableId = body?.tableId
    const customerName = typeof body?.customerName === 'string' ? body.customerName.trim() : ''
    const customerPhone = typeof body?.customerPhone === 'string' ? body.customerPhone.trim() : ''
    const customerQuartier = typeof body?.customerQuartier === 'string' ? body.customerQuartier.trim() : ''
    const note = typeof body?.note === 'string' ? body.note.trim() : ''

    if (!['sur-place', 'a-emporter', 'livraison'].includes(serviceMode)) {
      return NextResponse.json({ error: 'Mode de service invalide.' }, { status: 400 })
    }
    if (!Array.isArray(items) || items.length === 0 || items.length > 40) {
      return NextResponse.json({ error: 'Le panier est vide ou invalide.' }, { status: 400 })
    }
    if (items.some((item) => !Number.isSafeInteger(item?.dishId) || item.dishId <= 0
      || !Number.isSafeInteger(item?.quantity) || item.quantity < 1 || item.quantity > 50
      || (item.variant != null && (typeof item.variant !== 'string' || item.variant.length > 120)))) {
      return NextResponse.json({ error: 'Un article du panier est invalide.' }, { status: 400 })
    }
    if (serviceMode === 'livraison' && (!customerName || !customerPhone || !customerQuartier)) {
      return NextResponse.json({ error: 'Nom, téléphone et quartier sont obligatoires pour la livraison.' }, { status: 400 })
    }
    if (customerName.length > 120 || customerPhone.length > 40 || customerQuartier.length > 120 || note.length > 500) {
      return NextResponse.json({ error: 'Un champ de la commande est trop long.' }, { status: 400 })
    }
    if (tableId != null && (!Number.isSafeInteger(tableId) || tableId <= 0)) {
      return NextResponse.json({ error: 'Table invalide.' }, { status: 400 })
    }

    const admin = createAdminClient()
    let tableName: string | null = null
    if (tableId != null) {
      const { data: table, error } = await admin
        .from('tables')
        .select('id, name, is_active')
        .eq('id', tableId)
        .maybeSingle()
      if (error || !table?.is_active) {
        return NextResponse.json({ error: 'Cette table est introuvable ou inactive.' }, { status: 400 })
      }
      tableName = table.name
    }

    const dishIds = [...new Set(items.map((item) => item.dishId))]
    const { data: dishes, error: dishesError } = await admin
      .from('dishes')
      .select('id, name, price, images, variants, is_active')
      .in('id', dishIds)
    if (dishesError) {
      console.error('[api/orders] dish lookup failed', dishesError)
      return NextResponse.json({
        error: `Erreur Supabase pendant la lecture des plats (${dishesError.code ?? 'sans code'}): ${dishesError.message}`,
      }, { status: 500 })
    }

    const activeDishes = new Map((dishes ?? []).filter((dish) => dish.is_active).map((dish) => [dish.id, dish]))
    if (activeDishes.size !== dishIds.length) {
      return NextResponse.json({ error: 'Un plat du panier n’est plus disponible. Actualisez le menu.' }, { status: 400 })
    }

    const verifiedItems = items.map((item) => {
      const dish = activeDishes.get(item.dishId)!
      const variants = Array.isArray(dish.variants) ? dish.variants : []
      const selectedVariant = item.variant == null
        ? null
        : variants.find((variant: { name?: string }) => variant.name === item.variant)
      if (item.variant != null && !selectedVariant) return null
      const unitPrice = selectedVariant ? Number(selectedVariant.price) : Number(dish.price)
      if (!Number.isSafeInteger(unitPrice) || unitPrice < 0) return null
      return {
        dishId: dish.id,
        name: dish.name,
        price: unitPrice,
        quantity: item.quantity,
        image: Array.isArray(dish.images) ? dish.images[0] ?? null : null,
        variant: selectedVariant?.name ?? null,
      }
    })
    if (verifiedItems.some((item) => item === null)) {
      return NextResponse.json({ error: 'Une variante n’est plus disponible. Actualisez le menu.' }, { status: 400 })
    }

    const total = verifiedItems.reduce((sum, item) => sum + item!.price * item!.quantity, 0)
    if (!Number.isSafeInteger(total)) {
      return NextResponse.json({ error: 'Le total de la commande est invalide.' }, { status: 400 })
    }

    const sessionClient = await createClient()
    const { data: { user } } = await sessionClient.auth.getUser()
    const { data: order, error: insertError } = await admin
      .from('orders')
      .insert({
        user_id: user?.id ?? null,
        customer_email: user?.email ?? null,
        customer_name: customerName || null,
        customer_phone: customerPhone || null,
        customer_quartier: customerQuartier || null,
        table_id: tableId ?? null,
        table_name: tableName,
        service_mode: serviceMode,
        note: note || null,
        items: verifiedItems,
        total,
        status: 'en-attente',
      })
      .select('order_code, tracking_token')
      .single()

    if (insertError || !order) {
      console.error('[api/orders] insert failed', insertError)
      return NextResponse.json({ error: 'La commande n’a pas pu être enregistrée.' }, { status: 500 })
    }
    return NextResponse.json({ order }, { status: 201 })
  } catch (error) {
    console.error('[api/orders] unexpected error', error)
    return NextResponse.json({ error: 'Erreur interne pendant la création de la commande.' }, { status: 500 })
  }
}
