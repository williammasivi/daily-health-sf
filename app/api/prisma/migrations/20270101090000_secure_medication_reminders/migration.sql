-- Keep existing reminders intact but unassigned; they will not be visible to other users.
ALTER TABLE "horaire" ADD COLUMN "owner_id" TEXT;

CREATE INDEX "horaire_owner_id_idx" ON "horaire"("owner_id");

ALTER TABLE "horaire"
ADD CONSTRAINT "horaire_owner_id_fkey"
FOREIGN KEY ("owner_id") REFERENCES "user"("user_id")
ON DELETE CASCADE ON UPDATE CASCADE;
