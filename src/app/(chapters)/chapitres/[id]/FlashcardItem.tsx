'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/utils/supabase/client'
// 1. On importe la Server Action
import { extractFlashcardText } from '@/actions/flashcards.actions'

export default function FlashcardItem({ fiche }: { fiche: any }) {
  const router = useRouter()
  const supabase = createClient()

  const [isExtracting, setIsExtracting] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isEditing, setIsEditing] = useState(false)
  const [editedText, setEditedText] = useState(fiche.extracted_text || '')
  const [imageUrl, setImageUrl] = useState<string | null>(null)
  const [showImage, setShowImage] = useState(false)
  const [isLightboxOpen, setIsLightboxOpen] = useState(false)
  const [isTextExpanded, setIsTextExpanded] = useState(false)

  const currentStatus = String(fiche.status).trim().toLowerCase()
  const hasIllisible = fiche.extracted_text && fiche.extracted_text.toLowerCase().includes('[illisible]')

  // --- ACTIONS ---

  const handleExtract = async () => {
    setIsExtracting(true)
    setError(null)
    try {
      // 2. On appelle directement la fonction serveur comme une fonction classique
      await extractFlashcardText(fiche.id)
      
      // Note : pas besoin de router.refresh() ici car ton action serveur 
      // utilise déjà revalidatePath() qui met à jour l'UI automatiquement.
    } catch (err: any) {
      // L'erreur lancée dans l'action (ex: throw new Error("Fiche introuvable")) sera attrapée ici
      setError(err.message)
    } finally {
      setIsExtracting(false)
    }
  }

  // ATTENTION : Ces deux fonctions devraient idéalement devenir des Server Actions à l'avenir
  const handleSaveText = async () => {
    setIsSaving(true)
    setError(null)
    try {
      const { error: dbError } = await supabase
        .from('flashcards')
        .update({ extracted_text: editedText })
        .eq('id', fiche.id)
      if (dbError) throw new Error("Erreur lors de la sauvegarde")
      setIsEditing(false)
      router.refresh()
    } catch (err: any) {
      setError(err.message)
    } finally {
      setIsSaving(false)
    }
  }

  const toggleImage = async () => {
    // ... (inchangé)
    if (showImage) {
      setShowImage(false)
      return
    }
    setError(null)
    try {
      if (!imageUrl) {
        const { data, error: storageError } = await supabase.storage
          .from('fiche_images')
          .createSignedUrl(fiche.image_path, 300)
        if (storageError) throw new Error("Impossible de charger l'image")
        setImageUrl(data.signedUrl)
      }
      setShowImage(true)
    } catch (err: any) {
      setError(err.message)
    }
  }

  const handleDelete = async () => {
    if (!window.confirm("Es-tu sûr de vouloir supprimer cette fiche ?")) return
    setIsDeleting(true)
    setError(null)

    try {
      // 1. Supprimer l'image du Storage
      await supabase.storage.from('fiche_images').remove([fiche.image_path])

      // 2. Supprimer la fiche de la base de données
      const { error: deleteError } = await supabase
        .from('flashcards')
        .delete()
        .eq('id', fiche.id)

      if (deleteError) throw new Error("Erreur lors de la suppression de la fiche")

      // 3. Vérifier s'il reste d'autres fiches dans ce chapitre
      const { count, error: countError } = await supabase
        .from('flashcards')
        .select('*', { count: 'exact', head: true }) // head: true permet de ne pas charger les données, juste le nombre
        .eq('chapter_id', fiche.chapter_id)

      if (countError) console.error("Erreur de comptage :", countError)

      // 4. Si c'était la dernière fiche, on supprime tous les quiz du chapitre
      if (count === 0) {
        const { error: quizError } = await supabase
          .from('quizzes')
          .delete()
          .eq('chapter_id', fiche.chapter_id)
        
        if (quizError) console.error("Erreur suppression Quiz orphelins :", quizError)
      }

      router.refresh()
    } catch (err: any) {
      setError(err.message)
      setIsDeleting(false)
    }
  }

  // --- RENDU UI (Identique) ---
  return (
    <>
      <div className="flex flex-col rounded-xl border border-zinc-200 bg-white p-4 shadow-sm transition-all hover:border-zinc-300">
        <div className="flex items-center justify-between mb-4">
          <span className={`text-xs font-bold uppercase tracking-wider px-2 py-1 rounded ${
            currentStatus === 'extracted' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'
          }`}>
            {currentStatus}
          </span>
          <button onClick={handleDelete} disabled={isDeleting} className="text-sm font-medium text-red-600 hover:text-white bg-red-50 hover:bg-red-600 border border-red-200 hover:border-red-600 px-4 py-2 rounded-md transition-colors disabled:opacity-50">
            {isDeleting ? "..." : "🗑️ Supprimer"}
          </button>
        </div>

        {error && <p className="text-xs text-red-600 mb-3 font-medium bg-red-50 p-2 rounded">{error}</p>}

        <div className="flex flex-wrap gap-2 mb-3 border-b pb-3 border-zinc-100">
          {currentStatus === 'pending' && (
            <button onClick={handleExtract} disabled={isExtracting} className="text-xs font-medium bg-blue-600 text-white px-3 py-2 rounded-md hover:bg-blue-700 disabled:opacity-50">
              {isExtracting ? "Lecture..." : "Lire le texte"}
            </button>
          )}
          {currentStatus === 'extracted' && !isEditing && (
            <button onClick={() => setIsEditing(true)} className="text-xs font-medium bg-zinc-100 text-zinc-800 px-3 py-2 rounded-md hover:bg-zinc-200">
              ✏️ Corriger
            </button>
          )}
          <button onClick={toggleImage} className={`text-xs font-medium px-3 py-2 rounded-md transition-colors ${showImage ? 'bg-zinc-800 text-white' : 'bg-zinc-100 text-zinc-800 hover:bg-zinc-200'}`}>
            {showImage ? "Masquer la fiche" : "🖼️ Voir la fiche"}
          </button>
        </div>

        {showImage && imageUrl && (
          <div className="mb-3 rounded-md overflow-hidden border border-zinc-200 bg-zinc-50 group relative">
            {fiche.image_path.endsWith('.pdf') ? (
              <iframe
                src={imageUrl} 
                title="Fiche PDF"
                className="w-full h-96 object-contain"
              />
            ) : (
              <img 
                src={imageUrl} 
                alt="Fiche originale" 
                className="w-full h-auto max-h-60 object-contain cursor-zoom-in"
                onClick={() => setIsLightboxOpen(true)}
              />
            )}
          </div>
        )}

        {hasIllisible && (
          <div className="mb-3 flex items-start gap-2 rounded-md bg-amber-50 p-3 border border-amber-200">
            <span className="text-base leading-none">⚠️</span>
            <p className="text-xs font-medium text-amber-800">
              L'IA n'a pas réussi à déchiffrer certains mots. Ils sont marqués <strong>[illisible]</strong>.
            </p>
          </div>
        )}

        {isEditing ? (
          <div className="flex flex-col gap-2">
            <textarea 
              value={editedText}
              onChange={(e) => setEditedText(e.target.value)}
              className="w-full text-sm text-zinc-800 border-2 border-blue-400 rounded-md p-3 min-h-[10rem] focus:outline-none"
            />
            <div className="flex gap-2 justify-end mt-1">
              <button onClick={() => setIsEditing(false)} className="text-sm font-medium text-zinc-600 px-4 py-2">Annuler</button>
              <button onClick={handleSaveText} disabled={isSaving} className="text-sm font-medium bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700 disabled:opacity-50">
                {isSaving ? "Sauvegarde..." : "Enregistrer"}
              </button>
            </div>
          </div>
        ) : (
          <div className="relative group flex flex-col">
            <div className={`text-xs leading-relaxed text-zinc-700 bg-zinc-50 p-3 rounded-lg whitespace-pre-wrap break-words border border-zinc-100 transition-all duration-300 ${
                !isTextExpanded && fiche.extracted_text && fiche.extracted_text.length > 300 
                ? 'max-h-32 overflow-hidden line-clamp-6' 
                : 'max-h-full'
            }`}>
              {fiche.extracted_text ? fiche.extracted_text : "Aucun texte extrait."}
              {!isTextExpanded && fiche.extracted_text && fiche.extracted_text.length > 300 && (
                <div className="absolute bottom-12 left-0 right-0 h-12 bg-gradient-to-t from-zinc-50 to-transparent pointer-events-none" />
              )}
            </div>
            {fiche.extracted_text && fiche.extracted_text.length > 300 && (
                <button 
                    onClick={() => setIsTextExpanded(!isTextExpanded)}
                    className="mt-2 w-full flex items-center justify-center gap-2 rounded-md bg-blue-50 py-3 text-sm font-semibold text-blue-700 hover:bg-blue-100 active:bg-blue-200"
                >
                    {isTextExpanded ? "Voir moins ▲" : "Voir plus ▼"}
                </button>
            )}
          </div>
        )}
      </div>

      {isLightboxOpen && imageUrl && (
        <div 
          className="fixed inset-0 bg-black/95 z-50 flex items-center justify-center p-4 backdrop-blur-sm animate-in fade-in duration-200 cursor-zoom-out"
          onClick={() => setIsLightboxOpen(false)}
        >
          <button className="absolute top-6 right-6 text-white text-4xl font-light p-4 leading-none">&times;</button>
          {fiche.image_path.endsWith('.pdf') ? (
            <iframe
              src={imageUrl} 
              title="Fiche PDF"
              className="w-full h-full max-w-4xl max-h-screen object-contain shadow-2xl rounded"
              onClick={(e) => e.stopPropagation()}
            />
          ) : (
            <img
              src={imageUrl} 
              alt="Plein écran" 
              className="max-w-full max-h-full object-contain shadow-2xl rounded"
              onClick={(e) => e.stopPropagation()}
            />
          )}
        </div>
      )}
    </>
  )
}