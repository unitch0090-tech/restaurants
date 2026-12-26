'use client'
import Link from 'next/link'
import { usePublicSettings } from '@/context/PublicSettingsContext'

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

export default function Footer() {
  const settings = usePublicSettings()
  const s: Settings = {
    contact_email: (settings.contact_email as string) ?? DEFAULTS.contact_email,
    contact_phone: (settings.contact_phone as string) ?? DEFAULTS.contact_phone,
    contact_address: (settings.contact_address as string) ?? DEFAULTS.contact_address,
    footer_text: (settings.footer_text as string) ?? DEFAULTS.footer_text,
    facebook_url: (settings.facebook_url as string | null) ?? null,
    instagram_url: (settings.instagram_url as string | null) ?? null,
    logo_url: (settings.logo_url as string | null) ?? null,
    restaurant_name: (settings.restaurant_name as string) ?? DEFAULTS.restaurant_name,
  }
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
        © Le Gourmet
      </p>
    </footer>
  )
}






