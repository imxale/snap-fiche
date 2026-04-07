import { getAuth } from '@/utils/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import SubjectHeader from './SubjectHeader'
import { addChapter } from '@/actions/subjects.actions'
import { getSubject } from '@/queries/subjects.queries'
import { getChaptersBySubjectId } from '@/queries/chapters.queries'

export default async function SubjectPage({ 
  params
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params

  const addChapterWithId = addChapter.bind(null, id)

  const subject = await getSubject(id)

  if (!subject) redirect('/')

  // 3. Récupération des chapitres liés
  const chapters = await getChaptersBySubjectId(id)

  return (
    <div className="mx-auto w-full max-w-4xl p-8">
      <SubjectHeader subject={subject} />

      <section className="mb-12 rounded-xl border border-zinc-200 bg-white p-6 shadow-sm">
        <h2 className="mb-4 text-lg font-semibold text-zinc-900">Nouveau chapitre de révision</h2>
        <form action={addChapterWithId} className="flex gap-4">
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