CREATE TABLE "notifications" (
  "notification_id" TEXT NOT NULL,
  "owner_id" TEXT NOT NULL,
  "title" VARCHAR(160) NOT NULL,
  "body" VARCHAR(500) NOT NULL,
  "type" VARCHAR(40) NOT NULL,
  "href" VARCHAR(240) NOT NULL,
  "read_at" TIMESTAMP(3),
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "notifications_pkey" PRIMARY KEY ("notification_id")
);

CREATE INDEX "notifications_owner_id_created_at_idx" ON "notifications"("owner_id", "created_at");
CREATE INDEX "notifications_owner_id_read_at_idx" ON "notifications"("owner_id", "read_at");

ALTER TABLE "notifications" ADD CONSTRAINT "notifications_owner_id_fkey"
FOREIGN KEY ("owner_id") REFERENCES "user"("user_id") ON DELETE CASCADE ON UPDATE CASCADE;
