-- Politiques pour les matières
CREATE POLICY "Gestion complete des matieres" ON subjects 
FOR ALL USING (auth.uid() = user_id);

-- Politiques pour les chapitres
CREATE POLICY "Gestion complete des chapitres" ON chapters 
FOR ALL USING (auth.uid() = user_id);

-- Politiques pour les fiches
CREATE POLICY "Gestion complete des fiches" ON flashcards 
FOR ALL USING (auth.uid() = user_id);

-- Politiques pour les quiz
CREATE POLICY "Gestion complete des quizzes" ON quizzes 
FOR ALL USING (auth.uid() = user_id);