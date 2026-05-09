export interface CategoryData {
  label: string;
  niveaux: string[];
  matieres: string[];
}

export const SELECTION_DATA: Record<string, CategoryData> = {
  primaire: {
    label: "Primaire",
    niveaux: ["1ère", "2ème", "3ème", "4ème", "5ème", "6ème"],
    matieres: [
      "Mathématiques",
      "Français",
      "Arabe",
      "Éveil scientifique",
      "Éducation islamique",
    ],
  },
  college: {
    label: "Collège",
    niveaux: ["7ème", "8ème", "9ème"],
    matieres: [
      "Mathématiques",
      "Physique-Chimie",
      "SVT",
      "Informatique",
      "Français",
      "Anglais",
      "Arabe",
      "Histoire-Géo",
    ],
  },
  secondaire: {
    label: "Secondaire",
    niveaux: ["1ère", "2ème", "3ème", "Bac"],
    matieres: [
      "Mathématiques",
      "Physique",
      "SVT",
      "Philosophie",
      "Économie",
      "Gestion",
      "Français",
      "Anglais",
      "Informatique",
    ],
  },
};

/** Derives the category key from stored niveau + matière (used in edit mode). */
export function deriveCategorie(niveau: string, matiere: string): string | null {
  // Match both niveau and matière first (most precise)
  for (const [key, data] of Object.entries(SELECTION_DATA)) {
    if (data.niveaux.includes(niveau) && data.matieres.includes(matiere)) return key;
  }
  // Fall back to niveau only
  for (const [key, data] of Object.entries(SELECTION_DATA)) {
    if (data.niveaux.includes(niveau)) return key;
  }
  return null;
}
