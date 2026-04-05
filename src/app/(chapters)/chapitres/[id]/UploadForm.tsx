'use client'

import { useState, useRef } from 'react'
import { createClient } from '@/utils/supabase/client'
import { useRouter } from 'next/navigation'

export default function UploadForm({ chapterId, userId }: { chapterId: string, userId: string }) {
  const supabase = createClient()
  const [isUploading, setIsUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  
  // 1. On crée une référence pour manipuler l'élément HTML directement
  const fileInputRef = useRef<HTMLInputElement>(null)
  
  const router = useRouter()

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setIsUploading(true)
    setError(null)

    try {
      // Générer un nom de fichier unique (timestamp + nom original nettoyé)
      const fileExt = file.name.split('.').pop()
      const fileName = `${userId}/${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`

      // Uploader l'image dans le Storage Supabase
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('fiche_images')
        .upload(fileName, file, {
          cacheControl: '3600',
          upsert: false
        })

      if (uploadError) throw new Error(`Erreur d'upload: ${uploadError.message}`)

      // Enregistrer la référence dans la base de données (table flashcards)
      const { error: dbError } = await supabase.from('flashcards').insert({
        chapter_id: chapterId,
        user_id: userId,
        image_path: uploadData.path,
        status: 'pending' // L'OCR n'est pas encore passé
      })

      if (dbError) throw new Error(`Erreur base de données: ${dbError.message}`)

      // 2. Le correctif crucial : on vide l'input file physiquement
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }

      // Rafraîchir la page pour afficher la nouvelle fiche
      router.refresh()
    } catch (err: any) {
      setError(err.message)
    } finally {
      setIsUploading(false)
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <input 
        type="file"
        accept="image/*,application/pdf"
        ref={fileInputRef} // 3. On attache la référence à l'input
        onChange={handleUpload}
        disabled={isUploading}
        className="block w-full text-sm text-zinc-500 file:mr-4 file:rounded-md file:border-0 file:bg-zinc-900 file:py-2 file:px-4 file:text-sm file:font-semibold file:text-white hover:file:bg-zinc-800 disabled:opacity-50 cursor-pointer"
      />
      {isUploading && <p className="text-sm text-blue-600 font-medium animate-pulse">Envoi de l'image en cours...</p>}
      {error && <p className="text-sm text-red-600 font-medium">{error}</p>}
    </div>
  )
}