'use client'

import { useState } from 'react'
import { createClient } from '@/utils/supabase/client'
import { useRouter } from 'next/navigation'
import { useRequireUser } from '@/components/providers/UserProvider'

export default function ProfileForm() {
  const [isDeleting, setIsDeleting] = useState(false)
  const router = useRouter()
  const supabase = createClient()

  const { user } = useRequireUser()

  const handleDeleteAccount = async () => {

    const confirmText = "⚠️ ACTION IRRÉVERSIBLE ⚠️\n\nVeux-tu vraiment supprimer ton compte et TOUTES tes données de révision ?"
    
    if (!window.confirm(confirmText)) return
    
    setIsDeleting(true)

    try {
      const { data: flashcards } = await supabase
        .from('flashcards')
        .select('image_path')
        .eq('user_id', user.id)

      const paths = flashcards?.map(f => f.image_path).filter(Boolean) || []

      // 2. Nettoyage du Storage (physique)
      if (paths.length > 0) {
        await supabase.storage.from('fiche_images').remove(paths)
      }

      // 3. Suppression de l'utilisateur dans la DB publique 
      // (Le cascade SQL s'occupera du reste : subjects, chapters, quizzes...)
      const { error } = await supabase.from('profiles').delete().eq('id', user.id)
      
      if (error) throw error

      // 4. Déconnexion finale
      await supabase.auth.signOut()
      router.push('/connexion')
      router.refresh()

    } catch (error: any) {
      alert("Erreur lors de la suppression : " + error.message)
      setIsDeleting(false)
    }
  }

  return (
    <button 
      onClick={handleDeleteAccount}
      disabled={isDeleting}
      className="rounded-md bg-red-600 px-6 py-2 text-sm font-bold text-white hover:bg-red-700 transition-colors disabled:opacity-50"
    >
      {isDeleting ? "Suppression en cours..." : "Supprimer définitivement mon compte"}
    </button>
  )
}