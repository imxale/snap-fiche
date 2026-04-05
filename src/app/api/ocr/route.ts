import { createClient } from '@/utils/supabase/server'
import { GoogleGenerativeAI } from '@google/generative-ai'
import { NextResponse } from 'next/server'

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!)

export async function POST(request: Request) {
  try {
    const { flashcardId } = await request.json()
    const supabase = await createClient()

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: "Non autorisé" }, { status: 401 })

    // 1. Récupération de l'image ET du contexte de la matière liée
    // La syntaxe chapters(subjects(context)) fait les jointures SQL automatiquement
    const { data: flashcard, error: fetchError } = await supabase
      .from('flashcards')
      .select(`
        image_path,
        chapters (
          subjects (
            context
          )
        )
      `)
      .eq('id', flashcardId)
      .eq('user_id', user.id)
      .single()

    if (fetchError || !flashcard) throw new Error("Fiche introuvable")

    // Extraction sécurisée du contexte (TypeScript/Supabase typings)
    const chapterData = flashcard.chapters as any
    const subjectContext = chapterData?.subjects?.context || "domaine académique général"

    // 2. Téléchargement de l'image
    const { data: fileData, error: downloadError } = await supabase.storage
      .from('fiche_images')
      .download(flashcard.image_path)

    if (downloadError) throw new Error("Impossible de récupérer l'image")

    const arrayBuffer = await fileData.arrayBuffer()
    const base64String = Buffer.from(arrayBuffer).toString('base64')

    // 3. Appel à l'API
    const model = genAI.getGenerativeModel({ model: 'gemini-3-flash-preview' })

    // PROMPT MIS À JOUR : Injection du contexte + Interdiction stricte de bavarder
    const prompt = `
      Tu es un expert dans le domaine suivant : ${subjectContext}.
      Extrais absolument tout le texte de cette fiche de révision manuscrite ou imprimée.
      
      RÈGLE ABSOLUE : NE FAIS AUCUNE PHRASE D'INTRODUCTION NI DE CONCLUSION. 
      Ne dis surtout pas "Voici la transcription", commence directement par le contenu de la fiche et termine dès que la fiche est finie.

      Règles strictes :
      - Ne résume pas.
      - N'invente aucun mot.
      - Sois extrêmement précis sur l'orthographe du domaine spécifié (${subjectContext}).
      - Garde la structure (titres, tirets) autant que possible.
      - Si un mot est totalement illisible, mets [illisible] à la place.
    `

    const result = await model.generateContent([
      prompt,
      { inlineData: { data: base64String, mimeType: fileData.type } }
    ])

    // On s'assure de virer les espaces ou sauts de ligne vides générés au début/fin
    const extractedText = result.response.text().trim()

    // 4. Mise à jour de la base de données
    await supabase.from('flashcards')
      .update({ 
        extracted_text: extractedText, 
        status: 'extracted' 
      })
      .eq('id', flashcardId)

    return NextResponse.json({ success: true, text: extractedText })

  } catch (error: any) {
    console.error("Erreur OCR :", error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}