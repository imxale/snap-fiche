import { getAuth } from '@/utils/supabase/server'
import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import Link from 'next/link'
import { signOutAction } from '@/actions/auth'

const addSubject = async (formData: FormData) => {
  'use server'
  const { supabase, user } = await getAuth()
  const name = formData.get('name') as string
  const context = formData.get('context') as string 
    
  if (!name) return
    
  const { error } = await supabase.from('subjects').insert({ 
    name, 
    context,
    user_id: user.id 
  })

  if (error) {
    console.error("ERREUR INSERTION MATIERE :", error.message)
    return
  }
  revalidatePath('/')
}
  
export default async function HomePage() {
  const { supabase, user } = await getAuth()

  // 2. Récupération du Profil de l'utilisateur
  // On va chercher son prénom ou son username pour l'afficher proprement
  const { data: profile } = await supabase
    .from('profiles')
    .select('first_name, username')
    .eq('id', user.id)
    .single()

  // 3. Récupération des matières
  const { data: subjects } = await supabase
    .from('subjects')
    .select('*')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })

  // On détermine ce qu'on affiche en haut à droite (Prénom en priorité, sinon Username, sinon 'Mon Profil')
  const displayName = profile?.first_name || profile?.username || 'Mon Profil'

  return (
    <div className="mx-auto w-full max-w-4xl p-8">
      
      {/* HEADER MODIFIÉ */}
      <header className="mb-12 flex items-center justify-between border-b border-zinc-200 pb-6">
        <div>
          <h1 className="text-3xl font-bold text-zinc-900">Mes Révisions</h1>
          <p className="text-sm text-zinc-500 mt-1">Bonjour, {displayName} 👋</p>
        </div>
        
        <div className="flex items-center gap-6">
          {/* Nouveau lien vers le profil */}
          <Link 
            href="/profil" 
            className="flex items-center gap-2 text-sm font-medium text-zinc-700 hover:text-blue-600 transition-colors"
          >
            <span className="bg-zinc-100 p-2 rounded-full leading-none">👤</span>
            <span className="hidden sm:inline">Mon Espace</span>
          </Link>
          
          <form action={signOutAction}>
            <button className="text-sm cursor-pointer font-medium text-zinc-500 hover:text-red-600 transition-colors">
              Déconnexion
            </button>
          </form>
        </div>
      </header>

      {/* Reste de la page identique... */}
      <section className="mb-12 rounded-xl border border-zinc-200 bg-white p-6 shadow-sm">
        <h2 className="mb-4 text-lg font-semibold text-zinc-900">Ajouter une matière</h2>
        <form action={addSubject} className="flex flex-col gap-3">
          <div className="flex flex-col gap-3">
            <input 
              type="text" 
              name="name" 
              placeholder="Nom de la matière (Ex: Droit Pénal, Anatomie...)" 
              required 
              className="flex-1 rounded-md border border-zinc-300 p-2 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:outline-none transition-all"
            />
            <textarea
              name="context"
              required
              placeholder="Contexte pour l'IA (Ex: Droit français niveau Master, Biologie cellulaire...)" 
              className="w-full rounded-md border border-zinc-300 p-2 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:outline-none transition-all min-h-[80px]"
            />
            <button type="submit" className="rounded-md cursor-pointer bg-zinc-900 px-6 py-2 w-auto text-sm font-medium text-white transition-colors hover:bg-zinc-800 self-start">
              Créer la matière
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
            <div key={subject.id} className="flex flex-col justify-between rounded-xl border border-zinc-200 bg-white p-6 transition-shadow hover:shadow-md hover:border-blue-200 group">
              <h3 className="mb-4 text-lg font-medium text-zinc-900 line-clamp-2">{subject.name}</h3>
              <a 
                href={`/matieres/${subject.id}`} 
                className="inline-block text-sm font-medium text-blue-600 hover:text-blue-800 transition-colors group-hover:underline"
              >
                Voir les chapitres →
              </a>
            </div>
          ))}

          {(!subjects || subjects.length === 0) && (
            <div className="col-span-full rounded-xl border-2 border-dashed border-zinc-200 bg-zinc-50 p-12 text-center text-zinc-500">
              Aucune matière pour le moment. Commence par en ajouter une !
            </div>
          )}
        </div>
      </section>
    </div>
  )
}