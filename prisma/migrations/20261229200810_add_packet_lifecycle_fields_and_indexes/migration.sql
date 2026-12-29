-- DropForeignKey
ALTER TABLE "packets" DROP CONSTRAINT "packets_deliverer_id_fkey";

-- AlterTable
ALTER TABLE "packets" ADD COLUMN     "delivered_at" TIMESTAMP(3),
ADD COLUMN     "return_reason" TEXT,
ADD COLUMN     "returned_at" TIMESTAMP(3),
ADD COLUMN     "withdrawn_at" TIMESTAMP(3);

-- CreateIndex
CREATE INDEX "destinations_recipient_id_idx" ON "destinations"("recipient_id");

-- CreateIndex
CREATE INDEX "destinations_address_state_address_city_address_neighborhoo_idx" ON "destinations"("address_state", "address_city", "address_neighborhood");

-- CreateIndex
CREATE INDEX "packets_status_created_at_idx" ON "packets"("status", "created_at" DESC);

-- CreateIndex
CREATE INDEX "packets_deliverer_id_created_at_idx" ON "packets"("deliverer_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "packets_destination_id_idx" ON "packets"("destination_id");

-- CreateIndex
CREATE INDEX "users_role_created_at_idx" ON "users"("role", "created_at" DESC);

-- AddForeignKey
ALTER TABLE "packets" ADD CONSTRAINT "packets_deliverer_id_fkey" FOREIGN KEY ("deliverer_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- BackFill
UPDATE "packets"
SET "delivered_at" = COALESCE("delivery_photo_uploaded_at", "updated_at", "created_at")
WHERE "status" = 'DELIVERED' AND "delivered_at" IS NULL;

UPDATE "packets"
SET "withdrawn_at" = COALESCE("updated_at", "created_at")
WHERE "status" = 'WITHDRAWN' AND "withdrawn_at" IS NULL;

UPDATE "packets"
SET "returned_at" = COALESCE("updated_at", "created_at")
WHERE "status" = 'RETURNED' AND "returned_at" IS NULL;
