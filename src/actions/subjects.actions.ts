'use server'

import { getAuth } from '@/utils/supabase/server'
import { revalidatePath } from 'next/cache'

export async function addChapter(id: string,formData: FormData) {
  const { supabase, user } = await getAuth()

  const title = formData.get('title') as string

  const { error } = await supabase.from('chapters').insert({ 
    title, 
    subject_id: id,
    user_id: user.id
  })
  
  if (error) throw new Error(error.message)

  revalidatePath('/profil')
  revalidatePath('/')
}