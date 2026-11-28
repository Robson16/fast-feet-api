/*
  Warnings:

  - A unique constraint covering the columns `[idempotency_key]` on the table `notifications` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `idempotency_key` to the `notifications` table without a default value. This is not possible if the table is not empty.
  - Added the required column `packet_id` to the `notifications` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "notifications" ADD COLUMN     "idempotency_key" TEXT NOT NULL,
ADD COLUMN     "packet_id" TEXT NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "notifications_idempotency_key_key" ON "notifications"("idempotency_key");

-- CreateIndex
CREATE INDEX "notifications_recipient_id_created_at_idx" ON "notifications"("recipient_id", "created_at" DESC);

-- AddForeignKey
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_packet_id_fkey" FOREIGN KEY ("packet_id") REFERENCES "packets"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
