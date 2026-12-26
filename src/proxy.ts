import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() { return request.cookies.getAll() },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          response = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  const { data: { user } } = await supabase.auth.getUser()
  const path = request.nextUrl.pathname

  if (user && path === '/login') {
    return NextResponse.redirect(new URL('/dashboard', request.url))
  }

  const publicPaths = ['/', '/menu', '/reservation', '/login', '/signup', '/set-password', '/table']
  const isPublic = publicPaths.some(p => path === p || path.startsWith(p + '/'))

  if (isPublic) return response

  if (!user) {
    return NextResponse.redirect(new URL('/login', request.url))
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single()

  const role = profile?.role

  if (path === '/dashboard' && role !== 'admin' && role !== 'cuisine') {
    return NextResponse.redirect(new URL('/dashboard/orders', request.url))
  }

  if (
    (path.startsWith('/dashboard/dishes') ||
     path.startsWith('/dashboard/tables') ||
     path.startsWith('/dashboard/users')) &&
    role !== 'admin'
  ) {
    return NextResponse.redirect(new URL('/dashboard/orders', request.url))
  }

  return response
}

export const config = {
  matcher: ['/dashboard/:path*', '/login'],
}
