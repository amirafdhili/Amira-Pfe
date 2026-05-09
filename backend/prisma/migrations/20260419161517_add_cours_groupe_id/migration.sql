-- AlterTable
ALTER TABLE "Evaluation" ADD COLUMN     "groupeId" TEXT;

-- CreateTable
CREATE TABLE "Cours" (
    "id" TEXT NOT NULL,
    "titre" TEXT NOT NULL,
    "description" TEXT,
    "chapitre" TEXT,
    "groupeId" TEXT NOT NULL,
    "creePar" TEXT NOT NULL,
    "fichierUrl" TEXT,
    "typeFichier" TEXT,
    "creeLe" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Cours_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "Cours" ADD CONSTRAINT "Cours_groupeId_fkey" FOREIGN KEY ("groupeId") REFERENCES "Group"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Cours" ADD CONSTRAINT "Cours_creePar_fkey" FOREIGN KEY ("creePar") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
