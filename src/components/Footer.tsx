'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'

type Settings = {
  contact_email: string
  contact_phone: string
  contact_address: string
  footer_text: string
  facebook_url: string | null
  instagram_url: string | null
  logo_url: string | null
  restaurant_name: string
}

const DEFAULTS: Settings = {
  contact_email: 'contact@legourmet.fr',
  contact_phone: '',
  contact_address: '',
  footer_text: 'Cuisine authentique et livraison rapide.',
  facebook_url: null,
  instagram_url: null,
  logo_url: null,
  restaurant_name: 'Le Gourmet',
}

const CURRENT_YEAR = new Date().getFullYear()

export default function Footer() {
  const [s, setS] = useState<Settings>(DEFAULTS)
  const [year] = useState(CURRENT_YEAR)

  useEffect(() => {
    fetch('/api/settings')
      .then((r) => r.json())
      .then((json) => {
        if (json.settings) {
          setS({
            contact_email: json.settings.contact_email ?? DEFAULTS.contact_email,
            contact_phone: json.settings.contact_phone ?? DEFAULTS.contact_phone,
            contact_address: json.settings.contact_address ?? DEFAULTS.contact_address,
            footer_text: json.settings.footer_text ?? DEFAULTS.footer_text,
            facebook_url: json.settings.facebook_url ?? null,
            logo_url: json.settings.logo_url ?? null,
            restaurant_name: json.settings.restaurant_name ?? 'Le Gourmet',
            instagram_url: json.settings.instagram_url ?? null,
          })
        }
      })
      .catch(() => {})
  }, [])

  return (
    <footer className="bg-stone-900 text-stone-300 py-10">
      <div className="max-w-6xl mx-auto px-4 grid md:grid-cols-3 gap-8">
        <div>
          <h3 className="font-bold text-white text-lg mb-2 flex items-center gap-2">{s.logo_url ? <img src={s.logo_url} alt={s.restaurant_name} className="w-6 h-6 object-contain" /> : <span>🍽️</span>}<span>{s.restaurant_name}</span></h3>
          <p className="text-sm">{s.footer_text}</p>
        </div>
        <div>
          <h4 className="font-semibold text-white mb-2">Liens</h4>
          <ul className="space-y-1 text-sm">
            <li><Link href="/menu" className="hover:text-amber-400">Menu</Link></li>
            <li><Link href="/mes-commandes" className="hover:text-amber-400">Mes commandes</Link></li>
            <li><Link href="/politique-confidentialite" className="hover:text-amber-400">Confidentialité</Link></li>
            <li><Link href="/cookies" className="hover:text-amber-400">Cookies</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="font-semibold text-white mb-2">Contact</h4>
          <p className="text-sm">{s.contact_email}</p>
          {s.contact_phone && <p className="text-sm">{s.contact_phone}</p>}
          {s.contact_address && <p className="text-sm">{s.contact_address}</p>}
          <div className="flex gap-3 mt-2">
            {s.facebook_url && (
              <a href={s.facebook_url} target="_blank" rel="noreferrer" className="text-amber-400 hover:underline text-sm">Facebook</a>
            )}
            {s.instagram_url && (
              <a href={s.instagram_url} target="_blank" rel="noreferrer" className="text-amber-400 hover:underline text-sm">Instagram</a>
            )}
          </div>
          <Link href="/login" className="text-sm text-amber-400 hover:underline mt-2 inline-block">
            🔐 Espace personnel
          </Link>
        </div>
      </div>
      <p className="text-center text-xs text-stone-500 mt-8">
        © {year ?? 2025} Le Gourmet
      </p>
    </footer>
  )
}






