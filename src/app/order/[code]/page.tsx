export const instant = false

import { Suspense } from 'react'
import OrderTrackingClient from './OrderTrackingClient'

export default function OrderTrackingPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-stone-500">Chargement...</div>}>
      <OrderTrackingClient />
    </Suspense>
  )
}
