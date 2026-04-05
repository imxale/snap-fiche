'use client'

import { createContext, useContext, useEffect, useState } from 'react'
import { createClient } from '@/utils/supabase/client'
import type { User } from '@supabase/supabase-js'

// On définit la forme de notre "nuage" de données
type UserContextType = {
  user: User | null
}

const UserContext = createContext<UserContextType>({ user: null })

export function UserProvider({
  children,
  initialUser, // 💡 Le secret : le serveur nous donne l'état initial !
}: {
  children: React.ReactNode
  initialUser: User | null
}) {
  const [user, setUser] = useState<User | null>(initialUser)
  const supabase = createClient()

  useEffect(() => {
    // On écoute les changements en direct (ex: déconnexion dans un autre onglet)
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        setUser(session?.user ?? null)
      }
    )

    return () => {
      subscription.unsubscribe()
    }
  }, [supabase])

  return (
    <UserContext.Provider value={{ user }}>
      {children}
    </UserContext.Provider>
  )
}

// Notre Hook personnalisé (l'outil que tu vas utiliser partout)
export const useUser = () => {
  const context = useContext(UserContext)
  if (context === undefined) {
    throw new Error('useUser doit être utilisé dans un UserProvider')
  }
  return context
}

// 🚪 PORTE 2 : Le Hook strict (Pour tes pages privées)
// Il agit comme un vigile TypeScript. Si tu l'utilises, il force le type "User" (non-null).
export const useRequireUser = () => {
  const context = useContext(UserContext)
  
  if (context === undefined) {
    throw new Error('useRequireUser doit être utilisé dans un UserProvider')
  }
  
  // Le filet de sécurité au cas où tu l'utilises mal par accident
  if (!context.user) {
    throw new Error('useRequireUser a été appelé sur une page où l\'utilisateur n\'est pas connecté.')
  }
  
  // La magie est ici : on dit à TypeScript de ne plus douter !
  return context as { user: NonNullable<UserContextType['user']> }
}