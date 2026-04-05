import { getAuth } from '@/utils/supabase/server'
import Link from 'next/link'

export default async function ConfirmationPage() {
  const { user } = await getAuth()

  return (
    <div className="min-h-screen bg-zinc-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-2xl border border-zinc-200 p-8 shadow-xl text-center">
        <div className="mb-6 inline-flex items-center justify-center w-16 h-16 bg-green-100 rounded-full">
          <span className="text-3xl">✅</span>
        </div>
        
        <h1 className="text-2xl font-bold text-zinc-900 mb-2">
          Email confirmé !
        </h1>
        
        <p className="text-zinc-600 mb-8">
          Ton compte est désormais actif. Tu es connecté et prêt à commencer tes révisions avec l'IA.
        </p>

        {/* Le bouton s'adapte : s'il est bien connecté, on l'envoie sur l'app ! */}
        <Link 
          href={user ? "/" : "/connexion"} 
          className="block w-full bg-zinc-900 text-white font-bold py-3 rounded-xl hover:bg-zinc-800 transition-transform active:scale-95"
        >
          {user ? "Accéder à mes révisions" : "Se connecter"}
        </Link>

        <div className="mt-6 pt-6 border-t border-zinc-100">
          <p className="text-xs text-zinc-400">
            Une question ? Contacte-nous à support@snapfiche.com
          </p>
        </div>
      </div>
    </div>
  )
}