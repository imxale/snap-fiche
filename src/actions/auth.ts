'use server'

import { createClient } from '@/utils/supabase/server'
import { redirect } from 'next/navigation'

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'

export async function login(formData: FormData) {
  const email = formData.get('email') as string
  const password = formData.get('password') as string
  
  const supabase = await createClient()
  const { error } = await supabase.auth.signInWithPassword({ email, password })
  
  if (error) {
    redirect('/connexion?message=Email ou mot de passe incorrect')
  }
  
  redirect('/')
}

export async function signup(formData: FormData) {
  const email = formData.get('email') as string
  const password = formData.get('password') as string
  const first_name = formData.get('first_name') as string
  const last_name = formData.get('last_name') as string
  const username = formData.get('username') as string

  const supabase = await createClient()

  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        first_name,
        last_name,
        username
      },
      emailRedirectTo: `${siteUrl}/confirm?next=/confirmation`
    }
  })
  
  if (error) {
    console.error("ERREUR SUPABASE SIGNUP :", error.message) 
    redirect(`/connexion?mode=signup&message=${encodeURIComponent(error.message)}`)
  }
  
  redirect('/confirmation') 
}

export async function signOutAction() {
  const supabase = await createClient()
  await supabase.auth.signOut()
  
  // On redirige vers la page de connexion
  redirect('/connexion')
}