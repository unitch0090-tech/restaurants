export const instant = false

import { Suspense } from 'react'
import TableOrderClient from './TableOrderClient'

export default function TableOrderPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-gray-500">Chargement...</div>}>
      <TableOrderClient />
    </Suspense>
  )
}
