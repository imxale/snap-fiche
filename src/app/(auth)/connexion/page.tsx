import { createClient } from '@/utils/supabase/server'
import { redirect } from 'next/navigation'

export default function LoginPage() {
  const login = async (formData: FormData) => {
    'use server'
    const email = formData.get('email') as string
    const password = formData.get('password') as string
    const supabase = await createClient()

    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) redirect('/connexion?message=Erreur de connexion')
    redirect('/')
  }

  const signup = async (formData: FormData) => {
    'use server'
    const email = formData.get('email') as string
    const password = formData.get('password') as string
    const supabase = await createClient()

    const { error } = await supabase.auth.signUp({ email, password })
    
    if (error) {
      // On loggue la vraie erreur dans le terminal du serveur
      console.error("ERREUR SUPABASE SIGNUP :", error.message) 
      redirect(`/connexion?message=${encodeURIComponent(error.message)}`)
    }
    
    // Puisqu'on a désactivé la confirmation par email, on redirige directement vers l'accueil
    redirect('/') 
  }

  return (
    <div className="flex h-screen w-full items-center justify-center bg-slate-50">
      <form className="flex w-full max-w-sm flex-col gap-4 rounded-xl bg-white p-8 shadow-sm border">
        <h1 className="text-2xl font-bold text-center mb-4">SnapFiche</h1>
        
        <label htmlFor="email" className="text-sm font-medium">Email</label>
        <input className="rounded-md border p-2 text-sm" name="email" type="email" required />
        
        <label htmlFor="password" className="text-sm font-medium">Mot de passe</label>
        <input className="rounded-md border p-2 text-sm" name="password" type="password" required />
        
        <div className="flex flex-col gap-3 mt-4">
          <button formAction={login} className="rounded-md bg-zinc-900 p-2 text-white font-medium hover:bg-zinc-800 transition-colors">
            Se connecter
          </button>
          <button formAction={signup} className="rounded-md border border-zinc-200 p-2 text-zinc-900 font-medium hover:bg-zinc-50 transition-colors">
            Créer un compte
          </button>
        </div>
      </form>
    </div>
  )
}