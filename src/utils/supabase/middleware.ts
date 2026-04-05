import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => request.cookies.set(name, value))
          supabaseResponse = NextResponse.next({
            request,
          })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  // On récupère l'utilisateur
  const {
    data: { user },
  } = await supabase.auth.getUser()

  const pathname = request.nextUrl.pathname

  // On liste les routes qui n'ont PAS besoin de connexion
  const isPublicRoute = 
    pathname.startsWith('/connexion') || 
    pathname.startsWith('/inscription') || 
    pathname.startsWith('/auth/confirm') || 
    pathname.startsWith('/confirmation')

  // LOGIQUE 1 : S'il n'est pas connecté et qu'il tente d'aller sur une page privée (ex: /matieres, /profil, ou /)
  if (!user && !isPublicRoute) {
    const url = request.nextUrl.clone()
    url.pathname = '/connexion'
    return NextResponse.redirect(url)
  }

  // LOGIQUE 2 : S'il EST connecté et qu'il essaie d'aller sur la page de connexion
  if (user && pathname.startsWith('/connexion')) {
    const url = request.nextUrl.clone()
    url.pathname = '/'
    return NextResponse.redirect(url)
  }

  return supabaseResponse
}