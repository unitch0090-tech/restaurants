'use client'
import { Suspense, useEffect, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/context/AuthContext'
import DashboardNav from './DashboardNav'
import { usePushNotifications } from '@/hooks/usePushNotifications'

function AuthGuard({
  children,
  allowedRoles,
}: {
  children: React.ReactNode
  allowedRoles?: string[]
}) {
  const { user, profile, loading } = useAuth()
  const router = useRouter()

  // Stabiliser la référence du tableau
  const rolesKey = allowedRoles?.join(',') ?? ''

  useEffect(() => {
    if (!loading && !user) {
      router.replace('/login')
    }
  }, [loading, user, router])

  useEffect(() => {
    if (!loading && profile && allowedRoles && !allowedRoles.includes(profile.role)) {
      router.replace('/dashboard')
    }
  }, [loading, profile, rolesKey, router])

  if (loading) {
    return <div className="p-8 text-stone-500">Chargement...</div>
  }
  if (!user) return null

  return <>{children}</>
}

export default function DashboardLayout({
  children,
  allowedRoles,
}: {
  children: React.ReactNode
  allowedRoles?: string[]
}) {
  usePushNotifications()

  return (
    <div className="flex">
      <DashboardNav />
      <main className="flex-1 p-4 md:p-8 mt-14 md:mt-0 bg-stone-50 min-h-screen">
        <Suspense fallback={<div className="p-8 text-stone-500">Chargement...</div>}>
          <AuthGuard allowedRoles={allowedRoles}>{children}</AuthGuard>
        </Suspense>
      </main>
    </div>
  )
}
