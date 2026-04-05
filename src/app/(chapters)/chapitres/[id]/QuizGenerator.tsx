'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

export default function QuizGenerator({ 
  chapterId, 
  hasExtractedFlashcards 
}: { 
  chapterId: string, 
  hasExtractedFlashcards: boolean 
}) {
  const [isGenerating, setIsGenerating] = useState(false)
  const [error, setError] = useState<string | null>(null)
  
  const [questionCount, setQuestionCount] = useState<number | ''>(10)
  const [includeTrueFalse, setIncludeTrueFalse] = useState<boolean>(false)
  
  const router = useRouter()

  const handleCountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value
    if (val === '') {
      setQuestionCount('')
      return
    }
    const num = parseInt(val, 10)
    if (!isNaN(num)) {
      setQuestionCount(num)
    }
  }

  const handleCountBlur = () => {
    if (questionCount === '' || questionCount < 5) {
      setQuestionCount(5)
    } else if (questionCount > 50) {
      setQuestionCount(50)
    }
  }

  const handleGenerate = async () => {
    const finalCount = typeof questionCount === 'number' ? questionCount : 10

    setIsGenerating(true)
    setError(null)
    
    try {
      const response = await fetch('/api/quiz', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          chapterId, 
          questionCount: finalCount, 
          includeTrueFalse 
        }),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || "La génération a échoué")
      }
      
      router.refresh()
    } catch (err: any) {
      setError(err.message)
    } finally {
      setIsGenerating(false)
    }
  }

  return (
    <div className="mt-8 rounded-xl border border-blue-200 bg-blue-50 p-6 flex flex-col items-center">
      <h3 className="text-lg font-semibold text-blue-900 mb-2 text-center">Prêt à tester tes connaissances ?</h3>
      <p className="text-sm text-blue-700 mb-6 text-center max-w-md">
        Compile tes fiches pour générer un QCM intelligent.
      </p>
      
      {/* On grise le panneau de configuration s'il n'y a pas de fiches lues */}
      <div className={`w-full max-w-sm bg-white p-4 rounded-lg border border-blue-100 shadow-sm mb-6 flex flex-col gap-4 transition-opacity ${!hasExtractedFlashcards ? 'opacity-50 pointer-events-none' : ''}`}>
        
        <div>
          <label className="block text-xs font-bold text-zinc-500 uppercase tracking-wide mb-2">
            Nombre de questions (Max: 50)
          </label>
          <div className="flex bg-zinc-100 p-1 rounded-md items-center gap-1">
            {[5, 10, 15].map((num) => (
              <button
                key={num}
                type="button"
                onClick={() => setQuestionCount(num)}
                disabled={isGenerating || !hasExtractedFlashcards}
                className={`flex-1 py-2 text-sm font-medium rounded transition-colors ${
                  questionCount === num 
                    ? 'bg-white text-blue-700 shadow-sm' 
                    : 'text-zinc-500 hover:text-zinc-900'
                }`}
              >
                {num}
              </button>
            ))}
            
            <div className="flex-1 relative">
              <input
                type="number"
                min="5"
                max="50"
                value={questionCount}
                onChange={handleCountChange}
                onBlur={handleCountBlur}
                disabled={isGenerating || !hasExtractedFlashcards}
                placeholder="Autre"
                className={`w-full py-2 text-sm font-medium text-center rounded transition-colors focus:outline-none focus:ring-2 focus:ring-blue-400 ${
                  typeof questionCount === 'number' && ![5, 10, 15].includes(questionCount)
                    ? 'bg-white text-blue-700 shadow-sm'
                    : 'bg-transparent text-zinc-500 hover:text-zinc-900'
                }`}
              />
            </div>
          </div>
        </div>

        <label className="flex items-center justify-between cursor-pointer group mt-2">
          <span className="text-sm font-medium text-zinc-700 group-hover:text-zinc-900 transition-colors">
            Inclure des questions Vrai/Faux
          </span>
          <div className="relative">
            <input 
              type="checkbox" 
              className="sr-only" 
              checked={includeTrueFalse}
              onChange={(e) => setIncludeTrueFalse(e.target.checked)}
              disabled={isGenerating || !hasExtractedFlashcards}
            />
            <div className={`block w-10 h-6 rounded-full transition-colors ${includeTrueFalse ? 'bg-blue-600' : 'bg-zinc-300'}`}></div>
            <div className={`dot absolute left-1 top-1 bg-white w-4 h-4 rounded-full transition-transform ${includeTrueFalse ? 'transform translate-x-4' : ''}`}></div>
          </div>
        </label>
      </div>
      
      {/* Le bouton s'adapte en fonction de la présence de fiches lues */}
      <button 
        type="button"
        onClick={handleGenerate}
        disabled={isGenerating || !hasExtractedFlashcards}
        className="w-full max-w-sm bg-blue-600 text-white px-6 py-3 rounded-md font-bold hover:bg-blue-700 active:bg-blue-800 transition-colors disabled:opacity-50"
      >
        {!hasExtractedFlashcards 
          ? "⚠️ Ajoute et lis une fiche d'abord" 
          : isGenerating 
            ? "Création du QCM en cours..." 
            : "Générer le Quiz"}
      </button>

      {error && <p className="mt-4 text-sm font-medium text-red-600 bg-red-50 px-4 py-2 rounded-md">{error}</p>}
    </div>
  )
}