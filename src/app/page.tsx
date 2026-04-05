import { createClient } from '@/utils/supabase/server'
import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'

export default async function HomePage() {
  const supabase = await createClient()

  // 1. Barrière de sécurité : Vérification de la session
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) {
    redirect('/connexion')
  }

  // 2. Récupération des matières de l'utilisateur connecté
  const { data: subjects } = await supabase
    .from('subjects')
    .select('*')
    .eq('user_id', user.id) // Double sécurité, même si la RLS est active
    .order('created_at', { ascending: false })

  // 3. Server Action pour l'ajout d'une nouvelle matière
  const addSubject = async (formData: FormData) => {
    'use server'
    const name = formData.get('name') as string
    const context = formData.get('context') as string // On récupère le contexte
    
    if (!name) return

    const supabaseServer = await createClient()
    const { data: { user } } = await supabaseServer.auth.getUser()
    
    if (user) {
      const { error } = await supabaseServer.from('subjects').insert({ 
        name, 
        context, // On le sauvegarde en base
        user_id: user.id 
      })

      if (error) {
        console.error("ERREUR INSERTION MATIERE :", error.message)
        return
      }
      revalidatePath('/')
    }
  }

  return (
    <div className="mx-auto w-full max-w-4xl p-8">
      <header className="mb-12 flex items-center justify-between">
        <h1 className="text-3xl font-bold text-zinc-900">Mes Révisions</h1>
        <div className="flex items-center gap-4">
          <span className="text-sm font-medium text-zinc-500">{user.email}</span>
          <form action={async () => {
            'use server'
            const supabase = await createClient()
            await supabase.auth.signOut()
            redirect('/connexion')
          }}>
            <button className="text-sm text-red-600 hover:underline">Déconnexion</button>
          </form>
        </div>
      </header>

      <section className="mb-12 rounded-xl border border-zinc-200 bg-white p-6 shadow-sm">
        <h2 className="mb-4 text-lg font-semibold text-zinc-900">Ajouter une matière</h2>
        <form action={addSubject} className="flex flex-col gap-3">
          <div className="flex flex-col gap-3">
            <input 
              type="text" 
              name="name" 
              placeholder="Nom de la matière (Ex: Droit Pénal, Anatomie...)" 
              required 
              className="flex-1 rounded-md border border-zinc-300 p-2 text-sm focus:border-zinc-500 focus:outline-none"
            />
            <textarea
              name="context"
            
              required
              placeholder="Contexte pour l'IA (Ex: Droit français niveau Master, Biologie cellulaire...)" 
              className="w-full rounded-md border border-zinc-300 p-2 text-sm focus:border-zinc-500 focus:outline-none bg-zinc-50"
            />
            <button type="submit" className="rounded-md bg-zinc-900 px-6 py-2 w-auto text-sm font-medium text-white transition-colors hover:bg-zinc-800">
              Créer
            </button>
          </div>
        </form>
      </section>

      <section>
        <h2 className="mb-6 text-xl font-semibold text-zinc-900">
          Matière{subjects?.length === 1 ? '' : 's'} ({subjects?.length || 0})
        </h2>
        
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {subjects?.map((subject) => (
            <div key={subject.id} className="flex flex-col justify-between rounded-xl border border-zinc-200 bg-white p-6 transition-shadow hover:shadow-md">
              <h3 className="mb-4 text-lg font-medium text-zinc-900 line-clamp-2">{subject.name}</h3>
              <a 
                href={`/matieres/${subject.id}`} 
                className="inline-block text-sm font-medium text-blue-600 hover:text-blue-800 hover:underline"
              >
                Voir les chapitres →
              </a>
            </div>
          ))}

          {(!subjects || subjects.length === 0) && (
            <div className="col-span-full rounded-lg border-2 border-dashed border-zinc-200 p-8 text-center text-zinc-500">
              Aucune matière pour le moment. Commence par en ajouter une !
            </div>
          )}
        </div>
      </section>
    </div>
  )
}