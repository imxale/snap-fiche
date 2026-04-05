import Link from 'next/link'
import { login, signup } from '@/actions/auth'

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ mode?: string; message?: string }>
}) {
  // On récupère les paramètres de l'URL pour savoir dans quel mode on est
  const { mode, message } = await searchParams
  const isSignup = mode === 'signup'

  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-slate-50 p-4">
      <div className="flex w-full max-w-sm flex-col gap-6 rounded-xl bg-white p-8 shadow-sm border">
        
        <div className="text-center">
          <h1 className="text-2xl font-bold text-zinc-900 mb-1">SnapFiche</h1>
          <p className="text-sm text-zinc-500">
            {isSignup ? "Crée ton espace de révision" : "Content de te revoir !"}
          </p>
        </div>

        {message && (
          <div className="bg-red-50 text-red-600 text-sm font-medium p-3 rounded-md border border-red-200">
            {message}
          </div>
        )}
        
        <form className="flex flex-col gap-4">
          
          {/* CHAMPS SPÉCIFIQUES À L'INSCRIPTION */}
          {isSignup && (
            <>
              <div className="flex gap-3">
                <div className="flex-1">
                  <label htmlFor="first_name" className="text-xs font-bold text-zinc-500 uppercase mb-1 block">Prénom</label>
                  <input className="w-full rounded-md border border-zinc-300 p-2 text-sm focus:ring-1 focus:ring-zinc-500 outline-none" name="first_name" type="text" required />
                </div>
                <div className="flex-1">
                  <label htmlFor="last_name" className="text-xs font-bold text-zinc-500 uppercase mb-1 block">Nom</label>
                  <input className="w-full rounded-md border border-zinc-300 p-2 text-sm focus:ring-1 focus:ring-zinc-500 outline-none" name="last_name" type="text" required />
                </div>
              </div>

              <div>
                <label htmlFor="username" className="text-xs font-bold text-zinc-500 uppercase mb-1 block">Nom d'utilisateur</label>
                <input className="w-full rounded-md border border-zinc-300 p-2 text-sm focus:ring-1 focus:ring-zinc-500 outline-none" name="username" type="text" placeholder="ex: marie_droit" required />
              </div>
            </>
          )}

          {/* CHAMPS COMMUNS */}
          <div>
            <label htmlFor="email" className="text-xs font-bold text-zinc-500 uppercase mb-1 block">Email</label>
            <input className="w-full rounded-md border border-zinc-300 p-2 text-sm focus:ring-1 focus:ring-zinc-500 outline-none" name="email" type="email" required />
          </div>
          
          <div>
            <label htmlFor="password" className="text-xs font-bold text-zinc-500 uppercase mb-1 block">Mot de passe</label>
            <input className="w-full rounded-md border border-zinc-300 p-2 text-sm focus:ring-1 focus:ring-zinc-500 outline-none" name="password" type="password" required minLength={6} />
          </div>
          
          {/* BOUTON DYNAMIQUE */}
          <div className="mt-2">
            <button 
              formAction={isSignup ? signup : login} 
              className="w-full rounded-md bg-zinc-900 p-2.5 text-white font-medium hover:bg-zinc-800 transition-colors"
            >
              {isSignup ? "Créer mon compte" : "Se connecter"}
            </button>
          </div>
        </form>

        {/* LIEN DE BASCULE */}
        <div className="text-center text-sm border-t border-zinc-100 pt-4 mt-2">
          {isSignup ? (
            <p className="text-zinc-600">
              Déjà un compte ?{' '}
              <Link href="/connexion" className="font-bold text-zinc-900 hover:underline">
                Se connecter
              </Link>
            </p>
          ) : (
            <p className="text-zinc-600">
              Pas encore de compte ?{' '}
              <Link href="/connexion?mode=signup" className="font-bold text-zinc-900 hover:underline">
                S'inscrire
              </Link>
            </p>
          )}
        </div>

      </div>
    </div>
  )
}