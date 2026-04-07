'use client'

import { useState } from 'react'

// On type la structure JSON qu'on attend de Gemini
interface GeneratedCase {
  title: string
  scenario: string
  questions: {
    id: number
    question: string
    correction: string
  }[]
}

export default function GeneratedCaseView({ caseData }: { caseData: GeneratedCase }) {
  // On stocke les IDs des questions dont on a révélé la correction
  const [revealedCorrections, setRevealedCorrections] = useState<number[]>([])

  const toggleCorrection = (questionId: number) => {
    setRevealedCorrections(prev => 
      prev.includes(questionId) 
        ? prev.filter(id => id !== questionId) 
        : [...prev, questionId]
    )
  }

  return (
    <div className="border border-indigo-200 bg-indigo-50/30 rounded-xl p-6 shadow-sm">
      <h2 className="text-2xl font-bold text-indigo-900 mb-4">{caseData.title}</h2>
      
      <div className="bg-white p-5 rounded-lg border border-zinc-200 mb-8 shadow-sm">
        <h3 className="text-xs font-bold text-zinc-500 uppercase tracking-wider mb-3">Énoncé / Situation</h3>
        <p className="text-zinc-800 whitespace-pre-wrap leading-relaxed">
          {caseData.scenario}
        </p>
      </div>

      <div className="flex flex-col gap-6">
        <h3 className="text-lg font-semibold text-zinc-900 border-b border-indigo-100 pb-2">Questions</h3>
        
        {caseData.questions.map((q, index) => (
          <div key={q.id} className="flex flex-col gap-3">
            <div className="flex items-start gap-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-xs font-bold text-indigo-700">
                {index + 1}
              </span>
              <p className="text-zinc-800 font-medium mt-0.5">{q.question}</p>
            </div>

            <div className="ml-9">
              {revealedCorrections.includes(q.id) ? (
                <div className="bg-green-50 border border-green-200 text-green-900 p-4 rounded-lg mt-2 animate-in fade-in slide-in-from-top-2 duration-300">
                  <span className="text-xs font-bold uppercase text-green-700 block mb-1">Correction détaillée</span>
                  <p className="whitespace-pre-wrap text-sm">{q.correction}</p>
                </div>
              ) : (
                <button 
                  onClick={() => toggleCorrection(q.id)}
                  className="text-sm font-medium text-indigo-600 hover:text-indigo-800 underline underline-offset-2 decoration-indigo-300 hover:decoration-indigo-600 transition-all"
                >
                  Voir la correction
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}