'use client'
import { createContext, useContext, useState, ReactNode } from 'react'

export type CartItem = {
  dishId: number
  name: string
  price: number
  image?: string
  quantity: number
  variant?: string
}

type CartContextType = {
  items: CartItem[]
  addItem: (item: Omit<CartItem, 'quantity'>, qty?: number) => void
  removeItem: (dishId: number, variant?: string) => void
  updateQty: (dishId: number, variant: string | undefined, qty: number) => void
  clear: () => void
  total: number
  count: number
}

const CartContext = createContext<CartContextType | null>(null)

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([])

  function addItem(item: Omit<CartItem, 'quantity'>, qty = 1) {
    setItems((prev) => {
      const idx = prev.findIndex(
        (i) => i.dishId === item.dishId && i.variant === item.variant
      )
      if (idx >= 0) {
        const copy = [...prev]
        copy[idx] = { ...copy[idx], quantity: copy[idx].quantity + qty }
        return copy
      }
      return [...prev, { ...item, quantity: qty }]
    })
  }

  function removeItem(dishId: number, variant?: string) {
    setItems((prev) =>
      prev.filter((i) => !(i.dishId === dishId && i.variant === variant))
    )
  }

  function updateQty(dishId: number, variant: string | undefined, qty: number) {
    if (qty <= 0) return removeItem(dishId, variant)
    setItems((prev) =>
      prev.map((i) =>
        i.dishId === dishId && i.variant === variant ? { ...i, quantity: qty } : i
      )
    )
  }

  function clear() { setItems([]) }

  const total = items.reduce((s, i) => s + i.price * i.quantity, 0)
  const count = items.reduce((s, i) => s + i.quantity, 0)

  return (
    <CartContext.Provider value={{ items, addItem, removeItem, updateQty, clear, total, count }}>
      {children}
    </CartContext.Provider>
  )
}

export function useCart() {
  const ctx = useContext(CartContext)
  if (!ctx) throw new Error('useCart must be inside CartProvider')
  return ctx
}
