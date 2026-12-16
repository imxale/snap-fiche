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

// Hook d'accès à l'utilisateur courant (peut être null)
export const useUser = () => {
  const context = useContext(UserContext)
  if (context === undefined) {
    throw new Error('useUser doit être utilisé dans un UserProvider')
  }
  return context
}

// Hook strict pour les pages privées : garantit un utilisateur non null au typage.
export const useRequireUser = () => {
  const context = useContext(UserContext)
  
  if (context === undefined) {
    throw new Error('useRequireUser doit être utilisé dans un UserProvider')
  }
  
  // Sécurité si le hook est appelé sur une page publique
  if (!context.user) {
    throw new Error('useRequireUser a été appelé sur une page où l\'utilisateur n\'est pas connecté.')
  }
  
  // La magie est ici : on dit à TypeScript de ne plus douter !
  return context as { user: NonNullable<UserContextType['user']> }
}