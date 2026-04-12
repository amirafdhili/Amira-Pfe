-- CreateEnum
CREATE TYPE "CreneauStatus" AS ENUM ('disponible', 'bloque', 'reserve');

-- CreateTable
CREATE TABLE "Salle" (
    "id" TEXT NOT NULL,
    "nom" TEXT NOT NULL,
    "capacite" INTEGER NOT NULL DEFAULT 30,
    "type" TEXT NOT NULL DEFAULT 'standard',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Salle_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Creneau" (
    "id" TEXT NOT NULL,
    "salleId" TEXT NOT NULL,
    "date" TEXT NOT NULL,
    "heureDebut" TEXT NOT NULL,
    "heureFin" TEXT NOT NULL,
    "status" "CreneauStatus" NOT NULL DEFAULT 'disponible',
    "groupId" TEXT,
    "teacherId" TEXT,
    "teacherName" TEXT,
    "groupName" TEXT,
    "subject" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Creneau_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Salle_nom_key" ON "Salle"("nom");

-- CreateIndex
CREATE UNIQUE INDEX "Creneau_salleId_date_heureDebut_key" ON "Creneau"("salleId", "date", "heureDebut");

-- AddForeignKey
ALTER TABLE "Creneau" ADD CONSTRAINT "Creneau_salleId_fkey" FOREIGN KEY ("salleId") REFERENCES "Salle"("id") ON DELETE CASCADE ON UPDATE CASCADE;
