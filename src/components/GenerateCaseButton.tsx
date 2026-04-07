'use client'

import { useTransition, useState } from 'react'
import { generateAI_Case } from '@/actions/practical_cases.actions'

export default function GenerateCaseButton({ chapterId }: { chapterId: string }) {
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)

  const handleGenerate = () => {
    setError(null)
    startTransition(async () => {
      try {
        await generateAI_Case(chapterId)
      } catch (err: any) {
        setError(err.message)
      }
    })
  }

  return (
    <div className="flex flex-col gap-2">
      <button 
        onClick={handleGenerate} 
        disabled={isPending}
        className="bg-indigo-600 text-white font-medium px-4 py-2 rounded-md hover:bg-indigo-700 disabled:opacity-50 transition-all flex items-center justify-center gap-2 w-fit"
      >
        {isPending ? (
          <>
            <span className="animate-spin">⏳</span> Création du cas en cours...
          </>
        ) : (
          "✨ Générer un nouveau cas pratique"
        )}
      </button>
      {error && <p className="text-sm text-red-600 font-medium">{error}</p>}
    </div>
  )
}