'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { addStoredReservation } from '@/lib/utils/reservationStorage'

type Table = {
  id: number
  name: string
  capacity: number
}

export default function ReservationClient() {
  const supabase = createClient()
  const [tables, setTables] = useState<Table[]>([])
  const [form, setForm] = useState({
    customer_name: '',
    customer_phone: '',
    customer_email: '',
    reservation_date: '',
    reservation_time: '',
    guests: 2,
    table_id: '',
    note: '',
  })
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    supabase
      .from('tables')
      .select('id, name, capacity')
      .eq('is_active', true)
      .order('id')
      .then(({ data }) => setTables(data ?? []))
  }, [supabase])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setSuccess('')

    if (!form.customer_name.trim() || !form.customer_phone.trim()) {
      setError('Le nom et le téléphone sont obligatoires.')
      return
    }
    if (!form.reservation_date || !form.reservation_time) {
      setError('La date et l’heure sont obligatoires.')
      return
    }

    setLoading(true)
    const selectedTable = tables.find((t) => t.id === Number(form.table_id))

    const response = await fetch('/api/reservations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customerName: form.customer_name,
        customerPhone: form.customer_phone,
        customerEmail: form.customer_email,
        reservationDate: form.reservation_date,
        reservationTime: form.reservation_time,
        guests: Number(form.guests),
        tableId: selectedTable?.id ?? null,
        tableName: selectedTable?.name ?? null,
        note: form.note,
      }),
    })
    const json = await response.json()

    if (!response.ok) {
      setError(json.error ?? 'Impossible d’enregistrer la réservation.')
      setLoading(false)
      return
    }

    if (json.reservation?.id) addStoredReservation(Number(json.reservation.id))
    setSuccess('Votre demande de réservation a bien été envoyée. Nous vous confirmerons rapidement.')
    setForm({
      customer_name: '',
      customer_phone: '',
      customer_email: '',
      reservation_date: '',
      reservation_time: '',
      guests: 2,
      table_id: '',
      note: '',
    })
    setLoading(false)
  }

  return (
    <div className="min-h-screen bg-stone-50 px-4 py-10">
      <div className="max-w-md mx-auto bg-white rounded-2xl shadow-lg p-6">
        <div className="text-center mb-6">
          <div className="text-4xl mb-2">📅</div>
          <h1 className="text-2xl font-bold text-gray-900">Réserver une table</h1>
          <p className="text-sm text-gray-500 mt-1">
            Remplissez le formulaire, nous vous confirmons par téléphone.
          </p>
        </div>

        {error && (
          <div className="bg-red-50 text-red-600 text-sm p-3 rounded-lg mb-4">{error}</div>
        )}
        {success && (
          <div className="bg-green-50 text-green-700 text-sm p-3 rounded-lg mb-4">{success}</div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="text"
            placeholder="Nom complet *"
            value={form.customer_name}
            onChange={(e) => setForm({ ...form, customer_name: e.target.value })}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-amber-500 outline-none"
          />
          <input
            type="tel"
            placeholder="Téléphone *"
            value={form.customer_phone}
            onChange={(e) => setForm({ ...form, customer_phone: e.target.value })}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-amber-500 outline-none"
          />
          <input
            type="email"
            placeholder="Email (optionnel)"
            value={form.customer_email}
            onChange={(e) => setForm({ ...form, customer_email: e.target.value })}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-amber-500 outline-none"
          />

          <div className="grid grid-cols-2 gap-3">
            <input
              type="date"
              value={form.reservation_date}
              onChange={(e) => setForm({ ...form, reservation_date: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-amber-500 outline-none"
            />
            <input
              type="time"
              value={form.reservation_time}
              onChange={(e) => setForm({ ...form, reservation_time: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-amber-500 outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Personnes</label>
              <input
                type="number"
                min={1}
                value={form.guests}
                onChange={(e) => setForm({ ...form, guests: Number(e.target.value) })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-amber-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Table (optionnel)</label>
              <select
                value={form.table_id}
                onChange={(e) => setForm({ ...form, table_id: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-amber-500 outline-none"
              >
                <option value="">Aucune préférence</option>
                {tables.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({t.capacity} places)
                  </option>
                ))}
              </select>
            </div>
          </div>

          <textarea
            placeholder="Note (optionnel)"
            value={form.note}
            onChange={(e) => setForm({ ...form, note: e.target.value })}
            rows={2}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-amber-500 outline-none resize-none"
          />

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-amber-600 text-white py-2.5 rounded-lg font-semibold hover:bg-amber-700 transition disabled:opacity-60"
          >
            {loading ? 'Envoi...' : 'Envoyer la demande'}
          </button>
        </form>

        <div className="mt-4 text-center">
          <Link href="/" className="text-xs text-gray-400 hover:text-gray-600">← Retour à l’accueil</Link>
        </div>
      </div>
    </div>
  )
}
