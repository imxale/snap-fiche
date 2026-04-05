'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/utils/supabase/client'
import Link from 'next/link'

export default function SubjectHeader({ subject }: { subject: any }) {
  const [isEditing, setIsEditing] = useState(false)
  const [name, setName] = useState(subject.name)
  const [context, setContext] = useState(subject.context || '')
  const [isSaving, setIsSaving] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  
  const router = useRouter()
  const supabase = createClient()

  // 1. Action : Sauvegarder l'édition
  const handleSave = async () => {
    setIsSaving(true)
    const { error } = await supabase
      .from('subjects')
      .update({ name, context })
      .eq('id', subject.id)
    
    setIsSaving(false)
    if (!error) {
      setIsEditing(false)
      router.refresh()
    }
  }

  // 2. Action : Destruction APOCALYPTIQUE de la matière
  const handleDeleteSubject = async () => {
    const confirmMessage = "🚨 DANGER EXTRÊME ! Tu vas supprimer toute la matière.\n\nCela effacera DÉFINITIVEMENT :\n- TOUS ses chapitres\n- TOUTES les fiches et photos associées\n- TOUS les QCM générés\n\nC'est irréversible. Es-tu absolument sûr de vouloir tout pulvériser ?"
    
    if (!window.confirm(confirmMessage)) return
    
    setIsDeleting(true)
    
    try {
      // ÉTAPE A : Lister tous les chapitres de la matière
      const { data: chapters } = await supabase
        .from('chapters')
        .select('id')
        .eq('subject_id', subject.id)

      const chapterIds = chapters?.map(c => c.id) || []

      // Si la matière contient des chapitres, on déclenche le grand nettoyage
      if (chapterIds.length > 0) {
        
        // ÉTAPE B : Trouver toutes les photos de ces chapitres
        const { data: flashcards } = await supabase
          .from('flashcards')
          .select('image_path')
          .in('chapter_id', chapterIds) // '.in' permet de chercher dans un tableau d'IDs

        const imagePaths = flashcards?.map(f => f.image_path).filter(Boolean) || []

        // ÉTAPE C : Supprimer physiquement les photos du Storage
        if (imagePaths.length > 0) {
          const { error: storageError } = await supabase.storage
            .from('fiche_images')
            .remove(imagePaths)
            
          if (storageError) console.error("Erreur Storage :", storageError)
        }

        // ÉTAPE D : Détruire les Quizzes liés à ces chapitres
        await supabase.from('quizzes').delete().in('chapter_id', chapterIds)

        // ÉTAPE E : Détruire les Fiches SQL liées à ces chapitres
        await supabase.from('flashcards').delete().in('chapter_id', chapterIds)

        // ÉTAPE F : Détruire les Chapitres
        await supabase.from('chapters').delete().eq('subject_id', subject.id)
      }

      // ÉTAPE G : Enfin, on achève la Matière elle-même
      const { error: subjectError } = await supabase
        .from('subjects')
        .delete()
        .eq('id', subject.id)

      if (subjectError) throw new Error("Erreur lors de la suppression de la matière.")

      // ÉTAPE H : Retour à l'accueil
      router.push('/')
      router.refresh()

    } catch (error: any) {
      alert(error.message)
      setIsDeleting(false)
    }
  }

  return (
    <header className="mb-8">
      <Link href="/" className="mb-4 inline-block text-sm font-medium text-zinc-500 hover:text-zinc-900">
        ← Retour aux matières
      </Link>

      {isEditing ? (
        <div className="flex flex-col gap-3 max-w-xl bg-white p-4 rounded-xl border border-blue-200 shadow-sm">
          <div>
            <label className="text-xs font-bold text-zinc-500 uppercase tracking-wide">Nom de la matière</label>
            <input 
              type="text" 
              value={name} 
              onChange={(e) => setName(e.target.value)} 
              className="mt-1 w-full rounded border border-zinc-300 p-2 text-lg font-bold focus:outline-none focus:ring-2 focus:ring-blue-400"
            />
          </div>
          <div>
            <label className="text-xs font-bold text-zinc-500 uppercase tracking-wide">Contexte pour l'IA</label>
            <textarea 
              value={context} 
              onChange={(e) => setContext(e.target.value)} 
              placeholder="Ex: Droit français niveau Master..."
              className="mt-1 w-full rounded border border-zinc-300 p-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 min-h-[4rem]"
            />
          </div>
          <div className="flex justify-end gap-2 mt-2">
            <button type="button" onClick={() => setIsEditing(false)} className="text-sm text-zinc-600 px-3 py-1.5 hover:bg-zinc-100 rounded">
              Annuler
            </button>
            <button type="button" onClick={handleSave} disabled={isSaving} className="text-sm bg-blue-600 text-white px-4 py-1.5 rounded-md hover:bg-blue-700 disabled:opacity-50">
              {isSaving ? "Sauvegarde..." : "Enregistrer"}
            </button>
          </div>
        </div>
      ) : (
        <div className="flex items-start justify-between flex-wrap gap-4">
          <div>
            <h1 className="text-3xl font-bold text-zinc-900 flex items-center gap-3 flex-wrap">
              {subject.name}
              <button 
                type="button"
                onClick={() => setIsEditing(true)} 
                className="text-sm font-normal text-zinc-600 hover:text-blue-700 bg-zinc-100 hover:bg-zinc-200 px-3 py-1.5 rounded-md transition-colors"
              >
                ✏️ Éditer
              </button>
            </h1>
            {subject.context && (
              <p className="mt-3 text-sm text-zinc-600 bg-zinc-100 inline-block px-3 py-1.5 rounded-md border border-zinc-200">
                <span className="font-semibold mr-2">🎯 Contexte IA :</span> 
                {subject.context}
              </p>
            )}
          </div>

          {/* Bouton de destruction de la matière */}
          <button 
            type="button"
            onClick={handleDeleteSubject}
            disabled={isDeleting}
            className="text-sm font-medium text-red-600 hover:text-white bg-red-50 hover:bg-red-600 border border-red-200 hover:border-red-600 px-4 py-2 rounded-md transition-colors disabled:opacity-50 h-fit mt-1"
          >
            {isDeleting ? "Destruction..." : "🗑️ Supprimer la matière"}
          </button>
        </div>
      )}
    </header>
  )
}