-- AlterTable
ALTER TABLE "Group" ADD COLUMN "code" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "Group_code_key" ON "Group"("code");
