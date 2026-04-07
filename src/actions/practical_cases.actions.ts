'use server'

import { getAuth } from '@/utils/supabase/server'
import { revalidatePath } from 'next/cache'
import { aiService } from '@/services/ai.services'

export async function extractPracticalCaseText(caseId: string) {
  const { supabase, user } = await getAuth()
  if (!user) throw new Error("Non autorisé")

  // 1. Récupération (sur la table practical_cases)
  const { data: pCase, error: fetchError } = await supabase
    .from('practical_cases')
    .select(`image_path, chapter_id, chapters (subjects (context))`)
    .eq('id', caseId)
    .eq('user_id', user.id)
    .single()

  if (fetchError || !pCase) throw new Error("Cas pratique introuvable")

  const chapterData = pCase.chapters as any
  const subjectContext = chapterData?.subjects?.context || "domaine académique général"

  // 2. Téléchargement de l'image (attention au bucket, as-tu le même ou un nouveau ?)
  const { data: fileData, error: downloadError } = await supabase.storage
    .from('cases_images') // Je te conseille un bucket séparé ou un dossier spécifique
    .download(pCase.image_path)

  if (downloadError) throw new Error("Impossible de récupérer l'image")

  // 3. Appel au service IA avec le paramètre 'cas pratique'
  const extractedText = await aiService.extractTextFromImage(fileData, fileData.type, subjectContext, 'cas pratique')

  // 4. Mise à jour de la BDD
  const { error: updateError } = await supabase.from('practical_cases')
    .update({ extracted_text: extractedText, status: 'extracted' })
    .eq('id', caseId)

  if (updateError) throw new Error("Erreur lors de la sauvegarde du texte")

  revalidatePath(`/chapitres/${pCase.chapter_id}`)
  
  return { success: true }
}

export async function generateAI_Case(chapterId: string) {
  const { supabase, user } = await getAuth()
  if (!user) throw new Error("Non autorisé")

  // 1. Récupérer le contexte du chapitre
  const { data: chapterInfo, error: chapterError } = await supabase
    .from('chapters')
    .select('subjects(name, context)')
    .eq('id', chapterId)
    .single()

  if (chapterError) throw new Error("Chapitre introuvable.")
  const subjectName = (chapterInfo.subjects as any)?.name || "cette matière"
  const subjectContext = (chapterInfo.subjects as any)?.context || "domaine académique"

  // 2. Récupérer TOUTE la théorie (Fiches extraites)
  const { data: flashcards } = await supabase
    .from('flashcards')
    .select('extracted_text')
    .eq('chapter_id', chapterId)
    .eq('user_id', user.id)
    .eq('status', 'extracted')

  const theoryText = flashcards?.map(f => f.extracted_text).join('\n\n---\n\n') || ""

  if (!theoryText) throw new Error("Impossible de générer : aucune théorie (fiche) extraite pour ce chapitre.")

  // 3. Récupérer TOUS les formats (Anciens cas extraits)
  const { data: previousCases } = await supabase
    .from('practical_cases')
    .select('extracted_text')
    .eq('chapter_id', chapterId)
    .eq('user_id', user.id)
    .eq('status', 'extracted')

  const examplesText = previousCases?.map(c => c.extracted_text).join('\n\n---\n\n') || ""

  if (!examplesText) throw new Error("Ajoute au moins un cas pratique via photo pour que l'IA comprenne le format attendu.")

  // 4. Appel au service IA
  const generatedCaseData = await aiService.generateNewPracticalCase(
    theoryText, 
    examplesText, 
    subjectName, 
    subjectContext
  )

  // 5. Sauvegarde en base de données
  // (Il faudra créer une table "generated_cases" pour stocker ces objets JSON, à la manière des quiz)
  const { error: dbError } = await supabase.from('generated_cases').insert({
    chapter_id: chapterId,
    user_id: user.id,
    case_data: generatedCaseData
  })

  if (dbError) throw new Error("Erreur lors de la sauvegarde du cas généré")

  revalidatePath(`/chapitres/${chapterId}`)
  return { success: true }
}

// (N'oublie pas les imports en haut du fichier si tu ne les as pas déjà)
// import { getAuth } from '@/utils/supabase/server'
// import { revalidatePath } from 'next/cache'

export async function uploadPracticalCase(chapterId: string, formData: FormData) {
  const { supabase, user } = await getAuth()
  if (!user) throw new Error("Non autorisé")

  // 1. Récupération du fichier depuis le FormData
  const file = formData.get('file') as File
  if (!file || file.size === 0) {
    throw new Error("Aucun fichier sélectionné")
  }

  // Vérification basique du type (optionnel mais recommandé)
  if (!file.type.startsWith('image/') && file.type !== 'application/pdf') {
    throw new Error("Le fichier doit être une image ou un PDF")
  }

  // 2. Création d'un nom de fichier unique et sécurisé
  // On le place dans un dossier au nom de l'ID utilisateur (pour respecter nos règles RLS)
  const fileExt = file.name.split('.').pop()
  const fileName = `${Date.now()}-${Math.random().toString(36).substring(2)}.${fileExt}`
  const filePath = `${user.id}/${fileName}`

  // 3. Upload dans le Storage (bucket: cases_images)
  const { error: uploadError } = await supabase.storage
    .from('cases_images')
    .upload(filePath, file)

  if (uploadError) {
    console.error("Erreur Storage:", uploadError)
    throw new Error("Échec de l'envoi de l'image")
  }

  // 4. Insertion dans la base de données
  const { error: dbError } = await supabase.from('practical_cases').insert({
    chapter_id: chapterId,
    user_id: user.id,
    image_path: filePath,
    status: 'pending' // En attente de l'OCR
  })

  if (dbError) {
    // Si la BDD échoue, l'idéal est de nettoyer l'image orpheline du Storage
    await supabase.storage.from('cases_images').remove([filePath])
    throw new Error("Erreur lors de la sauvegarde dans la base de données")
  }

  // Rafraîchir la page pour afficher le nouveau cas en attente
  revalidatePath(`/chapitres/${chapterId}`)
  
  return { success: true }
}

// (Ajoute ces fonctions à la suite de extractPracticalCaseText et uploadPracticalCase)

export async function deletePracticalCase(caseId: string, imagePath: string, chapterId: string) {
  const { supabase, user } = await getAuth()
  if (!user) throw new Error("Non autorisé")

  // 1. Suppression de l'image dans le Storage (bucket: cases_images)
  const { error: storageError } = await supabase.storage
    .from('cases_images')
    .remove([imagePath])

  if (storageError) {
    console.error("Avertissement: Impossible de supprimer l'image du storage", storageError)
    // On ne bloque pas la suite si l'image est déjà introuvable
  }

  // 2. Suppression dans la base de données
  const { error: dbError } = await supabase
    .from('practical_cases')
    .delete()
    .eq('id', caseId)
    .eq('user_id', user.id) // Sécurité stricte

  if (dbError) throw new Error("Erreur lors de la suppression du cas pratique")

  revalidatePath(`/chapitres/${chapterId}`)
}

export async function updatePracticalCaseText(caseId: string, newText: string, chapterId: string) {
  const { supabase, user } = await getAuth()
  if (!user) throw new Error("Non autorisé")

  const { error } = await supabase
    .from('practical_cases')
    .update({ extracted_text: newText })
    .eq('id', caseId)
    .eq('user_id', user.id)

  if (error) throw new Error("Erreur lors de la sauvegarde de la correction")

  revalidatePath(`/chapitres/${chapterId}`)
}