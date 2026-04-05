-- 1. Création du bucket 'fiche_images' (privé par défaut)
INSERT INTO storage.buckets (id, name, public) 
VALUES ('fiche_images', 'fiche_images', false);

-- 2. Politique : Un utilisateur peut tout faire, mais UNIQUEMENT sur ses propres fichiers
CREATE POLICY "Gestion complete de ses propres images" ON storage.objects
FOR ALL TO authenticated
USING (bucket_id = 'fiche_images' AND owner = auth.uid());