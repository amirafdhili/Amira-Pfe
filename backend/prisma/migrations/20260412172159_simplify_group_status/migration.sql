/*
  Warnings:

  - The values [draft,pending_validation,validated,rejected] on the enum `GroupStatus` will be removed. If these variants are still used in the database, this will fail.

*/
-- AlterEnum
BEGIN;
CREATE TYPE "GroupStatus_new" AS ENUM ('brouillon', 'confirme');
ALTER TABLE "public"."Group" ALTER COLUMN "status" DROP DEFAULT;
ALTER TABLE "Group" ALTER COLUMN "status" TYPE "GroupStatus_new" USING ("status"::text::"GroupStatus_new");
ALTER TYPE "GroupStatus" RENAME TO "GroupStatus_old";
ALTER TYPE "GroupStatus_new" RENAME TO "GroupStatus";
DROP TYPE "public"."GroupStatus_old";
ALTER TABLE "Group" ALTER COLUMN "status" SET DEFAULT 'brouillon';
COMMIT;

-- AlterTable
ALTER TABLE "Group" ALTER COLUMN "status" SET DEFAULT 'brouillon';
