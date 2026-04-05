'use client'

import { useState } from 'react'
import Link from 'next/link'

export default function QuizPlayer({ quizData, chapterTitle, chapterId }: any) {
  // 1. Les Hooks doivent TOUJOURS être appelés en premier
  const [currentStep, setCurrentStep] = useState(0)
  const [score, setScore] = useState(0)
  const [showCorrection, setShowCorrection] = useState(false)
  const [selectedOption, setSelectedOption] = useState<string | null>(null)
  const [isFinished, setIsFinished] = useState(false)

  // 2. Nettoyage et sécurisation des données (On ne fait plus confiance à l'IA)
  let safeData = quizData
  try {
    if (typeof quizData === 'string') {
      safeData = JSON.parse(quizData)
    }
  } catch (e) {
    console.error("Erreur de parsing JSON :", e)
  }

  // LE CORRECTIF EST ICI : Si Gemini a mis le JSON dans un tableau, on extrait le premier élément
  if (Array.isArray(safeData) && safeData.length > 0) {
    safeData = safeData[0]
  }

  // On cherche le tableau de questions
  const questions = safeData?.questions || safeData?.quiz?.questions || safeData?.quiz_data?.questions || []

  // 3. Le Bouclier : Si on n'a vraiment aucune question, on affiche une erreur propre
  if (!questions || !Array.isArray(questions) || questions.length === 0) {
    return (
      <div className="p-8 text-center bg-red-50 rounded-2xl border border-red-200 shadow-sm">
        <h2 className="text-xl font-bold text-red-700 mb-2">Aïe, problème de formatage 💥</h2>
        <p className="text-red-600 mb-4">
          L'Intelligence Artificielle a généré un format illisible pour ce quiz. C'est le risque du métier !
        </p>
        <div className="text-left text-xs bg-white p-4 rounded-xl border border-red-100 overflow-auto max-h-40 mb-6">
          <pre className="text-zinc-600">{JSON.stringify(quizData, null, 2)}</pre>
        </div>
        <Link 
          href={`/chapitres/${chapterId}`} 
          className="inline-block bg-zinc-900 px-6 py-2 rounded-md hover:bg-zinc-800"
        >
          Retour au chapitre (Essaie de regénérer le quiz)
        </Link>
      </div>
    )
  }

  // 4. Le code normal s'exécute uniquement si on a des données valides
  const currentQuestion = questions[currentStep]

  const handleAnswer = (option: string) => {
    if (showCorrection) return
    setSelectedOption(option)
    setShowCorrection(true)
    if (option === currentQuestion.correct_answer) {
      setScore(score + 1)
    }
  }

  const nextQuestion = () => {
    if (currentStep < questions.length - 1) {
      setCurrentStep(currentStep + 1)
      setShowCorrection(false)
      setSelectedOption(null)
    } else {
      setIsFinished(true)
    }
  }

  if (isFinished) {
    return (
      <div className="text-center py-12 bg-white rounded-2xl border border-zinc-200 shadow-sm">
        <h2 className="text-3xl font-bold mb-4">Terminé ! 🎓</h2>
        <p className="text-xl mb-6">Ton score : <span className="font-bold text-blue-600">{score} / {questions.length}</span></p>
        <Link 
          href={`/chapitres/${chapterId}`}
          className="inline-block bg-zinc-900 text-white px-6 py-2 rounded-md hover:bg-zinc-800"
        >
          Retour au chapitre
        </Link>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <header className="flex justify-between items-center border-b pb-4">
        <div>
          <p className="text-xs font-bold text-zinc-500 uppercase tracking-widest">{chapterTitle}</p>
          <h1 className="text-xl font-bold">Question {currentStep + 1} sur {questions.length}</h1>
        </div>
        <div className="text-sm font-bold text-blue-900 bg-blue-100 px-4 py-1 rounded-full">
          Score: {score}
        </div>
      </header>

      <div className="bg-white p-6 rounded-2xl border border-zinc-200 shadow-sm">
        <h2 className="text-lg font-medium text-zinc-900 mb-6">{currentQuestion.question}</h2>
        
        <div className="grid gap-3">
          {currentQuestion.options?.map((option: string) => {
            const isCorrect = option === currentQuestion.correct_answer
            const isSelected = option === selectedOption
            
            // On utilise une fonction pour renvoyer des chaînes de caractères brutes et entières
            const getButtonClassName = () => {
              const base = "w-full text-left p-4 rounded-xl border-2 transition-all"
              if (!showCorrection) return `${base} border-zinc-100 hover:border-zinc-300 hover:bg-zinc-50`
              if (isCorrect) return `${base} border-green-500 bg-green-50 text-green-900`
              if (isSelected && !isCorrect) return `${base} border-red-500 bg-red-50 text-red-900`
              return `${base} border-zinc-100 opacity-50`
            }

            return (
              <button 
                key={option} 
                onClick={() => handleAnswer(option)}
                disabled={showCorrection}
                className={getButtonClassName()}
              >
                {option}
              </button>
            )
          })}
        </div>

        {showCorrection && (
          <div className="mt-8 p-6 bg-blue-50 rounded-xl border border-blue-100 animate-in fade-in slide-in-from-bottom-2">
            <p className="text-sm font-bold text-blue-900 mb-2">L'explication juridique :</p>
            <p className="text-sm text-blue-800 mb-6 leading-relaxed">{currentQuestion.explanation}</p>
            <button 
              onClick={nextQuestion}
              className="w-full bg-blue-600 py-3 rounded-lg font-bold hover:bg-blue-700 shadow-sm transition-colors"
            >
              Question suivante →
            </button>
          </div>
        )}
      </div>
    </div>
  )
}