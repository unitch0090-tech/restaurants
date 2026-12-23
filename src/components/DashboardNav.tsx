'use client'
import { useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useAuth } from '@/context/AuthContext'

export default function DashboardNav() {
  const { profile, signOut } = useAuth()
  const pathname = usePathname()
  const router = useRouter()
  const [open, setOpen] = useState(false)

  const role = profile?.role
  const links: { href: string; label: string; roles: string[] }[] = [
    { href: '/dashboard', label: 'Dashboard', roles: ['admin', 'cuisine'] },
    { href: '/dashboard/orders', label: 'Commandes', roles: ['admin', 'staff', 'cuisine'] },
    { href: '/dashboard/reservations', label: 'Réservations', roles: ['admin', 'staff', 'cuisine'] },
    { href: '/dashboard/dishes', label: 'Plats', roles: ['admin'] },
    { href: '/dashboard/tables', label: 'Tables', roles: ['admin'] },
    { href: '/dashboard/users', label: 'Utilisateurs', roles: ['admin'] },
    { href: '/dashboard/settings', label: 'Paramètres', roles: ['admin'] },
    { href: '/dashboard/profile', label: 'Mon profil', roles: ['admin', 'staff', 'cuisine'] },
    { href: '/menu', label: 'Menu public', roles: ['admin', 'staff', 'cuisine'] },
  ]

  const visible = links.filter((l) => role && l.roles.includes(role))

  async function handleLogout() {
    await signOut()
    router.push('/login')
  }

  // ✅ Bloc profil réutilisable (desktop + mobile)
  function ProfileBlock() {
    const displayName = profile?.full_name || profile?.email || 'Utilisateur'
    const initial = displayName[0]?.toUpperCase() ?? '?'

    return (
      <div className="border-t pt-3">
        <Link
          href="/dashboard/profile"
          className="flex items-center gap-3 mb-3 p-2 rounded-lg hover:bg-stone-100 transition"
        >
          {profile?.avatar_url ? (
            <img
              src={profile.avatar_url}
              alt={displayName}
              className="w-10 h-10 rounded-full object-cover shrink-0"
            />
          ) : (
            <div className="w-10 h-10 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center font-bold shrink-0">
              {initial}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-stone-900 truncate">{displayName}</p>
            <p className="text-xs text-stone-500 truncate">{profile?.email}</p>
            <p className="text-[10px] text-amber-700 font-semibold capitalize mt-0.5">{profile?.role}</p>
          </div>
        </Link>
        <button
          onClick={handleLogout}
          className="w-full text-left text-xs text-red-600 hover:text-red-700 font-medium px-2"
        >
          Déconnexion
        </button>
      </div>
    )
  }

  return (
    <>
      <nav className="hidden md:flex flex-col w-56 bg-white border-r h-screen sticky top-0 p-4">
        <h2 className="font-bold text-amber-700 text-lg mb-6">🍽️ Le Gourmet</h2>
        <ul className="space-y-1 flex-1">
          {visible.map((l) => (
            <li key={l.href}>
              <Link
                href={l.href}
                className={`block px-3 py-2 rounded-lg text-sm ${
                  pathname === l.href
                    ? 'bg-amber-100 text-amber-800 font-semibold'
                    : 'text-stone-700 hover:bg-stone-100'
                }`}
              >
                {l.label}
              </Link>
            </li>
          ))}
        </ul>
        <ProfileBlock />
      </nav>

      <div className="md:hidden fixed top-0 inset-x-0 z-40 bg-white border-b h-14 flex items-center justify-between px-4">
        <button onClick={() => setOpen(true)} className="text-2xl">☰</button>
        <span className="font-bold text-amber-700">Le Gourmet</span>
        {profile?.avatar_url ? (
          <img
            src={profile.avatar_url}
            alt="avatar"
            className="w-8 h-8 rounded-full object-cover"
          />
        ) : (
          <div className="w-8 h-8 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center font-bold text-sm">
            {(profile?.full_name || profile?.email || '?')[0].toUpperCase()}
          </div>
        )}
      </div>

      {open && (
        <div
          className="md:hidden fixed inset-0 z-50 bg-black/30 backdrop-blur-sm"
          onClick={() => setOpen(false)}
        >
          <aside
            className="fixed left-0 top-0 bottom-0 w-[45%] bg-white/90 backdrop-blur-md p-4 flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="font-bold text-amber-700 text-lg mb-6">🍽️ Le Gourmet</h2>
            <ul className="space-y-1 flex-1">
              {visible.map((l) => (
                <li key={l.href}>
                  <Link
                    href={l.href}
                    onClick={() => setOpen(false)}
                    className={`block px-3 py-2 rounded-lg text-sm ${
                      pathname === l.href
                        ? 'bg-amber-100 text-amber-800 font-semibold'
                        : 'text-stone-700 hover:bg-stone-100'
                    }`}
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
            <ProfileBlock />
          </aside>
        </div>
      )}
    </>
  )
}

