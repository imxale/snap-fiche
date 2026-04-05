import { createClient } from '@/utils/supabase/server'
import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import Link from 'next/link'
import SubjectHeader from './SubjectHeader'

export default async function SubjectPage({ 
  params 
}: { 
  params: Promise<{ id: string }> 
}) {
  const { id } = await params
  const supabase = await createClient()

  // 1. Vérification de la session
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/connexion')

  // 2. Récupération de la matière (pour le titre) et vérification de propriété
  const { data: subject } = await supabase
    .from('subjects')
    .select('*')
    .eq('id', id)
    .eq('user_id', user.id)
    .single()

  if (!subject) redirect('/') // Redirige si la matière n'existe pas ou n'est pas à elle

  // 3. Récupération des chapitres liés
  const { data: chapters } = await supabase
    .from('chapters')
    .select('*')
    .eq('subject_id', id)
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })

  // 4. Server Action : Ajouter un chapitre
  const addChapter = async (formData: FormData) => {
    'use server'
    const title = formData.get('title') as string
    if (!title) return

    const supabaseServer = await createClient()
    const { data: { user } } = await supabaseServer.auth.getUser()
    
    if (user) {
      await supabaseServer.from('chapters').insert({ 
        title, 
        subject_id: id,
        user_id: user.id 
      })
      revalidatePath(`/matieres/${id}`)
    }
  }

  return (
    <div className="mx-auto w-full max-w-4xl p-8">
      <SubjectHeader subject={subject} />

      <section className="mb-12 rounded-xl border border-zinc-200 bg-white p-6 shadow-sm">
        <h2 className="mb-4 text-lg font-semibold text-zinc-900">Nouveau chapitre de révision</h2>
        <form action={addChapter} className="flex gap-4">
          <input 
            type="text" 
            name="title" 
            placeholder="Ex: L'abus de biens sociaux" 
            required 
            className="flex-1 rounded-md border border-zinc-300 p-2 text-sm focus:border-zinc-500 focus:outline-none"
          />
          <button type="submit" className="rounded-md bg-zinc-900 px-6 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-800">
            Créer
          </button>
        </form>
      </section>

      <section>
        <h2 className="mb-6 text-xl font-semibold text-zinc-900">
          Chapitre{chapters?.length === 1 ? '' : 's'} ({chapters?.length || 0})
        </h2>
        
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {chapters?.map((chapter) => (
            <div key={chapter.id} className="flex flex-col justify-between rounded-xl border border-zinc-200 bg-white p-6 transition-shadow hover:shadow-md">
              {/* Le line-clamp-2 est crucial ici pour que les cartes gardent la même taille même si le titre du chapitre est très long */}
              <h3 className="mb-4 text-lg font-medium text-zinc-900 line-clamp-2">{chapter.title}</h3>
              <Link 
                href={`/chapitres/${chapter.id}`}
                className="inline-block text-sm font-medium text-blue-600 hover:text-blue-800 hover:underline"
              >
                Ouvrir l'espace de travail →
              </Link>
            </div>
          ))}

          {(!chapters || chapters.length === 0) && (
            <div className="col-span-full rounded-lg border-2 border-dashed border-zinc-200 p-8 text-center text-zinc-500">
              Aucun chapitre. Crées-en un pour commencer à ajouter tes fiches !
            </div>
          )}
        </div>
      </section>
    </div>
  )
}