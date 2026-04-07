'use client'

import { useRef, useState, useTransition } from 'react'
import { uploadPracticalCase } from '@/actions/practical_cases.actions'

export default function UploadCaseForm({ chapterId }: { chapterId: string }) {
  const formRef = useRef<HTMLFormElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const [selectedFileName, setSelectedFileName] = useState<string | null>(null)

  // On pré-attache l'ID du chapitre à l'action
  const uploadWithChapterId = uploadPracticalCase.bind(null, chapterId)

  const handleAction = async (formData: FormData) => {
    setError(null)
    
    startTransition(async () => {
      try {
        await uploadWithChapterId(formData)
        // Reset visuel du formulaire si succès
        formRef.current?.reset()
        setSelectedFileName(null)
      } catch (err: any) {
        setError(err.message)
      }
    })
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      setSelectedFileName(file.name)
    } else {
      setSelectedFileName(null)
    }
  }

  return (
    <div className="bg-white p-6 rounded-xl border border-zinc-200 shadow-sm">
      <h3 className="text-lg font-semibold text-zinc-900 mb-4">Ajouter un exemple de cas pratique</h3>
      
      <form ref={formRef} action={handleAction} className="flex flex-col gap-4">
        {/* Zone de drop basique / Input File */}
        <div 
          className="border-2 border-dashed border-zinc-300 rounded-lg p-6 flex flex-col items-center justify-center bg-zinc-50 hover:bg-zinc-100 transition-colors cursor-pointer"
          onClick={() => fileInputRef.current?.click()}
        >
          <span className="text-2xl mb-2">📄</span>
          <p className="text-sm text-zinc-600 font-medium">
            {selectedFileName ? selectedFileName : "Clique pour sélectionner une image ou un PDF"}
          </p>
          <input 
            type="file" 
            name="file" 
            ref={fileInputRef}
            onChange={handleFileChange}
            accept="image/*,application/pdf" 
            className="hidden" 
            required 
          />
        </div>

        {error && <p className="text-sm text-red-600 font-medium bg-red-50 p-2 rounded">{error}</p>}

        <button 
          type="submit" 
          disabled={isPending || !selectedFileName}
          className="bg-zinc-900 text-white font-medium px-4 py-2 rounded-md hover:bg-zinc-800 disabled:opacity-50 transition-all self-end"
        >
          {isPending ? "Envoi en cours..." : "Ajouter le cas pratique"}
        </button>
      </form>
    </div>
  )
}