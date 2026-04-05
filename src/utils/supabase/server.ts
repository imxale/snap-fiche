import { createServerClient, type CookieOptions } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'

export async function createClient() {
  const cookieStore = await cookies()

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            )
          } catch {
            // Utilisé si appelé depuis un Server Component (qui ne peut pas modifier les cookies)
          }
        },
      },
    }
  )
}

/**
 * Utilitaire strict : Récupère le client ET l'utilisateur garanti.
 * À utiliser dans toutes tes pages privées.
 */
export async function getAuth() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  // Le filet de sécurité : si on arrive ici sans utilisateur, on éjecte.
  // Cela rassure TypeScript : après cette ligne, user n'est plus jamais 'null'.
  if (!user) {
    redirect('/connexion')
  }

  return { supabase, user }
}