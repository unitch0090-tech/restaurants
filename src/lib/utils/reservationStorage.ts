const KEY = 'my_reservations'

export type StoredReservation = {
  id: number
  createdAt: number
}

export function getStoredReservations(): StoredReservation[] {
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

export function addStoredReservation(id: number) {
  if (typeof window === 'undefined') return
  const reservations = getStoredReservations()
  if (reservations.some((reservation) => reservation.id === id)) return
  reservations.unshift({ id, createdAt: Date.now() })
  localStorage.setItem(KEY, JSON.stringify(reservations.slice(0, 50)))
}

export function removeStoredReservation(id: number) {
  if (typeof window === 'undefined') return
  const reservations = getStoredReservations().filter((reservation) => reservation.id !== id)
  localStorage.setItem(KEY, JSON.stringify(reservations))
}

export function clearStoredReservations() {
  if (typeof window === 'undefined') return
  localStorage.removeItem(KEY)
}
