import { type EmailOtpType } from '@supabase/supabase-js'
import { type NextRequest } from 'next/server'
import { getAuth } from '@/utils/supabase/server'
import { redirect } from 'next/navigation'

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const token_hash = searchParams.get('token_hash')
  const type = searchParams.get('type') as EmailOtpType | null
  const next = searchParams.get('next') ?? '/confirmation'
  const { supabase } = await getAuth()

  if (token_hash && type) {
    // C'est cette fonction qui valide l'email ET crée le cookie de session
    const { error } = await supabase.auth.verifyOtp({
      type,
      token_hash,
    })
    
    if (!error) {
      redirect(next)
    }
  }

  redirect('/connexion?error=Lien de confirmation invalide ou expiré')
}