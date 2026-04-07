import { GoogleGenerativeAI } from '@google/generative-ai'

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!)

// On peut définir le modèle ici une bonne fois pour toutes
const MODEL_NAME = 'gemini-3-flash-preview'

export const aiService = {
  /**
   * Extrait le texte d'une image (OCR) avec un contexte donné
   */
  async extractTextFromImage(fileData: Blob, fileType: string, subjectContext: string, documentType: 'fiche de révision' | 'cas pratique' = 'fiche de révision'): Promise<string> {
    const arrayBuffer = await fileData.arrayBuffer()
    const base64String = Buffer.from(arrayBuffer).toString('base64')

    // On adapte dynamiquement le prompt selon le type de document
    const prompt = `
      Tu es un expert dans le domaine suivant : ${subjectContext}.
      Extrais absolument tout le texte de ce document manuscrit ou imprimé, qui est un(e) ${documentType}.
      
      RÈGLE ABSOLUE : NE FAIS AUCUNE PHRASE D'INTRODUCTION NI DE CONCLUSION. 
      Commence directement par le contenu et termine dès que le document est fini.

      Règles strictes :
      - Ne résume pas.
      - N'invente aucun mot.
      - Sois extrêmement précis sur l'orthographe du domaine spécifié (${subjectContext}).
      - Garde la structure (titres, tirets, questions, exercices) autant que possible.
      - Si un mot est totalement illisible, mets [illisible] à la place.
    `

    const model = genAI.getGenerativeModel({ model: MODEL_NAME })
    const result = await model.generateContent([
      prompt,
      { inlineData: { data: base64String, mimeType: fileType } }
    ])

    return result.response.text().trim()
  },

  /**
   * Génère un Quiz au format JSON strict
   */
  async generateQuizJson(combinedText: string, subjectName: string, subjectContext: string, questionCount: number, includeTrueFalse: boolean) {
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
            "options": ["A) prop 1", "B) prop 2", "C) prop 3", "D) prop 4"],
            "correct_answer": "La réponse exacte parmi les options",
            "explanation": "Explication courte."
          }
        ]
      }

      Notes de cours :
      ${combinedText}
    `

    const model = genAI.getGenerativeModel({ 
      model: MODEL_NAME,
      generationConfig: { responseMimeType: "application/json" }
    })
    
    const result = await model.generateContent(prompt)
    return JSON.parse(result.response.text())
  },

  /**
   * Génère un nouveau cas pratique au format JSON basé sur la théorie et des exemples
   */
  async generateNewPracticalCase(theoryText: string, examplesText: string, subjectName: string, subjectContext: string) {
    const prompt = `
      Tu es un professeur expert en ${subjectName} (${subjectContext}).
      Ton rôle est de créer un NOUVEAU cas pratique d'entraînement pour un étudiant.

      Voici le cours théorique de l'étudiant :
      --- THÉORIE ---
      ${theoryText}
      ----------------

      Voici le style et le format des cas pratiques habituellement donnés par son professeur :
      --- FORMAT ATTENDU (EXEMPLES) ---
      ${examplesText}
      ----------------

      Règles strictes :
      1. Rédige une situation/un énoncé original qui nécessite d'appliquer la THÉORIE.
      2. Le niveau de difficulté et le ton doivent correspondre au FORMAT ATTENDU.
      3. Ne copie pas les exemples, utilise-les uniquement comme modèle de rédaction.
      4. Fournis un corrigé détaillé.

      Structure JSON attendue et obligatoire :
      {
        "title": "Titre du cas pratique",
        "scenario": "L'énoncé complet du cas (situation factuelle, contexte...)",
        "questions": [
          {
            "id": 1,
            "question": "Texte de la question",
            "correction": "Explication détaillée de la réponse attendue en appliquant la théorie"
          }
        ]
      }
    `

    const model = genAI.getGenerativeModel({ 
      model: MODEL_NAME,
      generationConfig: { responseMimeType: "application/json" }
    })
    
    const result = await model.generateContent(prompt)
    return JSON.parse(result.response.text())
  }
}