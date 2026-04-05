-- 1. Création de la table profiles
create table public.profiles (
  id uuid references auth.users on delete cascade not null primary key,
  first_name text,
  last_name text,
  username text unique,
  updated_at timestamp with time zone default timezone('utc'::text, now())
);

-- 2. Sécurité RLS (Row Level Security)
alter table public.profiles enable row level security;

create policy "Tout le monde peut voir les profils" 
on public.profiles for select 
using (true);

create policy "L'utilisateur peut modifier son propre profil" 
on public.profiles for update 
using (auth.uid() = id);

-- 3. La fonction magique (Trigger) qui copie les données à l'inscription
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, first_name, last_name, username)
  values (
    new.id, 
    new.raw_user_meta_data->>'first_name', 
    new.raw_user_meta_data->>'last_name', 
    new.raw_user_meta_data->>'username'
  );
  return new;
end;
$$ language plpgsql security definer;

-- 4. On attache le Trigger à la table auth.users
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();