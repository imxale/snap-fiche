import { getAuth } from '@/utils/supabase/server'
import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import Link from 'next/link'
import ProfileForm from './ProfileForm'

export default async function ProfilePage() {
  const { supabase, user } = await getAuth()

  // Récupération des infos du profil et quelques stats rapides
  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single()

  const { count: subjectsCount } = await supabase
    .from('subjects')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', user.id)

  const { count: flashcardsCount } = await supabase
    .from('flashcards')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', user.id)

  // ACTION : Mise à jour du profil
  const updateProfile = async (formData: FormData) => {
    'use server'
    const first_name = (formData.get('first_name') as string)?.charAt(0).toUpperCase() + (formData.get('first_name') as string)?.slice(1).toLowerCase()
    const last_name = (formData.get('last_name') as string)?.toUpperCase()
    const username = formData.get('username') as string

    if (user) {
      await supabase.from('profiles').update({
        first_name,
        last_name,
        username,
        updated_at: new Date().toISOString(),
      }).eq('id', user.id)
      
      revalidatePath('/profil')
      revalidatePath('/')
    }
  }

  return (
    <div className="mx-auto w-full max-w-4xl p-8">
      <header className="mb-10">
        <Link href="/" className="text-sm font-medium text-zinc-500 hover:text-zinc-900 transition-colors">
          ← Retour au tableau de bord
        </Link>
        <h1 className="mt-4 text-3xl font-bold text-zinc-900">Mon Profil</h1>
      </header>

      {/* Section Statistiques (Tes futures stats sont prêtes ici) */}
      <div className="grid grid-cols-2 gap-4 mb-10">
        <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm">
          <p className="text-sm font-medium text-zinc-500">Matières créées</p>
          <p className="text-2xl font-bold text-zinc-900">{subjectsCount || 0}</p>
        </div>
        <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm">
          <p className="text-sm font-medium text-zinc-500">Fiches importées</p>
          <p className="text-2xl font-bold text-zinc-900">{flashcardsCount || 0}</p>
        </div>
      </div>

      <section className="rounded-xl border border-zinc-200 bg-white p-6 shadow-sm mb-8">
        <h2 className="text-lg font-semibold text-zinc-900 mb-6">Informations personnelles</h2>
        <form action={updateProfile} className="flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-bold text-zinc-500 uppercase mb-1 block">Prénom</label>
              <input 
                name="first_name" 
                defaultValue={profile?.first_name || ''} 
                className="w-full rounded-md border border-zinc-300 p-2 text-sm focus:border-zinc-900 outline-none" 
              />
            </div>
            <div>
              <label className="text-xs font-bold text-zinc-500 uppercase mb-1 block">Nom</label>
              <input 
                name="last_name" 
                defaultValue={profile?.last_name || ''} 
                className="w-full rounded-md border border-zinc-300 p-2 text-sm focus:border-zinc-900 outline-none uppercase" 
              />
            </div>
          </div>
          <div>
            <label className="text-xs font-bold text-zinc-500 uppercase mb-1 block">Nom d'utilisateur</label>
            <input 
              name="username" 
              defaultValue={profile?.username || ''} 
              className="w-full rounded-md border border-zinc-300 p-2 text-sm focus:border-zinc-900 outline-none" 
            />
          </div>
          <div>
            <label className="text-xs font-bold text-zinc-500 uppercase mb-1 block">Email (non modifiable)</label>
            <input 
              disabled 
              value={user.email} 
              className="w-full rounded-md border border-zinc-100 bg-zinc-50 p-2 text-sm text-zinc-400 cursor-not-allowed" 
            />
          </div>
          <button type="submit" className="mt-2 w-full sm:w-auto self-end rounded-md bg-zinc-900 px-6 py-2 text-sm font-medium text-white hover:bg-zinc-800 transition-colors">
            Enregistrer les modifications
          </button>
        </form>
      </section>

      {/* ZONE DE DANGER : La suppression de compte */}
      <section className="rounded-xl border border-red-100 bg-red-50 p-6">
        <h2 className="text-lg font-semibold text-red-900 mb-2">Zone de danger</h2>
        <p className="text-sm text-red-700 mb-6">
          La suppression de ton compte est irréversible. Toutes tes matières, fiches, photos et quiz seront définitivement effacés de nos serveurs.
        </p>
        
        {/* On utilise un composant client pour gérer la confirmation complexe */}
        <ProfileForm />
      </section>
    </div>
  )
}