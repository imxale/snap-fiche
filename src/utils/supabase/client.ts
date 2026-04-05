import { createBrowserClient } from '@supabase/ssr'

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY!
  )
}

/**
 * Utilitaire Client : Récupère le client et l'utilisateur.
 * NE FAIT PAS DE REDIRECTION. À utiliser dans des fonctions asynchrones (ex: onClick).
 */
export async function getClientAuth() {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()

  return { supabase, user }
}