'use client'
import { useEffect, useState } from 'react'

type Member = {
  id: string
  full_name: string | null
  role: 'admin' | 'staff' | 'cuisine'
  avatar_url: string | null
}

const ROLE_LABELS: Record<string, string> = {
  admin: 'Administrateur',
  staff: 'Personnel',
  cuisine: 'Cuisine',
}

export default function Team() {
  const [team, setTeam] = useState<Member[]>([])

  useEffect(() => {
    fetch('/api/team', { cache: 'no-store' })
      .then((r) => r.json())
      .then((json) => {
        if (Array.isArray(json.team)) setTeam(json.team)
      })
      .catch(() => {})
  }, [])

  if (team.length === 0) return null

  return (
    <section className="py-20 bg-white">
      <div className="max-w-5xl mx-auto px-4">
        <h2 className="text-3xl font-bold text-stone-900 text-center mb-10">Notre équipe</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
          {team.map((m) => (
            <div key={m.id} className="flex flex-col items-center text-center bg-stone-50 rounded-2xl p-6">
              {m.avatar_url ? (
                <img src={m.avatar_url} alt={m.full_name ?? ''} className="w-24 h-24 rounded-full object-cover mb-3" />
              ) : (
                <div className="w-24 h-24 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center text-3xl font-bold mb-3">
                  {(m.full_name || '?')[0].toUpperCase()}
                </div>
              )}
              <p className="font-bold text-stone-900">{m.full_name || 'Sans nom'}</p>
              <p className="text-xs text-amber-700 font-semibold mt-1">{ROLE_LABELS[m.role] ?? m.role}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
