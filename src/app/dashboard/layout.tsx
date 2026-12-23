'use client'
import { usePathname } from 'next/navigation'
import DashboardLayout from '@/components/DashboardLayout'

export default function Layout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()

  let allowed: string[] | undefined
  if (
    pathname.startsWith('/dashboard/dishes') ||
    pathname.startsWith('/dashboard/tables') ||
    pathname.startsWith('/dashboard/users')
  ) {
    allowed = ['admin']
  } else if (pathname === '/dashboard') {
    allowed = ['admin', 'cuisine']
  }

  return <DashboardLayout allowedRoles={allowed}>{children}</DashboardLayout>
}
