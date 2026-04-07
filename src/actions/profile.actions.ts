'use server'

import { getAuth } from '@/utils/supabase/server'
import { revalidatePath } from 'next/cache'

export async function updateProfile(formData: FormData) {
  const { supabase, user } = await getAuth()
  if (!user) throw new Error("Non autorisé")

  const first_name = (formData.get('first_name') as string)?.charAt(0).toUpperCase() + (formData.get('first_name') as string)?.slice(1).toLowerCase()
  const last_name = (formData.get('last_name') as string)?.toUpperCase()
  const username = formData.get('username') as string

  const { error } = await supabase.from('profiles').update({
    first_name,
    last_name,
    username,
    updated_at: new Date().toISOString(),
  }).eq('id', user.id)
  
  if (error) throw new Error(error.message)

  revalidatePath('/profil')
  revalidatePath('/')
}