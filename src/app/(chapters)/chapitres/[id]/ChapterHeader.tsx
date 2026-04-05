'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/utils/supabase/client'
import Link from 'next/link'

export default function ChapterHeader({ chapter }: { chapter: any }) {
  const [isEditing, setIsEditing] = useState(false)
  const [title, setTitle] = useState(chapter.title)
  const [isSaving, setIsSaving] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  
  const router = useRouter()
  const supabase = createClient()

  // 1. Action : Sauvegarder l'édition du titre
  const handleSave = async () => {
    if (!title.trim()) return setIsEditing(false)
    setIsSaving(true)
    
    const { error } = await supabase
      .from('chapters')
      .update({ title })
      .eq('id', chapter.id)
    
    setIsSaving(false)
    if (!error) {
      setIsEditing(false)
      router.refresh()
    }
  }

  // 2. Action : Destruction totale du chapitre (Le fameux nettoyage en cascade manuel)
  const handleDeleteChapter = async () => {
    const confirmMessage = "🚨 ATTENTION ! Tu es sur le point de supprimer ce chapitre.\n\nCela effacera DÉFINITIVEMENT :\n- Toutes les fiches\n- Toutes les photos de tes cours\n- Tous les QCM générés\n\nEs-tu absolument sûr ?"
    
    if (!window.confirm(confirmMessage)) return
    
    setIsDeleting(true)
    
    try {
      // ÉTAPE A : Identifier toutes les photos associées
      const { data: flashcards } = await supabase
        .from('flashcards')
        .select('image_path')
        .eq('chapter_id', chapter.id)

      const imagePaths = flashcards?.map(f => f.image_path).filter(Boolean) || []

      // ÉTAPE B : Supprimer physiquement les photos du Storage Supabase
      if (imagePaths.length > 0) {
        const { error: storageError } = await supabase.storage
          .from('fiche_images')
          .remove(imagePaths)
          
        if (storageError) console.error("Erreur silencieuse (Storage) :", storageError)
      }

      // ÉTAPE C : Supprimer les Quizzes liés
      await supabase.from('quizzes').delete().eq('chapter_id', chapter.id)

      // ÉTAPE D : Supprimer les Fiches SQL liées
      await supabase.from('flashcards').delete().eq('chapter_id', chapter.id)

      // ÉTAPE E : Enfin, supprimer le Chapitre lui-même
      const { error: chapterError } = await supabase
        .from('chapters')
        .delete()
        .eq('id', chapter.id)

      if (chapterError) throw new Error("Erreur lors de la suppression du chapitre.")

      // ÉTAPE F : Fuite vers la page parente
      router.push(`/matieres/${chapter.subject_id}`)
      router.refresh()

    } catch (error: any) {
      alert(error.message)
      setIsDeleting(false)
    }
  }

  return (
    <header className="mb-8">
      <Link href={`/matieres/${chapter.subject_id}`} className="mb-4 inline-block text-sm font-medium text-zinc-500 hover:text-zinc-900">
        ← Retour à {chapter.subjects?.name}
      </Link>

      {isEditing ? (
        <div className="flex items-center gap-3 max-w-xl flex-wrap">
          <input 
            type="text" 
            value={title} 
            onChange={(e) => setTitle(e.target.value)} 
            autoFocus
            className="flex-1 min-w-[200px] rounded border-2 border-blue-400 p-2 text-2xl font-bold text-zinc-900 focus:outline-none focus:ring-2 focus:ring-blue-200"
          />
          <div className="flex gap-2">
            <button type="button" onClick={() => setIsEditing(false)} className="text-sm text-zinc-600 px-3 py-2 hover:bg-zinc-100 rounded">
              Annuler
            </button>
            <button type="button" onClick={handleSave} disabled={isSaving} className="text-sm bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 disabled:opacity-50 font-medium">
              {isSaving ? "..." : "Enregistrer"}
            </button>
          </div>
        </div>
      ) : (
        <div className="flex items-start justify-between flex-wrap gap-4">
          <h1 className="text-3xl font-bold text-zinc-900 flex items-center gap-3 flex-wrap">
            {chapter.title}
            <button 
              type="button"
              onClick={() => setIsEditing(true)} 
              className="text-sm font-normal text-zinc-600 hover:text-blue-700 bg-zinc-100 hover:bg-zinc-200 px-3 py-1.5 rounded-md transition-colors"
            >
              ✏️ Éditer
            </button>
          </h1>
          
          {/* Nouveau bouton de destruction rouge vif */}
          <button 
            type="button"
            onClick={handleDeleteChapter}
            disabled={isDeleting}
            className="text-sm font-medium text-red-600 hover:text-white bg-red-50 hover:bg-red-600 border border-red-200 hover:border-red-600 px-4 py-2 rounded-md transition-colors disabled:opacity-50"
          >
            {isDeleting ? "Destruction..." : "🗑️ Supprimer le chapitre"}
          </button>
        </div>
      )}
    </header>
  )
}