import { createClient } from '@/utils/supabase/server'
import { GoogleGenerativeAI } from '@google/generative-ai'
import { NextResponse } from 'next/server'

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!)

export async function POST(request: Request) {
  try {
    // On récupère les nouveaux paramètres (avec des valeurs par défaut au cas où)
    const { chapterId, questionCount = 10, includeTrueFalse = false } = await request.json()
    const supabase = await createClient()

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: "Non autorisé" }, { status: 401 })

    // 1. Récupérer le contexte de la matière liée à ce chapitre
    const { data: chapterInfo, error: chapterError } = await supabase
      .from('chapters')
      .select('subjects(name, context)')
      .eq('id', chapterId)
      .single()

    if (chapterError) throw new Error("Impossible de trouver le chapitre.")
    
    // Typage sécurisé
    const subjectData = chapterInfo.subjects as any
    const subjectName = subjectData?.name || "cette matière"
    const subjectContext = subjectData?.context || "domaine académique universitaire"

    // 2. Récupérer UNIQUEMENT les fiches dont le texte a été extrait
    const { data: flashcards, error: fetchError } = await supabase
      .from('flashcards')
      .select('extracted_text')
      .eq('chapter_id', chapterId)
      .eq('user_id', user.id)
      .eq('status', 'extracted')

    if (fetchError) throw new Error("Erreur lors de la récupération des fiches")
    if (!flashcards || flashcards.length === 0) {
      throw new Error("Aucun texte à analyser. Lance d'abord la lecture OCR sur tes fiches.")
    }

    // 3. Concaténer tout le texte
    const combinedText = flashcards.map(f => f.extracted_text).join('\n\n---\n\n')

    // 4. Construction dynamique des règles du Quiz
    const ruleFormat = includeTrueFalse 
      ? `- Alterne de manière aléatoire entre des questions à choix multiples (4 propositions) et des questions Vrai/Faux (2 propositions : "Vrai" et "Faux").`
      : `- 4 propositions par question, une seule bonne réponse.`

    const prompt = `
      Tu es un professeur expert en ${subjectName} (${subjectContext}). 
      À partir des notes de cours fournies ci-dessous, génère un QCM d'entraînement rigoureux de ${questionCount} questions.
      
      Règles strictes :
      - Les questions doivent tester la compréhension et la précision de ce domaine, pas juste du par cœur.
      ${ruleFormat}
      - Fournis une courte explication technique ou académique pour justifier la bonne réponse.
      
      Structure JSON attendue :
      {
        "title": "Titre du Quiz",
        "questions": [
          {
            "id": 1,
            "question": "Texte de la question",
            "options": ["A) prop 1", "B) prop 2", "C) prop 3", "D) prop 4"], // Ou ["Vrai", "Faux"]
            "correct_answer": "La réponse exacte parmi les options",
            "explanation": "Explication courte."
          }
        ]
      }

      Notes de cours :
      ${combinedText}
    `

    // 5. Appel à Gemini
    const model = genAI.getGenerativeModel({ 
      model: 'gemini-3-flash-preview',
      generationConfig: { responseMimeType: "application/json" }
    })
    
    const result = await model.generateContent(prompt)
    const quizData = JSON.parse(result.response.text())

    const { error: deleteError } = await supabase
      .from('quizzes')
      .delete()
      .eq('chapter_id', chapterId)
      .eq('user_id', user.id) // Sécurité absolue : on ne supprime que ceux du user

    if (deleteError) {
      console.error("Avertissement : Impossible de nettoyer les anciens quiz", deleteError)
      // On ne throw pas d'erreur ici pour ne pas bloquer la sauvegarde du nouveau quiz, 
      // mais on log l'avertissement côté serveur.
    }

    // 6. Sauvegarder dans Supabase
    const { error: dbError } = await supabase.from('quizzes').insert({
      chapter_id: chapterId,
      user_id: user.id,
      quiz_data: quizData
    })

    if (dbError) throw new Error("Erreur lors de la sauvegarde du quiz dans la base de données")

    return NextResponse.json({ success: true })

  } catch (error: any) {
    console.error("Erreur Génération Quiz :", error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}