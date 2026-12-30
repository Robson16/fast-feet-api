-- CreateTable
CREATE TABLE "packet_status_events" (
    "id" TEXT NOT NULL,
    "packet_id" TEXT NOT NULL,
    "from_status" "PacketStatus",
    "to_status" "PacketStatus" NOT NULL,
    "changed_by_id" TEXT,
    "deliverer_id" TEXT,
    "reason" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "packet_status_events_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "packet_status_events_packet_id_created_at_idx" ON "packet_status_events"("packet_id", "created_at");

-- AddForeignKey
ALTER TABLE "packet_status_events" ADD CONSTRAINT "packet_status_events_packet_id_fkey" FOREIGN KEY ("packet_id") REFERENCES "packets"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "packet_status_events" ADD CONSTRAINT "packet_status_events_changed_by_id_fkey" FOREIGN KEY ("changed_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "packet_status_events" ADD CONSTRAINT "packet_status_events_deliverer_id_fkey" FOREIGN KEY ("deliverer_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- BackFill
INSERT INTO "packet_status_events" ("id", "packet_id", "from_status", "to_status", "deliverer_id", "reason", "created_at")
SELECT
  gen_random_uuid()::text,
  "id",
  NULL,
  "status",
  "deliverer_id",
  "return_reason",
  COALESCE("delivered_at", "returned_at", "withdrawn_at", "created_at")
FROM "packets";
