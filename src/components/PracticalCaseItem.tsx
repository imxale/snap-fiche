'use client'

import { useState, useTransition } from 'react'
import { createClient } from '@/utils/supabase/client'
import { 
  extractPracticalCaseText, 
  deletePracticalCase, 
  updatePracticalCaseText 
} from '@/actions/practical_cases.actions'

export default function PracticalCaseItem({ practicalCase }: { practicalCase: any }) {
  const supabase = createClient() // Utilisé uniquement pour récupérer l'URL de l'image temporaire

  const [isExtracting, startExtractTransition] = useTransition()
  const [isDeleting, startDeleteTransition] = useTransition()
  const [isSaving, startSaveTransition] = useTransition()
  
  const [error, setError] = useState<string | null>(null)
  const [isEditing, setIsEditing] = useState(false)
  const [editedText, setEditedText] = useState(practicalCase.extracted_text || '')
  
  const [imageUrl, setImageUrl] = useState<string | null>(null)
  const [showImage, setShowImage] = useState(false)
  const [isLightboxOpen, setIsLightboxOpen] = useState(false)
  const [isTextExpanded, setIsTextExpanded] = useState(false)

  const currentStatus = String(practicalCase.status).trim().toLowerCase()
  const hasIllisible = practicalCase.extracted_text?.toLowerCase().includes('[illisible]')

  // --- ACTIONS ---

  const handleExtract = () => {
    setError(null)
    startExtractTransition(async () => {
      try {
        await extractPracticalCaseText(practicalCase.id)
      } catch (err: any) {
        setError(err.message)
      }
    })
  }

  const handleSaveText = () => {
    setError(null)
    startSaveTransition(async () => {
      try {
        await updatePracticalCaseText(practicalCase.id, editedText, practicalCase.chapter_id)
        setIsEditing(false)
      } catch (err: any) {
        setError(err.message)
      }
    })
  }

  const handleDelete = () => {
    if (!window.confirm("Es-tu sûr de vouloir supprimer cet exemple de cas pratique ?")) return
    
    setError(null)
    startDeleteTransition(async () => {
      try {
        await deletePracticalCase(practicalCase.id, practicalCase.image_path, practicalCase.chapter_id)
      } catch (err: any) {
        setError(err.message)
      }
    })
  }

  const toggleImage = async () => {
    if (showImage) {
      setShowImage(false)
      return
    }
    setError(null)
    try {
      if (!imageUrl) {
        // Attention ici : on pointe bien vers le bucket 'cases_images'
        const { data, error: storageError } = await supabase.storage
          .from('cases_images')
          .createSignedUrl(practicalCase.image_path, 300)
        
        if (storageError) throw new Error("Impossible de charger l'image")
        setImageUrl(data.signedUrl)
      }
      setShowImage(true)
    } catch (err: any) {
      setError(err.message)
    }
  }

  // --- RENDU UI ---
  return (
    <>
      <div className="flex flex-col rounded-xl border border-zinc-200 bg-white p-4 shadow-sm transition-all hover:border-zinc-300">
        <div className="flex items-center justify-between mb-4">
          <span className={`text-xs font-bold uppercase tracking-wider px-2 py-1 rounded ${
            currentStatus === 'extracted' ? 'bg-indigo-100 text-indigo-700' : 'bg-yellow-100 text-yellow-700'
          }`}>
            {currentStatus === 'extracted' ? 'lu par IA' : 'en attente'}
          </span>
          <button 
            onClick={handleDelete} 
            disabled={isDeleting} 
            className="text-sm font-medium text-red-600 hover:text-white bg-red-50 hover:bg-red-600 border border-red-200 hover:border-red-600 px-3 py-1.5 rounded-md transition-colors disabled:opacity-50"
          >
            {isDeleting ? "..." : "🗑️ Supprimer"}
          </button>
        </div>

        {error && <p className="text-xs text-red-600 mb-3 font-medium bg-red-50 p-2 rounded">{error}</p>}

        <div className="flex flex-wrap gap-2 mb-3 border-b pb-3 border-zinc-100">
          {currentStatus === 'pending' && (
            <button 
              onClick={handleExtract} 
              disabled={isExtracting} 
              className="text-xs font-medium bg-indigo-600 text-white px-3 py-2 rounded-md hover:bg-indigo-700 disabled:opacity-50"
            >
              {isExtracting ? "Lecture en cours..." : "Lire le texte"}
            </button>
          )}
          {currentStatus === 'extracted' && !isEditing && (
            <button 
              onClick={() => setIsEditing(true)} 
              className="text-xs font-medium bg-zinc-100 text-zinc-800 px-3 py-2 rounded-md hover:bg-zinc-200"
            >
              ✏️ Corriger
            </button>
          )}
          <button 
            onClick={toggleImage} 
            className={`text-xs font-medium px-3 py-2 rounded-md transition-colors ${showImage ? 'bg-zinc-800 text-white' : 'bg-zinc-100 text-zinc-800 hover:bg-zinc-200'}`}
          >
            {showImage ? "Masquer le document" : "🖼️ Voir le document"}
          </button>
        </div>

        {showImage && imageUrl && (
          <div className="mb-3 rounded-md overflow-hidden border border-zinc-200 bg-zinc-50 group relative">
            {practicalCase.image_path.endsWith('.pdf') ? (
              <iframe src={imageUrl} title="Document PDF" className="w-full h-96 object-contain" />
            ) : (
              <img 
                src={imageUrl} 
                alt="Document original" 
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
              className="w-full text-sm text-zinc-800 border-2 border-indigo-400 rounded-md p-3 min-h-[10rem] focus:outline-none"
            />
            <div className="flex gap-2 justify-end mt-1">
              <button onClick={() => setIsEditing(false)} className="text-sm font-medium text-zinc-600 px-4 py-2">Annuler</button>
              <button 
                onClick={handleSaveText} 
                disabled={isSaving} 
                className="text-sm font-medium bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700 disabled:opacity-50"
              >
                {isSaving ? "Sauvegarde..." : "Enregistrer"}
              </button>
            </div>
          </div>
        ) : (
          <div className="relative group flex flex-col">
            <div className={`text-xs leading-relaxed text-zinc-700 bg-zinc-50 p-3 rounded-lg whitespace-pre-wrap break-words border border-zinc-100 transition-all duration-300 ${
                !isTextExpanded && practicalCase.extracted_text && practicalCase.extracted_text.length > 300 
                ? 'max-h-32 overflow-hidden line-clamp-6' 
                : 'max-h-[2000px]'
            }`}>
              {practicalCase.extracted_text ? practicalCase.extracted_text : "Aucun texte extrait."}
              {!isTextExpanded && practicalCase.extracted_text && practicalCase.extracted_text.length > 300 && (
                <div className="absolute bottom-12 left-0 right-0 h-12 bg-gradient-to-t from-zinc-50 to-transparent pointer-events-none" />
              )}
            </div>
            {practicalCase.extracted_text && practicalCase.extracted_text.length > 300 && (
                <button 
                    onClick={() => setIsTextExpanded(!isTextExpanded)}
                    className="mt-2 w-full flex items-center justify-center gap-2 rounded-md bg-indigo-50 py-3 text-sm font-semibold text-indigo-700 hover:bg-indigo-100 active:bg-indigo-200"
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
          {!practicalCase.image_path.endsWith('.pdf') && (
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