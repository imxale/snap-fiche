-- 1. Création de la table
CREATE TABLE practical_cases (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    chapter_id UUID REFERENCES chapters(id) ON DELETE CASCADE NOT NULL,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    image_path TEXT NOT NULL,
    extracted_text TEXT,
    status TEXT DEFAULT 'pending' NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 2. Activation de la sécurité RLS (Row Level Security)
ALTER TABLE practical_cases ENABLE ROW LEVEL SECURITY;

-- 3. Création des politiques de sécurité (L'utilisateur ne voit et modifie que SES cas)
CREATE POLICY "Users can view their own practical cases" 
ON practical_cases FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own practical cases" 
ON practical_cases FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own practical cases" 
ON practical_cases FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own practical cases" 
ON practical_cases FOR DELETE USING (auth.uid() = user_id);

-- 4. Création du bucket de stockage pour les images des cas pratiques
INSERT INTO storage.buckets (id, name, public) VALUES ('cases_images', 'cases_images', false);

-- 5. Politiques du Storage (Lecture/Écriture limitées au propriétaire)
CREATE POLICY "Users can upload case images" 
ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'cases_images' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can view own case images" 
ON storage.objects FOR SELECT USING (bucket_id = 'cases_images' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can delete own case images" 
ON storage.objects FOR DELETE USING (bucket_id = 'cases_images' AND auth.uid()::text = (storage.foldername(name))[1]);



-- 1. Création de la table pour les cas générés par l'IA
CREATE TABLE generated_cases (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    chapter_id UUID REFERENCES chapters(id) ON DELETE CASCADE NOT NULL,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    case_data JSONB NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 2. Activation de la sécurité RLS
ALTER TABLE generated_cases ENABLE ROW LEVEL SECURITY;

-- 3. Création des politiques (Standard : le propriétaire gère ses données)
CREATE POLICY "Users can view their own generated cases" 
ON generated_cases FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own generated cases" 
ON generated_cases FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own generated cases" 
ON generated_cases FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own generated cases" 
ON generated_cases FOR DELETE USING (auth.uid() = user_id);