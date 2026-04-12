export const NIVEAUX = ["6ème", "7ème", "8ème", "9ème", "Bac"] as const;
export const MATIERES = ["Maths", "Physique", "Français", "SVT", "Informatique", "Anglais", "Arabe", "Histoire-Géo"] as const;

export type Niveau = typeof NIVEAUX[number];
export type Matiere = typeof MATIERES[number];
