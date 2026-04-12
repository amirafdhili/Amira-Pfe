/*
  Warnings:

  - You are about to drop the column `cin` on the `Registration` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "Registration" DROP COLUMN "cin",
ADD COLUMN     "niveauEnseigne" TEXT;
