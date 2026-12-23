const KEY = 'my_orders'

export type StoredOrder = {
  code: string
  createdAt: number
}

export function getStoredOrders(): StoredOrder[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function addStoredOrder(code: string) {
  if (typeof window === 'undefined') return
  const orders = getStoredOrders()
  if (orders.some((o) => o.code === code)) return
  orders.unshift({ code, createdAt: Date.now() })
  localStorage.setItem(KEY, JSON.stringify(orders.slice(0, 50)))
}

export function removeStoredOrder(code: string) {
  if (typeof window === 'undefined') return
  const orders = getStoredOrders().filter((o) => o.code !== code)
  localStorage.setItem(KEY, JSON.stringify(orders))
}

export function clearStoredOrders() {
  if (typeof window === 'undefined') return
  localStorage.removeItem(KEY)
}
